// Panel → Respaldos: copias de seguridad de la base de datos y las fotos.
// Automáticas cada 15 días (programadas en el backend) + botón para hacer una ahora.
import { DatabaseBackup, Download, HardDriveDownload, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import api, { descargar, mensajeError } from '../../api/axios'
import { Boton, Cargando, Confirmar, EncabezadoPagina, Insignia, Tarjeta, Vacio } from '../../components/ui'
import { useAvisos } from '../../context/Avisos'

const fecha = (t) => t && new Date(t.replace(' ', 'T')).toLocaleString('es-EC', {
  day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
})
const tamano = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`)

export default function Respaldos() {
  const avisar = useAvisos()
  const [datos, setDatos] = useState(null)
  const [creando, setCreando] = useState(false)
  const [bajando, setBajando] = useState(null)
  const [borrar, setBorrar] = useState(null)
  const [borrando, setBorrando] = useState(false)

  const cargar = useCallback(() => {
    api.get('/admin/respaldos').then(({ data }) => setDatos(data)).catch((e) => avisar(mensajeError(e), 'error'))
  }, [avisar])

  useEffect(() => { cargar() }, [cargar])

  const crear = async () => {
    setCreando(true)
    try {
      const { data } = await api.post('/admin/respaldos', null, { timeout: 15 * 60 * 1000 })
      avisar(`Respaldo listo (${tamano(data.bytes)}). Descárguelo y guárdelo fuera de esta computadora.`)
      cargar()
    } catch (e) {
      avisar(mensajeError(e), 'error')
    } finally {
      setCreando(false)
    }
  }

  const bajar = async (r) => {
    setBajando(r.nombre)
    try {
      await descargar(`/admin/respaldos/${encodeURIComponent(r.nombre)}/descargar`, {}, r.nombre)
    } catch (e) {
      avisar(mensajeError(e), 'error')
    } finally {
      setBajando(null)
    }
  }

  const quitar = async () => {
    setBorrando(true)
    try {
      await api.delete(`/admin/respaldos/${encodeURIComponent(borrar.nombre)}`)
      avisar('Respaldo borrado.')
      setBorrar(null)
      cargar()
    } catch (e) {
      avisar(mensajeError(e), 'error')
    } finally {
      setBorrando(false)
    }
  }

  return (
    <>
      <EncabezadoPagina titulo="Respaldos"
        descripcion="Copias de seguridad de la base de datos y de todas las fotos subidas."
        acciones={<Boton icono={DatabaseBackup} cargando={creando} onClick={crear}>{creando ? 'Haciendo respaldo…' : 'Hacer respaldo ahora'}</Boton>} />

      {!datos ? <Cargando /> : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Tarjeta>
              <p className="text-sm text-slate-500">Respaldo automático</p>
              <p className="mt-1 text-lg font-semibold text-slate-900">Cada {datos.cada_dias} días</p>
            </Tarjeta>
            <Tarjeta>
              <p className="text-sm text-slate-500">Último automático</p>
              <p className="mt-1 text-lg font-semibold text-slate-900">{fecha(datos.ultimo_automatico) ?? 'Todavía ninguno'}</p>
            </Tarjeta>
            <Tarjeta>
              <p className="text-sm text-slate-500">Próximo automático</p>
              <p className="mt-1 text-lg font-semibold text-slate-900">{fecha(datos.proximo_automatico)}</p>
            </Tarjeta>
          </div>

          <Tarjeta titulo={`Respaldos guardados (${datos.respaldos.length})`}>
            <p className="mb-4 text-sm text-slate-500">
              Cada respaldo es un archivo .zip con la base de datos, las fotos y un LEEME con los pasos para restaurar.
              Se guardan los últimos 6 automáticos y los últimos 10 manuales; los más viejos se borran solos.
              Descargue uno de vez en cuando y guárdelo en otro lugar (USB, Drive): si se daña esta computadora, se pierden también los que están aquí.
            </p>
            {datos.respaldos.length === 0 ? (
              <Vacio icono={HardDriveDownload} titulo="Todavía no hay respaldos" texto="Pulse «Hacer respaldo ahora» para crear el primero." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-left text-slate-500">
                    <tr className="border-b border-slate-200">
                      <th className="py-2 pr-4 font-medium">Fecha</th>
                      <th className="py-2 pr-4 font-medium">Tipo</th>
                      <th className="py-2 pr-4 font-medium">Tamaño</th>
                      <th className="py-2 text-right font-medium">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {datos.respaldos.map((r) => (
                      <tr key={r.nombre}>
                        <td className="py-2.5 pr-4 text-slate-800">{fecha(r.fecha)}</td>
                        <td className="py-2.5 pr-4">
                          <Insignia color={r.tipo === 'automatico' ? 'azul' : 'gris'}>{r.tipo === 'automatico' ? 'Automático' : 'Manual'}</Insignia>
                        </td>
                        <td className="py-2.5 pr-4 text-slate-600 tabular-nums">{tamano(r.bytes)}</td>
                        <td className="py-2.5 text-right whitespace-nowrap">
                          <Boton variante="secundario" icono={Download} cargando={bajando === r.nombre} onClick={() => bajar(r)}>Descargar</Boton>
                          <Boton variante="fantasma" icono={Trash2} className="ml-1 text-red-600 hover:bg-red-50" onClick={() => setBorrar(r)}
                            aria-label="Borrar respaldo" title="Borrar" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Tarjeta>
        </div>
      )}

      <Confirmar abierto={borrar !== null} cargando={borrando} onCerrar={() => setBorrar(null)} onConfirmar={quitar}
        mensaje={`Se borrará el respaldo del ${fecha(borrar?.fecha) ?? ''}. Esta acción no se puede deshacer.`} />
    </>
  )
}
