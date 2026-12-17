// Página genérica de listado + crear / editar / eliminar para catálogos sencillos.
import { Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import api, { erroresValidacion, mensajeError } from '../../api/axios'
import { useAvisos } from '../../context/Avisos'
import { Boton, Cargando, Confirmar, EncabezadoPagina, Entrada, Modal, Vacio } from '../ui'
import CamposFormulario, { limpiarVacios } from './CamposFormulario'

/**
 * @param {object} p
 * @param {string} p.titulo       Título de la página (plural)
 * @param {string} p.singular     Nombre en singular para botones y mensajes
 * @param {string} p.endpoint     Ruta admin del recurso, p. ej. '/admin/cantones'
 * @param {string} p.idKey        Clave primaria, p. ej. 'id_canton'
 * @param {Array}  p.columnas     [{ campo, titulo, render?(fila), clase? }]
 * @param {Array}  p.campos       Campos del formulario (ver CamposFormulario)
 * @param {object} p.inicial      Valores por defecto al crear
 * @param {string[]} p.buscarEn   Campos donde busca el cuadro de búsqueda
 * @param {Function} p.etiqueta   (fila) => texto para el mensaje de confirmación
 * @param {Function} p.alCargar   (filas) => void, para recalcular opciones dependientes
 * @param {boolean} p.femenino    Concordancia: «Nueva parroquia», «creada», «eliminada»
 * @param {Function} p.accionesFila (fila) => botones extra junto a Editar / Eliminar
 * @param {number} p.refrescar    Cambiarlo vuelve a cargar la lista
 */
export default function PaginaCrud({
  titulo, singular, descripcion, endpoint, idKey, columnas, campos, inicial = {}, buscarEn = ['nombre'],
  etiqueta = (f) => f.nombre, icono, alCargar, filtros, femenino = false, accionesFila, refrescar,
}) {
  const avisar = useAvisos()
  const o = femenino ? 'a' : 'o'
  const nuevoTexto = `Nuev${o} ${singular.toLowerCase()}`
  const [filas, setFilas] = useState(null)
  const [busqueda, setBusqueda] = useState('')
  const [editando, setEditando] = useState(null)      // null | {} (nuevo) | fila
  const [valores, setValores] = useState({})
  const [errores, setErrores] = useState({})
  const [guardando, setGuardando] = useState(false)
  const [eliminando, setEliminando] = useState(null)
  const [borrando, setBorrando] = useState(false)

  const cargar = useCallback(async () => {
    try {
      const { data } = await api.get(endpoint)
      setFilas(data)
      alCargar?.(data)
    } catch (e) {
      avisar(mensajeError(e), 'error')
      setFilas([])
    }
  }, [endpoint, avisar, alCargar])

  useEffect(() => { cargar() }, [cargar, refrescar])

  const visibles = useMemo(() => {
    if (!filas) return []
    const texto = busqueda.trim().toLowerCase()
    const conFiltro = filtros ? filas.filter(filtros.predicado) : filas
    if (!texto) return conFiltro
    return conFiltro.filter((f) => buscarEn.some((c) => String(f[c] ?? '').toLowerCase().includes(texto)))
  }, [filas, busqueda, buscarEn, filtros])

  const abrir = (fila) => {
    setEditando(fila ?? {})
    setValores(fila ? Object.fromEntries(campos.map((c) => [c.nombre, fila[c.nombre] ?? (c.tipo === 'checkbox' ? false : '')]))
      : { ...Object.fromEntries(campos.map((c) => [c.nombre, c.tipo === 'checkbox' ? false : ''])), ...inicial })
    setErrores({})
  }

  const guardar = async (e) => {
    e.preventDefault()
    setGuardando(true)
    setErrores({})
    try {
      const datos = limpiarVacios(valores)
      if (editando[idKey]) await api.put(`${endpoint}/${editando[idKey]}`, datos)
      else await api.post(endpoint, datos)
      avisar(`${singular} ${editando[idKey] ? 'actualizad' : 'cread'}${o} correctamente.`)
      setEditando(null)
      cargar()
    } catch (e) {
      setErrores(erroresValidacion(e))
      avisar(mensajeError(e), 'error')
    } finally {
      setGuardando(false)
    }
  }

  const eliminar = async () => {
    setBorrando(true)
    try {
      await api.delete(`${endpoint}/${eliminando[idKey]}`)
      avisar(`${singular} eliminad${o}.`)
      setEliminando(null)
      cargar()
    } catch (e) {
      avisar(mensajeError(e), 'error')
    } finally {
      setBorrando(false)
    }
  }

  return (
    <>
      <EncabezadoPagina titulo={titulo} descripcion={descripcion}
        acciones={<Boton icono={Plus} onClick={() => abrir(null)}>{nuevoTexto}</Boton>} />

      <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 p-4">
          <div className="relative w-full max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
            <Entrada placeholder="Buscar…" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} className="pl-9" />
          </div>
          {filtros?.control}
          {filas && <span className="ml-auto text-sm text-slate-500">{visibles.length} de {filas.length}</span>}
        </div>

        {!filas ? <Cargando /> : visibles.length === 0 ? (
          <Vacio icono={icono} titulo={filas.length ? 'Sin resultados' : `Aún no hay ${titulo.toLowerCase()}`}
            texto={filas.length ? 'Pruebe con otra búsqueda.' : `Use el botón «${nuevoTexto}» para agregar registros.`} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                <tr>
                  {columnas.map((c) => <th key={c.titulo} className="px-4 py-3 whitespace-nowrap">{c.titulo}</th>)}
                  <th className="w-24 px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibles.map((f) => (
                  <tr key={f[idKey]} className="hover:bg-slate-50">
                    {columnas.map((c) => (
                      <td key={c.titulo} className={`px-4 py-3 ${c.clase ?? ''}`}>{c.render ? c.render(f) : f[c.campo]}</td>
                    ))}
                    <td className="px-4 py-2 text-right whitespace-nowrap">
                      {accionesFila?.(f)}
                      <button onClick={() => abrir(f)} title="Editar" aria-label={`Editar ${etiqueta(f)}`}
                        className="inline-grid size-9 place-items-center rounded-md text-slate-500 transition-colors hover:bg-ueb-50 hover:text-ueb-900"><Pencil className="size-4" /></button>
                      <button onClick={() => setEliminando(f)} title="Eliminar" aria-label={`Eliminar ${etiqueta(f)}`}
                        className="inline-grid size-9 place-items-center rounded-md text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700"><Trash2 className="size-4" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal abierto={editando !== null} onCerrar={() => setEditando(null)} ancho="max-w-2xl"
        titulo={editando?.[idKey] ? `Editar ${singular.toLowerCase()}` : nuevoTexto}
        pie={<>
          <Boton variante="secundario" onClick={() => setEditando(null)}>Cancelar</Boton>
          <Boton type="submit" form="form-crud" cargando={guardando}>Guardar</Boton>
        </>}>
        <form id="form-crud" onSubmit={guardar}>
          <CamposFormulario campos={campos} valores={valores} errores={errores} onCambio={setValores} />
        </form>
      </Modal>

      <Confirmar abierto={eliminando !== null} cargando={borrando} onCerrar={() => setEliminando(null)} onConfirmar={eliminar}
        mensaje={<>Se eliminará <strong>{eliminando && etiqueta(eliminando)}</strong>. Si otros registros lo usan, el sistema no permitirá borrarlo.</>} />
    </>
  )
}
