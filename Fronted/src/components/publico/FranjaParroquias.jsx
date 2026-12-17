// «Nuestras parroquias»: franja de fotos, una por parroquia. La que tiene el ratón (o el foco) se ensancha
// y muestra cuántos emprendimientos y productos hay. En celular son tarjetas apiladas, todas abiertas.
// Foto: la de Panel → Parroquias; si no hay, la primera foto «del lugar» de un emprendimiento de esa parroquia.
import { ArrowRight, MapPin } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { urlArchivo } from '../../api/axios'

function armar(emprendimientos, galeria) {
  const grupos = new Map()
  emprendimientos.forEach((e) => {
    const id = e.id_parroquia
    if (!id) return
    const g = grupos.get(id) ?? { id, nombre: e.parroquia?.nombre ?? '', emprendimientos: 0, productos: new Map(), foto: null }
    g.emprendimientos += 1
    ;(e.productos ?? []).forEach((p) => g.productos.set(p.id_producto, p.nombre))
    if (!g.foto) g.foto = (e.imagenes ?? []).find((i) => !i.id_producto)?.ruta ?? null
    grupos.set(id, g)
  })
  ;(galeria?.parroquias ?? []).forEach((f) => {
    const g = grupos.get(f.parroquia?.id_parroquia ?? f.id_parroquia)
    if (g && !g.fotoParroquia) g.fotoParroquia = f.ruta
  })
  return [...grupos.values()]
    .map((g) => ({
      ...g,
      foto: g.fotoParroquia ?? g.foto,
      totalProductos: g.productos.size,
      ejemplos: [...g.productos.values()].slice(0, 4).map((n) => n.charAt(0).toUpperCase() + n.slice(1)),
    }))
    .sort((a, b) => b.emprendimientos - a.emprendimientos)
}

export default function FranjaParroquias({ emprendimientos, galeria }) {
  const parroquias = useMemo(() => armar(emprendimientos, galeria), [emprendimientos, galeria])
  const [activa, setActiva] = useState(0)
  if (!parroquias.length) return null

  return (
    <ul className="mt-10 flex flex-col gap-3 lg:h-[28rem] lg:flex-row lg:gap-2">
      {parroquias.map((p, n) => {
        const abierta = n === activa
        return (
          <li key={p.id} style={{ '--i': n }}
            data-abierta={abierta}
            className="franja-item revelar relative min-h-72 overflow-hidden rounded-lg bg-ueb-800 lg:min-h-0"
            onPointerEnter={() => setActiva(n)}>
            <Link to={`/geoportal?parroquia=${p.id}`} onFocus={() => setActiva(n)}
              aria-label={`${p.nombre}: ${p.emprendimientos} emprendimientos. Ver en el geoportal`}
              className="group absolute inset-0 block text-white outline-none focus-visible:ring-4 focus-visible:ring-white/70 focus-visible:ring-inset">
              {p.foto && (
                <img src={urlArchivo(p.foto)} alt="" loading="lazy"
                  className="franja-foto absolute inset-0 h-full w-full object-cover" />
              )}
              <span className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-slate-950/10 lg:via-slate-950/35 lg:to-transparent" />

              <span className="absolute inset-x-0 bottom-0 flex flex-col p-5 lg:p-6">
                <span className="flex items-center gap-1.5 text-sm text-slate-200">
                  <MapPin className="size-4 shrink-0" aria-hidden="true" /> Parroquia
                </span>
                <span className="mt-1 font-serif text-2xl leading-tight font-semibold text-balance lg:text-[1.7rem]">{p.nombre}</span>
                <span className="mt-2 flex flex-wrap items-baseline gap-x-2">
                  <span className="font-serif text-4xl font-semibold tabular-nums">{p.emprendimientos}</span>
                  <span className="text-sm text-slate-200">{p.emprendimientos === 1 ? 'emprendimiento' : 'emprendimientos'}</span>
                </span>

                {/* Detalle: siempre en celular; en computadora solo en la abierta */}
                <span className="franja-detalle">
                  <span className="block min-h-0 overflow-hidden">
                    <span className="block pt-3 text-[15px] leading-relaxed text-slate-100">
                      {p.totalProductos} productos{p.ejemplos.length > 0 && <>: {p.ejemplos.join(', ')}{p.totalProductos > p.ejemplos.length ? '…' : ''}</>}
                    </span>
                    <span className="mt-4 inline-flex items-center gap-2 font-semibold">
                      Ver en el mapa <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
                    </span>
                  </span>
                </span>
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
