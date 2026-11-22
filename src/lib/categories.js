// Los colores replican category.js de la app pública. Leaflet necesita el hex, no la variable CSS.
export const CATEGORIES = [
  { key: 'gastronomia', label: 'Gastronomía', icon: 'food', color: '#E8611A' },
  { key: 'hoteles', label: 'Hoteles', icon: 'bed', color: '#3D7BD9' },
  { key: 'lugares', label: 'Lugares', icon: 'landmark', color: '#2E9E6A' },
]

export function getCategory(key) {
  return (
    CATEGORIES.find(c => c.key === key) ??
    { key, label: key || 'Sin categoría', icon: 'pin', color: '#7A6A63' }
  )
}
