import { fileURLToPath } from 'node:url'

import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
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
