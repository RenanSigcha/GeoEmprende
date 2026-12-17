import { ChevronLeft, ChevronRight, ImageOff } from 'lucide-react'
import { useRef, useState } from 'react'
import { urlArchivo } from '../../api/axios'

/**
 * Carrusel de fotos: flechas, puntos, deslizar con el dedo y teclado (← →).
 * @param {Array}   imagenes    [{ruta}] en el orden en que se muestran
 * @param {string}  alto        Clase de altura de Tailwind (h-32, h-60…)
 * @param {boolean} miniaturas  Muestra una tira de miniaturas debajo
 */
export default function Carrusel({ imagenes = [], alto = 'h-40', miniaturas = false, className = '' }) {
  const [actual, setActual] = useState(0)
  const inicioToque = useRef(null)
  const total = imagenes.length

  if (!total) {
    return (
      <div className={className}>
        <div className={`flex flex-col items-center justify-center gap-1.5 rounded border border-dashed border-slate-300 bg-slate-50 text-slate-400 ${alto}`}>
          <ImageOff className="size-7" />
          <span className="text-xs">Sin fotos todavía</span>
        </div>
      </div>
    )
  }

  const i = Math.min(actual, total - 1)   // por si la lista cambia de tamaño
  const ir = (n) => setActual((n + total) % total)
  const boton = 'absolute top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white opacity-80 transition hover:bg-black/70 hover:opacity-100'

  return (
    <div className={className}>
      <div role="region" aria-roledescription="carrusel" aria-label="Fotos del emprendimiento" tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'ArrowLeft') ir(i - 1); if (e.key === 'ArrowRight') ir(i + 1) }}
        onTouchStart={(e) => { inicioToque.current = e.touches[0].clientX }}
        onTouchEnd={(e) => {
          const dx = e.changedTouches[0].clientX - (inicioToque.current ?? 0)
          if (Math.abs(dx) > 40) ir(dx < 0 ? i + 1 : i - 1)
        }}
        className={`group relative overflow-hidden rounded bg-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-ueb-700 ${alto}`}>
        <div className="flex h-full transition-transform duration-300 ease-out" style={{ transform: `translateX(-${i * 100}%)` }}>
          {imagenes.map((img, n) => (
            <a key={img.id_imagen ?? img.ruta} href={urlArchivo(img.ruta)} target="_blank" rel="noreferrer"
              className="h-full w-full shrink-0" aria-hidden={n !== i} tabIndex={n === i ? 0 : -1} title="Ver foto completa">
              <img src={urlArchivo(img.ruta)} alt={`Foto ${n + 1} de ${total}`} loading={n === 0 ? 'eager' : 'lazy'}
                className="h-full w-full object-cover" />
            </a>
          ))}
        </div>

        {total > 1 && (
          <>
            <button type="button" onClick={() => ir(i - 1)} className={`${boton} left-2`} aria-label="Foto anterior">
              <ChevronLeft className="size-5" />
            </button>
            <button type="button" onClick={() => ir(i + 1)} className={`${boton} right-2`} aria-label="Foto siguiente">
              <ChevronRight className="size-5" />
            </button>
            <span className="absolute top-2 right-2 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-medium text-white">
              {i + 1} / {total}
            </span>
            <div className="absolute inset-x-0 bottom-2 flex justify-center gap-1.5">
              {imagenes.map((img, n) => (
                <button key={img.id_imagen ?? img.ruta} type="button" onClick={() => ir(n)} aria-label={`Ir a la foto ${n + 1}`}
                  className={`h-1.5 rounded-full transition-all ${n === i ? 'w-5 bg-white' : 'w-1.5 bg-white/55 hover:bg-white/80'}`} />
              ))}
            </div>
          </>
        )}
      </div>

      {miniaturas && total > 1 && (
        <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1">
          {imagenes.map((img, n) => (
            <button key={img.id_imagen ?? img.ruta} type="button" onClick={() => ir(n)} aria-label={`Ver foto ${n + 1}`}
              className={`size-14 shrink-0 overflow-hidden rounded transition ${n === i ? 'ring-2 ring-ueb-700 ring-offset-1' : 'opacity-60 hover:opacity-100'}`}>
              <img src={urlArchivo(img.ruta)} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
