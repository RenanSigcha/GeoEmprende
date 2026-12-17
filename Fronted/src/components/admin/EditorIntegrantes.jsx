// Panel → Sitio público: integrantes del proyecto (sección «Equipo» de la página de inicio).
// Se guardan como una lista en los ajustes del sitio (sin tabla aparte): cada cambio guarda la lista entera.
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2, UserRound } from 'lucide-react'
import { useState } from 'react'
import api, { erroresValidacion, mensajeError } from '../../api/axios'
import { useAvisos } from '../../context/Avisos'
import { Boton, Campo, Casilla, Confirmar, Entrada, Modal, Tarjeta, Vacio } from '../ui'

const VACIO = { rol: '', nombre: '', profesion: '', facultad: '', carrera: '', institucion: '', destacado: false }
const FACULTAD_UEB = 'Ciencias Administrativas, Gestión Empresarial e Informática'

export default function EditorIntegrantes({ integrantes, onGuardado }) {
  const avisar = useAvisos()
  const [editando, setEditando] = useState(null)       // { indice (null = nuevo), datos }
  const [errores, setErrores] = useState({})
  const [guardando, setGuardando] = useState(false)
  const [quitando, setQuitando] = useState(null)

  const guardarLista = async (lista, mensaje) => {
    setGuardando(true)
    try {
      const { data } = await api.put('/admin/sitio/integrantes', { integrantes: lista })
      onGuardado(data.integrantes)
      avisar(mensaje)
      return true
    } catch (e) {
      setErrores(Object.fromEntries(Object.entries(erroresValidacion(e)).map(([k, v]) => [k.split('.').pop(), v])))
      avisar(mensajeError(e), 'error')
      return false
    } finally {
      setGuardando(false)
    }
  }

  const guardarFormulario = async () => {
    const lista = [...integrantes]
    if (editando.indice === null) lista.push(editando.datos)
    else lista[editando.indice] = editando.datos
    if (await guardarLista(lista, editando.indice === null ? 'Integrante agregado.' : 'Integrante actualizado.')) setEditando(null)
  }

  const mover = (i, paso) => {
    const lista = [...integrantes]
    ;[lista[i], lista[i + paso]] = [lista[i + paso], lista[i]]
    guardarLista(lista, 'Orden guardado.')
  }

  const quitar = async () => {
    if (await guardarLista(integrantes.filter((_, n) => n !== quitando), 'Integrante quitado.')) setQuitando(null)
  }

  const cambiar = (campo) => (e) => setEditando((ed) => ({
    ...ed, datos: { ...ed.datos, [campo]: e.target.type === 'checkbox' ? e.target.checked : e.target.value },
  }))

  return (
    <Tarjeta titulo={`Integrantes del proyecto (${integrantes.length})`} className="lg:col-span-2" acciones={
      <Boton icono={Plus} onClick={() => { setErrores({}); setEditando({ indice: null, datos: { ...VACIO, facultad: FACULTAD_UEB } }) }}>
        Agregar integrante
      </Boton>}>
      <p className="mb-4 text-sm text-slate-500">
        Salen en la sección «Equipo» de la página de inicio, en este orden. Los marcados como destacados salen en tarjeta azul.
      </p>

      {integrantes.length === 0 ? (
        <Vacio icono={UserRound} titulo="Sin integrantes" texto="Agregue a las personas del proyecto." />
      ) : (
        <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
          {integrantes.map((p, i) => (
            <li key={`${i}-${p.nombre}`} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-600">
                  {p.rol} {p.destacado && <span className="ml-1 rounded bg-marca-600 px-1.5 py-0.5 text-[10px] text-white normal-case">Destacado</span>}
                </p>
                <p className="font-medium text-slate-900">{p.nombre}</p>
                <p className="text-sm text-slate-500">
                  {[p.profesion, p.carrera && `Carrera: ${p.carrera}`, p.institucion && `Institución: ${p.institucion}`]
                    .filter(Boolean).join(' · ')}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <Boton variante="fantasma" icono={ArrowUp} disabled={i === 0 || guardando} onClick={() => mover(i, -1)} aria-label="Subir" title="Subir" />
                <Boton variante="fantasma" icono={ArrowDown} disabled={i === integrantes.length - 1 || guardando} onClick={() => mover(i, 1)} aria-label="Bajar" title="Bajar" />
                <Boton variante="fantasma" icono={Pencil} onClick={() => { setErrores({}); setEditando({ indice: i, datos: { ...VACIO, ...p } }) }} aria-label="Editar" title="Editar" />
                <Boton variante="fantasma" icono={Trash2} className="text-red-600 hover:bg-red-50" onClick={() => setQuitando(i)} aria-label="Quitar" title="Quitar" />
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal abierto={editando !== null} onCerrar={() => setEditando(null)}
        titulo={editando?.indice === null ? 'Agregar integrante' : 'Editar integrante'}
        pie={<>
          <Boton variante="secundario" onClick={() => setEditando(null)}>Cancelar</Boton>
          <Boton cargando={guardando} onClick={guardarFormulario}>Guardar</Boton>
        </>}>
        {editando && (
          <div className="space-y-4">
            <Campo etiqueta="Rol" requerido error={errores.rol} ayuda="Ej.: Directora, Investigador UEB, Colaborador UEB, Pasante / Estudiante UEB">
              <Entrada value={editando.datos.rol} onChange={cambiar('rol')} error={errores.rol} maxLength={80} />
            </Campo>
            <Campo etiqueta="Nombre completo" requerido error={errores.nombre}>
              <Entrada value={editando.datos.nombre} onChange={cambiar('nombre')} error={errores.nombre} maxLength={150} />
            </Campo>
            <Campo etiqueta="Profesión (título)" ayuda="Se muestra tal cual, sin etiqueta. Ej.: Mgtr. en Gestión de Proyectos Socioproductivos · Ing. de Software. La facultad ya sale arriba para todos.">
              <Entrada value={editando.datos.profesion ?? ''} onChange={cambiar('profesion')} maxLength={200} />
            </Campo>
            <Campo etiqueta="Carrera" ayuda="Ej.: Software · Administración de Empresas - En línea">
              <Entrada value={editando.datos.carrera ?? ''} onChange={cambiar('carrera')} maxLength={200} />
            </Campo>
            <Campo etiqueta="Institución" ayuda="Solo para investigadores externos (ej.: Dataliticaec).">
              <Entrada value={editando.datos.institucion ?? ''} onChange={cambiar('institucion')} maxLength={200} />
            </Campo>
            <Casilla etiqueta="Destacado (tarjeta azul, como la directora)" checked={Boolean(editando.datos.destacado)} onChange={cambiar('destacado')} />
          </div>
        )}
      </Modal>

      <Confirmar abierto={quitando !== null} cargando={guardando} onCerrar={() => setQuitando(null)} onConfirmar={quitar}
        textoConfirmar="Quitar" mensaje={`${integrantes[quitando]?.nombre ?? ''} dejará de aparecer en la página de inicio.`} />
    </Tarjeta>
  )
}
