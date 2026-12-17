// Dibuja un formulario a partir de una lista de campos:
// { nombre, etiqueta, tipo: text|email|number|date|textarea|select|checkbox, requerido, opciones, ayuda, ancho: 'completo' }
import { AreaTexto, Campo, Casilla, Entrada, Selector } from '../ui'

export default function CamposFormulario({ campos, valores, errores = {}, onCambio }) {
  const cambiar = (nombre, valor) => onCambio({ ...valores, [nombre]: valor })

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {campos.map((c) => {
        const valor = valores[c.nombre] ?? ''
        const error = errores[c.nombre]
        const clase = c.ancho === 'completo' || c.tipo === 'textarea' ? 'sm:col-span-2' : ''

        if (c.tipo === 'checkbox') {
          return (
            <div key={c.nombre} className={`flex items-end pb-2 ${clase}`}>
              <Casilla etiqueta={c.etiqueta} checked={Boolean(valores[c.nombre])}
                onChange={(e) => cambiar(c.nombre, e.target.checked)} />
            </div>
          )
        }

        return (
          <Campo key={c.nombre} etiqueta={c.etiqueta} requerido={c.requerido} error={error} ayuda={c.ayuda} className={clase}>
            {c.tipo === 'textarea' ? (
              <AreaTexto value={valor} error={error} onChange={(e) => cambiar(c.nombre, e.target.value)} />
            ) : c.tipo === 'select' ? (
              <Selector value={valor} error={error} opciones={c.opciones ?? []}
                onChange={(e) => cambiar(c.nombre, e.target.value)} />
            ) : (
              <Entrada type={c.tipo ?? 'text'} value={valor} error={error} min={c.min} step={c.step}
                maxLength={c.max} onChange={(e) => cambiar(c.nombre, e.target.value)} />
            )}
          </Campo>
        )
      })}
    </div>
  )
}

/** Convierte '' en null para que Laravel acepte campos opcionales vacíos. */
export function limpiarVacios(valores) {
  return Object.fromEntries(Object.entries(valores).map(([k, v]) => [k, v === '' ? null : v]))
}
