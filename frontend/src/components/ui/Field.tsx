import { ChevronDown, Search } from 'lucide-react'
import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
} from 'react'

const CONTROL =
  'w-full min-h-11 rounded-xl border bg-card px-3 text-sm text-slate-900 transition hover:border-brand-500 placeholder:text-slate-500 focus:outline-none focus:ring-3 disabled:bg-slate-100'
const ETAT_NORMAL = 'border-line-strong focus:border-brand-500 focus:ring-brand-100'
const ETAT_ERREUR = 'border-danger focus:border-danger focus:ring-danger-soft'

interface FieldShellProps {
  id: string
  label: string
  hint?: ReactNode
  error?: string | null
  className?: string
  children: ReactNode
}

function FieldShell({ id, label, hint, error, className = '', children }: FieldShellProps) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold text-slate-800">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-aide`} role="alert" className="mt-2 text-xs font-medium text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-aide`} className="mt-2 text-xs text-slate-600">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

interface FieldProps {
  label: string
  hint?: ReactNode
  error?: string | null
}

type InputProps = FieldProps &
  InputHTMLAttributes<HTMLInputElement> & {
    /** Élément affiché à droite dans le champ (bouton, unité). */
    trailing?: ReactNode
    inputClassName?: string
  }

export function Input({
  label,
  hint,
  error,
  trailing,
  className,
  inputClassName = '',
  ...props
}: InputProps) {
  const id = useId()
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} className={className}>
      <div className="relative">
        <input
          {...props}
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? `${id}-aide` : undefined}
          className={`${CONTROL} ${error ? ETAT_ERREUR : ETAT_NORMAL} ${trailing ? 'pr-12' : ''} ${inputClassName}`}
        />
        {trailing ? (
          <div className="absolute inset-y-0 right-1 flex items-center">{trailing}</div>
        ) : null}
      </div>
    </FieldShell>
  )
}

export function Select({
  label,
  hint,
  error,
  className,
  children,
  ...props
}: FieldProps & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId()
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} className={className}>
      <div className="relative">
        <select
          {...props}
          id={id}
          aria-describedby={error || hint ? `${id}-aide` : undefined}
          className={`${CONTROL} ${error ? ETAT_ERREUR : ETAT_NORMAL} appearance-none truncate pr-10`}
        >
          {children}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-600"
        />
      </div>
    </FieldShell>
  )
}

interface SearchInputProps {
  value: string
  onChange: (value: string) => void
  /** Sert à la fois de texte indicatif et de nom accessible. */
  label: string
  className?: string
}

export function SearchInput({ value, onChange, label, className = '' }: SearchInputProps) {
  return (
    <div className={`relative ${className}`}>
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-600"
      />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={label}
        aria-label={label}
        className={`${CONTROL} ${ETAT_NORMAL} pl-9`}
      />
    </div>
  )
}
