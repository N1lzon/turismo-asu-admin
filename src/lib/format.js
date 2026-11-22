const numberFormat = new Intl.NumberFormat('es-PY')

export function formatNumber(value) {
  return value == null || !Number.isFinite(Number(value)) ? '—' : numberFormat.format(value)
}

export function plural(count, one, many) {
  return `${formatNumber(count)} ${count === 1 ? one : many}`
}

// Para que "cafe" encuentre "Café"
export function normalize(text) {
  return String(text ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
}

export function formatDistance(meters) {
  return meters < 1000
    ? `${Math.round(meters)} m`
    : `${(meters / 1000).toLocaleString('es-PY', { maximumFractionDigits: 2 })} km`
}

export function hasCoords(place) {
  return (
    place?.lat != null && place?.lng != null &&
    Number.isFinite(Number(place.lat)) && Number.isFinite(Number(place.lng))
  )
}
