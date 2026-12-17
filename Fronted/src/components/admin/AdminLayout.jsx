import {
  BarChart3, ChevronRight, DatabaseBackup, ExternalLink, Factory, Globe, KeyRound, LayoutDashboard, LogOut, Map, MapPinned, Menu, Package, Store, Tags, UserCog, Users, X,
} from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import CambiarClave from './CambiarClave'

const MENU = [
  { seccion: 'Principal' },
  { a: '/admin', texto: 'Inicio', icono: LayoutDashboard, exacto: true },
  { a: '/admin/emprendimientos', texto: 'Emprendimientos', icono: Store },
  { a: '/admin/propietarios', texto: 'Propietarios', icono: Users },
  { a: '/admin/reportes', texto: 'Reportes', icono: BarChart3 },
  { a: '/admin/sitio', texto: 'Sitio público', icono: Globe },
  { seccion: 'Catálogos' },
  { a: '/admin/cantones', texto: 'Cantones', icono: Map },
  { a: '/admin/parroquias', texto: 'Parroquias', icono: MapPinned },
  { a: '/admin/tipos-negocio', texto: 'Tipos de negocio', icono: Factory },
  { a: '/admin/productos', texto: 'Productos', icono: Package },
  { a: '/admin/categorias', texto: 'Categorías de producto', icono: Tags },
  { seccion: 'Sistema' },
  { a: '/admin/usuarios', texto: 'Usuarios', icono: UserCog },
  { a: '/admin/respaldos', texto: 'Respaldos', icono: DatabaseBackup },
]

/** Sección y opción del menú que corresponden a la ruta actual (para la barra superior). */
function dondeEstoy(ruta) {
  let seccion = null
  let opcion = null
  for (const item of MENU) {
    if (item.seccion) { seccion = item.seccion; continue }
    const coincide = item.exacto ? ruta === item.a : ruta === item.a || ruta.startsWith(item.a + '/')
    if (coincide && (!opcion || item.a.length > opcion.a.length)) opcion = { ...item, seccion }
  }
  return opcion
}

const iniciales = (nombre = '') => nombre.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('')

