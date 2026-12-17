import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { createReadStream, statSync } from 'node:fs'
import { extname, join, normalize, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

// Carpeta de archivos subidos de Laravel (la que enlaza `php artisan storage:link`).
const STORAGE = fileURLToPath(new URL('../backend/storage/app/public', import.meta.url))
const TIPOS = {
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp',
  '.gif': 'image/gif', '.svg': 'image/svg+xml', '.avif': 'image/avif', '.pdf': 'application/pdf',
}

/**
 * Solo en desarrollo: entrega /storage directo del disco. `php artisan serve` atiende un pedido a la vez
 * (en Windows no tiene más hilos), así que las fotos hacían fila detrás de las llamadas al API.
 */
function storageDirecto() {
  return {
    name: 'storage-directo',
    configureServer(server) {
      server.middlewares.use('/storage', (req, res, next) => {
        try {
          const ruta = normalize(join(STORAGE, decodeURIComponent(req.url.split('?')[0])))
          if (!ruta.startsWith(STORAGE + sep)) return next()
          const info = statSync(ruta)
          if (!info.isFile()) return next()
          const etag = `"${info.size}-${Math.round(info.mtimeMs)}"`
          res.setHeader('ETag', etag)
          res.setHeader('Cache-Control', 'public, max-age=3600')
          if (req.headers['if-none-match'] === etag) { res.statusCode = 304; return res.end() }
          res.setHeader('Content-Type', TIPOS[extname(ruta).toLowerCase()] ?? 'application/octet-stream')
          res.setHeader('Content-Length', info.size)
          createReadStream(ruta).pipe(res)
        } catch {
          next() // si no está en disco, sigue al proxy de Laravel
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), storageDirecto()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
      // Imágenes subidas que no estén en disco (storage:link de Laravel)
      '/storage': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
})
