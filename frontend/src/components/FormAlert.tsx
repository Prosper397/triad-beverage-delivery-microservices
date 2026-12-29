import { CircleAlert, CircleCheck, Info } from 'lucide-react'
import type { ReactNode } from 'react'

interface FormAlertProps {
  variant: 'error' | 'info' | 'success'
  children: ReactNode
}

const VARIANTS = {
  error: { icon: CircleAlert, classes: 'border-[#f6cfcf] bg-danger-soft text-danger' },
  info: { icon: Info, classes: 'border-[#cfdff6] bg-info-soft text-info' },
  success: { icon: CircleCheck, classes: 'border-brand-200 bg-success-soft text-success' },
} as const

export function FormAlert({ variant, children }: FormAlertProps) {
  const { icon: Icon, classes } = VARIANTS[variant]
  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`flex animate-fade items-start gap-2 rounded-xl border px-3 py-2.5 text-sm leading-relaxed ${classes}`}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0">{children}</div>
    </div>
  )
}
