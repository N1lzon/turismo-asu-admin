import { Marker, Polyline, Tooltip } from 'react-leaflet'
import { hasCoords } from '../../lib/format'
import BaseMap from './BaseMap'
import FitBounds from './FitBounds'
import { pinIcon } from './pinIcon'

const STATIC_MAP = {
  zoomControl: false,
  dragging: false,
  doubleClickZoom: false,
  touchZoom: false,
  boxZoom: false,
  keyboard: false,
}

export default function RouteMap({ stops, preview = false, className }) {
  // El número es la posición en la ruta, aunque alguna parada no tenga coordenadas
  const located = stops.map((place, i) => ({ place, number: i + 1 })).filter(s => hasCoords(s.place))
  const points = located.map(s => [s.place.lat, s.place.lng])

  return (
    <BaseMap className={className} {...(preview && STATIC_MAP)}>
      <FitBounds points={points} padding={preview ? 34 : 56} />
      {points.length > 1 && (
        <Polyline
          positions={points}
          interactive={false}
          pathOptions={{ color: '#B34727', weight: 3, dashArray: '6 7' }}
        />
      )}
      {located.map(({ place, number }) => (
        <Marker
          // react-leaflet no actualiza `interactive` ni `title`: se recrea si cambia el lugar
          key={`${number}-${place.id}`}
          position={[place.lat, place.lng]}
          icon={pinIcon(number)}
          interactive={!preview}
          keyboard={!preview}
        >
          {!preview && <Tooltip direction="top" offset={[0, -32]}>{place.name}</Tooltip>}
        </Marker>
      ))}
    </BaseMap>
  )
}
