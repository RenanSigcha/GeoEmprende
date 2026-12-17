import { Crosshair, MapPin, Pencil, Plus, Save, Trash2, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import api, { erroresValidacion, mensajeError } from '../../../api/axios'
import { useAvisos } from '../../../context/Avisos'
import MapaSelector from '../../mapa/MapaSelector'
import { Boton, Campo, Confirmar, Entrada, Tarjeta, Vacio } from '../../ui'
import { limpiarVacios } from '../CamposFormulario'

const VACIO = { latitud: '', longitud: '', direccion: '', referencia: '' }
const redondear = (n) => Math.round(n * 1e7) / 1e7   // 7 decimales, como en la base de datos

export default function PanelUbicaciones({ emprendimiento, onCambio }) {
  const avisar = useAvisos()
  const base = `/admin/emprendimientos/${emprendimiento.id_emprendimiento}/ubicaciones`
  const ubicaciones = useMemo(() => emprendimiento.ubicaciones ?? [], [emprendimiento.ubicaciones])

  const [form, setForm] = useState(ubicaciones.length ? null : { ...VACIO })   // null = no se está editando
  const [errores, setErrores] = useState({})
  const [guardando, setGuardando] = useState(false)
  const [eliminando, setEliminando] = useState(null)
  const [borrando, setBorrando] = useState(false)

  const lat = parseFloat(form?.latitud), lng = parseFloat(form?.longitud)
  const punto = form && Number.isFinite(lat) && Number.isFinite(lng) ? [lat, lng] : null

  const existentes = useMemo(() => ubicaciones
    .filter((u) => u.id_ubicacion !== form?.id_ubicacion)
    .map((u) => ({ id: u.id_ubicacion, lat: Number(u.latitud), lng: Number(u.longitud), texto: u.direccion || u.referencia })),
  [ubicaciones, form?.id_ubicacion])

  const elegir = (la, lo) => {
    if (!form) setForm({ ...VACIO, latitud: redondear(la), longitud: redondear(lo) })
    else setForm({ ...form, latitud: redondear(la), longitud: redondear(lo) })
  }

  const miUbicacion = () => {
    if (!navigator.geolocation) return avisar('El navegador no permite obtener la ubicación.', 'error')
    navigator.geolocation.getCurrentPosition(
      (p) => elegir(p.coords.latitude, p.coords.longitude),
      () => avisar('No se pudo obtener la ubicación del dispositivo.', 'error'),
      { enableHighAccuracy: true },
    )
  }

  const guardar = async (e) => {
    e.preventDefault()
    setGuardando(true)
    setErrores({})
    try {
      const datos = limpiarVacios({ latitud: form.latitud, longitud: form.longitud, direccion: form.direccion, referencia: form.referencia })
      if (form.id_ubicacion) await api.put(`${base}/${form.id_ubicacion}`, datos)
      else await api.post(base, datos)
      avisar(form.id_ubicacion ? 'Ubicación actualizada.' : 'Ubicación agregada.')
      setForm(null)
      onCambio()
    } catch (e) {
      setErrores(erroresValidacion(e))
      avisar(mensajeError(e), 'error')
    } finally {
      setGuardando(false)
    }
  }

  const eliminar = async () => {
    setBorrando(true)
    try {
      await api.delete(`${base}/${eliminando.id_ubicacion}`)
      avisar('Ubicación eliminada.')
      setEliminando(null)
      onCambio()
    } catch (e) {
      avisar(mensajeError(e), 'error')
    } finally {
      setBorrando(false)
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
      <div className="xl:col-span-3">
        <Tarjeta titulo="Mapa" acciones={<Boton variante="secundario" icono={Crosshair} onClick={miUbicacion}>Mi ubicación</Boton>}>
          <p className="mb-3 text-sm text-slate-500">
            Haga <strong>clic en el mapa</strong> para marcar el punto (marcador rojo); puede arrastrarlo para ajustarlo.
            Use la capa «Satélite + nombres» para ubicarse mejor.
          </p>
          <MapaSelector punto={punto} existentes={existentes} onElegir={elegir} className="h-[480px]" />
        </Tarjeta>
      </div>

      <div className="space-y-6 xl:col-span-2">
        {form && (
          <Tarjeta titulo={form.id_ubicacion ? 'Editar ubicación' : 'Nueva ubicación'}
            acciones={ubicaciones.length > 0 && <button onClick={() => setForm(null)} className="rounded p-1 text-slate-400 hover:bg-slate-100"><X className="size-4" /></button>}>
            <form onSubmit={guardar} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <Campo etiqueta="Latitud" requerido error={errores.latitud}>
                  <Entrada type="number" step="any" value={form.latitud} error={errores.latitud} placeholder="-1.4043"
                    onChange={(e) => setForm({ ...form, latitud: e.target.value })} />
                </Campo>
                <Campo etiqueta="Longitud" requerido error={errores.longitud}>
                  <Entrada type="number" step="any" value={form.longitud} error={errores.longitud} placeholder="-79.0188"
                    onChange={(e) => setForm({ ...form, longitud: e.target.value })} />
                </Campo>
              </div>
              <p className="-mt-2 text-xs text-slate-500">También puede escribir las coordenadas del GPS (grados decimales).</p>
              <Campo etiqueta="Dirección" error={errores.direccion}>
                <Entrada value={form.direccion ?? ''} maxLength={255} onChange={(e) => setForm({ ...form, direccion: e.target.value })} />
              </Campo>
              <Campo etiqueta="Referencia" error={errores.referencia}>
                <Entrada value={form.referencia ?? ''} maxLength={255} placeholder="Junto a la iglesia, frente al parque…"
                  onChange={(e) => setForm({ ...form, referencia: e.target.value })} />
              </Campo>
              <Boton type="submit" icono={Save} cargando={guardando} disabled={!punto} className="w-full">
                {form.id_ubicacion ? 'Guardar cambios' : 'Agregar ubicación'}
              </Boton>
            </form>
          </Tarjeta>
        )}

        <Tarjeta titulo={`Ubicaciones registradas (${ubicaciones.length})`}
          acciones={!form && <Boton variante="secundario" icono={Plus} onClick={() => setForm({ ...VACIO })}>Agregar</Boton>}>
          {ubicaciones.length === 0 ? (
            <Vacio icono={MapPin} titulo="Sin ubicaciones" texto="Marque en el mapa dónde se encuentra el emprendimiento." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {ubicaciones.map((u, i) => (
                <li key={u.id_ubicacion} className={`flex items-start gap-3 py-3 ${form?.id_ubicacion === u.id_ubicacion ? 'opacity-50' : ''}`}>
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-marca-50 text-xs font-semibold text-marca-700">{i + 1}</span>
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="font-medium">{u.direccion || 'Sin dirección'}</p>
                    {u.referencia && <p className="text-slate-500">{u.referencia}</p>}
                    <p className="font-mono text-xs text-slate-400">{Number(u.latitud).toFixed(6)}, {Number(u.longitud).toFixed(6)}</p>
                  </div>
                  <button onClick={() => { setForm({ ...u }); setErrores({}) }} title="Editar"
                    className="rounded p-1.5 text-slate-500 hover:bg-marca-50 hover:text-marca-700"><Pencil className="size-4" /></button>
                  <button onClick={() => setEliminando(u)} title="Eliminar"
                    className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"><Trash2 className="size-4" /></button>
                </li>
              ))}
            </ul>
          )}
        </Tarjeta>
      </div>

      <Confirmar abierto={eliminando !== null} cargando={borrando} onCerrar={() => setEliminando(null)} onConfirmar={eliminar}
        mensaje="Se eliminará esta ubicación del mapa." />
    </div>
  )
}
