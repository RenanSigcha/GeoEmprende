import { useCallback, useEffect, useState } from 'react'
import api from '../api/axios'

/** Carga una lista de la API (catálogos, propietarios, productos…). */
export default function useCatalogo(endpoint) {
  const [datos, setDatos] = useState([])
  const [cargando, setCargando] = useState(true)

  const recargar = useCallback(() => {
    setCargando(true)
    return api.get(endpoint)
      .then(({ data }) => setDatos(data))
      .catch(() => setDatos([]))
      .finally(() => setCargando(false))
  }, [endpoint])

  useEffect(() => { recargar() }, [recargar])

  return { datos, cargando, recargar }
}
