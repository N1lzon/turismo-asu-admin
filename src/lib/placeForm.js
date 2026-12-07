import { fromHoursRows, toHoursRows, validateHoursRows } from './openingHours'

export const PLACE_LABELS = {
  name: 'Nombre',
  category: 'Categoría',
  address: 'Dirección',
  phone: 'Teléfono',
  website: 'Sitio web',
  lat: 'Latitud',
  lng: 'Longitud',
  rating: 'Calificación',
  total_ratings: 'Cantidad de valoraciones',
  opening_hours: 'Horario',
}

const TEXT = ['name', 'category', 'address', 'phone', 'website']
const NUMBERS = ['lat', 'lng', 'rating', 'total_ratings']

// El horario va como texto JSON de los días del editor: así se compara igual que los demás campos
export const readHours = value => JSON.parse(value)
export const writeHours = rows => JSON.stringify(rows)

export function toPlaceForm(place) {
  return Object.fromEntries(
    Object.keys(PLACE_LABELS).map(key => {
      if (key === 'opening_hours') return [key, writeHours(toHoursRows(place.opening_hours))]
      return [key, place[key] == null ? '' : String(place[key])]
    }),
  )
}

// Solo se valida lo que cambió, para no trabar la edición de datos importados
export function validatePlace(form, changed) {
  const errors = {}
  const has = key => changed.includes(key)

  if (!form.name.trim()) errors.name = 'El nombre es obligatorio'

  if (has('website') && form.website.trim() && !/^(https?:\/\/)?[^\s/:]+\.[^\s]+$/i.test(form.website.trim())) {
    errors.website = 'Ingresá una dirección válida, por ejemplo https://ejemplo.com'
  }

  if (has('lat') || has('lng')) {
    for (const [key, max] of [['lat', 90], ['lng', 180]]) {
      if (form[key] === '') errors[key] = 'La ubicación no puede quedar vacía'
      else if (!(Math.abs(Number(form[key])) <= max)) errors[key] = `Tiene que estar entre -${max} y ${max}`
    }
  }

  // El backend descarta los null, así que estos dos no se pueden vaciar
  if (has('rating')) {
    const value = Number(form.rating)
    if (form.rating === '') errors.rating = 'El servidor no permite dejar este dato vacío'
    else if (!(value >= 0 && value <= 5)) errors.rating = 'Tiene que estar entre 0 y 5'
    else if (!/^\d(\.\d)?$/.test(form.rating)) errors.rating = 'Usá un solo decimal, por ejemplo 4.5'
  }
  if (has('total_ratings')) {
    if (form.total_ratings === '') errors.total_ratings = 'El servidor no permite dejar este dato vacío'
    else if (!/^\d+$/.test(form.total_ratings)) errors.total_ratings = 'Tiene que ser un entero positivo'
  }

  if (has('opening_hours')) {
    const rows = readHours(form.opening_hours)
    const days = validateHoursRows(rows)
    if (Object.keys(days).length) {
      errors.opening_hours = { days }
    } else if (rows.every(row => !row.mode)) {
      // Un null se descarta y {} la app lo toma como horario cargado sin datos
      errors.opening_hours = { message: 'El servidor no permite borrar el horario. Marcá los días como “Cerrado” o descartá el cambio.' }
    }
  }

  return errors
}

export function toPlacePatch(form, changed) {
  const body = {}
  for (const key of changed) {
    // '' y no null: es la única forma de vaciar un texto en este backend
    if (key === 'opening_hours') body[key] = fromHoursRows(readHours(form[key]))
    else if (TEXT.includes(key)) body[key] = form[key].trim()
    else body[key] = Number(form[key])
  }
  // El backend ignora una coordenada suelta
  if (changed.includes('lat') || changed.includes('lng')) {
    body.lat = Number(form.lat)
    body.lng = Number(form.lng)
  }
  return body
}

export function samePlaceValue(key, sent, saved) {
  // Las filas guardan datos del editor (como el texto original) que no se envían
  if (key === 'opening_hours') {
    return JSON.stringify(fromHoursRows(readHours(sent))) === JSON.stringify(fromHoursRows(readHours(saved)))
  }
  return NUMBERS.includes(key) && sent !== '' && saved !== '' && Math.abs(Number(sent) - Number(saved)) < 1e-6
}
