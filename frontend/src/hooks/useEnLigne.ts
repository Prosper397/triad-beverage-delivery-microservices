import { useSyncExternalStore } from 'react'

function abonner(prevenir: () => void): () => void {
  window.addEventListener('online', prevenir)
  window.addEventListener('offline', prevenir)
  return () => {
    window.removeEventListener('online', prevenir)
    window.removeEventListener('offline', prevenir)
  }
}

export function useEnLigne(): boolean {
  return useSyncExternalStore(abonner, () => navigator.onLine)
}
