import { ChevronDown, FileSpreadsheet, FileText } from 'lucide-react'
import { useEffect, useState } from 'react'
import api, { descargar as descargarArchivo, mensajeError } from '../../api/axios'
import { Boton, Cargando, Casilla, EncabezadoPagina, Selector, Tarjeta } from '../../components/ui'
import { useAvisos } from '../../context/Avisos'
import useCatalogo from '../../hooks/useCatalogo'

const SECCIONES = [
  { id: 'territoriales', texto: 'Territoriales' },
  { id: 'economicos', texto: 'Económicos' },
  { id: 'sociales', texto: 'Sociales' },
]

/** Una cifra de la franja de resumen (sin íconos ni cajas sueltas). */
function Cifra({ titulo, valor, detalle }) {
  return (
    <div className="bg-white px-5 py-4">
      <p className="text-sm text-slate-600">{titulo}</p>
      <p className="mt-1 text-3xl font-semibold text-slate-900 tabular-nums">{valor}</p>
      {detalle && <p className="mt-0.5 text-sm text-slate-500">{detalle}</p>}
    </div>
  )
}

/**
 * Barras horizontales: filas [{etiqueta, total, porcentaje}].
 * Las opciones en 0 no se dibujan: se nombran juntas en una línea al final.
 */
function Barras({ filas, color = 'bg-marca-600' }) {
  const conDatos = filas.filter((f) => f.total > 0)
  const enCero = filas.filter((f) => !f.total)
  const max = Math.max(1, ...conDatos.map((f) => f.total))
  if (!conDatos.length) return <p className="text-sm text-slate-500">Sin datos con estos filtros.</p>
  return (
    <>
      <ul className="space-y-3">
        {conDatos.map((f) => (
          <li key={f.etiqueta} className="text-sm">
            <div className="mb-1 flex justify-between gap-3">
              <span className="text-slate-800">{f.etiqueta}</span>
              <span className="shrink-0 font-semibold text-slate-900 tabular-nums">
                {f.total} <span className="font-normal text-slate-500">· {f.porcentaje}%</span>
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-100">
              <div className={`barra-crecer h-2 rounded-full ${color}`} style={{ width: `${(f.total / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
      {enCero.length > 0 && (
        <p className="mt-4 border-t border-slate-100 pt-3 text-sm text-slate-500">
          Sin emprendimientos: {enCero.map((f) => f.etiqueta).join(', ')}.
        </p>
      )}
    </>
  )
}

/** Barra única partida en dos o más tramos (para repartos que suman 100 %). */
function Reparto({ filas }) {
  const colores = ['bg-marca-600', 'bg-arcilla-600', 'bg-maiz-600', 'bg-paramo-600']
  const total = filas.reduce((s, f) => s + f.total, 0)
  if (!total) return <p className="text-sm text-slate-500">Sin datos con estos filtros.</p>
  return (
    <>
      <div className="flex h-3 overflow-hidden rounded-full bg-slate-100">
        {filas.map((f, i) => f.total > 0 && (
          <div key={f.etiqueta} className={colores[i % colores.length]} style={{ width: `${(f.total / total) * 100}%` }} />
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
        {filas.map((f, i) => (
          <li key={f.etiqueta} className="flex items-center gap-2">
            <span className={`size-2.5 rounded-full ${colores[i % colores.length]}`} aria-hidden="true" />
            <span className="text-slate-700">{f.etiqueta}</span>
            <span className="font-semibold text-slate-900 tabular-nums">{f.total}</span>
            <span className="text-slate-500">({f.porcentaje}%)</span>
          </li>
        ))}
      </ul>
    </>
  )
}

function ListaEmprendimientos({ titulo, datos }) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-slate-700">{titulo} <span className="font-normal text-slate-500">({datos.total})</span></h3>
      {!datos.lista.length ? <p className="mt-2 text-sm text-slate-500">Ninguno con estos filtros.</p> : (
        <ul className="mt-2 max-h-60 divide-y divide-slate-100 overflow-y-auto text-sm">
          {datos.lista.map((e, i) => (
            <li key={i} className="py-2">
              <span className="font-medium text-slate-900">{e.nombre}</span>
              <span className="block text-slate-500">{e.parroquia} · {e.canton}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function Seccion({ id, numero, titulo, children }) {
  return (
    <section id={id} className="mb-10 scroll-mt-4">
      <h2 className="mb-4 flex items-baseline gap-2 font-serif text-2xl font-semibold text-slate-900">
        <span className="text-slate-400">{numero}.</span> {titulo}
      </h2>
      {children}
    </section>
  )
}

/** Parroquias con emprendimientos en barras; las que tienen 0 quedan plegadas en una lista aparte. */
function PorParroquia({ parroquias }) {
  const [verCero, setVerCero] = useState(false)
  const conDatos = parroquias.filter((p) => p.total > 0)
  const enCero = parroquias.filter((p) => !p.total)
  const max = Math.max(1, ...conDatos.map((p) => p.total))
  return (
    <div>
      {!conDatos.length ? <p className="text-sm text-slate-500">Ninguna parroquia tiene emprendimientos con estos filtros.</p> : (
        <ul className="space-y-3">
          {conDatos.map((p) => (
            <li key={`${p.canton}-${p.parroquia}`} className="text-sm">
              <div className="mb-1 flex justify-between gap-3">
                <span className="text-slate-800">{p.parroquia} <span className="text-slate-500">· {p.canton} · {p.tipo}</span></span>
                <span className="font-semibold text-slate-900 tabular-nums">{p.total}</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100">
                <div className="barra-crecer h-2 rounded-full bg-arcilla-600" style={{ width: `${(p.total / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
      {enCero.length > 0 && (
        <div className="mt-4 border-t border-slate-100 pt-3">
          <button type="button" onClick={() => setVerCero(!verCero)} aria-expanded={verCero}
            className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-ueb-900">
            <ChevronDown className={`size-4 transition-transform ${verCero ? 'rotate-180' : ''}`} />
            {verCero ? 'Ocultar' : 'Ver'} las {enCero.length} parroquias sin emprendimientos
          </button>
          {verCero && (
            <ul className="mt-3 grid grid-cols-1 gap-x-6 gap-y-1 text-sm text-slate-500 sm:grid-cols-2">
              {enCero.map((p) => <li key={`${p.canton}-${p.parroquia}`}>{p.parroquia} <span className="text-slate-400">· {p.canton}</span></li>)}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

export default function Reportes() {
  const avisar = useAvisos()
  const { datos: cantones } = useCatalogo('/cantones')
  const { datos: todasParroquias } = useCatalogo('/parroquias')
  const [filtros, setFiltros] = useState({ id_canton: '', id_parroquia: '', incluir_inactivos: false })
  const [d, setD] = useState(null)
  const [descargando, setDescargando] = useState(null)   // 'pdf' | 'excel' | null

  const params = {
    ...(filtros.id_canton && { id_canton: filtros.id_canton }),
    ...(filtros.id_parroquia && { id_parroquia: filtros.id_parroquia }),
    ...(filtros.incluir_inactivos && { incluir_inactivos: 1 }),
  }
  const parroquiasFiltro = todasParroquias.filter((p) => !filtros.id_canton || String(p.id_canton) === String(filtros.id_canton))

  useEffect(() => {
    setD(null)
    api.get('/admin/reportes/indicadores', { params })
      .then(({ data }) => setD(data))
      .catch((e) => avisar(mensajeError(e), 'error'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtros, avisar])

  // La descarga pasa por axios para enviar el token de sesión.
  const descargar = async (formato) => {
    setDescargando(formato)
    try {
      await descargarArchivo(`/admin/reportes/indicadores/${formato}`, params, `indicadores.${formato === 'pdf' ? 'pdf' : 'xlsx'}`)
    } catch (e) {
      avisar(mensajeError(e), 'error')
    } finally {
      setDescargando(null)
    }
  }

  const parroquias = d?.territoriales.por_parroquia ?? []
  const rural = d?.territoriales.urbano_rural.find((f) => /rural/i.test(f.etiqueta))

  return (
    <>
      <EncabezadoPagina titulo="Reportes e indicadores"
        descripcion="Emprendimientos manufactureros de la provincia Bolívar. Los filtros cambian también lo que baja en PDF y Excel."
        acciones={<>
          <Boton variante="secundario" icono={FileText} cargando={descargando === 'pdf'} onClick={() => descargar('pdf')}>Descargar PDF</Boton>
          <Boton variante="secundario" icono={FileSpreadsheet} cargando={descargando === 'excel'} onClick={() => descargar('excel')}>Descargar Excel</Boton>
        </>} />

      {/* Filtros y accesos a cada grupo de indicadores, en una sola barra */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-56">
            <Selector aria-label="Cantón" value={filtros.id_canton} vacio="Todos los cantones"
              onChange={(e) => setFiltros({ ...filtros, id_canton: e.target.value, id_parroquia: '' })}
              opciones={cantones.map((c) => ({ value: c.id_canton, label: c.nombre }))} />
          </div>
          <div className="w-64">
            <Selector aria-label="Parroquia" value={filtros.id_parroquia} vacio="Todas las parroquias"
              onChange={(e) => setFiltros({ ...filtros, id_parroquia: e.target.value })}
              opciones={parroquiasFiltro.map((p) => ({ value: p.id_parroquia,
                label: `${p.nombre} (${p.tipo})${filtros.id_canton ? '' : ` · ${p.canton?.nombre ?? ''}`}` }))} />
          </div>
          <Casilla etiqueta="Incluir inactivos" checked={filtros.incluir_inactivos}
            onChange={(e) => setFiltros({ ...filtros, incluir_inactivos: e.target.checked })} />
        </div>
        <nav aria-label="Ir a" className="flex items-center gap-1 text-sm">
          {SECCIONES.map((s) => (
            <a key={s.id} href={`#${s.id}`} className="rounded-md px-3 py-1.5 text-slate-600 hover:bg-slate-100 hover:text-ueb-900">{s.texto}</a>
          ))}
        </nav>
      </div>

      {!d ? <Cargando /> : (
        <>
          <div className="mb-10 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200 lg:grid-cols-4">
            <Cifra titulo="Emprendimientos" valor={d.total} />
            <Cifra titulo="Parroquias con emprendimientos" valor={parroquias.filter((p) => p.total > 0).length}
              detalle={`de ${parroquias.length} parroquias`} />
            <Cifra titulo="Familiares" valor={d.sociales.familiares.total} detalle={`${d.sociales.familiares.porcentaje}% del total`} />
            <Cifra titulo="En zona rural" valor={`${rural?.porcentaje ?? 0}%`} detalle={`${rural?.total ?? 0} emprendimientos`} />
          </div>

          <Seccion id="territoriales" numero={1} titulo="Indicadores territoriales">
            <Tarjeta titulo="Emprendimientos por parroquia">
              <div className="grid grid-cols-1 gap-8 xl:grid-cols-[3fr_2fr]">
                <PorParroquia parroquias={parroquias} />
                <div className="xl:border-l xl:border-slate-100 xl:pl-8">
                  <h3 className="mb-3 text-sm font-semibold text-slate-700">Zona urbana o rural</h3>
                  <Reparto filas={d.territoriales.urbano_rural} />
                </div>
              </div>
            </Tarjeta>
          </Seccion>

          <Seccion id="economicos" numero={2} titulo="Indicadores económicos">
            <div className="grid grid-cols-1 gap-6">
              <Tarjeta titulo="Por tipo de negocio (CIIU)">
                <Barras filas={d.economicos.por_ciiu.map((f) => ({ ...f, etiqueta: f.codigo === '—' ? f.etiqueta : `${f.codigo} · ${f.etiqueta}` }))} />
              </Tarjeta>
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <Tarjeta titulo="Forma de organización"><Barras filas={d.economicos.por_forma_organizacion} color="bg-arcilla-600" /></Tarjeta>
                <Tarjeta titulo="Tipo de producción"><Barras filas={d.economicos.por_tipo_produccion} color="bg-paramo-600" /></Tarjeta>
                <Tarjeta titulo="Canal de venta"><Barras filas={d.economicos.por_canal} color="bg-maiz-600" /></Tarjeta>
              </div>
            </div>
          </Seccion>

          <Seccion id="sociales" numero={3} titulo="Indicadores sociales">
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[2fr_3fr]">
              <Tarjeta titulo="Género del propietario"><Barras filas={d.sociales.genero} /></Tarjeta>
              <Tarjeta titulo="Emprendimientos familiares y comunitarios">
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                  <ListaEmprendimientos titulo="Familiares" datos={d.sociales.familiares} />
                  <ListaEmprendimientos titulo="Comunitarios" datos={d.sociales.comunitarios} />
                </div>
              </Tarjeta>
            </div>
          </Seccion>
        </>
      )}
    </>
  )
}
