// Galería del sitio público («Nuestras parroquias»): carrusel con las fotos de los emprendimientos,
// filtros por parroquia y tipo de producto, y debajo los productos del emprendimiento que se está viendo.
// Las fotos se suben en Panel → Emprendimientos → (emprendimiento) → Imágenes; las de cada parroquia en Panel → Parroquias.
import { ChevronLeft, ChevronRight, MapPin, Package, Pause, Play, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { urlArchivo } from '../../api/axios'

const SEGUNDOS = 6

/** Convierte la respuesta de /galeria en diapositivas: una por emprendimiento y una por foto de parroquia. */
function armarDiapositivas({ emprendimientos = [], parroquias = [] }) {
  const deEmprendimientos = emprendimientos
    .map((e) => {
      const foto = e.fotos[0] ?? e.productos.find((p) => p.fotos.length)?.fotos[0]
      return foto && {
        clave: `e${e.id_emprendimiento}`,
        foto,
        titulo: e.nombre_emprendimiento,
        parroquia: e.parroquia,
        emprendimiento: e,
        categorias: [...new Set(e.productos.map((p) => p.categoria).filter(Boolean))],
      }
    })
    .filter(Boolean)

  const deParroquias = parroquias.map((f) => ({
    clave: `p${f.id_imagen}`,
    foto: f,
    titulo: f.parroquia?.nombre,
    descripcion: f.descripcion,
    parroquia: f.parroquia,
    emprendimiento: null,
    categorias: [],
  }))

  return [...deEmprendimientos, ...deParroquias]
}

function Ampliada({ foto, titulo, onCerrar }) {
  useEffect(() => {
    const tecla = (e) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [onCerrar])
  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/85 p-4" onClick={onCerrar} role="dialog" aria-label={titulo}>
      <button type="button" onClick={onCerrar} aria-label="Cerrar" className="absolute top-4 right-4 rounded-full bg-white/15 p-2 text-white hover:bg-white/30">
        <X className="size-6" />
      </button>
      <figure className="max-h-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
        <img src={urlArchivo(foto.ruta)} alt={titulo} className="max-h-[82vh] w-auto rounded-lg object-contain" />
        <figcaption className="mt-3 text-center text-white">{titulo}</figcaption>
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

export default function GaleriaEmprendimientos({ datos }) {
  const todas = useMemo(() => armarDiapositivas(datos), [datos])
  const [parroquia, setParroquia] = useState(null)      // id_parroquia o null = todas
  const [categoria, setCategoria] = useState('')
  const [actual, setActual] = useState(0)
  const [pausado, setPausado] = useState(false)
  const [encima, setEncima] = useState(false)
  const [ampliada, setAmpliada] = useState(null)
  const inicioToque = useRef(null)

  // Parroquias y categorías que realmente tienen fotos (para no mostrar filtros vacíos).
  const parroquias = useMemo(() => {
    const vistas = new Map()
    todas.forEach((d) => d.parroquia && vistas.set(d.parroquia.id_parroquia, d.parroquia.nombre))
    return [...vistas].map(([id, nombre]) => ({ id, nombre, total: todas.filter((d) => d.parroquia?.id_parroquia === id).length }))
  }, [todas])
  const categorias = useMemo(() => [...new Set(todas.flatMap((d) => d.categorias))].sort(), [todas])

  const fotos = todas.filter((d) => (!parroquia || d.parroquia?.id_parroquia === parroquia)
    && (!categoria || d.categorias.includes(categoria)))
  const total = fotos.length
  const i = total ? Math.min(actual, total - 1) : 0
  const ir = (n) => total && setActual((n + total) % total)
  const vista = fotos[i]

  // Avanza solo; se detiene con el ratón encima, al ampliar una foto o si el visitante lo pausa.
  useEffect(() => {
    if (total < 2 || pausado || encima || ampliada) return undefined
    const t = setTimeout(() => setActual((n) => (n + 1) % total), SEGUNDOS * 1000)
    return () => clearTimeout(t)
  }, [actual, total, pausado, encima, ampliada])

  const filtrar = (cambio) => { cambio(); setActual(0) }
  const flecha = 'absolute top-1/2 z-10 flex size-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-ueb-900 shadow-lg transition hover:bg-white'

  if (!todas.length) return <p className="mt-10 text-center text-slate-500">Pronto publicaremos fotos de los emprendimientos.</p>

  return (
    <div className="mt-10">
      {/* ── Filtros ── */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por parroquia">
          <Chip activo={!parroquia} onClick={() => filtrar(() => setParroquia(null))}>Todas ({todas.length})</Chip>
          {parroquias.map((p) => (
            <Chip key={p.id} activo={parroquia === p.id} onClick={() => filtrar(() => setParroquia(p.id))}>
              {p.nombre} ({p.total})
            </Chip>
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

      {!total ? (
        <p className="mt-10 rounded-lg bg-slate-50 py-16 text-center text-slate-500">No hay fotos con estos filtros.</p>
      ) : (
        <>
          {/* ── Carrusel ── */}
          <div role="region" aria-roledescription="carrusel" aria-label="Fotos de los emprendimientos" tabIndex={0}
            onMouseEnter={() => setEncima(true)} onMouseLeave={() => setEncima(false)}
            onKeyDown={(e) => { if (e.key === 'ArrowLeft') ir(i - 1); if (e.key === 'ArrowRight') ir(i + 1) }}
            onTouchStart={(e) => { inicioToque.current = e.touches[0].clientX }}
            onTouchEnd={(e) => {
              const dx = e.changedTouches[0].clientX - (inicioToque.current ?? 0)
              if (Math.abs(dx) > 40) ir(dx < 0 ? i + 1 : i - 1)
            }}
            className="relative mt-6 h-[22rem] overflow-hidden rounded-lg bg-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-ueb-700 sm:h-[32rem]">
            <div className="flex h-full transition-transform duration-700 ease-out" style={{ transform: `translateX(-${i * 100}%)` }}>
              {fotos.map((d, n) => (
                <figure key={d.clave} className="relative h-full w-full shrink-0" aria-hidden={n !== i}>
                  <img src={urlArchivo(d.foto.ruta)} alt={d.titulo} loading={Math.abs(n - i) < 2 ? 'eager' : 'lazy'}
                    className="h-full w-full cursor-zoom-in object-cover" onClick={() => setAmpliada(d)} />
                  <figcaption className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-6 pt-24 pb-12 text-white sm:px-10">
                    <span className="block font-serif text-3xl font-semibold sm:text-4xl">{d.titulo}</span>
                    <span className="mt-1 flex items-center gap-1.5 text-sm text-slate-200 sm:text-base">
                      <MapPin className="size-4" />
                      {d.descripcion ? `${d.descripcion} · ` : ''}{d.emprendimiento ? `${d.parroquia?.nombre} · ` : ''}Cantón Guaranda
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>

            {total > 1 && (
              <>
                <button type="button" onClick={() => ir(i - 1)} className={`${flecha} left-4`} aria-label="Foto anterior">
                  <ChevronLeft className="size-6" />
                </button>
                <button type="button" onClick={() => ir(i + 1)} className={`${flecha} right-4`} aria-label="Foto siguiente">
                  <ChevronRight className="size-6" />
                </button>
                <div className="absolute right-6 bottom-5 z-10 flex items-center gap-3 sm:right-10">
                  <span className="text-sm text-white/85 tabular-nums">{i + 1} / {total}</span>
                  <button type="button" onClick={() => setPausado(!pausado)} aria-label={pausado ? 'Reanudar' : 'Pausar'}
                    className="rounded-full bg-black/40 p-1.5 text-white hover:bg-black/60">
                    {pausado ? <Play className="size-4" /> : <Pause className="size-4" />}
                  </button>
                </div>
              </>
            )}
          </div>

          {/* ── Miniaturas ── */}
          {total > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
              {fotos.map((d, n) => (
                <button key={d.clave} type="button" onClick={() => ir(n)} aria-label={`Ver ${d.titulo}`} title={d.titulo}
                  className={`h-16 w-24 shrink-0 overflow-hidden rounded transition ${n === i ? 'ring-2 ring-ueb-900 ring-offset-2' : 'opacity-60 hover:opacity-100'}`}>
                  <img src={urlArchivo(d.foto.ruta)} alt="" loading="lazy" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}

          {/* ── Productos del emprendimiento que se está viendo ── */}
          {vista?.emprendimiento && (
            <div className="mt-8 rounded-lg border border-slate-200 bg-slate-50 p-6">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-arcilla-700">Productos</p>
                  <h3 className="mt-1 font-serif text-2xl font-semibold text-slate-900">{vista.titulo}</h3>
                </div>
                <Link to={`/geoportal?e=${vista.emprendimiento.id_emprendimiento}`}
                  className="flex items-center gap-2 rounded border border-ueb-900 px-4 py-2 text-sm font-semibold text-ueb-900 transition hover:bg-ueb-900 hover:text-white">
                  <MapPin className="size-4" /> Ver en el mapa
                </Link>
              </div>
              {(() => {
                // Con foto → tarjeta; sin foto → etiqueta pequeña (no se muestran cuadros vacíos).
                const productos = vista.emprendimiento.productos
                const conFoto = productos.filter((p) => p.fotos[0])
                const sinFoto = productos.filter((p) => !p.fotos[0])
                if (!productos.length) {
                  return <p className="mt-4 text-sm text-slate-500">Este emprendimiento aún no tiene productos registrados.</p>
                }
                return (
                  <>
                    {conFoto.length > 0 && (
                      <ul className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                        {conFoto.map((p) => (
                          <li key={p.id_producto} className="overflow-hidden rounded-lg bg-white ring-1 ring-slate-200">
                            <button type="button" onClick={() => setAmpliada({ foto: p.fotos[0], titulo: `${p.nombre} · ${vista.titulo}` })}
                              className="block w-full cursor-zoom-in" aria-label={`Ampliar foto de ${p.nombre}`}>
                              <img src={urlArchivo(p.fotos[0].ruta)} alt={p.nombre} loading="lazy" className="aspect-[4/3] w-full object-cover" />
                            </button>
                            <p className="px-3 py-2.5 text-sm font-medium text-slate-800 first-letter:uppercase">{p.nombre}</p>
                          </li>
                        ))}
                      </ul>
                    )}
                    {sinFoto.length > 0 && (
                      <div className={conFoto.length ? 'mt-5' : 'mt-4'}>
                        {conFoto.length > 0 && <p className="mb-2 text-sm text-slate-600">También ofrece:</p>}
                        <ul className="flex flex-wrap gap-2">
                          {sinFoto.map((p) => (
                            <li key={p.id_producto}
                              className="flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-sm font-medium text-slate-800 ring-1 ring-slate-200">
                              <Package className="size-4 text-slate-500" strokeWidth={1.75} aria-hidden="true" />
                              <span className="inline-block first-letter:uppercase">{p.nombre}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </>
                )
              })()}
            </div>
          )}
        </>
      )}

      {ampliada && <Ampliada foto={ampliada.foto} titulo={ampliada.titulo} onCerrar={() => setAmpliada(null)} />}
    </div>
  )
}
