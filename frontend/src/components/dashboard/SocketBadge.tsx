import type { DashboardSocketStatus } from '../../hooks/useManagerDashboardSocket'

const STATUS_CONFIG: Record<
  DashboardSocketStatus,
  { label: string; shortLabel: string; dot: string; classes: string }
> = {
  connecting: {
    label: 'Connexion…',
    shortLabel: '…',
    dot: 'bg-amber-400',
    classes: 'bg-amber-50 text-amber-700',
  },
  connected: {
    label: 'Temps réel',
    shortLabel: 'Live',
    dot: 'bg-emerald-500',
    classes: 'bg-emerald-50 text-emerald-700',
  },
  disconnected: {
    label: 'Hors ligne',
    shortLabel: 'Off',
    dot: 'bg-slate-400',
    classes: 'bg-slate-100 text-slate-600',
  },
  denied: {
    label: 'Accès refusé',
    shortLabel: 'Refusé',
    dot: 'bg-red-500',
    classes: 'bg-red-50 text-red-700',
  },
}

interface SocketBadgeProps {
  status: DashboardSocketStatus
  hasBusinessEvent: boolean
}

export function SocketBadge({ status, hasBusinessEvent }: SocketBadgeProps) {
  const config = STATUS_CONFIG[status]
  const autoOnly = status === 'connected' && !hasBusinessEvent
  const label = autoOnly ? 'Actualisation auto 30 s' : config.label
  const shortLabel = autoOnly ? '30 s' : config.shortLabel
  const dot = autoOnly ? 'bg-sky-500' : config.dot
  const classes = autoOnly ? 'bg-sky-50 text-sky-700' : config.classes
  const title = autoOnly
    ? 'WebSocket connecté, aucun événement métier reçu : rafraîchissement automatique toutes les 30 s'
    : `WebSocket : ${label}`

  return (
    <span
      role="status"
      aria-live="polite"
      title={title}
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold ${classes}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      <span className="hidden sm:inline">{label}</span>
      <span className="sm:hidden">{shortLabel}</span>
    </span>
  )
}
