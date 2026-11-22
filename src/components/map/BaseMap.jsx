import { useEffect } from 'react'
import { MapContainer, TileLayer, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'

const ASU_CENTER = [-25.2867, -57.6473]

// Leaflet no se entera cuando la grilla cambia el tamaño del contenedor
function AutoResize() {
  const map = useMap()
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize({ pan: false }))
    observer.observe(map.getContainer())
    return () => observer.disconnect()
  }, [map])
  return null
}

export default function BaseMap({ className = '', center = ASU_CENTER, zoom = 13, children, ...options }) {
  return (
    <div className={`ui-map ${className}`}>
      <MapContainer center={center} zoom={zoom} scrollWheelZoom={false} {...options}>
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          maxZoom={19}
        />
        <AutoResize />
        {children}
      </MapContainer>
    </div>
  )
}
