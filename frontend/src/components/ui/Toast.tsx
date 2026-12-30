import { CircleAlert, CircleCheck, Info, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'

import { ToastContext, type ShowToast, type ToastTone } from './toastContext'

interface ToastItem {
  id: number
  message: string
  tone: ToastTone
}

const DUREE_MS = 4_000
const SORTIE_MS = 180
const MAX_TOASTS = 4

/** Une erreur interrompt la lecture en cours ; le reste attend son tour. */
const ZONES = [
  { role: 'alert', erreur: true },
  { role: 'status', erreur: false },
] as const

const STYLES = {
  success: { icon: CircleCheck, classes: 'text-success' },
  error: { icon: CircleAlert, classes: 'text-danger' },
  info: { icon: Info, classes: 'text-info' },
} as const

function Toast({ toast, onClose }: { toast: ToastItem; onClose: (id: number) => void }) {
  const [pause, setPause] = useState(false)
  const [sortie, setSortie] = useState(false)
  const { icon: Icon, classes } = STYLES[toast.tone]

  useEffect(() => {
    if (pause || sortie) return
    const timer = window.setTimeout(() => setSortie(true), DUREE_MS)
    return () => window.clearTimeout(timer)
  }, [pause, sortie])

  // La notification glisse hors de l'écran avant d'être retirée.
  useEffect(() => {
    if (!sortie) return
    const timer = window.setTimeout(() => onClose(toast.id), SORTIE_MS)
    return () => window.clearTimeout(timer)
  }, [sortie, onClose, toast.id])

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- simple pause de la minuterie
    <div
      onFocus={() => setPause(true)}
      onBlur={() => setPause(false)}
      onMouseEnter={() => setPause(true)}
      onMouseLeave={() => setPause(false)}
      className={`pointer-events-auto flex items-center gap-3 rounded-2xl border border-line bg-card py-2 pl-4 pr-2 shadow-overlay ${
        sortie ? 'animate-toast-sortie' : 'animate-toast'
      }`}
    >
      <Icon aria-hidden="true" className={`size-5 shrink-0 ${classes}`} />
      <p className="min-w-0 flex-1 text-sm font-medium text-slate-900">{toast.message}</p>
      <button
        type="button"
        aria-label="Fermer la notification"
        onClick={() => setSortie(true)}
        className="grid size-11 shrink-0 sm:size-9 place-items-center rounded-xl transition text-slate-600 hover:bg-slate-100"
      >
        <X aria-hidden="true" className="size-4" />
      </button>
    </div>
  )
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const nextId = useRef(0)

  const close = useCallback((id: number) => {
    setToasts((courants) => courants.filter((toast) => toast.id !== id))
  }, [])

  const show = useCallback<ShowToast>((message, tone = 'success') => {
    nextId.current += 1
    const toast = { id: nextId.current, message, tone }
    // Le même message peut arriver par la réponse du serveur et par le temps réel.
    setToasts((courants) =>
      [...courants.filter((affiche) => affiche.message !== message), toast].slice(-MAX_TOASTS),
    )
  }, [])

  return (
    <ToastContext value={show}>
      {children}
      {/* Zones présentes dès le départ : chaque message y est annoncé une seule fois. */}
      <section
        aria-label="Notifications"
        className="pointer-events-none fixed inset-x-4 top-20 z-50 flex flex-col gap-2 sm:left-auto sm:w-96"
      >
        {ZONES.map(({ role, erreur }) => (
          <div key={role} role={role} aria-atomic={false} className="flex flex-col gap-2">
            {toasts
              .filter(({ tone }) => (tone === 'error') === erreur)
              .map((toast) => (
                <Toast key={toast.id} toast={toast} onClose={close} />
              ))}
          </div>
        ))}
      </section>
    </ToastContext>
  )
}
