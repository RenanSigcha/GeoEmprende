import { Heart, ImagePlus, Megaphone, MessageSquare, Pencil, Send, Trash2, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import api, { mensajeError, subirArchivo, urlArchivo } from '../../../api/axios'
import { useAvisos } from '../../../context/Avisos'
import { AreaTexto, Boton, Cargando, Confirmar, Tarjeta, Vacio } from '../../ui'

const fecha = (iso) => new Date(iso).toLocaleString('es-EC', { dateStyle: 'medium', timeStyle: 'short' })

export default function PanelAnuncios({ emprendimiento }) {
  const avisar = useAvisos()
  const id = emprendimiento.id_emprendimiento
  const [anuncios, setAnuncios] = useState(null)
  const [texto, setTexto] = useState('')
  const [fotos, setFotos] = useState([])
  const [publicando, setPublicando] = useState(false)
  const [eliminando, setEliminando] = useState(null)   // { tipo: 'anuncio'|'imagen'|'comentario', ... }
  const [borrando, setBorrando] = useState(false)
  const entrada = useRef(null)

  const cargar = useCallback(async () => {
    try {
      const { data } = await api.get(`/emprendimientos/${id}/anuncios`)
      setAnuncios(data)
    } catch (e) {
      avisar(mensajeError(e), 'error')
      setAnuncios([])
    }
  }, [id, avisar])

  useEffect(() => { cargar() }, [cargar])

  const publicar = async (e) => {
    e.preventDefault()
    if (!texto.trim()) return
    setPublicando(true)
    try {
      const { data } = await api.post(`/admin/emprendimientos/${id}/anuncios`, { contenido: texto })
      for (const f of fotos) await subirArchivo(`/admin/anuncios/${data.id_anuncio}/imagenes`, 'imagen', f)
      avisar('Anuncio publicado.')
      setTexto('')
      setFotos([])
      cargar()
    } catch (e) {
      avisar(mensajeError(e), 'error')
    } finally {
      setPublicando(false)
    }
  }

  const eliminar = async () => {
    const x = eliminando
    setBorrando(true)
    try {
      if (x.tipo === 'anuncio') await api.delete(`/admin/emprendimientos/${id}/anuncios/${x.anuncio.id_anuncio}`)
      if (x.tipo === 'imagen') await api.delete(`/admin/anuncios/${x.anuncio.id_anuncio}/imagenes/${x.imagen.id_imagen}`)
      if (x.tipo === 'comentario') await api.delete(`/admin/anuncios/${x.anuncio.id_anuncio}/comentarios/${x.comentario.id_comentario}`)
      avisar('Eliminado.')
      setEliminando(null)
      x.alTerminar?.()
      cargar()
    } catch (e) {
      avisar(mensajeError(e), 'error')
    } finally {
      setBorrando(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Tarjeta titulo="Publicar anuncio">
        <form onSubmit={publicar} className="space-y-3">
          <AreaTexto rows={4} value={texto} onChange={(e) => setTexto(e.target.value)}
            placeholder="Novedades, promociones, ferias, nuevos productos…" />
          {fotos.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {fotos.map((f, i) => (
                <span key={i} className="flex items-center gap-1 rounded bg-slate-100 px-2 py-1 text-xs">
                  {f.name}
                  <button type="button" onClick={() => setFotos(fotos.filter((_, j) => j !== i))}><X className="size-3" /></button>
                </span>
              ))}
            </div>
          )}
          <div className="flex items-center justify-between gap-2">
            <input ref={entrada} type="file" accept="image/*" multiple hidden
              onChange={(e) => { setFotos([...fotos, ...e.target.files]); e.target.value = '' }} />
            <Boton variante="fantasma" icono={ImagePlus} onClick={() => entrada.current?.click()}>Adjuntar fotos</Boton>
            <Boton type="submit" icono={Send} cargando={publicando} disabled={!texto.trim()}>Publicar</Boton>
          </div>
        </form>
      </Tarjeta>

      {!anuncios ? <Cargando /> : anuncios.length === 0 ? (
        <Vacio icono={Megaphone} titulo="Sin anuncios" texto="Los anuncios publicados aparecen en la ficha pública del emprendimiento." />
      ) : anuncios.map((a) => (
        <Anuncio key={a.id_anuncio} anuncio={a} idEmp={id} onCambio={cargar}
          onEliminar={(x) => setEliminando({ ...x, anuncio: a })} />
      ))}

      <Confirmar abierto={eliminando !== null} cargando={borrando} onCerrar={() => setEliminando(null)} onConfirmar={eliminar}
        mensaje={eliminando?.tipo === 'anuncio' ? 'Se eliminará el anuncio con sus fotos, likes y comentarios.'
          : eliminando?.tipo === 'imagen' ? 'Se eliminará esta foto del anuncio.' : 'Se eliminará el comentario y sus respuestas.'} />
    </div>
  )
}

function Anuncio({ anuncio, idEmp, onCambio, onEliminar }) {
  const avisar = useAvisos()
  const [editando, setEditando] = useState(false)
  const [texto, setTexto] = useState(anuncio.contenido)
  const [guardando, setGuardando] = useState(false)
  const [comentarios, setComentarios] = useState(null)   // null = ocultos
  const entrada = useRef(null)

  const guardar = async () => {
    setGuardando(true)
    try {
      await api.put(`/admin/emprendimientos/${idEmp}/anuncios/${anuncio.id_anuncio}`, { contenido: texto })
      avisar('Anuncio actualizado.')
      setEditando(false)
      onCambio()
    } catch (e) {
      avisar(mensajeError(e), 'error')
    } finally {
      setGuardando(false)
    }
  }

  const subirFotos = async (archivos) => {
    try {
      for (const f of archivos) await subirArchivo(`/admin/anuncios/${anuncio.id_anuncio}/imagenes`, 'imagen', f)
      avisar('Fotos agregadas.')
      onCambio()
    } catch (e) {
      avisar(mensajeError(e), 'error')
    }
  }

  const verComentarios = async () => {
    if (comentarios) return setComentarios(null)
    try {
      const { data } = await api.get(`/anuncios/${anuncio.id_anuncio}/comentarios`)
      setComentarios(data)
    } catch (e) {
      avisar(mensajeError(e), 'error')
    }
  }
  const recargarComentarios = async () => {
    const { data } = await api.get(`/anuncios/${anuncio.id_anuncio}/comentarios`)
    setComentarios(data)
  }

  return (
    <article className="rounded-lg border border-slate-200 bg-white shadow-sm">
      <header className="flex items-center justify-between border-b border-slate-100 px-5 py-2.5 text-xs text-slate-500">
        <span>{fecha(anuncio.created_at)}</span>
        <div className="flex gap-1">
          <button onClick={() => setEditando(!editando)} title="Editar" className="rounded p-1.5 hover:bg-marca-50 hover:text-marca-700"><Pencil className="size-4" /></button>
          <button onClick={() => entrada.current?.click()} title="Agregar fotos" className="rounded p-1.5 hover:bg-marca-50 hover:text-marca-700"><ImagePlus className="size-4" /></button>
          <button onClick={() => onEliminar({ tipo: 'anuncio' })} title="Eliminar anuncio" className="rounded p-1.5 hover:bg-red-50 hover:text-red-600"><Trash2 className="size-4" /></button>
        </div>
        <input ref={entrada} type="file" accept="image/*" multiple hidden
          onChange={(e) => { subirFotos([...e.target.files]); e.target.value = '' }} />
      </header>

      <div className="px-5 py-4">
        {editando ? (
          <div className="space-y-2">
            <AreaTexto rows={4} value={texto} onChange={(e) => setTexto(e.target.value)} />
            <div className="flex justify-end gap-2">
              <Boton variante="secundario" onClick={() => { setEditando(false); setTexto(anuncio.contenido) }}>Cancelar</Boton>
              <Boton cargando={guardando} onClick={guardar} disabled={!texto.trim()}>Guardar</Boton>
            </div>
          </div>
        ) : <p className="text-sm whitespace-pre-line text-slate-700">{anuncio.contenido}</p>}

        {anuncio.imagenes?.length > 0 && (
          <div className="mt-3 grid grid-cols-3 gap-2">
            {anuncio.imagenes.map((img) => (
              <figure key={img.id_imagen} className="group relative overflow-hidden rounded-md bg-slate-100">
                <img src={urlArchivo(img.ruta)} alt="" loading="lazy" className="aspect-square w-full object-cover" />
                <button onClick={() => onEliminar({ tipo: 'imagen', imagen: img })} title="Eliminar foto"
                  className="absolute top-1.5 right-1.5 rounded-full bg-white/90 p-1 text-red-600 opacity-0 shadow group-hover:opacity-100 focus:opacity-100">
                  <Trash2 className="size-3.5" />
                </button>
              </figure>
            ))}
          </div>
        )}
      </div>

      <footer className="flex items-center gap-4 border-t border-slate-100 px-5 py-2.5 text-sm text-slate-500">
        <span className="flex items-center gap-1"><Heart className="size-4" /> {anuncio.likes_count ?? 0}</span>
        <button onClick={verComentarios} className="flex items-center gap-1 hover:text-marca-700">
          <MessageSquare className="size-4" /> {comentarios ? 'Ocultar comentarios' : 'Ver comentarios'}
        </button>
      </footer>

      {comentarios && (
        <div className="border-t border-slate-100 bg-slate-50 px-5 py-3">
          {comentarios.length === 0 ? <p className="text-sm text-slate-500">Sin comentarios.</p> : (
            <ListaComentarios lista={comentarios}
              onEliminar={(c) => onEliminar({ tipo: 'comentario', comentario: c, alTerminar: recargarComentarios })} />
          )}
        </div>
      )}
    </article>
  )
}

function ListaComentarios({ lista, onEliminar, nivel = 0 }) {
  return (
    <ul className={`space-y-2 ${nivel ? 'mt-2 ml-6 border-l border-slate-200 pl-3' : ''}`}>
      {lista.map((c) => (
        <li key={c.id_comentario}>
          <div className="group flex items-start justify-between gap-2 rounded-md bg-white px-3 py-2 text-sm shadow-sm">
            <div>
              <p className="font-medium text-slate-700">{c.autor_nombre} <span className="text-xs font-normal text-slate-400">· {fecha(c.created_at)}</span></p>
              <p className="text-slate-600">{c.contenido}</p>
            </div>
            <button onClick={() => onEliminar(c)} title="Eliminar comentario"
              className="rounded p-1 text-slate-400 opacity-0 group-hover:opacity-100 hover:bg-red-50 hover:text-red-600 focus:opacity-100">
              <Trash2 className="size-4" />
            </button>
          </div>
          {c.respuestas?.length > 0 && <ListaComentarios lista={c.respuestas} onEliminar={onEliminar} nivel={nivel + 1} />}
        </li>
      ))}
    </ul>
  )
}
