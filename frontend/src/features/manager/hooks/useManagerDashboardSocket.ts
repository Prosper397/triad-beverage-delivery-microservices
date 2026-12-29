import { useEffect, useRef, useState } from 'react'

import { API_URLS } from '@/config/env'

export type DashboardSocketStatus = 'connecting' | 'connected' | 'disconnected' | 'denied'

export interface DashboardSocketMessage {
  type?: string
  message?: string
  [key: string]: unknown
}

export interface DashboardSocketState {
  status: DashboardSocketStatus
}

/** Accepte une URL d'API absolue (local) ou relative au domaine courant (proxy). */
function buildSocketUrl(token: string): string {
  const url = new URL(`${API_URLS.manager}/ws/dashboard`, window.location.origin)
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
  url.searchParams.set('token', token)
  return url.toString()
}

/**
 * Connexion temps réel au dashboard manager.
 * Reconnexion avec backoff exponentiel ; 1008 (token/rôle refusé) arrête les tentatives.
 */
export function useManagerDashboardSocket(
  token: string | null,
  onMessage: (message: DashboardSocketMessage) => void,
): DashboardSocketState {
  const [status, setStatus] = useState<DashboardSocketStatus>('connecting')
  const [previousToken, setPreviousToken] = useState(token)
  const onMessageRef = useRef(onMessage)

  if (previousToken !== token) {
    setPreviousToken(token)
    setStatus(token ? 'connecting' : 'disconnected')
  }

  useEffect(() => {
    onMessageRef.current = onMessage
  }, [onMessage])

  useEffect(() => {
    if (!token) return

    let socket: WebSocket | null = null
    let retryTimer: number | undefined
    let closedByUs = false
    let attempts = 0

    const connect = () => {
      setStatus('connecting')
      socket = new WebSocket(buildSocketUrl(token))

      socket.addEventListener('open', () => {
        attempts = 0
        setStatus('connected')
      })

      socket.addEventListener('message', (event) => {
        try {
          const message = JSON.parse(String(event.data)) as DashboardSocketMessage
          onMessageRef.current(message)
        } catch {
          // Message non JSON : ignoré.
        }
      })

      socket.addEventListener('close', (event) => {
        if (closedByUs) return

        if (event.code === 1008) {
          setStatus('denied')
          return
        }

        setStatus('disconnected')
        const delay = Math.min(30_000, 1_000 * 2 ** attempts)
        attempts += 1
        retryTimer = window.setTimeout(connect, delay)
      })
    }

    connect()

    // Au retour d'internet, inutile d'attendre la fin du délai de reconnexion.
    const auRetour = () => {
      if (socket?.readyState !== WebSocket.CLOSED) return
      window.clearTimeout(retryTimer)
      connect()
    }
    window.addEventListener('online', auRetour)

    return () => {
      window.removeEventListener('online', auRetour)
      closedByUs = true
      window.clearTimeout(retryTimer)
      socket?.close()
    }
  }, [token])

  return { status }
}
