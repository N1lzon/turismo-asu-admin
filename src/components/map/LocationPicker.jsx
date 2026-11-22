import { useEffect } from 'react'
import { Marker, useMap, useMapEvents } from 'react-leaflet'
import BaseMap from './BaseMap'
import { pinIcon } from './pinIcon'

function ClickHandler({ onPick }) {
  useMapEvents({ click: e => onPick(e.latlng.wrap()) })
  return null
}

function KeepInView({ lat, lng }) {
  const map = useMap()
  useEffect(() => {
    if (!map.getBounds().contains([lat, lng])) map.panTo([lat, lng])
  }, [map, lat, lng])
  return null
}

export default function LocationPicker({ lat, lng, disabled, onChange }) {
  const valid =
    lat !== '' && lng !== '' &&
    Math.abs(Number(lat)) <= 90 && Math.abs(Number(lng)) <= 180
  const position = valid ? [Number(lat), Number(lng)] : undefined

  function pick(point) {
    if (!disabled) onChange({ lat: String(+point.lat.toFixed(6)), lng: String(+point.lng.toFixed(6)) })
  }

  return (
    <BaseMap className="place-map" center={position} zoom={valid ? 16 : 13}>
      <ClickHandler onPick={pick} />
      {valid && (
        <>
          <Marker
            position={position}
            icon={pinIcon()}
            draggable={!disabled}
            title="Arrastrá para mover el lugar"
            eventHandlers={{ dragend: e => pick(e.target.getLatLng()) }}
          />
          <KeepInView lat={position[0]} lng={position[1]} />
        </>
      )}
    </BaseMap>
  )
}
