import { FileSpreadsheet, MapPin, Pencil, Plus, Search, Store, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { mensajeError, urlArchivo } from '../../api/axios'
import { Boton, Cargando, Confirmar, EncabezadoPagina, Entrada, Insignia, Selector, Vacio } from '../../components/ui'
import { useAvisos } from '../../context/Avisos'
import useCatalogo from '../../hooks/useCatalogo'

export default function Emprendimientos() {
  const avisar = useAvisos()
  const { datos: cantones } = useCatalogo('/cantones')
  const [filas, setFilas] = useState(null)
  const [filtro, setFiltro] = useState({ buscar: '', id_canton: '', estado: '' })
  const [eliminando, setEliminando] = useState(null)
  const [borrando, setBorrando] = useState(false)

  const cargar = useCallback(async (f) => {
    try {
      const params = Object.fromEntries(Object.entries(f).filter(([, v]) => v !== ''))
      const { data } = await api.get('/admin/emprendimientos', { params })
      setFilas(data)
    } catch (e) {
      avisar(mensajeError(e), 'error')
      setFilas([])
    }
  }, [avisar])

  // Búsqueda con pequeña espera para no consultar en cada tecla
  useEffect(() => {
    const t = setTimeout(() => cargar(filtro), 300)
    return () => clearTimeout(t)
  }, [filtro, cargar])

  const eliminar = async () => {
    setBorrando(true)
    try {
      await api.delete(`/admin/emprendimientos/${eliminando.id_emprendimiento}`)
      avisar('Emprendimiento eliminado.')
      setEliminando(null)
      cargar(filtro)
    } catch (e) {
      avisar(mensajeError(e), 'error')
    } finally {
      setBorrando(false)
    }
  }

  return (
    <>
      <EncabezadoPagina titulo="Emprendimientos"
        descripcion="Registro de emprendimientos manufactureros de la provincia Bolívar."
        acciones={<>
          <Link to="/admin/emprendimientos/importar"><Boton variante="secundario" icono={FileSpreadsheet}>Importar desde Excel</Boton></Link>
          <Link to="/admin/emprendimientos/nuevo"><Boton icono={Plus}>Nuevo emprendimiento</Boton></Link>
        </>} />

      <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 p-4">
          <div className="relative w-full max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
            <Entrada placeholder="Buscar por nombre…" value={filtro.buscar} className="pl-9"
              onChange={(e) => setFiltro({ ...filtro, buscar: e.target.value })} />
          </div>
          <Selector value={filtro.id_canton} className="w-auto" vacio="Todos los cantones"
            opciones={cantones.map((c) => ({ value: c.id_canton, label: c.nombre }))}
            onChange={(e) => setFiltro({ ...filtro, id_canton: e.target.value })} />
          <Selector value={filtro.estado} className="w-auto" vacio="Activos e inactivos"
            opciones={[{ value: '1', label: 'Solo activos' }, { value: '0', label: 'Solo inactivos' }]}
            onChange={(e) => setFiltro({ ...filtro, estado: e.target.value })} />
          {filas && <span className="ml-auto text-sm text-slate-500">{filas.length} {filas.length === 1 ? 'registro' : 'registros'}</span>}
        </div>

        {!filas ? <Cargando /> : filas.length === 0 ? (
          <Vacio icono={Store} titulo="No hay emprendimientos"
            texto="Registre el primero con el botón «Nuevo emprendimiento».">
            <Link to="/admin/emprendimientos/nuevo"><Boton icono={Plus}>Nuevo emprendimiento</Boton></Link>
          </Vacio>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Emprendimiento</th>
                  <th className="px-4 py-3">Ubicación</th>
                  <th className="px-4 py-3">Tipo de negocio</th>
                  <th className="px-4 py-3">Organización</th>
                  <th className="px-4 py-3">Propietario</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filas.map((e) => (
                  <tr key={e.id_emprendimiento} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {(() => {
                          const foto = e.imagenes?.find((i) => !i.id_producto) ?? e.imagenes?.[0]
                          return foto
                            ? <img src={urlArchivo(foto.ruta)} alt="" loading="lazy" className="size-11 shrink-0 rounded-lg object-cover ring-1 ring-slate-200" />
                            : <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-400"><Store className="size-5" strokeWidth={1.6} /></span>
                        })()}
                        <div className="min-w-0">
                          <Link to={`/admin/emprendimientos/${e.id_emprendimiento}`} className="font-medium text-slate-900 hover:text-ueb-700 hover:underline">
                            {e.nombre_emprendimiento}
                          </Link>
                          {e.productos?.length > 0 && (
                            <p className="max-w-xs truncate text-xs text-slate-500 first-letter:uppercase">{e.productos.map((p) => p.nombre).join(', ')}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p>{e.parroquia?.nombre}</p>
                      <p className="flex items-center gap-1 text-xs text-slate-500">
                        {e.parroquia?.canton?.nombre}
                        {e.ubicaciones?.length > 0
                          ? <span className="inline-flex items-center gap-0.5 text-emerald-700" title="Puntos en el mapa"><MapPin className="size-3" />{e.ubicaciones.length}</span>
                          : <span className="font-medium text-amber-700">· sin punto en el mapa</span>}
                      </p>
                    </td>
                    <td className="px-4 py-3" title={e.actividad?.nombre}>
                      {e.actividad ? <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-700">{e.actividad.codigo_ciiu}</span> : <span className="text-slate-400">—</span>}
                    </td>
                    <td className="px-4 py-3">{e.forma_organizacion ?? '—'}</td>
                    <td className="px-4 py-3">{e.propietario ? `${e.propietario.nombres} ${e.propietario.apellidos}` : '—'}</td>
                    <td className="px-4 py-3">
                      {e.estado ? <Insignia color="verde">Activo</Insignia> : <Insignia>Inactivo</Insignia>}
                    </td>
                    <td className="px-4 py-2 text-right whitespace-nowrap">
                      <Link to={`/admin/emprendimientos/${e.id_emprendimiento}`} title="Editar" aria-label={`Editar ${e.nombre_emprendimiento}`}
                        className="inline-grid size-9 place-items-center rounded-md text-slate-500 transition-colors hover:bg-ueb-50 hover:text-ueb-900"><Pencil className="size-4" /></Link>
                      <button onClick={() => setEliminando(e)} title="Eliminar" aria-label={`Eliminar ${e.nombre_emprendimiento}`}
                        className="inline-grid size-9 place-items-center rounded-md text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700"><Trash2 className="size-4" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Confirmar abierto={eliminando !== null} cargando={borrando} onCerrar={() => setEliminando(null)} onConfirmar={eliminar}
        mensaje={<>Se eliminará <strong>{eliminando?.nombre_emprendimiento}</strong> junto con sus ubicaciones, imágenes y anuncios. Esta acción no se puede deshacer.</>} />
    </>
  )
}
