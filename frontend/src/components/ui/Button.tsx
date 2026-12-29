import type { LucideIcon } from 'lucide-react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'

import { Spinner } from './Spinner'

const VARIANTS = {
  primary:
    'bg-brand-600 text-on-brand shadow-card inset-shadow-[0_1px_0_rgb(255_255_255/0.18)] hover:bg-brand-hover',
  accent:
    'bg-accent-500 text-on-accent shadow-card inset-shadow-[0_1px_0_rgb(255_255_255/0.18)] hover:bg-accent-400',
  secondary:
    'border border-line bg-surface text-slate-800 shadow-card hover:border-brand-200 hover:bg-surface-sunken hover:text-brand-700',
  ghost: 'text-brand-700 hover:bg-surface-sunken',
  danger:
    'bg-danger text-on-danger shadow-card inset-shadow-[0_1px_0_rgb(255_255_255/0.18)] hover:brightness-90',
} as const

const SIZES = {
  sm: 'min-h-11 sm:min-h-9 gap-2 rounded-xl px-3 text-xs',
  md: 'min-h-11 sm:min-h-10 gap-2 rounded-xl px-4 text-sm',
  lg: 'min-h-12 gap-2 rounded-xl px-5 text-base',
} as const

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof VARIANTS
  size?: keyof typeof SIZES
  icon?: LucideIcon
  /** Désactive le bouton et remplace son icône par un indicateur. */
  loading?: boolean
  children: ReactNode
}

export function Button({
  variant = 'primary',
  size = 'md',
  icon: Icon,
  loading = false,
  disabled,
  type = 'button',
  className = '',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:active:scale-100 ${
        loading
          ? 'disabled:opacity-80'
          : 'disabled:border-transparent disabled:bg-slate-200 disabled:text-slate-600 disabled:shadow-none'
      } ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
    >
      {loading ? (
        <Spinner />
      ) : Icon ? (
        <Icon aria-hidden="true" className="size-4 shrink-0" />
      ) : null}
      {children}
    </button>
  )
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: LucideIcon
  /** Nom accessible, obligatoire : le bouton n'a pas de texte visible. */
  label: string
  tone?: 'neutral' | 'danger'
  loading?: boolean
}

export function IconButton({
  icon: Icon,
  label,
  tone = 'neutral',
  loading = false,
  disabled,
  className = '',
  ...props
}: IconButtonProps) {
  return (
    <button
      {...props}
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled || loading}
      className={`grid size-11 shrink-0 place-items-center rounded-xl transition active:scale-95 disabled:active:scale-100 sm:size-10 disabled:cursor-not-allowed disabled:opacity-50 ${
        tone === 'danger'
          ? 'text-danger hover:bg-danger-soft'
          : 'text-slate-700 hover:bg-surface-sunken hover:text-brand-700'
      } ${className}`}
    >
      {loading ? <Spinner /> : <Icon aria-hidden="true" className="size-5" />}
    </button>
  )
}
