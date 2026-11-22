import { useEffect } from 'react'
import { useMap } from 'react-leaflet'

export default function FitBounds({ points, padding = 32 }) {
  const map = useMap()
  // Comparar por valor evita reencuadrar en cada render
  const key = JSON.stringify(points)

  useEffect(() => {
    const bounds = JSON.parse(key)
    if (bounds.length) map.fitBounds(bounds, { padding: [padding, padding], maxZoom: 16, animate: false })
  }, [map, key, padding])

  return null
}
