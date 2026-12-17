import { Star } from 'lucide-react'
import { useState } from 'react'
import api, { mensajeError } from '../../api/axios'

/** Calificación pública de 1 a 5 estrellas. calificacion = {promedio, total, mia}. */
export default function Estrellas({ idEmprendimiento, calificacion }) {
  const [c, setC] = useState(calificacion ?? { promedio: 0, total: 0, mia: null })
  const [encima, setEncima] = useState(0)
  const [guardando, setGuardando] = useState(false)
  const [mensaje, setMensaje] = useState(null)

  const calificar = async (estrellas) => {
    setGuardando(true)
    setMensaje(null)
    try {
      const { data } = await api.post(`/emprendimientos/${idEmprendimiento}/calificacion`, { estrellas })
      setC(data)
      setMensaje('¡Gracias por su calificación!')
    } catch (e) {
      setMensaje(mensajeError(e))
    } finally {
      setGuardando(false)
    }
  }

  const marcadas = encima || c.mia || 0

  return (
    <section className="rounded-lg border border-slate-200 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold text-slate-900">Califique este emprendimiento</h3>
        <p className="flex items-center gap-1 text-sm text-slate-600">
          <Star className="size-4 fill-amber-400 text-amber-400" />
          {c.total ? <><b className="text-slate-900">{c.promedio.toFixed(1)}</b> / 5 · {c.total} {c.total === 1 ? 'voto' : 'votos'}</> : 'Sin calificaciones'}
        </p>
      </div>
      <div className="mt-3 flex items-center gap-1" onMouseLeave={() => setEncima(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" disabled={guardando} onClick={() => calificar(n)} onMouseEnter={() => setEncima(n)}
            aria-label={`${n} ${n === 1 ? 'estrella' : 'estrellas'}`} aria-pressed={c.mia === n}
            className="rounded p-0.5 transition hover:scale-110 disabled:opacity-60">
            <Star className={`size-8 ${n <= marcadas ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />
          </button>
        ))}
        {c.mia && !encima && <span className="ml-2 text-xs text-slate-500">Su calificación: {c.mia}</span>}
      </div>
      {mensaje && <p className="mt-2 text-xs text-slate-600" role="status">{mensaje}</p>}
    </section>
  )
}
