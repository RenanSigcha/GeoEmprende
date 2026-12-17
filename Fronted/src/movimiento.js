// Movimiento de todo el sistema (se arranca una vez en main.jsx):
//  · .revelar   → aparece con un deslizamiento al entrar en pantalla.
// Funciona también con lo que React agregue después (lo vigila con MutationObserver).
// Si la persona pidió «reducir movimiento» en su equipo, no se hace nada.

const quieto = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function iniciarMovimiento() {
  if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return
  document.documentElement.classList.add('con-revelar')

  const observador = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('visible')
        observador.unobserve(e.target)
      }
    })
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 })

  const vigilar = (raiz) => {
    if (!(raiz instanceof Element)) return
    const lista = raiz.matches?.('.revelar') ? [raiz] : []
    raiz.querySelectorAll?.('.revelar:not(.visible)').forEach((el) => lista.push(el))
    lista.forEach((el) => observador.observe(el))
  }
  vigilar(document.body)
  new MutationObserver((cambios) => cambios.forEach((c) => c.addedNodes.forEach(vigilar)))
    .observe(document.body, { childList: true, subtree: true })

}

/** Cuenta de 0 al número cuando el elemento entra en pantalla. */
export function contar(el, hasta, ms = 1400) {
  if (!el) return
  if (quieto()) { el.textContent = hasta.toLocaleString('es-EC'); return }
  const inicio = performance.now()
  const paso = (t) => {
    const p = Math.min(1, (t - inicio) / ms)
    const suave = 1 - Math.pow(1 - p, 4)
    el.textContent = Math.round(hasta * suave).toLocaleString('es-EC')
    if (p < 1) requestAnimationFrame(paso)
  }
  requestAnimationFrame(paso)
}
