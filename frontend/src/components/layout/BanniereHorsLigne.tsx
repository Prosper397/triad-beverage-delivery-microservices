import { WifiOff } from 'lucide-react'

import { useEnLigne } from '@/hooks/useEnLigne'

/** La zone d'annonce reste montée : son contenu est lu quand il apparaît. */
export function BanniereHorsLigne() {
  const enLigne = useEnLigne()
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-4 bottom-24 z-40 flex justify-center lg:bottom-6"
    >
      {enLigne ? null : (
        <p className="flex animate-rise items-center gap-3 rounded-2xl border border-warning/25 bg-warning-soft px-4 py-3 text-sm font-medium text-warning shadow-overlay">
          <WifiOff aria-hidden="true" className="size-5 shrink-0" />
          Vous êtes hors ligne — les données affichées peuvent être anciennes.
        </p>
      )}
    </div>
  )
}
