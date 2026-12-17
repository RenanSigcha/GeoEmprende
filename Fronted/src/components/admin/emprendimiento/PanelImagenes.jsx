// Fotos del emprendimiento. Cada foto es del LUGAR (salen en la galería del inicio y en la ficha)
// o de uno de sus PRODUCTOS (salen debajo, junto al producto).
import { ImagePlus, Images, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import api, { mensajeError, urlArchivo } from '../../../api/axios'
import { useAvisos } from '../../../context/Avisos'
import { Boton, Campo, Confirmar, Selector, Tarjeta, Vacio } from '../../ui'

export default function PanelImagenes({ emprendimiento, onCambio }) {
  const avisar = useAvisos()
  const entrada = useRef(null)
  const base = `/admin/emprendimientos/${emprendimiento.id_emprendimiento}/imagenes`
  const imagenes = emprendimiento.imagenes ?? []
  const productos = emprendimiento.productos ?? []
  const [destino, setDestino] = useState('')            // '' = lugar, o id_producto
  const [subiendo, setSubiendo] = useState(null)        // { actual, total }
  const [cambiando, setCambiando] = useState(null)      // id_imagen que se está guardando
  const [eliminando, setEliminando] = useState(null)
  const [borrando, setBorrando] = useState(false)

  const opciones = [
    { value: '', label: 'Foto del lugar (local, fábrica, fachada)' },
    ...productos.map((p) => ({ value: String(p.id_producto), label: `Producto: ${p.nombre}` })),
  ]
  const nombreProducto = (id) => productos.find((p) => p.id_producto === id)?.nombre

  const subir = async (archivos) => {
    const lista = [...archivos]
    let errores = 0
    for (let i = 0; i < lista.length; i++) {
      setSubiendo({ actual: i + 1, total: lista.length })
      const datos = new FormData()
      datos.append('imagen', lista[i])
      if (destino) datos.append('id_producto', destino)
      try {
        await api.post(base, datos, { headers: { 'Content-Type': 'multipart/form-data' } })
      } catch (e) {
        errores++
        avisar(`${lista[i].name}: ${mensajeError(e)}`, 'error')
      }
    }
    setSubiendo(null)
    if (entrada.current) entrada.current.value = ''
    if (errores < lista.length) avisar(`${lista.length - errores} foto(s) subida(s).`)
    onCambio()
  }

  const cambiarDestino = async (img, valor) => {
    setCambiando(img.id_imagen)
    try {
      await api.put(`${base}/${img.id_imagen}`, { id_producto: valor ? Number(valor) : null })
      avisar('Foto actualizada.')
      onCambio()
    } catch (e) {
      avisar(mensajeError(e), 'error')
    } finally {
      setCambiando(null)
    }
  }

  const eliminar = async () => {
    setBorrando(true)
    try {
      await api.delete(`${base}/${eliminando.id_imagen}`)
      avisar('Foto eliminada.')
      setEliminando(null)
      onCambio()
    } catch (e) {
      avisar(mensajeError(e), 'error')
    } finally {
      setBorrando(false)
    }
  }

  const lugar = imagenes.filter((i) => !i.id_producto)
  const deProductos = imagenes.filter((i) => i.id_producto)

  const grilla = (lista, portada = false) => (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {lista.map((img, i) => (
        <figure key={img.id_imagen} className="group relative overflow-hidden rounded-lg border border-slate-200 bg-white">
          <a href={urlArchivo(img.ruta)} target="_blank" rel="noreferrer" title="Ver foto completa">
            <img src={urlArchivo(img.ruta)} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover" />
          </a>
          {portada && i === 0 && <span className="absolute top-2 left-2 rounded bg-marca-600 px-1.5 py-0.5 text-xs text-white">Portada</span>}
          <button onClick={() => setEliminando(img)} title="Eliminar" aria-label="Eliminar foto"
            className="absolute top-2 right-2 rounded-full bg-white/90 p-1.5 text-red-600 opacity-0 shadow transition group-hover:opacity-100 focus:opacity-100">
            <Trash2 className="size-4" />
          </button>
          <figcaption className="p-2">
            <Selector aria-label="¿De qué es esta foto?" vacio={false} opciones={opciones} className="!py-1 text-xs"
              disabled={cambiando === img.id_imagen}
              value={img.id_producto ? String(img.id_producto) : ''} onChange={(e) => cambiarDestino(img, e.target.value)} />
          </figcaption>
        </figure>
      ))}
    </div>
  )

  return (
    <Tarjeta titulo="Fotos" acciones={
      <Boton icono={ImagePlus} cargando={Boolean(subiendo)} onClick={() => entrada.current?.click()}>
        {subiendo ? `Subiendo ${subiendo.actual} de ${subiendo.total}…` : 'Subir fotos'}
      </Boton>}>
      <input ref={entrada} type="file" accept="image/*" multiple hidden onChange={(e) => e.target.files.length && subir(e.target.files)} />

      <div className="mb-5 grid grid-cols-1 gap-4 rounded-lg bg-slate-50 p-4 md:grid-cols-2">
        <Campo etiqueta="Las fotos que suba ahora son de…"
          ayuda={productos.length ? 'Puede cambiarlo después debajo de cada foto.' : 'Para subir fotos de productos, primero agréguelos en la pestaña de datos.'}>
          <Selector vacio={false} opciones={opciones} value={destino} onChange={(e) => setDestino(e.target.value)} />
        </Campo>
        <p className="self-center text-sm text-slate-500">
          Las fotos del <b>lugar</b> salen en la galería «Nuestras parroquias» de la página de inicio (la primera es la portada).
          Las de <b>productos</b> salen debajo, junto a cada producto. JPG, PNG o WEBP · máximo 5 MB por foto.
        </p>
      </div>

      {imagenes.length === 0 ? (
        <Vacio icono={Images} titulo="Sin fotos" texto="Suba fotos del local o fábrica y de sus productos." />
      ) : (
        <div className="space-y-6">
          <section>
            <h4 className="mb-3 text-sm font-semibold text-slate-700">Del lugar ({lugar.length})</h4>
            {lugar.length ? grilla(lugar, true) : <p className="text-sm text-slate-500">Todavía no hay fotos del lugar.</p>}
          </section>
          {deProductos.length > 0 && (
            <section>
              <h4 className="mb-3 text-sm font-semibold text-slate-700">De productos ({deProductos.length})</h4>
              {grilla(deProductos)}
              <p className="mt-2 text-xs text-slate-500">
                {[...new Set(deProductos.map((i) => nombreProducto(i.id_producto)).filter(Boolean))].join(' · ')}
              </p>
            </section>
          )}
        </div>
      )}

      <Confirmar abierto={eliminando !== null} cargando={borrando} onCerrar={() => setEliminando(null)} onConfirmar={eliminar}
        mensaje="La foto se borrará definitivamente." />
    </Tarjeta>
  )
}
