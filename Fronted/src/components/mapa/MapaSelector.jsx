// Mapa para marcar una ubicación con un clic (o arrastrando el marcador rojo).
import { useEffect, useMemo } from 'react'
import { MapContainer, Marker, Tooltip, useMap, useMapEvents } from 'react-leaflet'
import CapasBase, { CENTRO_BOLIVAR, iconoResaltado } from './CapasBase'

function AlHacerClic({ onElegir }) {
  useMapEvents({ click: (e) => onElegir(e.latlng.lat, e.latlng.lng) })
  return null
}

function Centrar({ punto, existentes }) {
  const map = useMap()
  // Al abrir: encuadrar las ubicaciones existentes o el punto elegido
  useEffect(() => {
    const todos = [...existentes, ...(punto ? [punto] : [])]
    if (todos.length === 1) map.setView(todos[0], 16)
    else if (todos.length > 1) map.fitBounds(todos, { padding: [40, 40], maxZoom: 16 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [existentes.length])
  return null
}

/**
 * @param {[number, number] | null} punto     Punto seleccionado
 * @param {Array} existentes                  [{ id, lat, lng, texto }] otras ubicaciones (azules)
 * @param {Function} onElegir                 (lat, lng) => void
 */
export default function MapaSelector({ punto, existentes = [], onElegir, className = 'h-80' }) {
  const posiciones = useMemo(() => existentes.map((e) => [e.lat, e.lng]), [existentes])

  return (
    <MapContainer center={CENTRO_BOLIVAR} zoom={9} className={`w-full cursor-crosshair rounded-lg ${className}`}>
      <CapasBase />
      <AlHacerClic onElegir={onElegir} />
      <Centrar punto={punto} existentes={posiciones} />
      {existentes.map((e) => (
        <Marker key={e.id} position={[e.lat, e.lng]}>
          {e.texto && <Tooltip>{e.texto}</Tooltip>}
        </Marker>
      ))}
      {punto && (
        <Marker position={punto} icon={iconoResaltado} draggable
          eventHandlers={{ dragend: (ev) => { const p = ev.target.getLatLng(); onElegir(p.lat, p.lng) } }} />
      )}
    </MapContainer>
  )
}
