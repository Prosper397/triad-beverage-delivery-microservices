import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Tests à distance via un tunnel ngrok unique : les API client et agent passent
  // par le même domaine que le frontend. `vite preview` hérite de ces réglages.
  // Le service manager n'est volontairement pas relayé.
  server: {
    allowedHosts: ['.ngrok-free.dev', '.ngrok-free.app'],
    proxy: {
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
