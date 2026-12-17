// Fotos de una parroquia para el collage del sitio público.
import { ImagePlus, Images, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import api, { mensajeError, urlArchivo } from '../../api/axios'
import { useAvisos } from '../../context/Avisos'
import { Boton, Cargando, Campo, Confirmar, Entrada, Modal, Vacio } from '../ui'

export default function FotosParroquia({ parroquia, onCerrar, onCambio }) {
  const avisar = useAvisos()
  const entrada = useRef(null)
  const base = `/admin/parroquias/${parroquia.id_parroquia}/imagenes`
  const [fotos, setFotos] = useState(null)
  const [descripcion, setDescripcion] = useState('')
  const [subiendo, setSubiendo] = useState(null)   // { actual, total }
  const [eliminando, setEliminando] = useState(null)
  const [borrando, setBorrando] = useState(false)

  const cargar = useCallback(() => api.get('/parroquias/imagenes', { params: { id_parroquia: parroquia.id_parroquia } })
    .then(({ data }) => setFotos(data)).catch((e) => { avisar(mensajeError(e), 'error'); setFotos([]) }),
  [parroquia.id_parroquia, avisar])

  useEffect(() => { cargar() }, [cargar])

  const subir = async (archivos) => {
    const lista = [...archivos]
    let errores = 0
    for (let i = 0; i < lista.length; i++) {
      setSubiendo({ actual: i + 1, total: lista.length })
      const datos = new FormData()
      datos.append('imagen', lista[i])
      if (descripcion.trim()) datos.append('descripcion', descripcion.trim())
      try {
        await api.post(base, datos, { headers: { 'Content-Type': 'multipart/form-data' } })
      } catch (e) {
        errores++
        avisar(`${lista[i].name}: ${mensajeError(e)}`, 'error')
      }
    }
    setSubiendo(null)
    if (entrada.current) entrada.current.value = ''
    if (errores < lista.length) {
      avisar(`${lista.length - errores} foto(s) subida(s).`)
      setDescripcion('')
    }
    cargar()
    onCambio()
  }

  const eliminar = async () => {
    setBorrando(true)
    try {
      await api.delete(`${base}/${eliminando.id_imagen}`)
      avisar('Foto eliminada.')
      setEliminando(null)
      cargar()
      onCambio()
    } catch (e) {
      avisar(mensajeError(e), 'error')
    } finally {
      setBorrando(false)
    }
  }

  return (
    <Modal abierto onCerrar={onCerrar} ancho="max-w-3xl" titulo={`Fotos de ${parroquia.nombre} (${parroquia.canton?.nombre})`}
      pie={<Boton variante="secundario" onClick={onCerrar}>Cerrar</Boton>}>
      <p className="mb-4 text-sm text-slate-500">
        Se muestran en el collage «Nuestras parroquias» de la página de inicio. JPG, PNG o WEBP · máximo 5 MB por foto.
      </p>

      <div className="mb-5 flex flex-wrap items-end gap-3">
        <Campo etiqueta="Descripción (opcional)" ayuda="Se aplica a las fotos que suba ahora. Ej.: Iglesia central." className="min-w-56 flex-1">
          <Entrada value={descripcion} maxLength={150} onChange={(e) => setDescripcion(e.target.value)} />
        </Campo>
        <Boton icono={ImagePlus} cargando={Boolean(subiendo)} onClick={() => entrada.current?.click()} className="mb-6">
          {subiendo ? `Subiendo ${subiendo.actual} de ${subiendo.total}…` : 'Subir fotos'}
        </Boton>
        <input ref={entrada} type="file" accept="image/*" multiple hidden onChange={(e) => e.target.files.length && subir(e.target.files)} />
      </div>

      {fotos === null ? <Cargando /> : fotos.length === 0 ? (
        <Vacio icono={Images} titulo="Sin fotos" texto="Suba fotos de la parroquia: plaza, iglesia, paisajes, fiestas…" />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {fotos.map((f) => (
            <figure key={f.id_imagen} className="group relative overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
              <img src={urlArchivo(f.ruta)} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover" />
              {f.descripcion && <figcaption className="truncate px-2 py-1 text-xs text-slate-600" title={f.descripcion}>{f.descripcion}</figcaption>}
              <button onClick={() => setEliminando(f)} title="Eliminar"
                className="absolute top-2 right-2 rounded-full bg-white/90 p-1.5 text-red-600 opacity-0 shadow transition group-hover:opacity-100 focus:opacity-100">
                <Trash2 className="size-4" />
              </button>
            </figure>
          ))}
        </div>
      )}

      <Confirmar abierto={eliminando !== null} cargando={borrando} onCerrar={() => setEliminando(null)} onConfirmar={eliminar}
        mensaje="La foto se borrará definitivamente." />
    </Modal>
  )
}
