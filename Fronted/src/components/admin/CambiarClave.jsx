// Ventana «Cambiar mi contraseña» (botón de la barra superior del panel).
// Pide la contraseña actual; al cambiarla se cierran las otras sesiones abiertas de este usuario.
import { useState } from 'react'
import api, { erroresValidacion, mensajeError } from '../../api/axios'
import { useAvisos } from '../../context/Avisos'
import { Boton, Campo, Entrada, Modal } from '../ui'

const VACIO = { actual: '', password: '', password_confirmation: '' }

export default function CambiarClave({ abierto, onCerrar }) {
  const avisar = useAvisos()
  const [datos, setDatos] = useState(VACIO)
  const [errores, setErrores] = useState({})
  const [guardando, setGuardando] = useState(false)

  const cerrar = () => { setDatos(VACIO); setErrores({}); onCerrar() }
  const cambiar = (campo) => (e) => setDatos((d) => ({ ...d, [campo]: e.target.value }))

  const guardar = async (e) => {
    e?.preventDefault()
    setGuardando(true)
    try {
      await api.put('/me/password', datos)
      avisar('Contraseña cambiada. Úsela la próxima vez que entre.')
      cerrar()
    } catch (err) {
      setErrores(erroresValidacion(err))
      avisar(mensajeError(err), 'error')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Modal abierto={abierto} onCerrar={cerrar} titulo="Cambiar mi contraseña" ancho="max-w-md"
      pie={<>
        <Boton variante="secundario" onClick={cerrar}>Cancelar</Boton>
        <Boton cargando={guardando} onClick={guardar}>Cambiar contraseña</Boton>
      </>}>
      <form onSubmit={guardar} className="space-y-4">
        <Campo etiqueta="Contraseña actual" requerido error={errores.actual}>
          <Entrada type="password" value={datos.actual} onChange={cambiar('actual')} error={errores.actual} autoComplete="current-password" autoFocus />
        </Campo>
        <Campo etiqueta="Contraseña nueva" requerido error={errores.password} ayuda="Mínimo 8 caracteres.">
          <Entrada type="password" value={datos.password} onChange={cambiar('password')} error={errores.password} autoComplete="new-password" />
        </Campo>
        <Campo etiqueta="Repita la contraseña nueva" requerido>
          <Entrada type="password" value={datos.password_confirmation} onChange={cambiar('password_confirmation')} autoComplete="new-password" />
        </Campo>
        <button type="submit" hidden />
      </form>
    </Modal>
  )
}
