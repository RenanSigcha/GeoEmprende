import { MapPinned } from 'lucide-react'
import { SITIO } from '../../config/sitio'

/**
 * Logo UEB + nombre del geoportal, separados por la barra roja del logo institucional.
 * @param {'claro'|'oscuro'} tono  'claro' sobre fondo azul (el logo va en una placa blanca)
 * @param {boolean} compacto       Solo el nombre del geoportal, sin el logo UEB
 */
export default function Logo({ tono = 'oscuro', compacto = false, className = '' }) {
  const claro = tono === 'claro'
  return (
    <span className={`flex items-center gap-3 ${className}`}>
      {!compacto && (
        <>
          <span className={claro ? 'rounded-md bg-white px-2 py-1' : ''}>
            <img src="/img/logo-ueb.png" alt={SITIO.institucion} className={claro ? 'h-9' : 'h-12'} />
          </span>
          <span className="hidden h-10 w-0.5 bg-ueb-rojo sm:block" />
        </>
      )}
      <span className={`items-center gap-1.5 ${compacto ? 'flex' : 'hidden sm:flex'}`}>
        <MapPinned className={`size-6 ${claro ? 'text-white' : 'text-ueb-rojo'}`} />
        <span className={`font-serif text-2xl leading-none font-bold tracking-tight ${claro ? 'text-white' : 'text-ueb-900'}`}>
          {SITIO.nombreCorto}
        </span>
      </span>
    </span>
  )
}
