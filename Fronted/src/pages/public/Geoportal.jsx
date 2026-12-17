import { Check, ChevronDown, Home, ImageOff, Menu, Search, UserRound, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api, { urlArchivo } from '../../api/axios'
import FichaEmprendimiento from '../../components/publico/FichaEmprendimiento'
import Logo from '../../components/publico/Logo'
import MapaGeoportal from '../../components/publico/MapaGeoportal'
import useCatalogo from '../../hooks/useCatalogo'

const SIN_FILTROS = { id_canton: '', id_parroquia: '', division: '', forma: '', tipo_produccion: '', canal: '' }
const TIPOS_PRODUCCION = ['Artesanal', 'Semi-industrial', 'Industrial']
const FORMAS = ['Familiar', 'Individual', 'Asociativo', 'Cooperativo', 'Microempresa', 'Pequeña empresa', 'Comunitario']
const CANALES = ['Venta directa', 'Tienda propia', 'Ferias', 'Intermediarios', 'Redes sociales / internet']

/** Grupo plegable del menú lateral. `marcado` = hay un filtro elegido dentro (se avisa aunque esté cerrado). */
function Grupo({ titulo, abierto: inicial = true, marcado = false, children }) {
  const [abierto, setAbierto] = useState(inicial)
  return (
    <div className="border-b border-slate-200">
      <button onClick={() => setAbierto(!abierto)} aria-expanded={abierto}
        className="flex w-full items-center justify-between gap-2 px-5 py-3.5 text-left font-semibold text-slate-900 hover:bg-slate-100">
        <span className="flex items-center gap-2">
          {titulo}
          {marcado && <span className="size-2 rounded-full bg-arcilla-600" aria-label="(con filtro)" />}
        </span>
        <ChevronDown className={`size-5 shrink-0 text-slate-500 transition ${abierto ? '' : '-rotate-90'}`} />
      </button>
      {abierto && <div className="px-3 pb-4">{children}</div>}
    </div>
  )
}

/** Opción seleccionable con su conteo. */
function Opcion({ activo, total, onClick, children }) {
  return (
    <button onClick={onClick} disabled={!total && !activo} aria-pressed={activo}
      className={`flex w-full items-start justify-between gap-3 rounded-md px-2.5 py-2 text-left text-[15px] leading-snug transition-colors
        ${activo ? 'bg-white font-semibold text-ueb-900 ring-1 ring-slate-300' : total ? 'text-slate-700 hover:bg-slate-100' : 'text-slate-400'}`}>
      <span className="flex items-start gap-2">
        {activo && <Check className="mt-0.5 size-4 shrink-0 text-arcilla-600" aria-hidden="true" />}
        {children}
      </span>
      <span className={`shrink-0 rounded-full px-2 text-sm tabular-nums ${activo ? 'bg-arcilla-100 text-arcilla-700' : 'text-slate-500'}`}>{total}</span>
    </button>
  )
}

/** Lista de opciones: muestra las que tienen emprendimientos; las de 0 se pliegan detrás de un botón. */
function Opciones({ items, activo, onElegir }) {
  const [verTodas, setVerTodas] = useState(false)
  const conDatos = items.filter((i) => i.total > 0 || i.valor === activo)
  const enCero = items.filter((i) => !i.total && i.valor !== activo)
  return (
    <>
      {conDatos.length === 0 && <p className="px-2.5 py-1 text-sm text-slate-500">Ninguna opción con los filtros actuales.</p>}
      {(verTodas ? [...conDatos, ...enCero] : conDatos).map((i) => (
        <Opcion key={i.valor} activo={activo === i.valor} total={i.total} onClick={() => onElegir(i.valor)}>{i.texto}</Opcion>
      ))}
      {enCero.length > 0 && (
        <button type="button" onClick={() => setVerTodas(!verTodas)}
          className="mt-1 px-2.5 py-1 text-sm text-slate-500 underline-offset-2 hover:text-ueb-900 hover:underline">
          {verTodas ? 'Ocultar las que no tienen' : `Ver ${enCero.length} más sin emprendimientos`}
        </button>
      )}
    </>
  )
}

export default function Geoportal() {
  const [params, setParams] = useSearchParams()
  const [emprendimientos, setEmprendimientos] = useState(null)
  const { datos: cantones } = useCatalogo('/cantones')
  const { datos: parroquias } = useCatalogo('/parroquias')
  const { datos: actividades } = useCatalogo('/actividades')

  const [filtros, setFiltros] = useState(SIN_FILTROS)
  const [texto, setTexto] = useState('')
  const [menu, setMenu] = useState(false)          // menú lateral en móvil
  const [enfoque, setEnfoque] = useState(null)     // { id, n } para volar al punto
  const ficha = params.get('e')                    // emprendimiento con la ficha abierta

  useEffect(() => {
    api.get('/emprendimientos').then(({ data }) => setEmprendimientos(data)).catch(() => setEmprendimientos([]))
  }, [])

  // Si se llega con ?parroquia=ID (desde «Nuestras parroquias» del inicio), abrir ya filtrado por esa parroquia.
  // Se aplica una sola vez, cuando llega la lista de parroquias; luego la persona puede quitar el filtro.
  const parroquiaInicial = params.get('parroquia')
  const [parroquiaAplicada, setParroquiaAplicada] = useState(false)
  if (parroquiaInicial && !parroquiaAplicada && parroquias.length) {
    const p = parroquias.find((x) => String(x.id_parroquia) === parroquiaInicial)
    if (p) setFiltros({ ...SIN_FILTROS, id_canton: String(p.id_canton), id_parroquia: String(p.id_parroquia) })
    setParroquiaAplicada(true)
  }

  // Si se llega con ?e=ID (desde un anuncio), centrar ese punto.
  useEffect(() => {
    if (ficha && emprendimientos) setEnfoque({ id: Number(ficha), n: Date.now() })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [emprendimientos])

  // División CIIU de cada actividad (las clases y grupos suben hasta su división).
  const divisionDe = useMemo(() => {
    const porId = Object.fromEntries(actividades.map((a) => [a.id_actividad, a]))
    return (id) => {
      let a = porId[id]
      while (a && a.nivel !== 'division') a = porId[a.id_padre]
      return a?.id_actividad ?? null
    }
  }, [actividades])
  const divisiones = actividades.filter((a) => a.nivel === 'division').sort((a, b) => a.codigo_ciiu.localeCompare(b.codigo_ciiu))

  const cambiar = (campo, valor) => setFiltros((f) => ({
    ...f, [campo]: f[campo] === valor ? '' : valor,
    ...(campo === 'id_canton' && { id_parroquia: '' }),   // la parroquia depende del cantón
  }))
  const hayFiltros = texto || Object.values(filtros).some(Boolean)

  // Filtro por texto y ubicación: base para los conteos de cada opción del menú.
  const enZona = useMemo(() => {
    const t = texto.trim().toLowerCase()
    return (emprendimientos ?? []).filter((e) =>
      (!filtros.id_canton || String(e.parroquia?.id_canton) === filtros.id_canton)
      && (!filtros.id_parroquia || String(e.id_parroquia) === filtros.id_parroquia)
      && (!t || e.nombre_emprendimiento.toLowerCase().includes(t)
        || e.productos?.some((p) => p.nombre.toLowerCase().includes(t))))
  }, [emprendimientos, filtros.id_canton, filtros.id_parroquia, texto])

  const visibles = useMemo(() => enZona.filter((e) =>
    (!filtros.division || String(divisionDe(e.id_actividad)) === filtros.division)
    && (!filtros.forma || e.forma_organizacion === filtros.forma)
    && (!filtros.tipo_produccion || e.tipo_produccion === filtros.tipo_produccion)
    && (!filtros.canal || e.canal_comercializacion === filtros.canal)), [enZona, filtros, divisionDe])

  const contar = (fn) => enZona.filter(fn).length
  const parroquiasDelCanton = parroquias.filter((p) => String(p.id_canton) === filtros.id_canton)

  const abrirFicha = (id) => setParams(id ? { e: String(id) } : {}, { replace: true })
  const irA = (e) => {
    setMenu(false)
    if (e.ubicaciones?.length) setEnfoque({ id: e.id_emprendimiento, n: Date.now() })
    else abrirFicha(e.id_emprendimiento)
  }

  return (
    <div className="flex h-full flex-col bg-slate-50">
      {/* ── Barra superior (igual que la del inicio) ───────────────── */}
      <header className="z-20 flex h-16 shrink-0 items-center gap-3 border-b border-slate-200 bg-white px-4 sm:px-6">
        <button className="-ml-1 rounded p-1.5 text-ueb-900 hover:bg-slate-100 lg:hidden" onClick={() => setMenu(!menu)} aria-label="Filtros">
          <Menu className="size-6" />
        </button>
        <Link to="/" aria-label="Volver al inicio"><Logo compacto /></Link>
        <div className="relative ml-auto w-full max-w-sm">
          <label htmlFor="buscar-geo" className="sr-only">Buscar emprendimiento o producto</label>
          <input id="buscar-geo" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Buscar emprendimiento o producto"
            className="w-full rounded-full border border-slate-300 bg-slate-50 py-2 pr-9 pl-4 text-[15px] text-slate-900 placeholder-slate-500 outline-none focus:border-ueb-700 focus:bg-white focus:ring-2 focus:ring-ueb-100" />
          {texto
            ? <button onClick={() => setTexto('')} aria-label="Borrar búsqueda" className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-slate-500 hover:text-slate-900"><X className="size-4" /></button>
            : <Search className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-slate-500" />}
        </div>
        <Link to="/" title="Inicio" className="hidden rounded-full p-2 text-slate-600 hover:bg-slate-100 hover:text-ueb-900 sm:block"><Home className="size-5" /></Link>
        <Link to="/admin/login" title="Administración" className="hidden rounded-full p-2 text-slate-600 hover:bg-slate-100 hover:text-ueb-900 sm:block">
          <UserRound className="size-5" />
        </Link>
      </header>

      <div className="relative flex min-h-0 flex-1">
        {/* ── Filtros y lista ─────────────────────────────────────────── */}
        <aside className={`absolute inset-y-0 left-0 z-[1100] flex w-80 max-w-[88vw] flex-col border-r border-slate-200 bg-slate-50 shadow-xl transition-transform
          lg:static lg:translate-x-0 lg:shadow-none ${menu ? 'translate-x-0' : '-translate-x-full'}`}>
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
            <div>
              <h1 className="font-serif text-2xl font-bold text-slate-900">Geoportal</h1>
              <p className="text-sm text-slate-600">
                {emprendimientos === null ? 'Cargando…' : `${visibles.length} de ${emprendimientos.length} emprendimientos`}
              </p>
            </div>
            {hayFiltros && (
              <button onClick={() => { setFiltros(SIN_FILTROS); setTexto('') }}
                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 hover:border-slate-400 hover:text-ueb-900">
                Quitar filtros
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto">
            <Grupo titulo="Ubicación" marcado={!!filtros.id_canton}>
              <div className="space-y-2 px-2">
                <select aria-label="Cantón" value={filtros.id_canton} onChange={(e) => setFiltros({ ...filtros, id_canton: e.target.value, id_parroquia: '' })}
                  className="campo">
                  <option value="">Todos los cantones</option>
                  {cantones.map((c) => <option key={c.id_canton} value={c.id_canton}>{c.nombre}</option>)}
                </select>
                <select aria-label="Parroquia" value={filtros.id_parroquia} onChange={(e) => setFiltros({ ...filtros, id_parroquia: e.target.value })}
                  disabled={!filtros.id_canton} className="campo">
                  <option value="">{filtros.id_canton ? 'Todas las parroquias' : 'Elija primero un cantón'}</option>
                  {parroquiasDelCanton.map((p) => <option key={p.id_parroquia} value={p.id_parroquia}>{p.nombre} ({p.tipo})</option>)}
                </select>
              </div>
            </Grupo>

            <Grupo titulo="Tipo de negocio" marcado={!!filtros.division}>
              <Opciones activo={filtros.division} onElegir={(v) => cambiar('division', v)}
                items={divisiones.map((d) => ({ valor: String(d.id_actividad), texto: d.nombre,
                  total: contar((e) => divisionDe(e.id_actividad) === d.id_actividad) }))} />
            </Grupo>

            <Grupo titulo="Forma de organización" abierto={false} marcado={!!filtros.forma}>
              <Opciones activo={filtros.forma} onElegir={(v) => cambiar('forma', v)}
                items={FORMAS.map((f) => ({ valor: f, texto: f, total: contar((e) => e.forma_organizacion === f) }))} />
            </Grupo>

            <Grupo titulo="Tipo de producción" abierto={false} marcado={!!filtros.tipo_produccion}>
              <Opciones activo={filtros.tipo_produccion} onElegir={(v) => cambiar('tipo_produccion', v)}
                items={TIPOS_PRODUCCION.map((x) => ({ valor: x, texto: x, total: contar((e) => e.tipo_produccion === x) }))} />
            </Grupo>

            <Grupo titulo="Canal de venta" abierto={false} marcado={!!filtros.canal}>
              <Opciones activo={filtros.canal} onElegir={(v) => cambiar('canal', v)}
                items={CANALES.map((c) => ({ valor: c, texto: c, total: contar((e) => e.canal_comercializacion === c) }))} />
            </Grupo>

            <Grupo titulo={`Emprendimientos (${visibles.length})`}>
              {emprendimientos === null ? <p className="px-2.5 text-sm text-slate-500">Cargando…</p>
                : visibles.length === 0 ? <p className="px-2.5 text-sm text-slate-500">Ningún emprendimiento coincide con los filtros.</p>
                : (
                  <ul>
                    {visibles.map((e) => (
                      <li key={e.id_emprendimiento}>
                        <button onClick={() => irA(e)}
                          className="flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left hover:bg-slate-100">
                          {e.imagenes?.[0]
                            ? <img src={urlArchivo(e.imagenes[0].ruta)} alt="" className="size-11 shrink-0 rounded object-cover" />
                            : <span className="flex size-11 shrink-0 items-center justify-center rounded bg-slate-200"><ImageOff className="size-4 text-slate-400" /></span>}
                          <span className="min-w-0">
                            <span className="block truncate font-medium text-slate-900">{e.nombre_emprendimiento}</span>
                            <span className="block truncate text-sm text-slate-500">{e.parroquia?.nombre} · {e.parroquia?.canton?.nombre}</span>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
            </Grupo>
          </div>
        </aside>        {menu && <div className="absolute inset-0 z-[1050] bg-slate-950/40 lg:hidden" onClick={() => setMenu(false)} />}

        {/* ── Mapa ───────────────────────────────────────────────────── */}
        <main className="relative min-w-0 flex-1">
          <MapaGeoportal emprendimientos={visibles} enfoque={enfoque} onVerFicha={abrirFicha} />
          {ficha && (
            <FichaEmprendimiento id={ficha} onCerrar={() => abrirFicha(null)} />
          )}
          {hayFiltros && (
            <div className="pointer-events-none absolute bottom-6 left-1/2 z-[500] -translate-x-1/2 rounded-full bg-slate-900/80 px-4 py-1.5 text-sm text-white">
              {visibles.length} de {emprendimientos?.length ?? 0} emprendimientos
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
