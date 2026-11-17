import { useEffect, useRef, useState } from 'react'

import { API_URLS } from '../config/env'

export type DashboardSocketStatus =
  | 'connecting'
  | 'connected'
  | 'disconnected'
  | 'denied'

export interface DashboardSocketMessage {
  type?: string
  message?: string
  [key: string]: unknown
}

function buildSocketUrl(token: string): string {
  const url = new URL('/ws/dashboard', API_URLS.manager)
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
): DashboardSocketStatus {
  const [status, setStatus] = useState<DashboardSocketStatus>('connecting')
  const onMessageRef = useRef(onMessage)

  useEffect(() => {
    onMessageRef.current = onMessage
  }, [onMessage])

  useEffect(() => {
    if (!token) {
      setStatus('disconnected')
      return
    }

    let socket: WebSocket | null = null
    let retryTimer: number | undefined
    let closedByUs = false
    let attempts = 0

    const connect = () => {
      setStatus('connecting')
      socket = new WebSocket(buildSocketUrl(token))

      socket.onopen = () => {
        attempts = 0
        setStatus('connected')
      }

      socket.onmessage = (event) => {
        try {
          const message = JSON.parse(String(event.data)) as DashboardSocketMessage
          onMessageRef.current(message)
        } catch {
          // Message non JSON : ignoré.
        }
      }

      socket.onclose = (event) => {
        if (closedByUs) return

        if (event.code === 1008) {
          setStatus('denied')
          return
        }

        setStatus('disconnected')
        const delay = Math.min(30_000, 1_000 * 2 ** attempts)
        attempts += 1
        retryTimer = window.setTimeout(connect, delay)
      }
    }

    connect()

    return () => {
      closedByUs = true
      window.clearTimeout(retryTimer)
      socket?.close()
    }
  }, [token])

  return status
}
