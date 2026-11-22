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
}

const TEXT = ['name', 'category', 'address', 'phone', 'website']
const NUMBERS = ['lat', 'lng', 'rating', 'total_ratings']

export function toPlaceForm(place) {
  return Object.fromEntries(
    Object.keys(PLACE_LABELS).map(key => [key, place[key] == null ? '' : String(place[key])]),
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

  return errors
}

export function toPlacePatch(form, changed) {
  const body = {}
  for (const key of changed) {
    // '' y no null: es la única forma de vaciar un texto en este backend
    if (TEXT.includes(key)) body[key] = form[key].trim()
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
  return NUMBERS.includes(key) && sent !== '' && saved !== '' && Math.abs(Number(sent) - Number(saved)) < 1e-6
}
