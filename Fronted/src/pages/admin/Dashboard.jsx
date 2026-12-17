import { AlertCircle, Plus } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { mensajeError } from '../../api/axios'
import MapaVisor from '../../components/MapaVisor'
import { Boton, Cargando, EncabezadoPagina, Tarjeta } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { useAvisos } from '../../context/Avisos'

/** Una cifra de la franja de resumen: número y lo que significa, en la misma línea de lectura. */
function Indicador({ titulo, valor, detalle, aviso, a }) {
  return (
    <Link to={a}
      className="group flex flex-col bg-white px-5 py-4 outline-none transition-colors hover:bg-slate-50 focus-visible:bg-slate-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ueb-700">
      <span className="text-sm text-slate-600 group-hover:text-ueb-900 group-hover:underline">{titulo}</span>
      <span className="mt-1 text-3xl font-semibold text-slate-900 tabular-nums">{valor}</span>
      {detalle && <span className={`mt-0.5 text-sm ${aviso ? 'font-medium text-maiz-700' : 'text-slate-500'}`}>{detalle}</span>}
    </Link>
  )
}
const saludo = () => { const h = new Date().getHours(); return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches' }
const hoy = () => new Date().toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

export default function Dashboard() {
  const { user } = useAuth()
  const avisar = useAvisos()
  const [datos, setDatos] = useState(null)

  useEffect(() => {
    Promise.all([
      api.get('/admin/emprendimientos'), api.get('/admin/propietarios'), api.get('/admin/productos'),
    ]).then(([e, p, pr]) => setDatos({ emprendimientos: e.data, propietarios: p.data, productos: pr.data }))
      .catch((e) => { avisar(mensajeError(e), 'error'); setDatos({ emprendimientos: [], propietarios: [], productos: [] }) })
  }, [avisar])

  const resumen = useMemo(() => {
    if (!datos) return null
    const emp = datos.emprendimientos
    const porParroquia = {}
    emp.forEach((e) => {
      const n = e.parroquia?.nombre ?? '—'
      porParroquia[n] = (porParroquia[n] ?? 0) + 1
    })
    const faltantes = (e) => [
      !e.ubicaciones?.length && 'ubicación',
      !e.id_actividad && 'tipo de negocio (CIIU)',
      !e.id_propietario && 'propietario',
      !e.productos?.length && 'productos',
    ].filter(Boolean)
    return {
      activos: emp.filter((e) => e.estado).length,
      ubicaciones: emp.reduce((s, e) => s + (e.ubicaciones?.length ?? 0), 0),
      sinUbicacion: emp.filter((e) => !e.ubicaciones?.length).length,
      porParroquia: Object.entries(porParroquia).sort((a, b) => b[1] - a[1]),
      incompletos: emp.map((e) => ({ e, falta: faltantes(e) })).filter((x) => x.falta.length),
    }
  }, [datos])

  if (!datos) return <Cargando />
  const maxParroquia = resumen.porParroquia[0]?.[1] ?? 1

  return (
    <>
      <EncabezadoPagina titulo={`${saludo()}, ${user?.name?.split(' ')[0] ?? ''}`}
        descripcion={<span className="first-letter:uppercase inline-block">{hoy()} · resumen del registro de emprendimientos</span>}
        acciones={<Link to="/admin/emprendimientos/nuevo"><Boton icono={Plus}>Nuevo emprendimiento</Boton></Link>} />

      <div className="mb-6 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200 xl:grid-cols-4">
        <Indicador a="/admin/emprendimientos" titulo="Emprendimientos" valor={datos.emprendimientos.length}
          detalle={`${resumen.activos} activos`} />
        <Indicador a="/admin/emprendimientos" titulo="Puntos en el mapa" valor={resumen.ubicaciones}
          aviso={resumen.sinUbicacion > 0}
          detalle={resumen.sinUbicacion ? `${resumen.sinUbicacion} sin ubicar todavía` : 'Todos están ubicados'} />
        <Indicador a="/admin/propietarios" titulo="Propietarios" valor={datos.propietarios.length} detalle="Registrados" />
        <Indicador a="/admin/productos" titulo="Productos en catálogo" valor={datos.productos.length} detalle="En todas las parroquias" />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Tarjeta titulo="Mapa de emprendimientos" className="xl:col-span-2">
          <MapaVisor emprendimientos={datos.emprendimientos} enlaceAdmin className="h-[460px]" />
        </Tarjeta>

        <div className="space-y-6">
          <Tarjeta titulo="Por parroquia">
            {resumen.porParroquia.length === 0 ? <p className="text-sm text-slate-500">Sin datos todavía.</p> : (
              <ul className="space-y-3.5">
                {resumen.porParroquia.map(([nombre, n]) => (
                  <li key={nombre} className="text-sm">
                    <div className="mb-1 flex justify-between"><span className="text-slate-700">{nombre}</span><span className="font-semibold text-slate-900 tabular-nums">{n}</span></div>
                    <div className="h-2 rounded-full bg-arcilla-50">
                      <div className="barra-crecer h-2 rounded-full bg-arcilla-600" style={{ width: `${(n / maxParroquia) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Tarjeta>

          <Tarjeta titulo={`Datos por completar (${resumen.incompletos.length})`}>
            {resumen.incompletos.length === 0 ? (
              <p className="text-sm text-slate-500">{datos.emprendimientos.length ? 'Todos los emprendimientos tienen sus datos completos.' : 'Sin emprendimientos registrados.'}</p>
            ) : (
              <ul className="max-h-72 space-y-2 overflow-y-auto">
                {resumen.incompletos.map(({ e, falta }) => (
                  <li key={e.id_emprendimiento}>
                    <Link to={`/admin/emprendimientos/${e.id_emprendimiento}`}
                      className="group -mx-2 flex items-start gap-2.5 rounded-lg p-2 text-sm transition-colors hover:bg-slate-50">
                      <AlertCircle className="mt-0.5 size-4 shrink-0 text-maiz-600" />
                      <span className="min-w-0">
                        <span className="font-medium text-slate-900 group-hover:text-ueb-700">{e.nombre_emprendimiento}</span>
                        <span className="mt-1 flex flex-wrap gap-1">
                          {falta.map((x) => <span key={x} className="rounded bg-maiz-50 px-1.5 py-0.5 text-xs text-maiz-700 ring-1 ring-maiz-600/25">{x}</span>)}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Tarjeta>
        </div>
      </div>
    </>
  )
}
