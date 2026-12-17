// Carrusel de fotos de las parroquias (sitio público). Las fotos se suben en Panel → Catálogos → Parroquias.
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { urlArchivo } from '../../api/axios'

const SEGUNDOS = 6

export default function CarruselParroquias({ fotos }) {
  const [actual, setActual] = useState(0)
  const [pausado, setPausado] = useState(false)
  const [encima, setEncima] = useState(false)
  const inicioToque = useRef(null)
  const total = fotos.length
  const i = Math.min(actual, total - 1)
  const ir = (n) => setActual((n + total) % total)

  // Avanza solo; se detiene con el ratón encima o si el visitante lo pausa.
  useEffect(() => {
    if (total < 2 || pausado || encima) return undefined
    const t = setTimeout(() => setActual((n) => (n + 1) % total), SEGUNDOS * 1000)
    return () => clearTimeout(t)
  }, [actual, total, pausado, encima])

  const flecha = 'absolute top-1/2 z-10 flex size-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-ueb-900 shadow-lg transition hover:bg-white'

  return (
    <div className="mt-10">
      <div role="region" aria-roledescription="carrusel" aria-label="Fotos de las parroquias" tabIndex={0}
        onMouseEnter={() => setEncima(true)} onMouseLeave={() => setEncima(false)}
        onKeyDown={(e) => { if (e.key === 'ArrowLeft') ir(i - 1); if (e.key === 'ArrowRight') ir(i + 1) }}
        onTouchStart={(e) => { inicioToque.current = e.touches[0].clientX }}
        onTouchEnd={(e) => {
          const dx = e.changedTouches[0].clientX - (inicioToque.current ?? 0)
          if (Math.abs(dx) > 40) ir(dx < 0 ? i + 1 : i - 1)
        }}
        className="relative h-[22rem] overflow-hidden rounded-lg bg-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-ueb-700 sm:h-[30rem]">
        <div className="flex h-full transition-transform duration-700 ease-out" style={{ transform: `translateX(-${i * 100}%)` }}>
          {fotos.map((f, n) => (
            <figure key={f.id_imagen} className="relative h-full w-full shrink-0" aria-hidden={n !== i}>
              <img src={urlArchivo(f.ruta)} alt={f.descripcion || f.parroquia?.nombre} loading={n < 2 ? 'eager' : 'lazy'}
                className="h-full w-full object-cover" />
              <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-6 pt-20 pb-12 text-white sm:px-10">
                <span className="block font-serif text-3xl font-semibold sm:text-4xl">{f.parroquia?.nombre}</span>
                <span className="mt-1 block text-sm text-slate-200 sm:text-base">
                  {f.descripcion ? `${f.descripcion} · ` : ''}Cantón {f.parroquia?.canton?.nombre}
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
            <div className="absolute right-6 bottom-5 left-6 z-10 flex items-center justify-end gap-3 sm:right-10">
              <div className="flex gap-1.5">
                {fotos.map((f, n) => (
                  <button key={f.id_imagen} type="button" onClick={() => ir(n)} aria-label={`Ir a la foto ${n + 1}`}
                    className={`h-1.5 rounded-full transition-all ${n === i ? 'w-6 bg-white' : 'w-1.5 bg-white/55 hover:bg-white/80'}`} />
                ))}
              </div>
              <button type="button" onClick={() => setPausado(!pausado)} aria-label={pausado ? 'Reanudar' : 'Pausar'}
                className="rounded-full bg-black/40 p-1.5 text-white hover:bg-black/60">
                {pausado ? <Play className="size-4" /> : <Pause className="size-4" />}
              </button>
            </div>
          </>
        )}
      </div>

      {total > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {fotos.map((f, n) => (
            <button key={f.id_imagen} type="button" onClick={() => ir(n)} aria-label={`Ver ${f.parroquia?.nombre}`}
              className={`h-16 w-24 shrink-0 overflow-hidden rounded transition ${n === i ? 'ring-2 ring-ueb-900 ring-offset-2' : 'opacity-60 hover:opacity-100'}`}>
              <img src={urlArchivo(f.ruta)} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
