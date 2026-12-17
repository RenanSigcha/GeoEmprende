// Avisos flotantes (toasts): const avisar = useAvisos(); avisar('Guardado') / avisar('Error', 'error')
import { CheckCircle2, XCircle } from 'lucide-react'
import { createContext, useCallback, useContext, useState } from 'react'

const AvisosContext = createContext(() => {})

export function AvisosProvider({ children }) {
  const [avisos, setAvisos] = useState([])

  const avisar = useCallback((texto, tipo = 'exito') => {
    const id = crypto.randomUUID()
    setAvisos((a) => [...a, { id, texto, tipo }])
    setTimeout(() => setAvisos((a) => a.filter((x) => x.id !== id)), 4500)
  }, [])

  return (
    <AvisosContext.Provider value={avisar}>
      {children}
      <div className="pointer-events-none fixed right-4 bottom-4 z-[60] flex w-80 flex-col gap-2">
        {avisos.map((a) => (
          <div key={a.id}
            className={`pointer-events-auto flex items-start gap-2 rounded-lg border px-4 py-3 text-sm shadow-lg
              ${a.tipo === 'error' ? 'border-red-200 bg-red-50 text-red-800' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`}>
            {a.tipo === 'error' ? <XCircle className="mt-0.5 size-4 shrink-0" /> : <CheckCircle2 className="mt-0.5 size-4 shrink-0" />}
            <span>{a.texto}</span>
          </div>
        ))}
      </div>
    </AvisosContext.Provider>
  )
}

// eslint-disable-next-line react/only-export-components
export const useAvisos = () => useContext(AvisosContext)
