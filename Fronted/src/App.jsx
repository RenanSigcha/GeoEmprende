import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AdminGuard from './components/AdminGuard'
import AdminLayout from './components/admin/AdminLayout'
import { AuthProvider } from './context/AuthContext'
import { AvisosProvider } from './context/Avisos'
import { Cantones, Categorias, Parroquias, TiposNegocio } from './pages/admin/Catalogos'
import Dashboard from './pages/admin/Dashboard'
import EmprendimientoEditar from './pages/admin/EmprendimientoEditar'
import Emprendimientos from './pages/admin/Emprendimientos'
import ImportarEmprendimientos from './pages/admin/ImportarEmprendimientos'
import Login from './pages/admin/Login'
import Productos from './pages/admin/Productos'
import Propietarios from './pages/admin/Propietarios'
import Reportes from './pages/admin/Reportes'
import SitioPublico from './pages/admin/SitioPublico'
import Respaldos from './pages/admin/Respaldos'
import Usuarios from './pages/admin/Usuarios'
import Geoportal from './pages/public/Geoportal'
import Inicio from './pages/public/Inicio'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AvisosProvider>
          <Routes>
            {/* Público (visitantes, sin iniciar sesión) */}
            <Route path="/" element={<Inicio />} />
            <Route path="/geoportal" element={<Geoportal />} />

            {/* Administración */}
            <Route path="/admin/login" element={<Login />} />
            <Route path="/admin" element={<AdminGuard><AdminLayout /></AdminGuard>}>
              <Route index element={<Dashboard />} />
              <Route path="dashboard" element={<Navigate to="/admin" replace />} />
              <Route path="emprendimientos" element={<Emprendimientos />} />
              <Route path="emprendimientos/importar" element={<ImportarEmprendimientos />} />
              <Route path="emprendimientos/:id" element={<EmprendimientoEditar />} />
              <Route path="propietarios" element={<Propietarios />} />
              <Route path="productos" element={<Productos />} />
              <Route path="reportes" element={<Reportes />} />
              <Route path="sitio" element={<SitioPublico />} />
              <Route path="respaldos" element={<Respaldos />} />
              <Route path="usuarios" element={<Usuarios />} />
              <Route path="cantones" element={<Cantones />} />
              <Route path="parroquias" element={<Parroquias />} />
              <Route path="tipos-negocio" element={<TiposNegocio />} />
              <Route path="actividades" element={<Navigate to="/admin/tipos-negocio" replace />} />
              <Route path="categorias" element={<Categorias />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AvisosProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
