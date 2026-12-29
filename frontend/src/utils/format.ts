const fcfFormatter = new Intl.NumberFormat('fr-FR', {
  maximumFractionDigits: 0,
})

const compactFormatter = new Intl.NumberFormat('fr-FR', {
  maximumFractionDigits: 1,
})

const dateTimeFormatter = new Intl.DateTimeFormat('fr-FR', {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
})

const dateFormatter = new Intl.DateTimeFormat('fr-FR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

const longDateFormatter = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

const weekdayFormatter = new Intl.DateTimeFormat('fr-FR', { weekday: 'short' })

/** Nombre seul. Espace insécable normale : Fraunces n'a pas l'espace fine de Intl. */
export function formatNombre(value: number): string {
  return fcfFormatter.format(value).replace(/\u202f/g, '\u00a0')
}

export function formatFcfa(value: number): string {
  return `${fcfFormatter.format(value)} FCFA`
}

/** « 850 m » en dessous d'un kilomètre, « 1,04 km » ou « 16,5 km » au-delà. */
export function formatDistance(km: number): string {
  if (km < 1) return `${Math.round(km * 1_000)} m`
  return `${km.toLocaleString('fr-FR', { maximumFractionDigits: km < 10 ? 2 : 1 })} km`
}

export function formatDuree(secondes: number): string {
  const minutes = Math.max(1, Math.round(secondes / 60))
  if (minutes < 60) return `${minutes} min`
  const reste = minutes % 60
  return `${Math.floor(minutes / 60)} h${reste ? ` ${String(reste).padStart(2, '0')}` : ''}`
}

export function formatCompactFcfa(value: number): string {
  if (Math.abs(value) >= 1_000_000) {
    return `${compactFormatter.format(value / 1_000_000)} M`
  }
  if (Math.abs(value) >= 1_000) {
    return `${Math.round(value / 1_000)} k`
  }
  return String(value)
}

export function formatDateTime(iso: string | null): string {
  if (!iso) return 'Date inconnue'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'Date inconnue'
  return dateTimeFormatter.format(date)
}

export function formatDate(iso: string | null): string {
  if (!iso) return 'Date inconnue'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'Date inconnue'
  return dateFormatter.format(date)
}

export function formatLongDate(date: Date = new Date()): string {
  return longDateFormatter.format(date)
}

export function formatWeekday(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number)
  if (!year || !month || !day) return isoDate
  return weekdayFormatter.format(new Date(Date.UTC(year, month - 1, day)))
}

export const SALE_STATUS_LABELS: Record<string, string> = {
  en_attente: 'En attente',
  en_cours: 'En cours',
  livree: 'Livrée',
  annulee: 'Annulée',
}
