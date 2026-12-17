import {
  AlertCircle, AlertTriangle, ArrowLeft, CheckCircle2, Download, FileSpreadsheet, Pencil, RotateCcw, Upload, XCircle,
} from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { descargar, mensajeError, subirArchivo } from '../../api/axios'
import { Boton, Campo, EncabezadoPagina, Entrada, Insignia, Modal, Selector, Tarjeta } from '../../components/ui'
import { useAvisos } from '../../context/Avisos'
import useCatalogo from '../../hooks/useCatalogo'

const ESTADOS = {
  ok:    { texto: 'Lista', color: 'verde', icono: CheckCircle2 },
  aviso: { texto: 'Con avisos', color: 'ambar', icono: AlertTriangle },
  error: { texto: 'Con errores', color: 'rojo', icono: XCircle },
}

/** Número que ve el usuario: el renglón 1 del Excel son los títulos, así que el primer emprendimiento es el Nº 1. */
const num = (fila) => fila - 1

const soloCrudo = (filas) => filas.map(({ fila, crudo }) => ({ fila, crudo }))

/** Corrige en pantalla los datos obligatorios de una fila. */
function ModalCorregir({ fila, onGuardar, onCerrar }) {
  const [c, setC] = useState({ ...fila.crudo })
  const { datos: cantones } = useCatalogo('/cantones')
  const { datos: parroquias } = useCatalogo('/parroquias')
  const canton = cantones.find((x) => x.nombre === c.canton)
  const cambiar = (campo) => (e) => setC({ ...c, [campo]: e.target.value })

  return (
    <Modal abierto titulo={`Corregir Nº ${num(fila.fila)}`} onCerrar={onCerrar} ancho="max-w-xl"
      pie={<>
        <Boton variante="secundario" onClick={onCerrar}>Cancelar</Boton>
        <Boton onClick={() => onGuardar(c)}>Aplicar y volver a revisar</Boton>
      </>}>
      {fila.errores.length > 0 && (
        <ul className="mb-4 space-y-1 rounded-md bg-red-50 p-3 text-sm text-red-700">
          {fila.errores.map((e) => <li key={e}>• {e}</li>)}
        </ul>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Campo etiqueta="Cantón" requerido>
          <Selector value={c.canton ?? ''} onChange={(e) => setC({ ...c, canton: e.target.value, parroquia: '' })}
            opciones={cantones.map((x) => ({ value: x.nombre, label: x.nombre }))} />
        </Campo>
        <Campo etiqueta="Parroquia" requerido>
          <Selector value={c.parroquia ?? ''} onChange={cambiar('parroquia')} disabled={!canton}
            vacio={canton ? '— Seleccione —' : 'Elija primero el cantón'}
            opciones={parroquias.filter((p) => p.id_canton === canton?.id_canton).map((p) => ({ value: p.nombre, label: p.nombre }))} />
        </Campo>
        <Campo etiqueta="Nombre del emprendimiento" requerido className="sm:col-span-2">
          <Entrada value={c.nombre ?? ''} onChange={cambiar('nombre')} maxLength={150} />
        </Campo>
        <Campo etiqueta="Latitud" requerido ayuda="Ej: -1.404656">
          <Entrada value={c.latitud ?? ''} onChange={cambiar('latitud')} inputMode="decimal" />
        </Campo>
        <Campo etiqueta="Longitud" requerido ayuda="Ej: -79.018562">
          <Entrada value={c.longitud ?? ''} onChange={cambiar('longitud')} inputMode="decimal" />
        </Campo>
        <Campo etiqueta="Punto de referencia" className="sm:col-span-2">
          <Entrada value={c.referencia ?? ''} onChange={cambiar('referencia')} maxLength={255} />
        </Campo>
      </div>
      <p className="mt-4 text-xs text-slate-500">Los demás datos (tipo de negocio, propietario, etc.) se pueden completar después en la ficha del emprendimiento.</p>
    </Modal>
  )
}

export default function ImportarEmprendimientos() {
  const avisar = useAvisos()
  const entrada = useRef(null)
  const [archivo, setArchivo] = useState(null)
  const [filas, setFilas] = useState(null)             // resultado de la validación
  const [desconocidas, setDesconocidas] = useState([])
  const [marcadas, setMarcadas] = useState(new Set())  // números de fila a importar
  const [activas, setActivas] = useState(new Set())    // filas que se importan ya activas (visibles)
  const [corrigiendo, setCorrigiendo] = useState(null)
  const [confirmando, setConfirmando] = useState(false)
  const [resultado, setResultado] = useState(null)
  const [ocupado, setOcupado] = useState(null)         // 'leer' | 'validar' | 'importar' | 'plantilla'
  const [filtro, setFiltro] = useState('todas')

  /** Marca las filas importables; al revalidar respeta lo que el usuario ya desmarcó. */
  const aplicarValidacion = (nuevas, antes = null) => {
    setFilas(nuevas)
    setMarcadas(new Set(nuevas
      .filter((f) => f.estado !== 'error' && (!antes || antes.marcadas.has(f.fila) || antes.conError.has(f.fila)))
      .map((f) => f.fila)))
  }

  const leer = async (f) => {
    if (!f) return
    setArchivo(f)
    setResultado(null)
    setOcupado('leer')
    try {
      const { data } = await subirArchivo('/admin/importacion/previsualizar', 'archivo', f)
      aplicarValidacion(data.filas)
      setActivas(new Set(data.filas.filter((f) => f.estado !== 'error').map((f) => f.fila)))   // activas por defecto
      setDesconocidas(data.columnas_desconocidas)
      setFiltro('todas')
    } catch (e) {
      setFilas(null)
      avisar(e.response?.data?.errors?.archivo?.[0] ?? mensajeError(e), 'error')
    } finally {
      setOcupado(null)
      if (entrada.current) entrada.current.value = ''
    }
  }

  const corregir = async (crudo) => {
    const numero = corrigiendo.fila
    const antes = { marcadas, conError: new Set(filas.filter((f) => f.estado === 'error').map((f) => f.fila)) }
    const nuevas = filas.map((f) => (f.fila === numero ? { ...f, crudo } : f))
    setCorrigiendo(null)
    setOcupado('validar')
    try {
      const { data } = await api.post('/admin/importacion/validar', { filas: soloCrudo(nuevas) })
      aplicarValidacion(data.filas, antes)
      const corregida = data.filas.find((f) => f.fila === numero)
      if (corregida.estado !== 'error' && antes.conError.has(numero)) setActivas((a) => new Set(a).add(numero))
      avisar(corregida.estado === 'error' ? `El Nº ${num(corregida.fila)} todavía tiene errores.` : `Nº ${num(corregida.fila)} corregido.`,
        corregida.estado === 'error' ? 'error' : undefined)
    } catch (e) {
      avisar(mensajeError(e), 'error')
    } finally {
      setOcupado(null)
    }
  }

  const importar = async () => {
    setOcupado('importar')
    try {
      const { data } = await api.post('/admin/importacion/importar', {
        filas: soloCrudo(filas.filter((f) => marcadas.has(f.fila))).map((f) => ({ ...f, activo: activas.has(f.fila) })),
      })
      setResultado(data)
      setFilas(null)
      setConfirmando(false)
      avisar(`Se importaron ${data.creados.length} emprendimientos.`)
    } catch (e) {
      avisar(mensajeError(e), 'error')
    } finally {
      setOcupado(null)
    }
  }

  const bajarPlantilla = async () => {
    setOcupado('plantilla')
    try {
      await descargar('/admin/importacion/plantilla', {}, 'Matriz_carga_emprendimientos.xlsx')
    } catch (e) {
      avisar(mensajeError(e), 'error')
    } finally {
      setOcupado(null)
    }
  }

  const conteo = useMemo(() => {
    const c = { ok: 0, aviso: 0, error: 0 }
    filas?.forEach((f) => { c[f.estado]++ })
    return c
  }, [filas])
  const visibles = filas?.filter((f) => filtro === 'todas' || f.estado === filtro) ?? []
  const seleccionables = visibles.filter((f) => f.estado !== 'error')
  const todasMarcadas = seleccionables.length > 0 && seleccionables.every((f) => marcadas.has(f.fila))
  const alternar = (fila) => setMarcadas((m) => {
    const n = new Set(m)
    if (n.has(fila)) n.delete(fila)
    else n.add(fila)
    return n
  })
  const alternarTodas = () => setMarcadas((m) => {
    const n = new Set(m)
    seleccionables.forEach((f) => (todasMarcadas ? n.delete(f.fila) : n.add(f.fila)))
    return n
  })
  // «Activo» solo tiene sentido en filas que se van a importar
  const importables = visibles.filter((f) => marcadas.has(f.fila))
  const todasActivas = importables.length > 0 && importables.every((f) => activas.has(f.fila))
  const numActivas = [...marcadas].filter((n) => activas.has(n)).length
  const alternarActiva = (fila) => setActivas((a) => {
    const n = new Set(a)
    if (n.has(fila)) n.delete(fila)
    else n.add(fila)
    return n
  })
  const alternarTodasActivas = () => setActivas((a) => {
    const n = new Set(a)
    importables.forEach((f) => (todasActivas ? n.delete(f.fila) : n.add(f.fila)))
    return n
  })
  const reiniciar = () => { setFilas(null); setArchivo(null); setResultado(null) }

  return (
    <>
      <EncabezadoPagina titulo="Importar emprendimientos desde Excel"
        descripcion="Carga masiva con vista previa: nada se guarda hasta que usted confirme."
        acciones={<>
          <Link to="/admin/emprendimientos"><Boton variante="secundario" icono={ArrowLeft}>Volver</Boton></Link>
          <Boton variante="secundario" icono={Download} cargando={ocupado === 'plantilla'} onClick={bajarPlantilla}>Descargar plantilla</Boton>
        </>} />

      {/* ── Resultado ─────────────────────────────────────────────── */}
      {resultado && (
        <Tarjeta className="mb-6">
          <div className="flex items-start gap-4">
            <CheckCircle2 className="size-10 shrink-0 text-emerald-600" />
            <div className="flex-1">
              <h2 className="text-lg font-semibold text-slate-900">Se importaron {resultado.creados.length} emprendimientos</h2>
              <p className="text-sm text-slate-600">
                {(() => {
                  const act = resultado.creados.filter((c) => c.activo).length
                  const inact = resultado.creados.length - act
                  return <>{act > 0 && <><b>{act}</b> activos (ya visibles en el geoportal). </>}
                    {inact > 0 && <><b>{inact}</b> inactivos: no se ven en el geoportal hasta que los revise y marque como activos.</>}</>
                })()}
                {resultado.omitidas.length > 0 && ` ${resultado.omitidas.length} fila(s) se omitieron por errores.`}
              </p>
              <ul className="mt-3 max-h-64 divide-y divide-slate-100 overflow-y-auto rounded-md border border-slate-200 text-sm">
                {resultado.creados.map((c) => (
                  <li key={c.id_emprendimiento} className="flex items-center justify-between gap-3 px-3 py-2">
                    <span><span className="text-slate-400">Nº {num(c.fila)} · </span>{c.nombre}
                      {' '}<Insignia color={c.activo ? 'verde' : 'gris'}>{c.activo ? 'Activo' : 'Inactivo'}</Insignia></span>
                    <Link to={`/admin/emprendimientos/${c.id_emprendimiento}`} className="shrink-0 font-medium text-marca-700 hover:underline">
                      Completar →
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex gap-2">
                <Link to="/admin/emprendimientos"><Boton>Ver emprendimientos</Boton></Link>
                <Boton variante="secundario" icono={RotateCcw} onClick={reiniciar}>Importar otro archivo</Boton>
              </div>
            </div>
          </div>
        </Tarjeta>
      )}

      {/* ── Paso 1: subir ─────────────────────────────────────────── */}
      {!filas && !resultado && (
        <Tarjeta>
          <label
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); leer(e.dataTransfer.files[0]) }}
            className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed border-slate-300 px-6 py-14 text-center transition hover:border-marca-600 hover:bg-marca-50/50">
            {ocupado === 'leer' ? (
              <p className="text-sm text-slate-600">Leyendo <b>{archivo?.name}</b> y revisando cada fila…</p>
            ) : (
              <>
                <FileSpreadsheet className="size-12 text-marca-600" />
                <p className="font-medium text-slate-800">Arrastre aquí la matriz Excel o haga clic para elegirla</p>
                <p className="text-sm text-slate-500">Formato .xlsx · máx. 5 MB · hasta 1000 filas</p>
              </>
            )}
            <input ref={entrada} type="file" accept=".xlsx,.xls" className="hidden" disabled={ocupado === 'leer'}
              onChange={(e) => leer(e.target.files[0])} />
          </label>
          <ol className="mt-6 grid gap-4 text-sm text-slate-600 sm:grid-cols-3">
            <li className="flex gap-3"><span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-marca-600 text-xs font-bold text-white">1</span>
              Descargue la plantilla y llene una fila por emprendimiento (las columnas rojas son obligatorias).</li>
            <li className="flex gap-3"><span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-marca-600 text-xs font-bold text-white">2</span>
              Suba el archivo: el sistema revisa cada fila y le muestra qué está bien y qué hay que corregir.</li>
            <li className="flex gap-3"><span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-marca-600 text-xs font-bold text-white">3</span>
              Elija las filas: entran activas (visibles en el geoportal); desmarque «Activo» en las que quiera revisar antes.</li>
          </ol>
        </Tarjeta>
      )}

      {/* ── Paso 2: vista previa ──────────────────────────────────── */}
      {filas && (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span className="mr-2 text-sm text-slate-600"><FileSpreadsheet className="mr-1 inline size-4" /><b>{archivo?.name}</b> · {filas.length} filas</span>
            {[['todas', `Todas (${filas.length})`], ['ok', `Listas (${conteo.ok})`], ['aviso', `Con avisos (${conteo.aviso})`], ['error', `Con errores (${conteo.error})`]]
              .map(([clave, texto]) => (
                <button key={clave} onClick={() => setFiltro(clave)}
                  className={`rounded-full px-3 py-1 text-sm transition ${filtro === clave ? 'bg-marca-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'}`}>
                  {texto}
                </button>
              ))}
          </div>

          {desconocidas.length > 0 && (
            <p className="mb-4 flex items-start gap-2 rounded-md bg-amber-50 p-3 text-sm text-amber-800">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              Estas columnas no son de la plantilla y se ignorarán: {desconocidas.join(', ')}.
            </p>
          )}

          <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase">
                <tr>
                  <th className="w-10 px-3 py-2"><input type="checkbox" checked={todasMarcadas} onChange={alternarTodas}
                    disabled={!seleccionables.length} className="size-4 accent-marca-600" aria-label="Marcar todas" /></th>
                  <th className="px-3 py-2 whitespace-nowrap">
                    <label className="flex items-center gap-1.5" title="Activo = visible en el geoportal apenas se importe">
                      <input type="checkbox" checked={todasActivas} onChange={alternarTodasActivas}
                        disabled={!importables.length} className="size-4 accent-emerald-600" aria-label="Activar todas" />
                      Activo
                    </label>
                  </th>
                  <th className="px-3 py-2">Nº</th>
                  <th className="px-3 py-2">Estado</th>
                  <th className="px-3 py-2">Emprendimiento</th>
                  <th className="px-3 py-2">Ubicación</th>
                  <th className="px-3 py-2">Datos</th>
                  <th className="px-3 py-2">Revisión</th>
                  <th className="px-3 py-2"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibles.map((f) => {
                  const e = ESTADOS[f.estado]
                  const d = f.datos
                  return (
                    <tr key={f.fila} className={`align-top ${f.estado === 'error' ? 'bg-red-50/40' : ''}`}>
                      <td className="px-3 py-3">
                        <input type="checkbox" checked={marcadas.has(f.fila)} disabled={f.estado === 'error'}
                          onChange={() => alternar(f.fila)} className="size-4 accent-marca-600" aria-label={`Importar Nº ${num(f.fila)}`} />
                      </td>
                      <td className="px-3 py-3">
                        <input type="checkbox" checked={marcadas.has(f.fila) && activas.has(f.fila)} disabled={!marcadas.has(f.fila)}
                          onChange={() => alternarActiva(f.fila)} className="size-4 accent-emerald-600" aria-label={`Nº ${num(f.fila)} activo`} />
                      </td>
                      <td className="px-3 py-3 text-slate-500">{num(f.fila)}</td>
                      <td className="px-3 py-3"><Insignia color={e.color}>{e.texto}</Insignia></td>
                      <td className="px-3 py-3">
                        <p className="font-medium text-slate-800">{f.crudo.nombre || <span className="text-red-600 italic">Sin nombre</span>}</p>
                        {d.productos?.length > 0 && <p className="text-xs text-slate-500">{d.productos.join(', ')}</p>}
                      </td>
                      <td className="px-3 py-3">
                        <p>{f.crudo.parroquia || '—'} <span className="text-slate-500">({f.crudo.canton || '—'})</span></p>
                        <p className="font-mono text-xs text-slate-500">{f.crudo.latitud ?? '—'}, {f.crudo.longitud ?? '—'}</p>
                      </td>
                      <td className="px-3 py-3 text-xs text-slate-600">
                        {[f.crudo.ciiu?.split('·')[0]?.trim(), f.crudo.forma_organizacion, d.propietario && `${d.propietario.nombres} ${d.propietario.apellidos}`]
                          .filter(Boolean).join(' · ') || <span className="text-slate-400">Solo datos básicos</span>}
                      </td>
                      <td className="max-w-md px-3 py-3 text-xs">
                        {f.errores.map((m) => <p key={m} className="text-red-700">✕ {m}</p>)}
                        {f.avisos.map((m) => <p key={m} className="text-amber-700">! {m}</p>)}
                        {!f.errores.length && !f.avisos.length && <span className="text-emerald-700">✓ Todo correcto</span>}
                      </td>
                      <td className="px-3 py-3">
                        <button onClick={() => setCorrigiendo(f)} title="Corregir fila"
                          className="rounded p-1.5 text-slate-500 hover:bg-marca-50 hover:text-marca-700"><Pencil className="size-4" /></button>
                      </td>
                    </tr>
                  )
                })}
                {visibles.length === 0 && <tr><td colSpan={9} className="px-3 py-8 text-center text-slate-500">No hay filas con este estado.</td></tr>}
              </tbody>
            </table>
          </div>

          {/* Barra fija de acciones */}
          <div className="sticky bottom-0 -mx-4 mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white/90 px-4 py-3 backdrop-blur sm:-mx-6 lg:-mx-8 lg:px-8">
            <p className="text-sm text-slate-600">
              <b>{marcadas.size}</b> de {filas.length} filas seleccionadas · <b>{numActivas}</b> activas
              {conteo.error > 0 && <span className="text-red-600"> · {conteo.error} con errores no se pueden importar (corríjalas con el lápiz o en el Excel)</span>}
            </p>
            <div className="flex gap-2">
              <Boton variante="secundario" icono={RotateCcw} onClick={reiniciar}>Subir otro archivo</Boton>
              <Boton icono={Upload} disabled={!marcadas.size || ocupado === 'validar'} onClick={() => setConfirmando(true)}>
                Importar {marcadas.size} emprendimientos
              </Boton>
            </div>
          </div>
        </>
      )}

      {corrigiendo && <ModalCorregir fila={corrigiendo} onGuardar={corregir} onCerrar={() => setCorrigiendo(null)} />}

      <Modal abierto={confirmando} titulo="Confirmar importación" onCerrar={() => setConfirmando(false)}
        pie={<>
          <Boton variante="secundario" onClick={() => setConfirmando(false)}>Cancelar</Boton>
          <Boton icono={Upload} cargando={ocupado === 'importar'} onClick={importar}>Sí, importar {marcadas.size}</Boton>
        </>}>
        <p className="text-sm text-slate-600">
          Se crearán <b>{marcadas.size} emprendimientos</b> con su ubicación, productos y propietario.
          {numActivas === marcadas.size
            ? <> Todos quedarán <b>activos</b> (visibles en el geoportal).</>
            : numActivas > 0
              ? <> <b>{numActivas}</b> quedarán <b>activos</b> (visibles en el geoportal) y <b>{marcadas.size - numActivas}</b> inactivos hasta que los revise y active.</>
              : <> Quedarán <b>inactivos</b> (no visibles en el geoportal) hasta que usted los revise y active.</>}
        </p>
      </Modal>
    </>
  )
}
