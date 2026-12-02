/// <reference types="vite/client" />
/// <reference types="google.maps" />

interface ImportMetaEnv {
  readonly VITE_API_URL_CLIENT?: string
  readonly VITE_API_URL_MANAGER?: string
  readonly VITE_API_URL_AGENT?: string
  readonly VITE_GOOGLE_MAPS_API_KEY?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

interface Window {
  google?: {
    maps: typeof google.maps
  }
}
