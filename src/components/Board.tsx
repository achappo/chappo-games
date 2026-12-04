import type { NotesGrid } from '../lib/notes'
import type { CellValue, Digit, Grid } from '../lib/sudoku'
import './Board.css'

interface BoardProps {
  grid: Grid
  givens: Grid
  notes: NotesGrid
  activeDigit: Digit | null
  selectedCell: { r: number; c: number } | null
  errorCell: { r: number; c: number } | null
  hinting: boolean
  hintFlash: { r: number; c: number } | null
  onCellTap: (r: number, c: number) => void
}

function notesLabel(marks: Digit[]): string {
  return marks.length === 0 ? 'empty' : `notes ${marks.join(' ')}`
}

export function Board({
  grid,
  givens,
  notes,
  activeDigit,
  selectedCell,
  errorCell,
  hinting,
  hintFlash,
  onCellTap,
}: BoardProps) {
  return (
    <div className={`board-frame${hinting ? ' is-hinting' : ''}`}>
      <div className="board" role="grid" aria-label="Sudoku board">
        {grid.map((row, r) =>
          row.map((value, c) => {
            const given = givens[r][c] !== 0
            const marks = notes[r][c]
            const highlighted =
              activeDigit !== null && value === (activeDigit as CellValue)
            const selected =
              value === 0 && selectedCell?.r === r && selectedCell?.c === c
            const hintTarget = hinting && value === 0
            const flashed = hintFlash?.r === r && hintFlash?.c === c
            const showError = errorCell?.r === r && errorCell?.c === c
            const thickRight = c === 2 || c === 5
            const thickBottom = r === 2 || r === 5

            return (
              <button
                key={`${r}-${c}`}
                type="button"
                role="gridcell"
                className={[
                  'cell',
                  given ? 'is-given' : '',
                  highlighted ? 'is-digit-match' : '',
                  selected ? 'is-selected' : '',
                  hintTarget ? 'is-hint-target' : '',
                  flashed ? 'is-hint-flash' : '',
                  value === 0 && marks.length > 0 ? 'has-notes' : '',
                  thickRight ? 'thick-right' : '',
                  thickBottom ? 'thick-bottom' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                aria-label={
                  hintTarget
                    ? `Row ${r + 1} column ${c + 1}, reveal answer`
                    : value
                      ? `Row ${r + 1} column ${c + 1}, ${value}${given ? ', given' : ''}. Select ${value}`
                      : `Row ${r + 1} column ${c + 1}, ${notesLabel(marks)}`
                }
                onClick={() => onCellTap(r, c)}
              >
                <span
                  className={`cell-value${value === 0 ? ' is-empty' : ''}`}
                  aria-hidden={value === 0}
                >
                  {value === 0 ? '0' : value}
                </span>
                {value === 0 && marks.length > 0 ? (
                  <span
                    className="cell-notes"
                    data-count={marks.length}
                    aria-hidden="true"
                  >
                    {marks.map((digit) => (
                      <span
                        key={digit}
                        className={[
                          'cell-note',
                          activeDigit === digit ? 'is-match' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      >
                        {digit}
                      </span>
                    ))}
                  </span>
                ) : null}
                {showError ? (
                  <span className="cell-error" aria-hidden="true">
                    ×
                  </span>
                ) : null}
              </button>
            )
          }),
        )}
      </div>
    </div>
  )
}
