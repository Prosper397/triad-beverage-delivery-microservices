import type { ReactNode } from 'react'

interface FormAlertProps {
  variant: 'error' | 'info'
  children: ReactNode
}

const VARIANT_CLASSES = {
  error: 'border-red-200 bg-red-50 text-red-700',
  info: 'border-amber-200 bg-amber-50 text-amber-800',
} as const

export function FormAlert({ variant, children }: FormAlertProps) {
  return (
    <p
      role={variant === 'error' ? 'alert' : 'status'}
      className={`rounded-lg border px-3 py-2 text-xs leading-relaxed ${VARIANT_CLASSES[variant]}`}
    >
      {children}
    </p>
  )
}
