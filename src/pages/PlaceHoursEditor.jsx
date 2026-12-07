import { useId, useRef } from 'react'
import { DAYS, hoursStatus } from '../lib/openingHours'
import Icon from '../components/ui/Icon'

const MODES = [
  { key: '', label: 'Sin dato' },
  { key: 'range', label: 'Abierto' },
  { key: 'all', label: '24 horas' },
  { key: 'closed', label: 'Cerrado' },
]

/** Una fila por día. `rows` y `onChange` usan el formato de lib/openingHours. */
export default function PlaceHoursEditor({ rows, onChange, error }) {
  const id = useId()
  const dayErrors = error?.days ?? {}
  const status = hoursStatus(rows)
  const alwaysOpen = rows.every(row => row.mode === 'all')
  // Lo que había antes de prender el switch, para devolverlo si se apaga
  const before = useRef(null)

  function update(i, values) {
    onChange(rows.map((row, j) => (j === i ? { ...row, ...values } : row)))
  }

  function changeMode(i, mode) {
    const row = rows[i]
    // Al pasar a "Abierto" sin horas previas, se parte de un horario común
    if (mode === 'range' && !row.open && !row.close) update(i, { mode, open: '09:00', close: '18:00' })
    else update(i, { mode })
  }

  function copyToAll() {
    const { mode, open, close, raw } = rows[0]
    onChange(rows.map(() => ({ mode, open, close, raw })))
  }

  function toggleAlwaysOpen(on) {
    if (on) {
      before.current = rows
      onChange(rows.map(row => ({ ...row, mode: 'all' })))
    } else {
      onChange(before.current ?? rows.map(row => ({ ...row, mode: '' })))
      before.current = null
    }
  }

  return (
    <div className="hours">
      <label className="hours-switch">
        <input
          type="checkbox"
          role="switch"
          checked={alwaysOpen}
          onChange={e => toggleAlwaysOpen(e.target.checked)}
        />
        <span className="hours-switch-track" aria-hidden="true" />
        <span>
          <span className="hours-switch-label">Abierto las 24 horas, todos los días</span>
          <span className="ui-hint">Para plazas, parques y otros lugares sin horario de cierre.</span>
        </span>
      </label>

      {status.invalid > 0 && (
        <p className="ui-notice ui-notice--warn" role="status">
          <Icon name="alert" />
          <span>
            {status.invalid === 1 ? 'Un día tiene' : `${status.invalid} días tienen`} un horario que la app no
            entiende: lo muestra como texto y no puede saber si el lugar está abierto. Reemplazalo con
            “Abierto”, “24 horas” o “Cerrado”.
          </span>
        </p>
      )}
      {error?.message && (
        <p className="ui-notice ui-notice--error" role="alert">
          <Icon name="alert" />
          {error.message}
        </p>
      )}

      {!alwaysOpen && (
        <>
          <ul className="hours-list">
            {rows.map((row, i) => {
              const day = DAYS[i]
              const rowId = `${id}-${i}`
              const dayError = dayErrors[i]
              return (
                <li key={day.key} className="hours-row">
                  <label className="hours-day" htmlFor={`${rowId}-mode`}>{day.label}</label>
                  <select
                    id={`${rowId}-mode`}
                    className="ui-input hours-mode"
                    value={row.mode}
                    onChange={e => changeMode(i, e.target.value)}
                  >
                    {MODES.map(m => <option key={m.key} value={m.key}>{m.label}</option>)}
                    {row.raw && <option value="raw">Texto original</option>}
                  </select>

                  <div className="hours-detail">
                    {row.mode === 'range' && (
                      <>
                        <input
                          type="time"
                          className="ui-input"
                          aria-label={`${day.label}: apertura`}
                          aria-invalid={dayError && !row.open ? true : undefined}
                          value={row.open}
                          onChange={e => update(i, { open: e.target.value })}
                        />
                        <span className="hours-sep" aria-hidden="true">a</span>
                        <input
                          type="time"
                          className="ui-input"
                          aria-label={`${day.label}: cierre`}
                          aria-invalid={dayError && (!row.close || row.open === row.close) ? true : undefined}
                          aria-describedby={dayError ? `${rowId}-error` : undefined}
                          value={row.close}
                          onChange={e => update(i, { close: e.target.value })}
                        />
                        {row.open && row.close && row.close < row.open && (
                          <span className="hours-note">cierra al día siguiente</span>
                        )}
                      </>
                    )}
                    {row.mode === 'raw' && <span className="hours-raw" title={row.raw}>{row.raw}</span>}
                  </div>

                  {dayError && <p id={`${rowId}-error`} className="ui-field-error hours-error">{dayError}</p>}
                </li>
              )
            })}
          </ul>

          <div className="hours-foot">
            <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm" onClick={copyToAll}>
              Usar el horario del lunes en toda la semana
            </button>
            {!status.empty && !status.complete && (
              <span className="ui-hint">Los días “Sin dato” la app los muestra sin horario.</span>
            )}
          </div>
        </>
      )}
    </div>
  )
}
