import { useEffect, useState } from 'react'
import { Circle, CircleMarker, Popup, useMapEvents } from 'react-leaflet'
import { fetchNearbyPlaces } from '../api/places'
import { getCategory } from '../lib/categories'
import { formatDistance, plural } from '../lib/format'
import BaseMap from '../components/map/BaseMap'
import CategoryLegend from '../components/map/CategoryLegend'
import CategoryBadge from '../components/ui/CategoryBadge'
import PageHeader from '../components/ui/PageHeader'
import Thumb from '../components/ui/Thumb'
import { EmptyState, Skeleton } from '../components/ui/States'
import PlaceEditModal from './PlaceEditModal'
import './TestPage.css'

const DEFAULT_RADIUS_M = 500
const MIN_RADIUS_M = 100
const MAX_RADIUS_M = 3000
const DEBOUNCE_MS = 300

function ClickHandler({ onPick }) {
  useMapEvents({ click: e => onPick(e.latlng.wrap()) })
  return null
}

export default function TestPage() {
  const [point, setPoint] = useState(null)
  const [radius, setRadius] = useState(DEFAULT_RADIUS_M)
  const [refreshes, setRefreshes] = useState(0)
  const [result, setResult] = useState({ places: [] })
  const [editingId, setEditingId] = useState(null)
  const [hoveredId, setHoveredId] = useState(null)

  const query = point ? `${point.lat},${point.lng},${radius},${refreshes}` : null

  useEffect(() => {
    if (!query) return
    const [lat, lng, meters] = query.split(',')
    let active = true
    const timer = setTimeout(() => {
      fetchNearbyPlaces(lat, lng, meters).then(
        places => { if (active) setResult({ query, places }) },
        error => { if (active) setResult({ query, places: [], error }) },
      )
    }, DEBOUNCE_MS)
    // Una respuesta vieja no puede pisar a la del radio actual
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [query])

  const loading = query !== null && result.query !== query
  const { places, error } = result
  const refresh = () => setRefreshes(n => n + 1)

  return (
    <div className="tp-page">
      <PageHeader
        title="Pruebas"
        subtitle="Hacé clic en el mapa para buscar lugares cercanos al punto"
        actions={<CategoryLegend />}
      />

      <div className="tp-workspace">
        <BaseMap className="tp-map" zoom={14} scrollWheelZoom>
          <ClickHandler onPick={setPoint} />

          {point && (
            <>
              <Circle
                center={point}
                radius={radius}
                interactive={false}
                pathOptions={{ color: '#B34727', fillColor: '#B34727', fillOpacity: 0.08, weight: 1.5 }}
              />
              <CircleMarker
                center={point}
                radius={8}
                bubblingMouseEvents={false}
                pathOptions={{ color: '#fff', fillColor: '#3B1A11', fillOpacity: 1, weight: 3 }}
              >
                <Popup>
                  Punto de búsqueda<br />
                  {point.lat.toFixed(5)}, {point.lng.toFixed(5)}
                </Popup>
              </CircleMarker>
            </>
          )}

          {places.map(p => (
            <CircleMarker
              key={p.id}
              center={[p.lat, p.lng]}
              radius={p.id === hoveredId ? 12 : 7}
              // Si el clic llega al mapa, mueve el punto de búsqueda y cierra el popup
              bubblingMouseEvents={false}
              pathOptions={{ color: '#fff', fillColor: getCategory(p.category).color, fillOpacity: 0.95, weight: 2 }}
            >
              <Popup>
                <div className="tp-popup">
                  <strong>{p.name}</strong>
                  <span>{formatDistance(p.distance_meters)}</span>
                  <button type="button" className="ui-btn ui-btn--primary ui-btn--sm" onClick={() => setEditingId(p.id)}>
                    Editar
                  </button>
                </div>
              </Popup>
            </CircleMarker>
          ))}
        </BaseMap>

        <section className="ui-card tp-panel" aria-label="Resultados">
          <div className="tp-controls">
            <label htmlFor="tp-radius">
              Radio de búsqueda
              <strong>{formatDistance(radius)}</strong>
            </label>
            <input
              id="tp-radius"
              type="range"
              min={MIN_RADIUS_M}
              max={MAX_RADIUS_M}
              step="50"
              value={radius}
              onChange={e => setRadius(Number(e.target.value))}
            />
            {point && (
              <p className="tp-count" role="status">
                {loading ? 'Buscando…' : error ? 'Búsqueda fallida' : `${plural(places.length, 'lugar', 'lugares')} dentro del radio`}
              </p>
            )}
          </div>

          <div className="tp-results" aria-busy={loading}>
            {!point ? (
              <EmptyState icon="target" title="Elegí un punto">Hacé clic en cualquier parte del mapa.</EmptyState>
            ) : loading && places.length === 0 ? (
              <div className="tp-skeletons">
                <Skeleton height={52} />
                <Skeleton height={52} />
                <Skeleton height={52} />
              </div>
            ) : !loading && error ? (
              <EmptyState
                icon="alert"
                title="No se pudo buscar"
                action={<button type="button" className="ui-btn ui-btn--secondary" onClick={refresh}>Reintentar</button>}
              >
                {error.message}
              </EmptyState>
            ) : places.length === 0 ? (
              <EmptyState icon="pin" title="Nada en este radio">Ampliá el radio o elegí otro punto.</EmptyState>
            ) : (
              <ul className="tp-list">
                {places.map(p => (
                  <li key={p.id}>
                    <button
                      type="button"
                      className="tp-result"
                      onClick={() => setEditingId(p.id)}
                      onMouseEnter={() => setHoveredId(p.id)}
                      onMouseLeave={() => setHoveredId(null)}
                      onFocus={() => setHoveredId(p.id)}
                      onBlur={() => setHoveredId(null)}
                    >
                      <Thumb place={p} />
                      <span className="tp-result-text">
                        <span className="tp-result-name">{p.name}</span>
                        <span className="tp-result-meta">
                          <CategoryBadge category={p.category} />
                          {formatDistance(p.distance_meters)}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      {editingId != null && (
        <PlaceEditModal
          key={editingId}
          id={editingId}
          onClose={() => setEditingId(null)}
          onSaved={refresh}
          onDeleted={refresh}
        />
      )}
    </div>
  )
}
