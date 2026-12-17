// Panel → Usuarios: crear, editar, desactivar y borrar a las personas que entran al panel.
// Todos son administradores. No se puede desactivar ni borrar el propio usuario, y siempre queda uno activo.
import { Pencil, Plus, ShieldCheck, Trash2, UserRound } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import api, { erroresValidacion, mensajeError } from '../../api/axios'
import { Boton, Campo, Cargando, Casilla, Confirmar, EncabezadoPagina, Entrada, Insignia, Modal, Tarjeta, Vacio } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { useAvisos } from '../../context/Avisos'

const VACIO = { name: '', email: '', password: '', password_confirmation: '', activo: true }
const fecha = (t) => t && new Date(t).toLocaleDateString('es-EC', { day: 'numeric', month: 'short', year: 'numeric' })

export default function Usuarios() {
  const avisar = useAvisos()
  const { user: yo } = useAuth()
  const [usuarios, setUsuarios] = useState(null)
  const [editando, setEditando] = useState(null) // { id (null = nuevo), datos }
  const [errores, setErrores] = useState({})
  const [guardando, setGuardando] = useState(false)
  const [borrar, setBorrar] = useState(null)

  const cargar = useCallback(() => {
    api.get('/admin/usuarios').then(({ data }) => setUsuarios(data)).catch((e) => avisar(mensajeError(e), 'error'))
  }, [avisar])
  useEffect(() => { cargar() }, [cargar])

  const abrir = (u) => {
    setErrores({})
    setEditando(u ? { id: u.id, principal: u.principal, datos: { ...VACIO, name: u.name, email: u.email, activo: u.activo } } : { id: null, datos: { ...VACIO } })
  }

  const cambiar = (campo) => (e) => setEditando((ed) => ({
    ...ed, datos: { ...ed.datos, [campo]: e.target.type === 'checkbox' ? e.target.checked : e.target.value },
  }))

  const guardar = async (e) => {
    e?.preventDefault()
    setGuardando(true)
    try {
      const datos = { ...editando.datos }
      if (editando.id && !datos.password) { delete datos.password; delete datos.password_confirmation }
      if (editando.id) await api.put(`/admin/usuarios/${editando.id}`, datos)
      else await api.post('/admin/usuarios', datos)
      avisar(editando.id ? 'Usuario actualizado.' : 'Usuario creado. Ya puede entrar al panel con su correo y contraseña.')
      setEditando(null)
      cargar()
    } catch (err) {
      setErrores(erroresValidacion(err))
      avisar(mensajeError(err), 'error')
    } finally {
      setGuardando(false)
    }
  }

  const quitar = async () => {
    setGuardando(true)
    try {
      await api.delete(`/admin/usuarios/${borrar.id}`)
      avisar('Usuario borrado.')
      setBorrar(null)
      cargar()
    } catch (err) {
      avisar(mensajeError(err), 'error')
    } finally {
      setGuardando(false)
    }
  }

  const esYo = (u) => u.id === yo?.id
  // El principal edita a todos y borra a todos (menos a sí mismo); los demás solo se editan a sí mismos.
  const puedeEditar = (u) => Boolean(yo?.principal) || esYo(u)
  const puedeBorrar = (u) => Boolean(yo?.principal) && !esYo(u) && !u.principal
  const err = (k) => errores[k]

  return (
    <>
      <EncabezadoPagina titulo="Usuarios"
        descripcion={yo?.principal
          ? 'Personas que pueden entrar al panel. Como administrador principal, usted puede editar y borrar a todos.'
          : 'Personas que pueden entrar al panel. Usted puede crear usuarios y editar sus propios datos; editar o borrar a otros lo hace el administrador principal.'}
        acciones={<Boton icono={Plus} onClick={() => abrir(null)}>Nuevo usuario</Boton>} />

      <Tarjeta titulo={usuarios ? `Usuarios (${usuarios.length})` : 'Usuarios'}>
        {!usuarios ? <Cargando /> : usuarios.length === 0 ? (
          <Vacio icono={UserRound} titulo="Sin usuarios" texto="Cree el primer usuario." />
        ) : (
          <div className="-mx-5 -my-5 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-5 py-3 font-semibold">Nombre</th>
                  <th className="px-5 py-3 font-semibold">Correo</th>
                  <th className="px-5 py-3 font-semibold">Estado</th>
                  <th className="hidden px-5 py-3 font-semibold md:table-cell">Creado</th>
                  <th className="px-5 py-3"><span className="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {usuarios.map((u) => (
                  <tr key={u.id} className={u.activo ? '' : 'text-slate-500'}>
                    <td className="px-5 py-3 font-medium text-slate-900">
                      {u.name} {esYo(u) && <span className="ml-1 text-xs font-normal text-slate-500">(usted)</span>}
                      {u.principal && <span className="ml-2 inline-flex items-center gap-1 rounded bg-arcilla-50 px-1.5 py-0.5 text-xs font-medium text-arcilla-700 ring-1 ring-arcilla-600/20 ring-inset"><ShieldCheck className="size-3.5" aria-hidden="true" />Principal</span>}
                    </td>
                    <td className="px-5 py-3">{u.email}</td>
                    <td className="px-5 py-3">
                      <Insignia color={u.activo ? 'verde' : 'gris'}>{u.activo ? 'Activo' : 'Desactivado'}</Insignia>
                    </td>
                    <td className="hidden px-5 py-3 text-slate-500 md:table-cell">{fecha(u.created_at)}</td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-1">
                        <Boton variante="fantasma" icono={Pencil} onClick={() => abrir(u)} aria-label={`Editar a ${u.name}`}
                          className="disabled:text-slate-300 disabled:hover:bg-transparent" disabled={!puedeEditar(u)}
                          title={puedeEditar(u) ? 'Editar' : 'Solo el administrador principal puede editar a otros usuarios'} />
                        <Boton variante="fantasma" icono={Trash2} className="text-red-600 hover:bg-red-50 disabled:text-slate-300 disabled:hover:bg-transparent" disabled={!puedeBorrar(u)}
                          onClick={() => setBorrar(u)} aria-label={`Borrar a ${u.name}`}
                          title={puedeBorrar(u) ? 'Borrar'
                            : !yo?.principal ? 'Solo el administrador principal puede borrar usuarios'
                            : u.principal ? 'El usuario principal no se puede borrar' : 'No puede borrar su propio usuario'} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Tarjeta>

      <Modal abierto={editando !== null} onCerrar={() => setEditando(null)}
        titulo={editando?.id ? 'Editar usuario' : 'Nuevo usuario'}
        pie={<>
          <Boton variante="secundario" onClick={() => setEditando(null)}>Cancelar</Boton>
          <Boton cargando={guardando} onClick={guardar}>{editando?.id ? 'Guardar cambios' : 'Crear usuario'}</Boton>
        </>}>
        {editando && (
          <form onSubmit={guardar} className="space-y-4" autoComplete="off">
            <Campo etiqueta="Nombre completo" requerido error={err('name')}>
              <Entrada value={editando.datos.name} onChange={cambiar('name')} error={err('name')} maxLength={120} autoFocus />
            </Campo>
            <Campo etiqueta="Correo" requerido error={err('email')} ayuda="Con este correo entrará al panel.">
              <Entrada type="email" value={editando.datos.email} onChange={cambiar('email')} error={err('email')} maxLength={150} autoComplete="off" />
            </Campo>
            <Campo etiqueta={editando.id ? 'Contraseña nueva' : 'Contraseña'} requerido={!editando.id} error={err('password')}
              ayuda={editando.id ? 'Déjela vacía para no cambiarla. Mínimo 8 caracteres.' : 'Mínimo 8 caracteres.'}>
              <Entrada type="password" value={editando.datos.password} onChange={cambiar('password')} error={err('password')} autoComplete="new-password" />
            </Campo>
            <Campo etiqueta="Repita la contraseña" requerido={!editando.id}>
              <Entrada type="password" value={editando.datos.password_confirmation} onChange={cambiar('password_confirmation')} autoComplete="new-password" />
            </Campo>
            <div>
              <Casilla etiqueta="Activo (puede entrar al panel)" checked={editando.datos.activo} onChange={cambiar('activo')}
                disabled={editando.id === yo?.id || editando.principal} />
              {err('activo') && <p className="mt-1 text-sm text-red-600">{err('activo')}</p>}
              {editando.principal
                ? <p className="mt-1 text-xs text-slate-500">El usuario principal no se puede desactivar ni borrar.</p>
                : editando.id === yo?.id && <p className="mt-1 text-xs text-slate-500">No puede desactivar su propio usuario.</p>}
            </div>
            <button type="submit" hidden />
          </form>
        )}
      </Modal>

      <Confirmar abierto={borrar !== null} cargando={guardando} onCerrar={() => setBorrar(null)} onConfirmar={quitar}
        textoConfirmar="Borrar usuario"
        mensaje={`${borrar?.name ?? ''} (${borrar?.email ?? ''}) ya no podrá entrar al panel. Si solo quiere quitarle el acceso por un tiempo, mejor desactívelo.`} />
    </>
  )
}
