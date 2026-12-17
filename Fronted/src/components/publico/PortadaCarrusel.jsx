// Portada del sitio público en dos mitades: a la izquierda el texto de bienvenida (fondo azul UEB)
// y a la derecha SOLO el carrusel de fotos que cambian solas.
// Las fotos salen de /galeria: SOLO las que se suben en Panel → Parroquias.
import { ArrowRight, Pause, Play } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { urlArchivo } from '../../api/axios'
import { SITIO } from '../../config/sitio'
import { contar } from '../../movimiento'

const SEGUNDOS = 6
const MAXIMO = 20 // fotos en la portada (más serían demasiados puntos)

/** Solo las fotos que el administrador sube en Panel → Parroquias (las de los emprendimientos no van en la portada). */
function armarFotos({ parroquias = [] }) {
  return parroquias.map((f) => ({
    clave: `p${f.id_imagen}`, ruta: f.ruta, titulo: f.descripcion || f.parroquia?.nombre, lugar: f.parroquia?.nombre,
  })).slice(0, MAXIMO)
}

/** Número que cuenta desde 0 la primera vez que tiene valor. */
function Cifra({ valor }) {
  const ref = useRef(null)
  const hecho = useRef(false)
  useEffect(() => {
    if (!valor || hecho.current) return
    hecho.current = true
    contar(ref.current, valor, 1600)
  }, [valor])
  return <span ref={ref}>0</span>
}

export default function PortadaCarrusel({ galeria, cifras }) {
  const fotos = useMemo(() => armarFotos(galeria ?? {}), [galeria])
  const [actual, setActual] = useState(0)
  const [pausado, setPausado] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
  const total = fotos.length
  const i = total ? actual % total : 0

  useEffect(() => {
    if (total < 2 || pausado) return undefined
    const t = setTimeout(() => setActual((n) => (n + 1) % total), SEGUNDOS * 1000)
    return () => clearTimeout(t)
  }, [actual, total, pausado])

  // Solo se descargan la foto que se ve y la siguiente (antes bajaban las 12 de golpe y la primera hacía fila).
  const [hasta, setHasta] = useState(1)
  if (i + 1 > hasta) setHasta(i + 1)

  const vista = fotos[i]

  return (
    <section id="inicio" className="relative isolate scroll-mt-20 bg-ueb-900 text-white lg:flex lg:min-h-[44rem]">
      {/* Mitad izquierda: texto */}
      <div className="relative z-10 flex items-center px-4 py-16 sm:px-10 lg:w-[50%] lg:py-20 xl:pl-[max(2.5rem,calc((100vw-80rem)/2+1rem))] xl:pr-6">
        <div className="w-full max-w-2xl">
          <p className="entrar text-base font-medium text-maiz-100" style={{ '--i': 1 }}>
            {SITIO.bienvenida.etiqueta}
          </p>
          <h1 style={{ '--i': 2 }} className="entrar mt-6 font-serif text-5xl leading-[1.04] font-bold sm:text-6xl">
            {SITIO.bienvenida.titulo}
          </h1>
          <p className="entrar mt-6 text-lg leading-relaxed text-slate-100" style={{ '--i': 3 }}>{SITIO.bienvenida.texto}</p>
          <div className="entrar mt-10 flex flex-wrap gap-4" style={{ '--i': 4 }}>
            <Link to="/geoportal"
              className="flex items-center gap-2 rounded bg-white px-6 py-3.5 font-semibold text-ueb-900 transition hover:bg-slate-100">
              {SITIO.bienvenida.boton} <ArrowRight className="size-5" />
            </Link>
            <a href="#productos" className="rounded border border-white/70 px-6 py-3.5 font-semibold text-white transition hover:bg-white/15">
              Ver productos
            </a>
          </div>
          {cifras?.length > 0 && (
            <dl style={{ '--i': 5 }} className="entrar mt-12 flex flex-wrap gap-x-10 gap-y-4 border-t border-white/25 pt-6">
              {cifras.map(({ valor, texto }) => (
                <div key={texto} className="flex items-baseline gap-2">
                  <dt className="order-2 text-[15px] text-slate-200">{texto}</dt>
                  <dd className="font-serif text-3xl font-semibold tabular-nums"><Cifra valor={valor} /></dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>

      {/* Mitad derecha: solo el carrusel de fotos */}
      <div aria-roledescription="carrusel" aria-label="Fotos de las parroquias"
        className="relative isolate h-80 overflow-hidden sm:h-[28rem] lg:absolute lg:inset-y-0 lg:right-0 lg:left-[26%] lg:h-auto [mask-image:linear-gradient(to_bottom,transparent_0%,rgba(0,0,0,.35)_12%,black_30%)] lg:[mask-image:linear-gradient(to_right,transparent_0%,rgba(0,0,0,.04)_8%,rgba(0,0,0,.14)_16%,rgba(0,0,0,.3)_24%,rgba(0,0,0,.5)_32%,rgba(0,0,0,.7)_40%,rgba(0,0,0,.86)_48%,rgba(0,0,0,.96)_56%,black_64%)]">
        {fotos.map((f, n) => n <= hasta && (
          <img key={f.clave} src={urlArchivo(f.ruta)} alt="" aria-hidden="true"
            fetchPriority={n === 0 ? 'high' : 'low'} decoding="async"
            className={`absolute inset-0 -z-20 h-full w-full object-cover transition-opacity duration-[1400ms] ease-out ${n === i ? 'portada-activa opacity-100' : 'opacity-0'}`} />
        ))}
        {/* Sombra abajo para que se lean el nombre de la foto y los puntos */}
        <div className="absolute inset-x-0 bottom-0 -z-10 h-32 bg-gradient-to-t from-black/60 to-transparent lg:left-[40%]" />

        {total > 0 && (
          <div className="absolute inset-x-0 bottom-4 flex items-center justify-between gap-4 px-5 lg:left-[45%]">
            <p className="truncate text-sm text-white [text-shadow:0_1px_6px_rgba(0,0,0,.5)]" aria-live="polite">
              {vista?.titulo}{vista?.lugar && vista.lugar !== vista.titulo ? ` · ${vista.lugar}` : ''}
            </p>
            {total > 1 && (
              <div className="flex shrink-0 items-center gap-1">
                <span className="text-sm text-white tabular-nums sm:hidden">{i + 1} / {total}</span>
                {fotos.map((f, n) => (
                  <button key={f.clave} type="button" onClick={() => setActual(n)}
                    aria-label={`Ver foto ${n + 1} de ${total}`} aria-current={n === i}
                    className="hidden size-7 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-white sm:flex">
                    <span className={`block rounded-full transition-all ${n === i ? 'size-3 bg-white' : 'size-2 bg-white/60 hover:bg-white/85'}`} />
                  </button>
                ))}
                <button type="button" onClick={() => setPausado(!pausado)} aria-label={pausado ? 'Reanudar fotos' : 'Pausar fotos'}
                  className="ml-1 rounded-full bg-black/40 p-1.5 text-white hover:bg-black/60">
                  {pausado ? <Play className="size-3.5" /> : <Pause className="size-3.5" />}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
