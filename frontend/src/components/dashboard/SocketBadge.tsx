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

export function SocketBadge({ status }: { status: DashboardSocketStatus }) {
  const config = STATUS_CONFIG[status]

  return (
    <span
      role="status"
      aria-live="polite"
      title={`WebSocket : ${config.label}`}
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold ${config.classes}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${config.dot}`} />
      <span className="hidden sm:inline">{config.label}</span>
      <span className="sm:hidden">{config.shortLabel}</span>
    </span>
  )
}
