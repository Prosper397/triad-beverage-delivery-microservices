import { MapPin, Radio, Wine } from 'lucide-react'
import type { ReactNode } from 'react'

import { Logo } from '../layout/Logo'

const ATOUTS = [
  { icon: Wine, texte: 'Sodas, jus, eaux et bières du marché togolais' },
  { icon: MapPin, texte: 'Des points de dépôt près de chez vous' },
  { icon: Radio, texte: 'Votre commande suivie en direct' },
] as const

/** Cadre commun à la connexion et à la vérification en deux étapes. */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-linear-to-br from-success-soft via-surface to-warning-soft px-4 py-8 sm:px-6">
      <div className="grid w-full max-w-md animate-rise overflow-hidden rounded-2xl border border-line bg-card shadow-overlay lg:max-w-5xl lg:grid-cols-2">
        <div className="relative hidden flex-col justify-between overflow-hidden bg-brand-800 p-10 text-white lg:flex">
          <img
            src="/images/produits/jus-bissap.webp"
            alt=""
            className="absolute inset-0 size-full object-cover"
          />
          <div className="absolute inset-0 bg-linear-to-t from-brand-900 from-15% via-brand-900/70 via-50% to-brand-900/15" />
          {/* Le logo reste lisible sur le couvercle clair. */}
          <div className="absolute inset-x-0 top-0 h-48 bg-linear-to-b from-brand-900/90 from-30% to-transparent" />
          <div className="relative">
            <Logo inverse />
          </div>
          <div className="relative mt-24">
            <p className="font-display text-3xl font-bold leading-tight">
              Vos boissons, au point de dépôt le plus proche.
            </p>
            <ul className="mt-8 space-y-4">
              {ATOUTS.map(({ icon: Icon, texte }) => (
                <li key={texte} className="flex items-center gap-3 text-sm text-brand-50">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/10 text-accent-400">
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  {texte}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="p-6 sm:p-10">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>
          {children}
        </div>
      </div>
    </main>
  )
}
