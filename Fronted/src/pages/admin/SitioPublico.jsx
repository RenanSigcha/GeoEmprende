// Datos del sitio público que se cambian desde el panel: foto del grupo de investigación e integrantes del proyecto.
import { ImagePlus, Trash2, Users } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import api, { mensajeError, subirArchivo, urlArchivo } from '../../api/axios'
import EditorIntegrantes from '../../components/admin/EditorIntegrantes'
import { Boton, Cargando, Confirmar, EncabezadoPagina, Tarjeta } from '../../components/ui'
import { useAvisos } from '../../context/Avisos'

export default function SitioPublico() {
  const avisar = useAvisos()
  const entrada = useRef(null)
  const [sitio, setSitio] = useState(null)
  const [subiendo, setSubiendo] = useState(false)
  const [confirmar, setConfirmar] = useState(false)
  const [quitando, setQuitando] = useState(false)

  useEffect(() => {
    api.get('/sitio').then(({ data }) => setSitio(data)).catch((e) => avisar(mensajeError(e), 'error'))
  }, [avisar])

  const subir = async (archivo) => {
    setSubiendo(true)
    try {
      const { data } = await subirArchivo('/admin/sitio/foto-grupo', 'imagen', archivo)
      setSitio((s) => ({ ...s, ...data }))
      avisar('Foto del grupo actualizada.')
    } catch (e) {
      avisar(mensajeError(e), 'error')
    } finally {
      setSubiendo(false)
      if (entrada.current) entrada.current.value = ''
    }
  }

  const quitar = async () => {
    setQuitando(true)
    try {
      await api.delete('/admin/sitio/foto-grupo')
      setSitio((s) => ({ ...s, foto_grupo: null }))
      avisar('Foto quitada.')
      setConfirmar(false)
    } catch (e) {
      avisar(mensajeError(e), 'error')
    } finally {
      setQuitando(false)
    }
  }

  return (
    <>
      <EncabezadoPagina titulo="Sitio público" descripcion="Lo que se muestra en la página de inicio del geoportal." />

      {!sitio ? <Cargando /> : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Tarjeta titulo="Foto del grupo de investigación" acciones={
            <>
              {sitio.foto_grupo && <Boton variante="secundario" icono={Trash2} onClick={() => setConfirmar(true)}>Quitar</Boton>}
              <Boton icono={ImagePlus} cargando={subiendo} onClick={() => entrada.current?.click()}>
                {sitio.foto_grupo ? 'Cambiar foto' : 'Subir foto'}
              </Boton>
            </>}>
            <p className="mb-4 text-sm text-slate-500">
              Aparece en el recuadro «Investigación» de la página de inicio. Mejor una foto horizontal. JPG, PNG o WEBP · máximo 8 MB.
            </p>
            <div className="aspect-[16/9] overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
              {sitio.foto_grupo
                ? <img src={urlArchivo(sitio.foto_grupo)} alt="Grupo de investigación" className="h-full w-full object-cover" />
                : (
                  <div className="flex h-full flex-col items-center justify-center gap-2 text-slate-400">
                    <Users className="size-10" strokeWidth={1.5} />
                    <span className="text-sm">Todavía no hay foto</span>
                  </div>
                )}
            </div>
            <input ref={entrada} type="file" accept="image/*" hidden onChange={(e) => e.target.files[0] && subir(e.target.files[0])} />
          </Tarjeta>

          <Tarjeta titulo="Visitas al sitio">
            <p className="text-4xl font-semibold text-slate-900">{sitio.visitas.toLocaleString('es-EC')}</p>
            <p className="mt-2 text-sm text-slate-500">Se cuenta una visita por persona y por día.</p>
          </Tarjeta>

          <EditorIntegrantes integrantes={sitio.integrantes ?? []}
            onGuardado={(integrantes) => setSitio((s) => ({ ...s, integrantes }))} />
        </div>
      )}

      <Confirmar abierto={confirmar} cargando={quitando} onCerrar={() => setConfirmar(false)} onConfirmar={quitar}
        textoConfirmar="Quitar" mensaje="La foto del grupo dejará de mostrarse en la página de inicio." />
    </>
  )
}
