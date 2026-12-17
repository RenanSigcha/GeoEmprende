// Collage de fotos de las parroquias (sitio público). Las fotos se suben en Panel → Catálogos → Parroquias.
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { urlArchivo } from '../../api/axios'

const pie = (f) => `${f.parroquia?.nombre} · ${f.parroquia?.canton?.nombre}`

/** Ampliación de una foto con flechas y tecla Esc. */
function Visor({ fotos, indice, onCambiar, onCerrar }) {
  const foto = fotos[indice]
  const mover = (paso) => onCambiar((indice + paso + fotos.length) % fotos.length)

  useEffect(() => {
    const tecla = (e) => {
      if (e.key === 'Escape') onCerrar()
      if (e.key === 'ArrowRight') mover(1)
      if (e.key === 'ArrowLeft') mover(-1)
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  })

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-4" onClick={onCerrar}>
      <button className="absolute top-4 right-4 rounded-full p-2 text-white hover:bg-white/10" aria-label="Cerrar"><X className="size-7" /></button>
      {fotos.length > 1 && <>
        <button onClick={(e) => { e.stopPropagation(); mover(-1) }} aria-label="Anterior"
          className="absolute left-2 rounded-full p-2 text-white hover:bg-white/10 sm:left-6"><ChevronLeft className="size-9" /></button>
        <button onClick={(e) => { e.stopPropagation(); mover(1) }} aria-label="Siguiente"
          className="absolute right-2 rounded-full p-2 text-white hover:bg-white/10 sm:right-6"><ChevronRight className="size-9" /></button>
      </>}
      <figure className="max-w-5xl" onClick={(e) => e.stopPropagation()}>
        <img src={urlArchivo(foto.ruta)} alt={foto.descripcion || pie(foto)} className="max-h-[80vh] w-auto rounded object-contain" />
        <figcaption className="mt-3 text-center text-white">
          <span className="font-serif text-xl font-semibold">{pie(foto)}</span>
          {foto.descripcion && <span className="block text-sm text-slate-300">{foto.descripcion}</span>}
        </figcaption>
      </figure>
    </div>
  )
}

export default function CollageParroquias({ fotos }) {
  const [canton, setCanton] = useState('')
  const [abierta, setAbierta] = useState(null)

  const cantones = useMemo(() => [...new Map(fotos.map((f) => [f.parroquia?.id_canton, f.parroquia?.canton?.nombre])).entries()]
    .sort((a, b) => a[1].localeCompare(b[1])), [fotos])
  const visibles = canton ? fotos.filter((f) => String(f.parroquia?.id_canton) === canton) : fotos

  return (
    <>
      {cantones.length > 1 && (
        <div className="mt-10 flex flex-wrap justify-center gap-2">
          {[['', 'Todos'], ...cantones].map(([id, nombre]) => (
            <button key={id} onClick={() => setCanton(String(id))}
              className={`rounded-full px-4 py-1.5 text-sm transition ${canton === String(id)
                ? 'bg-ueb-900 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:text-ueb-900'}`}>
              {nombre}
            </button>
          ))}
        </div>
      )}

      {/* La primera foto ocupa 2×2 y las demás rellenan la cuadrícula */}
      <div className="mt-10 grid auto-rows-[150px] grid-flow-dense grid-cols-2 gap-2 sm:auto-rows-[190px] sm:grid-cols-3 lg:grid-cols-4">
        {visibles.map((f, i) => (
          <button key={f.id_imagen} onClick={() => setAbierta(i)}
            className={`group relative overflow-hidden rounded bg-slate-200 ${i % 7 === 0 ? 'col-span-2 row-span-2' : i % 7 === 4 ? 'row-span-2' : ''}`}>
            <img src={urlArchivo(f.ruta)} alt={f.descripcion || pie(f)} loading="lazy"
              className="size-full object-cover transition duration-500 group-hover:scale-105" />
            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-3 pt-8 pb-2 text-left text-sm text-white">
              <span className="block font-semibold">{f.parroquia?.nombre}</span>
              <span className="block text-xs text-slate-300">{f.parroquia?.canton?.nombre}</span>
            </span>
          </button>
        ))}
      </div>

      {abierta !== null && visibles[abierta] && (
        <Visor fotos={visibles} indice={abierta} onCambiar={setAbierta} onCerrar={() => setAbierta(null)} />
      )}
    </>
  )
}
