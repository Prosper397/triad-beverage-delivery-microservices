import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // La clé peut venir du .env frontend (VITE_GOOGLE_MAPS_API_KEY), du .env racine
  // (GOOGLE_MAPS_API_KEY, utilisé aussi par Docker Compose) ou d'un build arg Docker.
  const frontendEnv = loadEnv(mode, process.cwd(), '')
  const rootEnv = loadEnv(mode, '..', '')
  const googleMapsApiKey =
    process.env.VITE_GOOGLE_MAPS_API_KEY?.trim() ||
    frontendEnv.VITE_GOOGLE_MAPS_API_KEY?.trim() ||
    rootEnv.GOOGLE_MAPS_API_KEY?.trim() ||
    ''

  return {
    plugins: [react(), tailwindcss()],
    define: {
      'import.meta.env.VITE_GOOGLE_MAPS_API_KEY': JSON.stringify(googleMapsApiKey),
    },
  }
})
