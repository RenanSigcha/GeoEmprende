import { Heart, MapPin, MessageSquare, Send } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import api, { erroresValidacion, mensajeError, urlArchivo } from '../../api/axios'

const CLAVE_NOMBRE = 'visitante_nombre'

function leerNombre() {
  try { return localStorage.getItem(CLAVE_NOMBRE) ?? '' } catch { return '' }
}

function fecha(iso) {
  return new Date(iso).toLocaleDateString('es-EC', { day: 'numeric', month: 'long', year: 'numeric' })
}

function Comentarios({ lista, nivel = 0 }) {
  return (
    <ul className={nivel ? 'mt-2 space-y-2 border-l-2 border-slate-100 pl-3' : 'space-y-3'}>
      {lista.map((c) => (
        <li key={c.id_comentario} className="text-sm">
          <p><span className="font-semibold text-slate-800">{c.autor_nombre}</span>
            <span className="ml-2 text-xs text-slate-400">{fecha(c.created_at)}</span></p>
          <p className="whitespace-pre-line text-slate-700">{c.contenido}</p>
          {c.respuestas?.length > 0 && <Comentarios lista={c.respuestas} nivel={nivel + 1} />}
        </li>
      ))}
    </ul>
  )
}

/**
 * Anuncio para visitantes: likes y comentarios sin iniciar sesión.
 * @param {boolean} conEmprendimiento  Muestra el nombre del emprendimiento con enlace al geoportal
 */
export default function TarjetaAnuncio({ anuncio, conEmprendimiento = false }) {
  const [likes, setLikes] = useState({ total: anuncio.likes_count ?? 0, mio: Boolean(anuncio.le_gusta) })
  const [comentarios, setComentarios] = useState(null)   // null = ocultos
  const [total, setTotal] = useState(anuncio.comentarios_count ?? 0)
  const [form, setForm] = useState({ autor_nombre: leerNombre(), contenido: '' })
  const [errores, setErrores] = useState({})
  const [enviando, setEnviando] = useState(false)
  const [aviso, setAviso] = useState('')

  const darLike = async () => {
    try {
      const { data } = await api.post(`/anuncios/${anuncio.id_anuncio}/likes`)
      setLikes({ total: data.total, mio: data.accion === 'agregado' })
    } catch (e) {
      setAviso(mensajeError(e))
    }
  }

  const cargarComentarios = async () => {
    const { data } = await api.get(`/anuncios/${anuncio.id_anuncio}/comentarios`)
    setComentarios(data)
  }

  const alternarComentarios = () => {
    if (comentarios) return setComentarios(null)
    cargarComentarios().catch((e) => setAviso(mensajeError(e)))
  }

  const comentar = async (e) => {
    e.preventDefault()
    setEnviando(true)
    setErrores({})
    setAviso('')
    try {
      await api.post(`/anuncios/${anuncio.id_anuncio}/comentarios`, form)
      try { localStorage.setItem(CLAVE_NOMBRE, form.autor_nombre) } catch { /* sin almacenamiento */ }
      setForm({ ...form, contenido: '' })
      setTotal((t) => t + 1)
      await cargarComentarios()
    } catch (e) {
      setErrores(erroresValidacion(e))
      setAviso(mensajeError(e))
    } finally {
      setEnviando(false)
    }
  }

  const emp = anuncio.emprendimiento

  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      {anuncio.imagenes?.length > 0 && (
        <div className={`grid gap-0.5 ${anuncio.imagenes.length > 1 ? 'grid-cols-2' : ''}`}>
          {anuncio.imagenes.slice(0, 4).map((img) => (
            <a key={img.id_anuncio_imagen ?? img.ruta} href={urlArchivo(img.ruta)} target="_blank" rel="noreferrer">
              <img src={urlArchivo(img.ruta)} alt="" loading="lazy"
                className={`w-full object-cover ${anuncio.imagenes.length > 1 ? 'h-36' : 'h-56'}`} />
            </a>
          ))}
        </div>
      )}

      <div className="flex-1 p-5">
        {conEmprendimiento && emp && (
          <Link to={`/geoportal?e=${emp.id_emprendimiento}`}
            className="mb-1 inline-flex items-center gap-1 text-sm font-semibold text-ueb-800 hover:underline">
            <MapPin className="size-3.5" /> {emp.nombre_emprendimiento}
            {emp.parroquia && <span className="font-normal text-slate-500">· {emp.parroquia.nombre}</span>}
          </Link>
        )}
        <p className="text-xs text-slate-400">{fecha(anuncio.created_at)}</p>
        <p className="mt-2 text-sm whitespace-pre-line text-slate-700">{anuncio.contenido}</p>
      </div>

      <footer className="flex items-center gap-5 border-t border-slate-100 px-5 py-2.5 text-sm text-slate-500">
        <button onClick={darLike} aria-pressed={likes.mio}
          className={`flex items-center gap-1.5 transition hover:text-rose-600 ${likes.mio ? 'text-rose-600' : ''}`}>
          <Heart className={`size-4 ${likes.mio ? 'fill-rose-500' : ''}`} /> {likes.total} Me gusta
        </button>
        <button onClick={alternarComentarios} className="flex items-center gap-1.5 hover:text-ueb-800">
          <MessageSquare className="size-4" /> {total} {total === 1 ? 'comentario' : 'comentarios'}
        </button>
      </footer>

      {aviso && <p className="px-5 pb-2 text-xs text-red-600">{aviso}</p>}

      {comentarios && (
        <div className="space-y-4 border-t border-slate-100 bg-slate-50 px-5 py-4">
          {comentarios.length === 0
            ? <p className="text-sm text-slate-500">Sé el primero en comentar.</p>
            : <Comentarios lista={comentarios} />}

          <form onSubmit={comentar} className="space-y-2">
            <input value={form.autor_nombre} onChange={(e) => setForm({ ...form, autor_nombre: e.target.value })}
              placeholder="Tu nombre" maxLength={100} required
              className={`campo ${errores.autor_nombre ? 'campo-error' : ''}`} />
            <div className="flex gap-2">
              <textarea value={form.contenido} onChange={(e) => setForm({ ...form, contenido: e.target.value })}
                placeholder="Escribe un comentario…" rows={2} required
                className={`campo resize-none ${errores.contenido ? 'campo-error' : ''}`} />
              <button type="submit" disabled={enviando} title="Publicar comentario"
                className="self-end rounded-md bg-ueb-900 p-2.5 text-white hover:bg-ueb-700 disabled:opacity-50">
                <Send className="size-4" />
              </button>
            </div>
          </form>
        </div>
      )}
    </article>
  )
}