export default function AdminLayout() {
  const ubicacion = useLocation()
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [abierto, setAbierto] = useState(false)
  const [clave, setClave] = useState(false)
  const actual = dondeEstoy(ubicacion.pathname)
  const subpagina = actual && ubicacion.pathname !== actual.a

  const salir = async () => {
    await logout()
    navigate('/admin/login')
  }

  return (
    <div className="panel flex h-full bg-slate-50">
      {/* Fondo oscuro del menú en móvil */}
      {abierto && <div className="aparecer fixed inset-0 z-30 bg-slate-900/50 lg:hidden" onClick={() => setAbierto(false)} />}

      {/* ── Menú lateral ─────────────────────────────────────────────── */}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-ueb-900/95 text-white/85 backdrop-blur-md lg:bg-ueb-900/[.88] transition-transform duration-300
        ease-[cubic-bezier(.16,1,.3,1)] lg:static lg:translate-x-0 ${abierto ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center justify-between gap-2 px-4 pt-5 pb-4">
          <Link to="/admin" className="flex min-w-0 items-center gap-3" onClick={() => setAbierto(false)}>
            <span className="shrink-0 rounded-md bg-white px-1.5 py-1"><img src="/img/logo-ueb.png" alt="UEB" className="h-6" /></span>
            <span className="min-w-0 leading-tight">
              <span className="block font-serif text-lg font-semibold text-white">GeoEmprende</span>
              <span className="block text-xs text-white/65">Administración</span>
            </span>
          </Link>
          <button className="rounded p-1 text-white hover:bg-white/10 lg:hidden" onClick={() => setAbierto(false)} aria-label="Cerrar menú">
            <X className="size-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 pb-4" aria-label="Menú del panel">
          {MENU.map((item) => item.seccion ? (
            <p key={item.seccion} className="px-3 pt-5 pb-1.5 text-xs font-semibold text-white/60">{item.seccion}</p>
          ) : (
            <NavLink key={item.a} to={item.a} end={item.exacto} onClick={() => setAbierto(false)}
              className={({ isActive }) => `group mb-0.5 flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors duration-200
                ${isActive ? 'bg-white font-semibold text-ueb-900' : 'text-white/85 hover:bg-white/10 hover:text-white'}`}>
              {({ isActive }) => (
                <>
                  <item.icono className={`size-[18px] shrink-0 ${isActive ? 'text-ueb-rojo' : 'text-white/60 group-hover:text-white'}`} strokeWidth={1.9} />
                  {item.texto}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/10 px-3 py-3">
          <a href="/" target="_blank" rel="noreferrer"
            className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-white/85 transition-colors hover:bg-white/10 hover:text-white">
            <ExternalLink className="size-[18px] text-white/60" strokeWidth={1.9} /> Ver sitio público
          </a>
        </div>
      </aside>

      {/* ── Contenido ────────────────────────────────────────────────── */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center gap-3 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
          <button onClick={() => setAbierto(true)} className="-ml-1 rounded p-1.5 hover:bg-slate-100 lg:hidden" aria-label="Abrir menú">
            <Menu className="size-5" />
          </button>
          <nav aria-label="Ubicación" className="flex min-w-0 items-center gap-1.5 text-sm">
            {actual ? (
              <>
                <span className="hidden text-slate-500 sm:inline">{actual.seccion}</span>
                <ChevronRight className="hidden size-4 shrink-0 text-slate-400 sm:block" />
                {subpagina
                  ? <Link to={actual.a} className="truncate text-slate-500 hover:text-ueb-900">{actual.texto}</Link>
                  : <span className="truncate font-medium text-slate-900">{actual.texto}</span>}
                {subpagina && (
                  <>
                    <ChevronRight className="size-4 shrink-0 text-slate-300" />
                    <span className="truncate font-medium text-slate-900">
                      {ubicacion.pathname.endsWith('/nuevo') ? 'Nuevo' : ubicacion.pathname.endsWith('/importar') ? 'Importar' : 'Editar'}
                    </span>
                  </>
                )}
              </>
            ) : <span className="font-medium text-slate-900">Panel</span>}
          </nav>

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <div className="flex items-center gap-2.5">
              <span aria-hidden="true"
                className="grid size-9 shrink-0 place-items-center rounded-full bg-arcilla-100 text-sm font-semibold text-arcilla-700">
                {iniciales(user?.name) || '·'}
              </span>
              <span className="hidden min-w-0 leading-tight md:block">
                <span className="block max-w-48 truncate text-sm font-medium text-slate-900">{user?.name}</span>
                <span className="block max-w-48 truncate text-xs text-slate-500">{user?.email}</span>
              </span>
            </div>
            <span className="mx-1 hidden h-6 w-px bg-slate-200 sm:block" />
            <button onClick={() => setClave(true)} title="Cambiar mi contraseña"
              className="inline-flex items-center gap-2 rounded-md px-2.5 py-2 text-sm text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900">
              <KeyRound className="size-4" /> <span className="hidden lg:inline">Contraseña</span>
              <span className="sr-only lg:hidden">Cambiar mi contraseña</span>
            </button>
            <button onClick={salir}
              className="inline-flex items-center gap-2 rounded-md px-2.5 py-2 text-sm text-slate-600 transition-colors hover:bg-red-50 hover:text-red-700">
              <LogOut className="size-4" /> <span className="hidden sm:inline">Salir</span>
              <span className="sr-only sm:hidden">Cerrar sesión</span>
            </button>
          </div>
        </header>

        <CambiarClave abierto={clave} onCerrar={() => setClave(false)} />

        <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div key={ubicacion.pathname} className="pantalla-entrar mx-auto max-w-[1400px]"><Outlet /></div>
        </main>
      </div>
    </div>
  )
}
