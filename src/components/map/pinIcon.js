import { divIcon } from 'leaflet'

const cache = new Map()

// El ícono por defecto de Leaflet pierde sus imágenes al empaquetar; este es puro CSS
export function pinIcon(label = '') {
  if (!cache.has(label)) {
    cache.set(label, divIcon({
      className: '',
      html: `<div class="ui-pin"><span>${label}</span></div>`,
      iconSize: [30, 30],
      iconAnchor: [15, 36],
    }))
  }
  return cache.get(label)
}
