import { ChevronDown, KeyRound } from 'lucide-react'

import { ROLE_LABEL } from '../../auth/roles'
import type { Role } from '../../auth/types'
import { Button } from '../ui/Button'

const COMPTES = [
  { role: 'client', telephone: '90000001', motDePasse: 'client123' },
  { role: 'agent', telephone: '90000002', motDePasse: 'agent123' },
  { role: 'manager', telephone: '90000003', motDePasse: 'manager123' },
] as const satisfies ReadonlyArray<{ role: Role; telephone: string; motDePasse: string }>

interface DemoAccountsProps {
  onSelect: (role: Role, telephone: string, motDePasse: string) => void
}

/** Comptes de démonstration, repliés par défaut. Usage local uniquement. */
export function DemoAccounts({ onSelect }: DemoAccountsProps) {
  return (
    <details className="group mt-6 rounded-xl border border-line bg-surface">
      <summary className="flex min-h-11 list-none items-center gap-2 px-4 text-sm font-medium text-slate-700">
        <KeyRound aria-hidden="true" className="size-4 text-brand-600" />
        Comptes de démonstration
        <ChevronDown
          aria-hidden="true"
          className="ml-auto size-4 transition-transform group-open:rotate-180"
        />
      </summary>
      <ul className="divide-y divide-line border-t border-line px-4">
        {COMPTES.map(({ role, telephone, motDePasse }) => (
          <li key={role} className="flex items-center justify-between gap-3 py-2.5">
            <div className="min-w-0 text-sm">
              <p className="font-semibold text-slate-900">{ROLE_LABEL[role]}</p>
              <p className="font-mono text-xs text-slate-600">
                {telephone} · {motDePasse}
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              aria-label={`Utiliser le compte ${ROLE_LABEL[role]}`}
              onClick={() => onSelect(role, telephone, motDePasse)}
            >
              Utiliser
            </Button>
          </li>
        ))}
      </ul>
    </details>
  )
}
