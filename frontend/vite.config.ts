import { fileURLToPath } from 'node:url'

import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

/** Précharge les deux polices du premier écran : titres (Fraunces) et texte (Inter). */
function prechargerPolices(): Plugin {
  return {
    name: 'triad:precharger-polices',
    transformIndexHtml: {
      order: 'post',
      handler: (_html, { bundle }) =>
        Object.keys(bundle ?? {})
          .filter((fichier) => /(fraunces|inter)-latin-wght-normal.*\.woff2$/.test(fichier))
          .map((fichier) => ({
            tag: 'link',
            attrs: {
              rel: 'preload',
              as: 'font',
              type: 'font/woff2',
              href: `/${fichier}`,
              crossorigin: '',
            },
            injectTo: 'head' as const,
          })),
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), prechargerPolices()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: {
    environment: 'jsdom',
    setupFiles: './src/tests/preparation.ts',
    testTimeout: 20_000,
    silent: 'passed-only',
  },
  // Tests à distance via un tunnel ngrok unique : les trois API passent par
  // le même domaine que le frontend. `vite preview` hérite de ces réglages.
  server: {
    allowedHosts: ['.ngrok-free.dev', '.ngrok-free.app'],
    proxy: {
      '/api-manager': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
        ws: true, // /ws/dashboard
        rewrite: (path) => path.replace(/^\/api-manager/, ''),
      },
      '/api-client': {
        target: 'http://127.0.0.1:8001',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api-client/, ''),
      },
      '/api-agent': {
        target: 'http://127.0.0.1:8002',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api-agent/, ''),
      },
    },
  },
})
