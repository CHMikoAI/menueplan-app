import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import { APP_NAME } from './src/config.ts'

const CREAM = '#FFF6E8'

/** Web app manifest: name from APP_NAME, icons rendered from public/icon.svg. */
const webManifest = JSON.stringify(
  {
    id: '/',
    name: APP_NAME,
    short_name: APP_NAME,
    description: 'Was koche ich diese Woche?',
    lang: 'de-CH',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: CREAM,
    theme_color: CREAM,
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  },
  null,
  2,
)

/** Fills %APP_NAME% in index.html and serves manifest.webmanifest (dev) or emits it (build). */
function appIdentity(): Plugin {
  return {
    name: 'app-identity',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) => html.replaceAll('%APP_NAME%', APP_NAME),
    },
    configureServer(server) {
      server.middlewares.use('/manifest.webmanifest', (_req, res) => {
        res.setHeader('Content-Type', 'application/manifest+json')
        res.end(webManifest)
      })
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'manifest.webmanifest', source: webManifest })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), appIdentity()],
  server: {
    port: 5173,
    strictPort: true,
  },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
})
