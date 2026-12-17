// Sección «Productos de nuestras parroquias» del sitio público: solo los productos que tienen foto,
// en cuadrícula, con filtros por parroquia y tipo de producto. Los datos salen de /galeria.
// La foto de un producto se sube en Panel → Emprendimientos → (emprendimiento) → Fotos → «de un producto».
import { MapPin, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { urlArchivo } from '../../api/axios'

const POR_PAGINA = 12

function Ampliada({ producto, onCerrar }) {
  useEffect(() => {
    const tecla = (e) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [onCerrar])
  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/85 p-4" onClick={onCerrar} role="dialog" aria-label={producto.nombre}>
      <button type="button" onClick={onCerrar} aria-label="Cerrar" className="absolute top-4 right-4 rounded-full bg-white/15 p-2 text-white hover:bg-white/30">
        <X className="size-6" />
      </button>
      <figure className="max-h-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
        <img src={urlArchivo(producto.foto.ruta)} alt={producto.nombre} className="max-h-[82vh] w-auto rounded-lg object-contain" />
        <figcaption className="mt-3 text-center text-white">
          <span className="first-letter:uppercase inline-block">{producto.nombre}</span> · {producto.emprendimiento}
        </figcaption>
      </figure>
    </div>
  )
}

function Chip({ activo, onClick, children }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={activo}
      className={`rounded-full border px-4 py-2 text-sm transition
        ${activo ? 'border-ueb-900 bg-ueb-900 text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-ueb-900 hover:text-ueb-900'}`}>
      {children}
    </button>
  )
}

export default function ProductosParroquias({ datos }) {
  // Un elemento por producto con foto.
  const todos = useMemo(() => (datos?.emprendimientos ?? []).flatMap((e) => e.productos
    .filter((p) => p.fotos?.[0])
    .map((p) => ({
      clave: `${e.id_emprendimiento}-${p.id_producto}`,
      nombre: p.nombre,
      categoria: p.categoria,
      foto: p.fotos[0],
      emprendimiento: e.nombre_emprendimiento,
      idEmprendimiento: e.id_emprendimiento,
      parroquia: e.parroquia,
    }))), [datos])
  const sinFoto = useMemo(() => (datos?.emprendimientos ?? [])
    .reduce((n, e) => n + e.productos.filter((p) => !p.fotos?.[0]).length, 0), [datos])

  const [parroquia, setParroquia] = useState(null)
  const [categoria, setCategoria] = useState('')
  const [mostrar, setMostrar] = useState(POR_PAGINA)
  const [ampliado, setAmpliado] = useState(null)

  const parroquias = useMemo(() => {
    const m = new Map()
    todos.forEach((p) => p.parroquia && m.set(p.parroquia.id_parroquia, p.parroquia.nombre))
    return [...m].map(([id, nombre]) => ({ id, nombre, total: todos.filter((p) => p.parroquia?.id_parroquia === id).length }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre))
  }, [todos])
  const categorias = useMemo(() => [...new Set(todos.map((p) => p.categoria).filter(Boolean))].sort(), [todos])

  const lista = todos.filter((p) => (!parroquia || p.parroquia?.id_parroquia === parroquia) && (!categoria || p.categoria === categoria))
  const filtrar = (cambio) => { cambio(); setMostrar(POR_PAGINA) }

  if (!todos.length) return <p className="mt-10 text-center text-slate-500">Pronto publicaremos fotos de los productos.</p>

  return (
    <div className="mt-10">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por parroquia">
          <Chip activo={!parroquia} onClick={() => filtrar(() => setParroquia(null))}>Todas ({todos.length})</Chip>
          {parroquias.map((p) => (
            <Chip key={p.id} activo={parroquia === p.id} onClick={() => filtrar(() => setParroquia(p.id))}>{p.nombre} ({p.total})</Chip>
          ))}
        </div>
        {categorias.length > 1 && (
          <label className="flex items-center gap-2 text-sm text-slate-600">
            Tipo de producto
            <select value={categoria} onChange={(e) => filtrar(() => setCategoria(e.target.value))}
              className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-ueb-900 focus:outline-none">
              <option value="">Todos</option>
              {categorias.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
        )}
      </div>

      {!lista.length ? (
        <p className="mt-8 rounded-lg bg-slate-50 py-16 text-center text-slate-500">No hay productos con estos filtros.</p>
      ) : (
        <ul className="mt-8 grid grid-cols-2 gap-x-5 gap-y-9 md:grid-cols-3 lg:grid-cols-4">
          {lista.slice(0, mostrar).map((p, n) => (
            <li key={p.clave} style={{ '--i': n % 4 }}
              className="revelar group flex flex-col">
              <button type="button" onClick={() => setAmpliado(p)} className="block cursor-zoom-in overflow-hidden rounded-sm bg-slate-200" aria-label={`Ampliar foto de ${p.nombre}`}>
                <img src={urlArchivo(p.foto.ruta)} alt={p.nombre} loading="lazy"
                  className="aspect-[4/3] w-full object-cover transition duration-700 ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.03]" />
              </button>
              <div className="flex flex-1 flex-col pt-3">
                <h3 className="inline-block font-serif text-lg font-semibold text-slate-900 first-letter:uppercase">{p.nombre}</h3>
                <p className="mt-0.5 line-clamp-2 text-sm text-slate-600">{p.emprendimiento}</p>
                <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                  <span className="flex items-center gap-1 text-sm text-slate-500"><MapPin className="size-3.5 text-arcilla-600" />{p.parroquia?.nombre}</span>
                  <Link to={`/geoportal?e=${p.idEmprendimiento}`} className="text-sm font-semibold text-ueb-900 hover:underline">
                    Ver en el mapa
                  </Link>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-8 flex flex-col items-center gap-3 text-center">
        {lista.length > mostrar && (
          <button type="button" onClick={() => setMostrar((n) => n + POR_PAGINA)}
            className="rounded border border-ueb-900 px-6 py-3 font-semibold text-ueb-900 transition hover:bg-ueb-900 hover:text-white">
            Ver más productos ({lista.length - mostrar})
          </button>
        )}
        {sinFoto > 0 && (
          <p className="text-sm text-slate-500">
            Hay {sinFoto} productos más sin foto todavía: los puede ver en el <Link to="/geoportal" className="font-semibold text-ueb-900 hover:underline">geoportal</Link>.
          </p>
        )}
      </div>

      {ampliado && <Ampliada producto={ampliado} onCerrar={() => setAmpliado(null)} />}
    </div>
  )
}
