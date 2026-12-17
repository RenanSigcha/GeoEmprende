import {
  ArrowRight, Check, ChevronUp, Mail, MapPin, Megaphone, Menu, MessageCircle, Target, UserRound, Users, X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { urlArchivo } from '../../api/axios'
import Logo from '../../components/publico/Logo'
import FranjaParroquias from '../../components/publico/FranjaParroquias'
import PortadaCarrusel from '../../components/publico/PortadaCarrusel'
import ProductosParroquias from '../../components/publico/ProductosParroquias'
import TarjetaAnuncio from '../../components/publico/TarjetaAnuncio'
import { SITIO } from '../../config/sitio'

const ENLACES = [
  { texto: 'Inicio', a: '#inicio' },
  { texto: 'Plataforma', a: '#plataforma' },
  { texto: 'Productos', a: '#productos' },
  { texto: 'Anuncios', a: '#anuncios' },
  { texto: 'Conócenos', a: '#conocenos' },
  { texto: 'Equipo', a: '#equipo' },
]

/** Enlace que sirve tanto para anclas de esta página (#…) como para rutas. */
function Enlace({ a, className, children, onClick }) {
  return a.startsWith('#')
    ? <a href={a} className={className} onClick={onClick}>{children}</a>
    : <Link to={a} className={className} onClick={onClick}>{children}</Link>
}

function Titulo({ children, claro = false, className = '' }) {
  return (
    <h2 className={`revelar font-serif text-4xl font-bold sm:text-5xl ${claro ? 'text-white' : 'text-slate-900'} ${className}`}>
      {children}
    </h2>
  )
}

function Cabecera() {
  const [abierto, setAbierto] = useState(false)
  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white">
      <div className="flex h-20 w-full items-center gap-6 px-4 sm:px-6">
        <a href="#inicio"><Logo compacto /></a>
        <nav className="mx-auto hidden items-center gap-8 text-base text-slate-700 lg:flex">
          {ENLACES.map((e) => (
            <Enlace key={e.a} a={e.a}
              className="relative py-2 transition after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:scale-x-0 after:bg-arcilla-600 after:transition hover:text-ueb-900 hover:after:scale-x-100">
              {e.texto}
            </Enlace>
          ))}
        </nav>
        <div className="hidden items-center gap-4 lg:flex">
          <Link to="/geoportal"
            className="flex items-center gap-2 rounded bg-ueb-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-ueb-700">
            Geoportal <ArrowRight className="size-4" />
          </Link>
          <Link to="/admin/login" title="Administración" className="rounded-full p-2 text-slate-600 hover:bg-slate-100 hover:text-ueb-900">
            <UserRound className="size-5" />
          </Link>
        </div>
        <button className="ml-auto rounded p-2 text-ueb-900 lg:hidden" onClick={() => setAbierto(!abierto)} aria-label="Menú">
          {abierto ? <X className="size-6" /> : <Menu className="size-6" />}
        </button>
      </div>
      {abierto && (
        <nav className="flex flex-col border-t border-slate-100 bg-white px-4 py-2 lg:hidden">
          {ENLACES.map((e) => (
            <Enlace key={e.a} a={e.a} className="border-b border-slate-100 py-3 text-slate-700" onClick={() => setAbierto(false)}>
              {e.texto}
            </Enlace>
          ))}
          <Link to="/geoportal" className="py-3 font-semibold text-ueb-900">Geoportal →</Link>
          <Link to="/admin/login" className="py-3 text-sm text-slate-500">Administración</Link>
        </nav>
      )}
    </header>
  )
}

