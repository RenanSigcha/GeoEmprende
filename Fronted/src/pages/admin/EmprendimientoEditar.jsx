import { ArrowLeft, FileText, Image, MapPin, Megaphone } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import api, { mensajeError } from '../../api/axios'
import FormDatos from '../../components/admin/emprendimiento/FormDatos'
import PanelAnuncios from '../../components/admin/emprendimiento/PanelAnuncios'
import PanelImagenes from '../../components/admin/emprendimiento/PanelImagenes'
import PanelUbicaciones from '../../components/admin/emprendimiento/PanelUbicaciones'
import { Cargando, Insignia } from '../../components/ui'
import { useAvisos } from '../../context/Avisos'

const PESTANAS = [
  { id: 'datos', texto: 'Datos generales', icono: FileText },
  { id: 'ubicaciones', texto: 'Ubicaciones', icono: MapPin },
  { id: 'imagenes', texto: 'Imágenes', icono: Image },
  { id: 'anuncios', texto: 'Anuncios', icono: Megaphone },
]

export default function EmprendimientoEditar() {
  const { id } = useParams()
  const esNuevo = id === 'nuevo'
  const navigate = useNavigate()
  const avisar = useAvisos()
  const [params, setParams] = useSearchParams()
  const pestana = esNuevo ? 'datos' : params.get('tab') ?? 'datos'
  const [emp, setEmp] = useState(esNuevo ? {} : null)

  const cargar = useCallback(async () => {
    if (esNuevo) return
    try {
      const { data } = await api.get(`/admin/emprendimientos/${id}`)
      setEmp(data)
    } catch (e) {
      avisar(mensajeError(e), 'error')
      navigate('/admin/emprendimientos')
    }
  }, [id, esNuevo, avisar, navigate])

  useEffect(() => { cargar() }, [cargar])

  const alGuardar = (guardado) => {
    if (esNuevo) {
      avisar('Emprendimiento registrado. Ahora marque su ubicación en el mapa.')
      navigate(`/admin/emprendimientos/${guardado.id_emprendimiento}?tab=ubicaciones`, { replace: true })
    } else {
      avisar('Cambios guardados.')
      setEmp(guardado)
    }
  }

  if (!emp) return <Cargando />

  const contador = { ubicaciones: emp.ubicaciones?.length, imagenes: emp.imagenes?.length }

  return (
    <>
      <Link to="/admin/emprendimientos" className="mb-3 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-marca-700">
        <ArrowLeft className="size-4" /> Emprendimientos
      </Link>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <h1 className="font-serif text-3xl font-semibold tracking-tight text-slate-900">
          {esNuevo ? 'Nuevo emprendimiento' : emp.nombre_emprendimiento}
        </h1>
        {!esNuevo && (emp.estado ? <Insignia color="verde">Activo</Insignia> : <Insignia>Inactivo</Insignia>)}
        {!esNuevo && emp.usuario && <span className="text-xs text-slate-500">Registrado por {emp.usuario.name}</span>}
      </div>

      <div className="mb-6 flex gap-1 overflow-x-auto border-b border-slate-200">
        {PESTANAS.map((p) => {
          const deshabilitada = esNuevo && p.id !== 'datos'
          return (
            <button key={p.id} disabled={deshabilitada}
              title={deshabilitada ? 'Guarde primero los datos generales' : undefined}
              onClick={() => setParams(p.id === 'datos' ? {} : { tab: p.id }, { replace: true })}
              className={`-mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm whitespace-nowrap transition
                ${pestana === p.id ? 'border-marca-600 font-medium text-marca-700' : 'border-transparent text-slate-500 hover:text-slate-800'}
                disabled:cursor-not-allowed disabled:opacity-40`}>
              <p.icono className="size-4" /> {p.texto}
              {contador[p.id] > 0 && <span className="rounded-full bg-slate-100 px-1.5 text-xs text-slate-600">{contador[p.id]}</span>}
            </button>
          )
        })}
      </div>

      {pestana === 'datos' && <FormDatos emprendimiento={emp} onGuardado={alGuardar} />}
      {pestana === 'ubicaciones' && <PanelUbicaciones emprendimiento={emp} onCambio={cargar} />}
      {pestana === 'imagenes' && <PanelImagenes emprendimiento={emp} onCambio={cargar} />}
      {pestana === 'anuncios' && <PanelAnuncios emprendimiento={emp} />}
    </>
  )
}
