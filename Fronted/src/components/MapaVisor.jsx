import { useEffect, useMemo } from 'react'
import { MapContainer, Marker, Popup, useMap } from 'react-leaflet'
import { Link } from 'react-router-dom'
import CapasBase, { CENTRO_BOLIVAR } from './mapa/CapasBase'

function AjustarVista({ puntos }) {
  const map = useMap()
  useEffect(() => {
    if (puntos.length === 1) map.setView(puntos[0], 15)
    else if (puntos.length > 1) map.fitBounds(puntos, { padding: [40, 40], maxZoom: 15 })
  }, [puntos, map])
  return null
}

/**
 * Mapa con todas las ubicaciones de una lista de emprendimientos.
 * @param {Array}   emprendimientos  Deben traer `ubicaciones`
 * @param {boolean} enlaceAdmin      Si el popup enlaza a la edición en el panel
 */
export default function MapaVisor({ emprendimientos = [], enlaceAdmin = false, className = 'h-96' }) {
  const ubicaciones = useMemo(() => emprendimientos.flatMap((e) =>
    (e.ubicaciones ?? []).map((u) => ({ ...u, emp: e }))), [emprendimientos])
  const puntos = useMemo(() => ubicaciones.map((u) => [Number(u.latitud), Number(u.longitud)]), [ubicaciones])

  return (
    <MapContainer center={CENTRO_BOLIVAR} zoom={9} className={`w-full rounded-lg ${className}`}>
      <CapasBase />
      {ubicaciones.map((u) => (
        <Marker key={u.id_ubicacion} position={[Number(u.latitud), Number(u.longitud)]}>
          <Popup>
            <p className="font-semibold">{u.emp.nombre_emprendimiento}</p>
            <p className="text-xs text-slate-600">
              {u.emp.parroquia?.nombre}{u.emp.actividad && ` · ${u.emp.actividad.codigo_ciiu}`}
            </p>
            {u.direccion && <p className="text-xs">{u.direccion}</p>}
            {enlaceAdmin && (
              <Link to={`/admin/emprendimientos/${u.emp.id_emprendimiento}`} className="mt-1 inline-block text-xs font-medium">
                Editar →
              </Link>
            )}
          </Popup>
        </Marker>
      ))}
      <AjustarVista puntos={puntos} />
    </MapContainer>
  )
}