function BotonSubir() {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const alDesplazar = () => setVisible(window.scrollY > 600)
    window.addEventListener('scroll', alDesplazar, { passive: true })
    return () => window.removeEventListener('scroll', alDesplazar)
  }, [])
  return (
    <a href="#inicio" aria-label="Volver arriba"
      className={`fixed right-6 bottom-6 z-40 flex size-12 items-center justify-center rounded-full bg-white text-ueb-900 shadow-md ring-1 ring-slate-200 transition hover:-translate-y-0.5
        ${visible ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>
      <ChevronUp className="size-6" />
    </a>
  )
}

/** Integrante del equipo: rol, nombre, profesión (sin etiqueta) y, en líneas aparte, «Carrera:» o «Institución:». La facultad va arriba, una sola vez. */
function TarjetaIntegrante({ persona: p, n = 0 }) {
  const datos = [['Carrera', p.carrera], ['Institución', p.institucion]].filter(([, v]) => v)
  return (
    <article style={{ '--i': n % 3 }}
      className={`revelar border-t-2 pt-5 ${p.destacado ? 'border-arcilla-600' : 'border-slate-200'}`}>
      <p className={`text-sm font-semibold ${p.destacado ? 'text-arcilla-700' : 'text-slate-500'}`}>{p.rol}</p>
      <h3 className="mt-1 font-serif text-xl leading-snug font-semibold text-slate-900">{p.nombre}</h3>
      {p.profesion && <p className="mt-1.5 text-[15px] leading-relaxed text-slate-700">{p.profesion}</p>}
      <dl className="mt-1 space-y-1 text-[15px] leading-relaxed text-slate-600">
        {datos.map(([k, v]) => (
          <div key={k}>
            <dt className="inline font-semibold text-slate-700">{k}: </dt>
            <dd className="inline">{v}</dd>
          </div>
        ))}
      </dl>
    </article>
  )
}

export default function Inicio() {
  const [emprendimientos, setEmprendimientos] = useState([])
  const [anuncios, setAnuncios] = useState(null)
  // La última galería se guarda en el navegador: al actualizar, la portada arranca con la foto ya conocida
  // (normalmente ya en caché) sin esperar la respuesta de /galeria.
  const [galeria, setGaleria] = useState(() => {
    try { return JSON.parse(localStorage.getItem('galeriaPortada')) } catch { return null }
  })
  const [sitio, setSitio] = useState({ foto_grupo: null, visitas: null, integrantes: [] })

  useEffect(() => {
    api.get('/emprendimientos').then(({ data }) => setEmprendimientos(data)).catch(() => {})
    api.get('/galeria').then(({ data }) => {
      setGaleria(data)
      try { localStorage.setItem('galeriaPortada', JSON.stringify(data)) } catch { /* sin espacio: no pasa nada */ }
    }).catch(() => setGaleria((g) => g ?? {}))
    api.get('/anuncios', { params: { limite: 12 } }).then(({ data }) => setAnuncios(data)).catch(() => setAnuncios([]))

    // Contador de visitas: se cuenta una vez por sesión del navegador (el servidor, una por visitante y día).
    const leerSitio = () => api.get('/sitio').then(({ data }) => setSitio(data)).catch(() => {})
    if (sessionStorage.getItem('visitaContada')) {
      leerSitio()
    } else {
      api.post('/visitas').then(() => sessionStorage.setItem('visitaContada', '1')).catch(() => {}).finally(leerSitio)
    }
  }, [])

  // Solo cifras que dicen algo del territorio (los anuncios y las visitas no van en la portada).
  const cifras = emprendimientos.length ? [
    { valor: emprendimientos.length, texto: 'emprendimientos' },
    { valor: new Set(emprendimientos.flatMap((e) => (e.productos ?? []).map((p) => p.id_producto))).size, texto: 'productos' },
    { valor: new Set(emprendimientos.map((e) => e.id_parroquia)).size, texto: 'parroquias rurales' },
  ] : []

  return (
    <div className="bg-white text-slate-800">
      <a href="#plataforma"
        className="sr-only z-[100] rounded bg-white px-4 py-2 font-semibold text-ueb-900 focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Saltar al contenido
      </a>
      <Cabecera />

      {/* ── Portada ─────────────────────────────────────────────────── */}
      <PortadaCarrusel galeria={galeria} cifras={cifras} />

      {/* ── Plataforma informativa ──────────────────────────────────── */}
      <section id="plataforma" className="scroll-mt-20 pt-24 pb-24">
        <Titulo className="mx-auto max-w-7xl px-4">Plataforma informativa</Titulo>
        {/* La investigación lleva la foto del grupo; geoportal y metodología van al lado como lista, no como tarjetas iguales */}
        <div className="mx-auto mt-12 grid max-w-7xl grid-cols-1 gap-10 px-4 lg:grid-cols-[7fr_5fr] lg:gap-16">
          {(() => {
            const [inv, ...resto] = SITIO.tarjetas
            return (
              <>
                <article className="revelar group">
                  {sitio.foto_grupo && (
                    <div className="aspect-[3/2] overflow-hidden rounded-sm bg-slate-200">
                      <img src={urlArchivo(sitio.foto_grupo)} alt="Integrantes del grupo de investigación de la UEB" className="h-full w-full object-cover" />
                    </div>
                  )}
                  <h3 className="mt-6 font-serif text-3xl font-semibold text-slate-900">{inv.titulo}</h3>
                  <p className="mt-3 max-w-[60ch] leading-relaxed text-slate-600">{inv.texto}</p>
                  <Enlace a={inv.enlace.a} className="mt-4 inline-flex items-center gap-2 font-semibold text-ueb-900 underline decoration-arcilla-600/40 decoration-2 underline-offset-4 hover:decoration-arcilla-600">
                    {inv.enlace.texto} <ArrowRight className="size-4" />
                  </Enlace>
                </article>
                <div className="flex flex-col lg:pt-2">
                  {resto.map((t, i) => (
                    <article key={t.titulo} style={{ '--i': i + 1 }}
                      className={`revelar py-8 first:pt-0 ${i > 0 ? 'border-t border-slate-200' : ''}`}>
                      <h3 className="font-serif text-3xl font-semibold text-slate-900">{t.titulo}</h3>
                      <p className="mt-3 leading-relaxed text-slate-600">{t.texto}</p>
                      <Enlace a={t.enlace.a}
                        className={i === 0
                          ? 'mt-5 inline-flex items-center gap-2 rounded bg-ueb-900 px-5 py-3 font-semibold text-white transition hover:bg-ueb-700'
                          : 'mt-4 inline-flex items-center gap-2 font-semibold text-ueb-900 underline decoration-arcilla-600/40 decoration-2 underline-offset-4 hover:decoration-arcilla-600'}>
                        {t.enlace.texto} <ArrowRight className="size-4" />
                      </Enlace>
                    </article>
                  ))}
                </div>
              </>
            )
          })()}
        </div>

        {/* Datos del proyecto de investigación */}
        <div className="mx-auto mt-20 grid max-w-7xl grid-cols-1 gap-12 px-4 lg:grid-cols-[2fr_3fr]">
          <div className="revelar">
            <p className="text-sm font-semibold text-arcilla-700">Proyecto de investigación</p>
            <h3 className="mt-3 font-serif text-2xl leading-snug font-semibold text-balance text-slate-900 sm:text-3xl">
              {SITIO.proyecto.nombre}
            </h3>
            <div className="mt-8 rounded bg-paramo-50 px-6 py-5">
              <p className="flex items-center gap-2 text-sm font-semibold text-paramo-700">
                <Target className="size-4" /> Objetivo
              </p>
              <p className="mt-2 leading-relaxed text-slate-700">{SITIO.proyecto.objetivo}</p>
            </div>
            <p className="mt-8 text-sm font-semibold text-slate-900">Grupos de investigación participantes</p>
            <ul className="mt-3 space-y-2">
              {SITIO.proyecto.grupos.map((g) => (
                <li key={g} className="flex items-start gap-3 text-slate-700">
                  <Users className="mt-0.5 size-5 shrink-0 text-slate-500" /> {g}
                </li>
              ))}
            </ul>
          </div>
          <div className="revelar" style={{ '--i': 1 }}>
            <h3 className="font-serif text-2xl font-semibold text-slate-900">Resumen del proyecto</h3>
            {SITIO.proyecto.resumen.map((p) => (
              <p key={p.slice(0, 30)} className="mt-5 max-w-[68ch] leading-relaxed text-pretty text-slate-600">{p}</p>
            ))}
            <p className="mt-8 text-sm font-semibold text-slate-900">Parroquias rurales del cantón Guaranda</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {SITIO.proyecto.parroquias.map((p) => (
                <span key={p} className="flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-4 py-2 text-sm text-slate-800">
                  <MapPin className="size-4 text-arcilla-600" /> {p}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Nuestras parroquias: franja de fotos ──────────────────────── */}
      {emprendimientos.length > 0 && (
        <section id="territorio" aria-labelledby="titulo-territorio" className="mx-auto max-w-7xl px-4 pb-24">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="titulo-territorio" className="revelar font-serif text-4xl font-bold text-slate-900 sm:text-5xl">Nuestras parroquias</h2>
            <Link to="/geoportal" className="revelar inline-flex items-center gap-2 font-semibold text-ueb-900 hover:underline">
              Abrir el geoportal <ArrowRight className="size-4" />
            </Link>
          </div>
          <FranjaParroquias emprendimientos={emprendimientos} galeria={galeria} />
        </section>
      )}

      {/* ── Productos de las parroquias ─────────────────────────────── */}
      <section id="productos" className="scroll-mt-20 mx-auto max-w-7xl px-4 pb-24">
        <div className="max-w-3xl">
          <Titulo>Productos de nuestras parroquias</Titulo>
          <p className="mt-4 text-lg text-slate-600">{SITIO.parroquias}</p>
        </div>
        {galeria === null
          ? <p className="mt-10 text-center text-slate-500">Cargando productos…</p>
          : <ProductosParroquias datos={galeria} />}
      </section>

      {/* ── Anuncios ────────────────────────────────────────────────── */}
      <section id="anuncios" className={`scroll-mt-20 bg-arcilla-50 ${anuncios?.length ? 'py-24' : 'py-16'}`}>
        <div className="mx-auto max-w-7xl px-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <Titulo>Anuncios de los emprendimientos</Titulo>
            {anuncios?.length > 0 && (
              <p className="max-w-sm text-slate-600">Productos, ofertas y novedades. Puede dar «me gusta» y comentar sin registrarse.</p>
            )}
          </div>
          {anuncios === null ? (
            <p className="mt-10 text-slate-500">Cargando anuncios…</p>
          ) : anuncios.length === 0 ? (
            <div className="mt-8 flex flex-col gap-5 rounded bg-white p-6 ring-1 ring-arcilla-100 sm:flex-row sm:items-center sm:justify-between sm:p-8">
              <div className="flex items-start gap-4">
                <Megaphone className="mt-1 size-6 shrink-0 text-arcilla-600" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-slate-900">Aún no hay anuncios publicados</p>
                  <p className="mt-1 max-w-xl text-slate-600">
                    Cuando los emprendimientos publiquen ofertas o novedades, aparecerán aquí. Mientras tanto, puede ver dónde están y qué producen.
                  </p>
                </div>
              </div>
              <Link to="/geoportal"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded border border-ueb-900 px-5 py-3 font-semibold text-ueb-900 transition hover:bg-ueb-900 hover:text-white">
                Ir al geoportal <ArrowRight className="size-4" />
              </Link>
            </div>
          ) : (
            <div className="mt-12 grid grid-cols-1 items-start gap-8 md:grid-cols-2 lg:grid-cols-3">
              {anuncios.map((a) => <TarjetaAnuncio key={a.id_anuncio} anuncio={a} conEmprendimiento />)}
            </div>
          )}
        </div>
      </section>

      {/* ── Conócenos ───────────────────────────────────────────────── */}
      <section id="conocenos" className="scroll-mt-20 mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-24 lg:grid-cols-2">
        <div>
          <p className="text-sm font-semibold text-arcilla-700">{SITIO.institucion}</p>
          <Titulo className="mt-3">Conócenos</Titulo>
          <p className="mt-6 text-justify text-lg leading-relaxed text-slate-600">{SITIO.conocenos}</p>
          <Link to="/geoportal"
            className="mt-10 inline-flex items-center gap-2 rounded bg-ueb-900 px-6 py-3.5 font-semibold text-white transition hover:bg-ueb-700">
            Explorar el geoportal <ArrowRight className="size-5" />
          </Link>
        </div>
        <ul className="revelar divide-y divide-slate-200 border-y border-slate-200" style={{ '--i': 1 }}>
          {SITIO.destacados.map((d) => (
            <li key={d} className="flex items-start gap-4 py-5 text-lg text-slate-700">
              <span className="mt-1 flex size-6 shrink-0 items-center justify-center rounded-full bg-paramo-100 text-paramo-700">
                <Check className="size-4" strokeWidth={3} />
              </span>
              {d}
            </li>
          ))}
        </ul>
      </section>

      {/* ── Integrantes del proyecto ────────────────────────────────── */}
      <section id="equipo" className="scroll-mt-20 bg-slate-100 py-24">
        <div className="mx-auto max-w-7xl px-4">
          <Titulo>Integrantes del proyecto</Titulo>
          <p className="mt-4 max-w-3xl text-lg leading-relaxed text-slate-600">
            Facultad de Ciencias Administrativas, Gestión Empresarial e Informática · Universidad Estatal de Bolívar
          </p>
          <div className="mt-12 grid grid-cols-1 gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {(sitio.integrantes ?? []).map((p, i) => (
              <TarjetaIntegrante key={`${p.rol}-${p.nombre}`} persona={p} n={i} />
            ))}
          </div>
        </div>
      </section>

      {/* ── Pie ─────────────────────────────────────────────────────── */}
      <footer className="bg-ueb-900 text-slate-300">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-14 md:grid-cols-3">
          <div>
            <Logo tono="claro" compacto />
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-slate-400">
              Guaranda emprende, transforma y progresa. Emprendimientos de transformación de productos de las parroquias rurales del cantón Guaranda.
            </p>
          </div>
          <div>
            <h4 className="font-serif text-xl font-semibold text-white">Navegación</h4>
            <ul className="mt-4 space-y-2 text-sm">
              {[...ENLACES, { texto: 'Geoportal', a: '/geoportal' }].map((e) => (
                <li key={e.texto}><Enlace a={e.a} className="hover:text-white">{e.texto}</Enlace></li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="font-serif text-xl font-semibold text-white">{SITIO.institucion}</h4>
            <p className="mt-4 text-sm leading-relaxed">Grupo de investigación<br />Guaranda, provincia Bolívar, Ecuador</p>
          </div>
        </div>
        <p className="border-t border-white/10 py-5 text-center text-sm text-slate-400">
          © {new Date().getFullYear()} {SITIO.institucion}
          {sitio.visitas != null && <> · {sitio.visitas.toLocaleString('es-EC')} visitas</>}
          <span className="mt-1 block">
            Desarrollado por <span className="font-semibold text-slate-200">Ing. Renan Sigcha</span> · Ingeniero de Software
          </span>
          <span className="mt-1 flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
            <a href="renansigcha12@gmail.com" className="inline-flex items-center gap-1.5 hover:text-white hover:underline">
              <Mail className="size-4" aria-hidden="true" /> renansigcha12@gmail.com
            </a>
            <a href="https://wa.me/593980455953" target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-white hover:underline">
              <MessageCircle className="size-4" aria-hidden="true" /> Escríbeme por WhatsApp
            </a>
            <a href="https://github.com/RenanSigcha" target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-white hover:underline">
              <svg viewBox="0 0 24 24" fill="currentColor" className="size-4" aria-hidden="true">
                <path d="M12 .5C5.65.5.5 5.65.5 12a11.5 11.5 0 0 0 7.86 10.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.38-5.26 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
              </svg>
              GitHub
            </a>
          </span>
        </p>
      </footer>

      <BotonSubir />
    </div>
  )
}
