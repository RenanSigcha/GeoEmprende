import { ArrowLeft, LogIn } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import api, { mensajeError, urlArchivo } from '../../api/axios'
import { Boton, Campo, Entrada } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'

/** Primera foto de parroquia subida en el panel (la misma del carrusel del inicio). */
function useFotoParroquia() {
  const [foto, setFoto] = useState(() => {
    try { return JSON.parse(localStorage.getItem('galeriaPortada'))?.parroquias?.[0] ?? null } catch { return null }
  })
  useEffect(() => {
    api.get('/galeria').then(({ data }) => setFoto(data?.parroquias?.[0] ?? null)).catch(() => {})
  }, [])
  return foto
}

export default function Login() {
  const { login, user } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)
  const foto = useFotoParroquia()

  if (user) return <Navigate to="/admin" replace />

  const enviar = async (e) => {
    e.preventDefault()
    setError('')
    setCargando(true)
    try {
      await login(email, password)
      navigate('/admin')
    } catch (err) {
      // 422 = credenciales incorrectas; cualquier otro caso se explica tal cual
      setError(err.response?.status === 422 ? 'Correo o contraseña incorrectos.' : mensajeError(err))
    } finally {
      setCargando(false)
    }
  }

  return (
    <div className="flex min-h-full items-center justify-center bg-slate-100 p-4 sm:p-8">
     {/* Todo el ingreso en un solo recuadro redondeado: foto a la izquierda, formulario a la derecha */}
     <div className="grid w-full max-w-6xl overflow-hidden rounded-[2rem] bg-white shadow-[0_24px_60px_-30px_rgba(40,30,20,.35)] ring-1 ring-slate-200 lg:grid-cols-[1fr_1fr]">
      {/* Foto de una parroquia (solo en pantallas grandes) */}
      <figure className="relative hidden min-h-[680px] overflow-hidden bg-slate-200 lg:block">
        {foto && <img src={urlArchivo(foto.ruta)} alt="" className="absolute inset-0 h-full w-full object-cover" />}
        <figcaption className="absolute bottom-5 left-5 rounded-lg bg-slate-950/55 px-3 py-1.5 text-sm text-white">
          {foto ? (foto.descripcion || foto.parroquia?.nombre) : 'Parroquias rurales de Guaranda'}
        </figcaption>
      </figure>

      <main className="flex flex-col justify-center px-6 py-12 sm:px-14">
        <div className="mx-auto w-full max-w-md">
          <img src="/img/logo-ueb.png" alt="Universidad Estatal de Bolívar" className="h-14" />
          <h1 className="mt-10 font-serif text-5xl font-semibold text-slate-900">Entrar al panel</h1>
          <p className="mt-3 text-lg text-slate-600">GeoEmprende, registro de emprendimientos de las parroquias de Guaranda.</p>

          <form onSubmit={enviar} className="mt-10 space-y-5">
            <Campo etiqueta="Correo">
              <Entrada type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus autoComplete="username"
                placeholder="nombre@ueb.edu.ec" className="py-3 text-base" />
            </Campo>
            <Campo etiqueta="Contraseña">
              <Entrada type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" className="py-3 text-base" />
            </Campo>
            {error && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <Boton type="submit" icono={LogIn} cargando={cargando} className="w-full py-3.5 !text-base">Ingresar</Boton>
          </form>

          <Link to="/" className="mt-10 inline-flex items-center gap-1.5 text-base text-slate-600 hover:text-ueb-900 hover:underline">
            <ArrowLeft className="size-4" /> Volver a la página pública
          </Link>
        </div>
      </main>
     </div>
    </div>
  )
}
