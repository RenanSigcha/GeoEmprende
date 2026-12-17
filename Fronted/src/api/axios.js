import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Sesión vencida: solo se redirige dentro del panel, nunca en el sitio público
    if (error.response?.status === 401 && window.location.pathname.startsWith('/admin')
        && window.location.pathname !== '/admin/login') {
      localStorage.removeItem('token')
      window.location.href = '/admin/login'
    }
    return Promise.reject(error)
  }
)

/** Sube un archivo (multipart) a una ruta de la API. */
export function subirArchivo(url, campo, archivo) {
  const datos = new FormData()
  datos.append(campo, archivo)
  return api.post(url, datos, { headers: { 'Content-Type': 'multipart/form-data' } })
}

/** Descarga un archivo protegido (con el token de sesión) y lo guarda con el nombre que envía el servidor. */
export async function descargar(url, params = {}, nombrePorDefecto = 'archivo') {
  const { data, headers } = await api.get(url, { params, responseType: 'blob' })
  const nombre = /filename="?([^";]+)/.exec(headers['content-disposition'] ?? '')?.[1] ?? nombrePorDefecto
  const enlace = URL.createObjectURL(data)
  Object.assign(document.createElement('a'), { href: enlace, download: nombre }).click()
  URL.revokeObjectURL(enlace)
}

/** URL pública de un archivo guardado en storage/app/public. */
export function urlArchivo(ruta) {
  const base = import.meta.env.VITE_STORAGE_URL ?? '/storage'
  return `${base}/${ruta}`
}

/** Mensaje legible para el usuario a partir de un error de axios. */
export function mensajeError(error) {
  if (!error.response) return 'No se pudo conectar con el servidor. ¿Está encendido el backend?'
  const { status, data } = error.response
  if (status === 422) return data?.message ?? 'Revise los datos del formulario.'
  if (status === 429) return 'Demasiados intentos. Espere un minuto e intente de nuevo.'
  return data?.message ?? `Error ${status}`
}

/** Errores de validación de Laravel: { campo: 'mensaje' } */
export function erroresValidacion(error) {
  const errores = error.response?.status === 422 ? error.response.data?.errors ?? {} : {}
  return Object.fromEntries(Object.entries(errores).map(([k, v]) => [k, v[0]]))
}

export default api
