/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL_CLIENT?: string
  readonly VITE_API_URL_MANAGER?: string
  readonly VITE_API_URL_AGENT?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
