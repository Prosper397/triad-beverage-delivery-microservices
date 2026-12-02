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

export function formatFcfa(value: number): string {
  return `${fcfFormatter.format(value)} FCFA`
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
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return dateTimeFormatter.format(date)
}

export function formatDate(iso: string | null): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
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
}

export const SALE_STATUS_CLASSES: Record<string, string> = {
  en_attente: 'bg-amber-50 text-amber-700',
  en_cours: 'bg-sky-50 text-sky-700',
  livree: 'bg-emerald-50 text-emerald-700',
}
