import { Plus, Save, Star, Trash2, UserPlus } from 'lucide-react'
import { useMemo, useState } from 'react'
import api, { erroresValidacion, mensajeError } from '../../../api/axios'
import { useAvisos } from '../../../context/Avisos'
import useCatalogo from '../../../hooks/useCatalogo'
import { CAMPOS_PROPIETARIO } from '../../../pages/admin/Propietarios'
import { camposProducto } from '../../../pages/admin/Productos'
import { AreaTexto, Boton, Campo, Casilla, Entrada, Modal, Selector, Tarjeta } from '../../ui'
import CamposFormulario, { limpiarVacios } from '../CamposFormulario'

const CAMPOS = ['nombre_emprendimiento', 'descripcion', 'id_parroquia', 'id_propietario', 'id_actividad',
  'forma_organizacion', 'tipo_produccion', 'canal_comercializacion', 'fecha_inicio', 'celular', 'direccion']

// Misma lista que Emprendimiento::TIPOS_PRODUCCION / CANALES_COMERCIALIZACION / FORMAS_ORGANIZACION (backend).
const TIPOS_PRODUCCION = ['Artesanal', 'Semi-industrial', 'Industrial']
const CANALES_COMERCIALIZACION = ['Venta directa', 'Tienda propia', 'Ferias', 'Intermediarios', 'Redes sociales / internet']
const FORMAS_ORGANIZACION = ['Familiar', 'Individual', 'Asociativo', 'Cooperativo', 'Microempresa', 'Pequeña empresa', 'Comunitario']
const opciones = (lista) => lista.map((x) => ({ value: x, label: x }))

function valoresIniciales(emp) {
  const v = Object.fromEntries(CAMPOS.map((c) => [c, emp[c] ?? '']))
  return {
    ...v,
    estado: emp.estado ?? true,
    productos: (emp.productos ?? []).map((p) => ({ id_producto: p.id_producto, es_principal: Boolean(p.pivot?.es_principal) })),
  }
}

/** Opciones CIIU agrupadas por división: la división completa y sus clases. */
function useOpcionesCiiu() {
  const { datos } = useCatalogo('/actividades')
  return useMemo(() => {
    const porId = Object.fromEntries(datos.map((a) => [a.id_actividad, a]))
    const division = (a) => {
      let actual = a
      while (actual && actual.nivel !== 'division') actual = porId[actual.id_padre]
      return actual
    }
    return datos.filter((a) => a.nivel === 'division' && a.estado).map((d) => ({
      division: d,
      clases: datos.filter((a) => a.nivel === 'clase' && a.estado && division(a)?.id_actividad === d.id_actividad),
    }))
  }, [datos])
}

