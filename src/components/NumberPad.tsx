import type { Digit } from '../lib/sudoku'
import './NumberPad.css'

interface NumberPadProps {
  activeDigit: Digit | null
  finishedDigits?: ReadonlySet<Digit>
  pencilMode: boolean
  hintsLeft: number
  hinting: boolean
  nextHintCost: number
  hintDisabled: boolean
  onSelect: (digit: Digit) => void
  onTogglePencil: () => void
  onHint: () => void
}

const DIGITS: Digit[] = [1, 2, 3, 4, 5, 6, 7, 8, 9]

export function NumberPad({
  activeDigit,
  finishedDigits,
  pencilMode,
  hintsLeft,
  hinting,
  nextHintCost,
  hintDisabled,
  onSelect,
  onTogglePencil,
  onHint,
}: NumberPadProps) {
  return (
    <div className="pad-dock">
      {hinting ? (
        <p className="hint-banner" role="status">
          Tap an empty cell
          {nextHintCost === 0 ? ' · free' : ` · −${nextHintCost}`}
        </p>
      ) : null}
      <div className="pad-tools">
        <button
          type="button"
          className={`pencil-toggle${pencilMode ? ' is-active' : ''}`}
          aria-pressed={pencilMode}
          aria-label={pencilMode ? 'Pencil mode on' : 'Pencil mode off'}
          onClick={onTogglePencil}
        >
          Pencil
        </button>
        <button
          type="button"
          className={`hint-toggle${hinting ? ' is-active' : ''}`}
          disabled={hintDisabled}
          aria-pressed={hinting}
          aria-label={
            hintDisabled
              ? 'No hints left'
              : hinting
                ? 'Cancel hint'
                : nextHintCost === 0
                  ? `Hint, ${hintsLeft} left, free. Then tap an empty cell`
                  : `Hint, ${hintsLeft} left, costs ${nextHintCost} points. Then tap an empty cell`
          }
          onClick={onHint}
        >
          {hinting ? (
            'Cancel'
          ) : (
            <>
              Hint · {hintsLeft}
              {hintsLeft > 0 ? (
                <span className="hint-cost">
                  {nextHintCost === 0 ? 'free' : `−${nextHintCost}`}
                </span>
              ) : null}
            </>
          )}
        </button>
      </div>
      <div
        className={`number-pad${pencilMode ? ' is-pencil' : ''}${hinting ? ' is-hinting' : ''}`}
        role="toolbar"
        aria-label="Choose a number"
        inert={hinting || undefined}
      >
        {DIGITS.map((digit) => {
          const finished = finishedDigits?.has(digit) ?? false
          const active = !finished && activeDigit === digit
          return (
            <button
              key={digit}
              type="button"
              className={[
                'number-tile',
                active ? 'is-active' : '',
                finished ? 'is-finished' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              aria-pressed={active}
              aria-label={finished ? `${digit}, all placed` : undefined}
              tabIndex={finished ? -1 : 0}
              disabled={finished}
              onClick={() => {
                if (!finished) onSelect(digit)
              }}
            >
              <span className="number-tile-label">{digit}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
