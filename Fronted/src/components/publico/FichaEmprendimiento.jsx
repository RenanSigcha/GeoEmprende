import { Navigation, Package, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import api, { mensajeError, urlArchivo } from '../../api/axios'
import Carrusel from './Carrusel'
import Estrellas from './Estrellas'
import { camposPunto, urlComoLlegar } from './camposPunto'
import TarjetaAnuncio from './TarjetaAnuncio'

/** Panel lateral sobre el mapa con todos los datos públicos y los anuncios. */
export default function FichaEmprendimiento({ id, onCerrar }) {
  const [estado, setEstado] = useState({ id: null, e: null, error: null })

  useEffect(() => {
    let vigente = true
    api.get(`/emprendimientos/${id}`)
      .then(({ data }) => vigente && setEstado({ id, e: data, error: null }))
      .catch((err) => vigente && setEstado({ id, e: null,
        error: err.response?.status === 404 ? 'Este emprendimiento no está disponible.' : mensajeError(err) }))
    return () => { vigente = false }
  }, [id])

  const { e, error } = estado.id === id ? estado : { e: null, error: null }
  const actividad = e?.actividad
  // Fotos del lugar arriba (carrusel); las de cada producto, junto a su producto.
  const fotosLugar = e?.imagenes?.filter((i) => !i.id_producto) ?? []
  const fotoDe = (idProducto) => e?.imagenes?.find((i) => i.id_producto === idProducto)

  return (
    <aside key={id} className="deslizar-derecha absolute inset-y-0 right-0 z-[1000] flex w-full flex-col bg-white shadow-2xl sm:w-[420px]">
      <header className="flex items-center justify-between gap-2 border-b border-slate-200 px-5 py-3.5">
        <h2 className="truncate font-serif text-xl font-bold text-slate-900">{e?.nombre_emprendimiento ?? 'Emprendimiento'}</h2>
        <button onClick={onCerrar} className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900" aria-label="Cerrar ficha"><X className="size-5" /></button>
      </header>

      <div className="flex-1 overflow-y-auto">
        {error ? <p className="p-5 text-sm text-red-600">{error}</p>
          : !e ? <p className="p-5 text-sm text-slate-500">Cargando…</p> : (
            <>
              <Carrusel imagenes={fotosLugar} alto={fotosLugar.length ? 'h-60' : 'h-32'} miniaturas className="px-3 pt-3" />

              <div className="space-y-4 p-5">
                {urlComoLlegar(e.ubicaciones?.[0]) && (
                  <a href={urlComoLlegar(e.ubicaciones[0])} target="_blank" rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 rounded-md bg-ueb-900 px-4 py-3 font-semibold text-white transition hover:bg-ueb-700">
                    <Navigation className="size-4" aria-hidden="true" /> Cómo llegar (Google Maps)
                  </a>
                )}
                {e.descripcion && <p className="text-sm whitespace-pre-line text-slate-700">{e.descripcion}</p>}

                <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200 text-sm">
                  {[...camposPunto(e, e.ubicaciones?.[0]),
                    ['Tipo de negocio (CIIU)', actividad && `${actividad.codigo_ciiu} · ${actividad.nombre}`],
                  ].map(([k, v]) => (
                    <div key={k} className="grid grid-cols-5 gap-2 px-3 py-2">
                      <dt className="col-span-2 font-semibold text-slate-600">{k}</dt>
                      <dd className={`col-span-3 ${v || v === 0 ? 'text-slate-800' : 'text-slate-400 italic'}`}>
                        {v || v === 0 ? v : 'No registrado'}
                      </dd>
                    </div>
                  ))}
                </dl>

                {e.productos?.length > 0 && (
                  <section>
                    <h3 className="mb-3 font-bold text-slate-900">Productos ({e.productos.length})</h3>
                    {/* Con foto → tarjeta; sin foto → etiqueta pequeña (sin cuadros vacíos). */}
                    {e.productos.some((p) => fotoDe(p.id_producto)) && (
                      <ul className="grid grid-cols-2 gap-3">
                        {e.productos.filter((p) => fotoDe(p.id_producto)).map((p) => {
                          const foto = fotoDe(p.id_producto)
                          return (
                            <li key={p.id_producto} className="overflow-hidden rounded-lg border border-slate-200">
                              <a href={urlArchivo(foto.ruta)} target="_blank" rel="noreferrer" title="Ver foto completa">
                                <img src={urlArchivo(foto.ruta)} alt={p.nombre} loading="lazy" className="aspect-[4/3] w-full object-cover" />
                              </a>
                              <p className="px-2.5 py-2 text-sm text-slate-800 first-letter:uppercase">{p.nombre}</p>
                            </li>
                          )
                        })}
                      </ul>
                    )}
                    {e.productos.some((p) => !fotoDe(p.id_producto)) && (
                      <ul className="mt-3 flex flex-wrap gap-2">
                        {e.productos.filter((p) => !fotoDe(p.id_producto)).map((p) => (
                          <li key={p.id_producto} className="flex items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1 text-sm text-slate-800">
                            <Package className="size-4 text-slate-500" strokeWidth={1.75} aria-hidden="true" />
                            <span className="inline-block first-letter:uppercase">{p.nombre}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                )}

                <Estrellas key={e.id_emprendimiento} idEmprendimiento={e.id_emprendimiento} calificacion={e.calificacion} />

                <section>
                  <h3 className="mb-3 font-bold text-slate-900">Anuncios ({e.anuncios?.length ?? 0})</h3>
                  {e.anuncios?.length
                    ? <div className="space-y-4">{e.anuncios.map((a) => <TarjetaAnuncio key={a.id_anuncio} anuncio={a} />)}</div>
                    : <p className="text-sm text-slate-500">Este emprendimiento aún no ha publicado anuncios.</p>}
                </section>
              </div>
            </>
          )}
      </div>
    </aside>
  )
}