export default function FormDatos({ emprendimiento, onGuardado }) {
  const avisar = useAvisos()
  const [v, setV] = useState(() => valoresIniciales(emprendimiento))
  const [canton, setCanton] = useState(emprendimiento.parroquia?.id_canton ?? '')
  const [zona, setZona] = useState('')   // '' | 'urbana' | 'rural': solo filtra la lista de parroquias
  const [errores, setErrores] = useState({})
  const [guardando, setGuardando] = useState(false)

  const { datos: cantones } = useCatalogo('/cantones')
  const { datos: parroquias } = useCatalogo('/parroquias')
  const { datos: categorias } = useCatalogo('/categorias-producto')
  const propietarios = useCatalogo('/admin/propietarios')
  const productos = useCatalogo('/admin/productos')
  const ciiu = useOpcionesCiiu()

  const [modal, setModal] = useState(null)   // 'propietario' | 'producto' | null
  const [nuevo, setNuevo] = useState({})
  const [erroresNuevo, setErroresNuevo] = useState({})
  const [guardandoNuevo, setGuardandoNuevo] = useState(false)
  const [productoAgregar, setProductoAgregar] = useState('')

  const cambiar = (campo) => (e) => setV({ ...v, [campo]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const parroquiasDelCanton = parroquias.filter((p) => (!canton || String(p.id_canton) === String(canton))
    && (!zona || p.tipo === zona || String(p.id_parroquia) === String(v.id_parroquia)))
  const productoPorId = Object.fromEntries(productos.datos.map((p) => [p.id_producto, p]))

  const guardar = async (e) => {
    e.preventDefault()
    setGuardando(true)
    setErrores({})
    try {
      const datos = limpiarVacios({ ...v, productos: undefined })
      datos.productos = v.productos
      const { data } = emprendimiento.id_emprendimiento
        ? await api.put(`/admin/emprendimientos/${emprendimiento.id_emprendimiento}`, datos)
        : await api.post('/admin/emprendimientos', datos)
      onGuardado(data)
    } catch (e) {
      setErrores(erroresValidacion(e))
      avisar(mensajeError(e), 'error')
    } finally {
      setGuardando(false)
    }
  }

  // ── Alta rápida de propietario / producto sin salir del formulario ──
  const abrirModal = (tipo) => {
    setModal(tipo)
    setNuevo(tipo === 'producto' ? { estado: true } : {})
    setErroresNuevo({})
  }
  const guardarNuevo = async (e) => {
    e.preventDefault()
    setGuardandoNuevo(true)
    try {
      if (modal === 'propietario') {
        const { data } = await api.post('/admin/propietarios', limpiarVacios(nuevo))
        await propietarios.recargar()
        setV((x) => ({ ...x, id_propietario: data.id_propietario }))
      } else {
        const { data } = await api.post('/admin/productos', limpiarVacios(nuevo))
        await productos.recargar()
        setV((x) => ({ ...x, productos: [...x.productos, { id_producto: data.id_producto, es_principal: x.productos.length === 0 }] }))
      }
      avisar(`${modal === 'propietario' ? 'Propietario' : 'Producto'} creado.`)
      setModal(null)
    } catch (e) {
      setErroresNuevo(erroresValidacion(e))
      avisar(mensajeError(e), 'error')
    } finally {
      setGuardandoNuevo(false)
    }
  }

  const agregarProducto = () => {
    if (!productoAgregar) return
    setV({ ...v, productos: [...v.productos, { id_producto: Number(productoAgregar), es_principal: v.productos.length === 0 }] })
    setProductoAgregar('')
  }
  const errorProductos = Object.entries(errores).find(([k]) => k.startsWith('productos'))?.[1]

  return (
    <>
    <form onSubmit={guardar} className="space-y-6 pb-20">
      <Tarjeta titulo="Identificación">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Campo etiqueta="Nombre del emprendimiento" requerido error={errores.nombre_emprendimiento} className="sm:col-span-2">
            <Entrada value={v.nombre_emprendimiento} onChange={cambiar('nombre_emprendimiento')} maxLength={150}
              error={errores.nombre_emprendimiento} autoFocus={!emprendimiento.id_emprendimiento} />
          </Campo>
          <Campo etiqueta="Descripción" error={errores.descripcion} className="sm:col-span-2">
            <AreaTexto value={v.descripcion} onChange={cambiar('descripcion')} rows={3}
              placeholder="Qué hace el emprendimiento, historia, etc." />
          </Campo>
          <Casilla etiqueta="Activo (visible en el geoportal público)" checked={v.estado} onChange={cambiar('estado')} />
        </div>
      </Tarjeta>

      <Tarjeta titulo="Localización y contacto">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Campo etiqueta="Cantón">
            <Selector value={canton} opciones={cantones.map((c) => ({ value: c.id_canton, label: c.nombre }))}
              onChange={(e) => { setCanton(e.target.value); setV({ ...v, id_parroquia: '' }) }} />
          </Campo>
          <Campo etiqueta="Tipo de parroquia" ayuda="Filtra la lista de parroquias.">
            <Selector value={zona} onChange={(e) => setZona(e.target.value)} vacio="Urbanas y rurales"
              opciones={[{ value: 'urbana', label: 'Solo urbanas' }, { value: 'rural', label: 'Solo rurales' }]} />
          </Campo>
          <Campo etiqueta="Parroquia" requerido error={errores.id_parroquia}>
            <Selector value={v.id_parroquia} onChange={cambiar('id_parroquia')} error={errores.id_parroquia}
              opciones={parroquiasDelCanton.map((p) => ({ value: p.id_parroquia,
                label: `${p.nombre} (${p.tipo})${canton ? '' : ` — ${p.canton?.nombre}`}` }))} />
          </Campo>
          <Campo etiqueta="Dirección" error={errores.direccion}>
            <Entrada value={v.direccion} onChange={cambiar('direccion')} maxLength={255} placeholder="Barrio, calle, comunidad…" />
          </Campo>
          <Campo etiqueta="Celular del emprendimiento" error={errores.celular}>
            <Entrada value={v.celular} onChange={cambiar('celular')} maxLength={15} inputMode="tel" />
          </Campo>
        </div>
      </Tarjeta>

      <Tarjeta titulo="Clasificación económica">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Campo etiqueta="Tipo de negocio (CIIU)" error={errores.id_actividad} className="sm:col-span-2"
            ayuda="Elija la clase más específica. Si no aparece, elija la división o agréguela en Catálogos → Tipos de negocio.">
            <select value={v.id_actividad} onChange={cambiar('id_actividad')} className={`campo ${errores.id_actividad ? 'campo-error' : ''}`}>
              <option value="">— Sin clasificar —</option>
              {ciiu.map(({ division, clases }) => (
                <optgroup key={division.id_actividad} label={`${division.codigo_ciiu} — ${division.nombre}`}>
                  <option value={division.id_actividad}>{division.codigo_ciiu} · {division.nombre} (división)</option>
                  {clases.map((c) => <option key={c.id_actividad} value={c.id_actividad}>{c.codigo_ciiu} · {c.nombre}</option>)}
                </optgroup>
              ))}
            </select>
          </Campo>
          <Campo etiqueta="Forma de organización" error={errores.forma_organizacion}>
            <Selector value={v.forma_organizacion} onChange={cambiar('forma_organizacion')} opciones={opciones(FORMAS_ORGANIZACION)} />
          </Campo>
          <Campo etiqueta="Tipo de producción" error={errores.tipo_produccion}>
            <Selector value={v.tipo_produccion} onChange={cambiar('tipo_produccion')} opciones={opciones(TIPOS_PRODUCCION)} />
          </Campo>
          <Campo etiqueta="Canal de comercialización" error={errores.canal_comercializacion}>
            <Selector value={v.canal_comercializacion} onChange={cambiar('canal_comercializacion')}
              opciones={opciones(CANALES_COMERCIALIZACION)} />
          </Campo>
          <Campo etiqueta="Fecha de inicio" error={errores.fecha_inicio}>
            <Entrada type="date" value={v.fecha_inicio} onChange={cambiar('fecha_inicio')} error={errores.fecha_inicio} />
          </Campo>
        </div>
      </Tarjeta>

      <Tarjeta titulo="Propietario" acciones={
        <Boton variante="secundario" icono={UserPlus} onClick={() => abrirModal('propietario')}>Nuevo propietario</Boton>}>
        <Campo error={errores.id_propietario} ayuda="Datos personales: no se muestran en el geoportal público.">
          <Selector value={v.id_propietario} onChange={cambiar('id_propietario')} vacio="— Sin propietario registrado —"
            opciones={propietarios.datos.map((p) => ({ value: p.id_propietario,
              label: `${p.apellidos} ${p.nombres}` }))} />
        </Campo>
      </Tarjeta>

      <Tarjeta titulo="Productos que elabora" acciones={
        <Boton variante="secundario" icono={Plus} onClick={() => abrirModal('producto')}>Nuevo producto</Boton>}>
        <div className="flex gap-2">
          <Selector value={productoAgregar} onChange={(e) => setProductoAgregar(e.target.value)} vacio="— Elegir producto del catálogo —"
            opciones={productos.datos.filter((p) => !v.productos.some((x) => x.id_producto === p.id_producto))
              .map((p) => ({ value: p.id_producto, label: `${p.nombre}${p.categoria ? ` (${p.categoria.nombre})` : ''}` }))} />
          <Boton variante="secundario" onClick={agregarProducto} disabled={!productoAgregar}>Agregar</Boton>
        </div>
        {errorProductos && <p className="mt-1 text-xs text-red-600">{errorProductos}</p>}
        {v.productos.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">Aún no se han agregado productos.</p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100 rounded-md border border-slate-200">
            {v.productos.map((p, i) => (
              <li key={p.id_producto} className="flex items-center gap-3 px-3 py-2 text-sm">
                <span className="flex-1">
                  {productoPorId[p.id_producto]?.nombre ?? `Producto #${p.id_producto}`}
                  <span className="ml-2 text-xs text-slate-500">{productoPorId[p.id_producto]?.categoria?.nombre}</span>
                </span>
                <button type="button" title="Marcar como producto principal"
                  onClick={() => setV({ ...v, productos: v.productos.map((x, j) => j === i ? { ...x, es_principal: !x.es_principal } : x) })}
                  className={`flex items-center gap-1 rounded px-2 py-1 text-xs ${p.es_principal ? 'bg-amber-50 text-amber-700' : 'text-slate-400 hover:bg-slate-100'}`}>
                  <Star className={`size-3.5 ${p.es_principal ? 'fill-amber-400' : ''}`} /> Principal
                </button>
                <button type="button" title="Quitar" onClick={() => setV({ ...v, productos: v.productos.filter((_, j) => j !== i) })}
                  className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 className="size-4" /></button>
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>

      {/* Barra fija para guardar */}
      <div className="sticky bottom-0 -mx-4 flex justify-end gap-2 border-t border-slate-200 bg-white/90 px-4 py-3 backdrop-blur sm:-mx-6 lg:-mx-8 lg:px-8">
        <Boton type="submit" icono={Save} cargando={guardando}>
          {emprendimiento.id_emprendimiento ? 'Guardar cambios' : 'Registrar emprendimiento'}
        </Boton>
      </div>
    </form>

    {/* Alta rápida: fuera del formulario principal (HTML no permite formularios anidados) */}
    <Modal abierto={modal !== null} onCerrar={() => setModal(null)} ancho="max-w-2xl"
      titulo={modal === 'propietario' ? 'Nuevo propietario' : 'Nuevo producto'}
      pie={<>
        <Boton variante="secundario" onClick={() => setModal(null)}>Cancelar</Boton>
        <Boton type="submit" form="form-nuevo" cargando={guardandoNuevo}>Guardar</Boton>
      </>}>
      <form id="form-nuevo" onSubmit={guardarNuevo}>
        <CamposFormulario campos={modal === 'propietario' ? CAMPOS_PROPIETARIO : camposProducto(categorias)}
          valores={nuevo} errores={erroresNuevo} onCambio={setNuevo} />
      </form>
    </Modal>
    </>
  )
}
