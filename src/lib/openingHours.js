// Formato de opening_hours que entiende la app móvil (ver HORARIOS_LUGARES.md)

export const DAYS = [
  { key: 'lunes', label: 'Lunes' },
  { key: 'martes', label: 'Martes' },
  { key: 'miércoles', label: 'Miércoles' },
  { key: 'jueves', label: 'Jueves' },
  { key: 'viernes', label: 'Viernes' },
  { key: 'sábado', label: 'Sábado' },
  { key: 'domingo', label: 'Domingo' },
]

export const CLOSED = 'Cerrado'
export const ALL_DAY = '24 horas'

const pad = time => time.padStart(5, '0')
const RANGE = /^(\d{1,2}:\d{2})\s*[-–]\s*(\d{1,2}:\d{2})$/

/**
 * Un día del editor: { mode, open, close, raw }
 * mode: '' (sin dato), 'range', 'all', 'closed' o 'raw' (texto que la app no entiende)
 */
function parseDay(value) {
  const text = typeof value === 'string' ? value.trim() : ''
  const day = { mode: '', open: '', close: '', raw: '' }
  if (!text) return day
  if (text.toLowerCase() === CLOSED.toLowerCase()) return { ...day, mode: 'closed' }
  if (/^24\s*(horas|hs|h)$/i.test(text)) return { ...day, mode: 'all' }

  const match = text.match(RANGE)
  const valid = t => /^([01]\d|2[0-3]):[0-5]\d$/.test(t) || t === '24:00'
  if (match && valid(pad(match[1])) && valid(pad(match[2]))) {
    // La app acepta 24:00 como cierre; 00:00 significa lo mismo y entra en <input type="time">
    const close = pad(match[2]) === '24:00' ? '00:00' : pad(match[2])
    return { ...day, mode: 'range', open: pad(match[1]), close }
  }
  return { ...day, mode: 'raw', raw: text }
}

/** opening_hours del backend → días del editor */
export function toHoursRows(hours) {
  const source = hours && typeof hours === 'object' ? hours : {}
  return DAYS.map(({ key }) => parseDay(source[key]))
}

/** Días del editor → objeto para el backend, solo con los días cargados */
export function fromHoursRows(rows) {
  const result = {}
  rows.forEach((row, i) => {
    const key = DAYS[i].key
    if (row.mode === 'closed') result[key] = CLOSED
    else if (row.mode === 'all') result[key] = ALL_DAY
    else if (row.mode === 'range') result[key] = `${row.open} - ${row.close}`
    else if (row.mode === 'raw') result[key] = row.raw
  })
  return result
}

/** Errores por índice de día */
export function validateHoursRows(rows) {
  const errors = {}
  rows.forEach((row, i) => {
    if (row.mode !== 'range') return
    if (!row.open || !row.close) errors[i] = 'Completá apertura y cierre'
    else if (row.open === row.close) errors[i] = 'Si abre todo el día, elegí “24 horas”'
  })
  return errors
}

/** Resumen del estado del horario guardado */
export function hoursStatus(rows) {
  const loaded = rows.filter(r => r.mode).length
  const invalid = rows.filter(r => r.mode === 'raw').length
  return { loaded, invalid, empty: loaded === 0, complete: loaded === DAYS.length }
}

/** Estado del horario de un lugar, para filtrar la lista. Los errores pesan más que los días faltantes. */
export function hoursState(hours) {
  const { empty, invalid, complete } = hoursStatus(toHoursRows(hours))
  if (empty) return 'sin'
  if (invalid) return 'errores'
  return complete ? 'completo' : 'incompleto'
}

export const HOURS_FILTERS = [
  { key: 'sin', label: 'Sin horario' },
  { key: 'incompleto', label: 'Incompleto' },
  { key: 'errores', label: 'Con errores' },
  { key: 'completo', label: 'Completo' },
]
