import type { Difficulty } from './puzzles'

export interface ScoreEntry {
  score: number
  seconds: number
  mistakes: number
  hintsUsed: number
  difficulty: Difficulty
  completedAt: string
}

export interface ScoreBoard {
  version: 1
  easy: ScoreEntry[]
  medium: ScoreEntry[]
  hard: ScoreEntry[]
}

export interface RecordResult {
  board: ScoreBoard
  entry: ScoreEntry
  /** 1-based rank in the top list, or null if the run did not qualify. */
  rank: number | null
  isNewBest: boolean
}

export const MAX_SCORES_PER_DIFFICULTY = 5

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
}

const STORAGE_KEY = 'sudoku-scores'

export const HINTS_PER_GAME = 3

/** Opening score. Hints and mistakes are deducted from this. */
const BASE = { easy: 6_000, medium: 10_000, hard: 14_000 } as const
const POINTS_PER_MISTAKE = 150
/**
 * Cost of the 1st, 2nd, and 3rd hint.
 * The first is free. Later hints are a small flat cost, and every hint
 * (including all of them together) stays below one wrong answer.
 */
const HINT_COSTS = [0, 50, 50] as const
const CLEAN_BONUS = 400

const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard']

function hintsTaken(hintsUsed: number): number {
  return Math.min(HINTS_PER_GAME, Math.max(0, Math.floor(hintsUsed)))
}

function hintPenalty(hintsUsed: number): number {
  const used = hintsTaken(hintsUsed)
  let total = 0
  for (let i = 0; i < used; i++) total += HINT_COSTS[i] ?? 0
  return total
}

/** Points the next hint will cost, or 0 when none remain. */
export function nextHintCost(hintsUsed: number): number {
  const used = Math.max(0, Math.floor(hintsUsed))
  if (used >= HINTS_PER_GAME) return 0
  return HINT_COSTS[used] ?? 0
}

export function liveScore(
  difficulty: Difficulty,
  mistakes: number,
  hintsUsed: number,
): number {
  const raw =
    BASE[difficulty] -
    Math.max(0, mistakes) * POINTS_PER_MISTAKE -
    hintPenalty(hintsUsed)
  return Math.max(0, raw)
}

export function finalScore(
  difficulty: Difficulty,
  mistakes: number,
  hintsUsed: number,
): number {
  const clean = mistakes === 0 ? CLEAN_BONUS : 0
  return liveScore(difficulty, mistakes, hintsUsed) + clean
}

function emptyBoard(): ScoreBoard {
  return { version: 1, easy: [], medium: [], hard: [] }
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isScoreEntry(value: unknown): value is ScoreEntry {
  if (!value || typeof value !== 'object') return false
  const entry = value as Partial<ScoreEntry>
  return (
    isFiniteNumber(entry.score) &&
    isFiniteNumber(entry.seconds) &&
    isFiniteNumber(entry.mistakes) &&
    typeof entry.completedAt === 'string' &&
    DIFFICULTIES.includes(entry.difficulty as Difficulty)
  )
}

function compareEntries(a: ScoreEntry, b: ScoreEntry): number {
  if (b.score !== a.score) return b.score - a.score
  if (a.mistakes !== b.mistakes) return a.mistakes - b.mistakes
  if (a.hintsUsed !== b.hintsUsed) return a.hintsUsed - b.hintsUsed
  return a.seconds - b.seconds
}

function sanitizeList(list: unknown, difficulty: Difficulty): ScoreEntry[] {
  if (!Array.isArray(list)) return []
  return list
    .filter(isScoreEntry)
    .map((entry) => ({
      score: Math.max(0, Math.floor(entry.score)),
      seconds: Math.max(0, Math.floor(entry.seconds)),
      mistakes: Math.max(0, Math.floor(entry.mistakes)),
      hintsUsed: Math.min(
        HINTS_PER_GAME,
        Math.max(0, Math.floor(entry.hintsUsed ?? 0)),
      ),
      difficulty,
      completedAt: entry.completedAt,
    }))
    .sort(compareEntries)
    .slice(0, MAX_SCORES_PER_DIFFICULTY)
}

export function loadScores(): ScoreBoard {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return emptyBoard()
    const parsed = JSON.parse(raw) as Partial<ScoreBoard>
    if (parsed.version !== 1) return emptyBoard()
    return {
      version: 1,
      easy: sanitizeList(parsed.easy, 'easy'),
      medium: sanitizeList(parsed.medium, 'medium'),
      hard: sanitizeList(parsed.hard, 'hard'),
    }
  } catch {
    return emptyBoard()
  }
}

export function saveScores(board: ScoreBoard): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(board))
}

export function recordScore(
  board: ScoreBoard,
  difficulty: Difficulty,
  seconds: number,
  mistakes: number,
  hintsUsed: number,
): RecordResult {
  const entry: ScoreEntry = {
    score: finalScore(difficulty, mistakes, hintsUsed),
    seconds,
    mistakes,
    hintsUsed: Math.min(HINTS_PER_GAME, Math.max(0, hintsUsed)),
    difficulty,
    completedAt: new Date().toISOString(),
  }
  const previousBest = board[difficulty][0]?.score
  const nextList = [...board[difficulty], entry]
    .sort(compareEntries)
    .slice(0, MAX_SCORES_PER_DIFFICULTY)
  const rankIndex = nextList.indexOf(entry)

  return {
    board: { ...board, [difficulty]: nextList },
    entry,
    rank: rankIndex >= 0 ? rankIndex + 1 : null,
    isNewBest: rankIndex === 0 && (previousBest === undefined || entry.score >= previousBest),
  }
}
