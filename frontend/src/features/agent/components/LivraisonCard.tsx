import {
  CalendarClock,
  ExternalLink,
  Navigation,
  Phone,
  Ruler,
  Store,
  type LucideIcon,
} from 'lucide-react'

import { StatusBadge } from '@/components/livraisons/StatusBadge'
import { Button } from '@/components/ui/Button'
import { FormAlert } from '@/components/ui/FormAlert'
import { Skeleton } from '@/components/ui/Skeleton'
import type { Livraison } from '@/types'
import { formatDateTime, formatDistance, formatFcfa } from '@/utils/format'
import { lienItineraire } from '@/utils/openStreetMap'

interface LivraisonCardProps {
  livraison: Livraison
  /** Nom des produits par identifiant, pour détailler la commande. */
  nomsProduits: ReadonlyMap<number, string>
  actionLabel: string
  actionIcon: LucideIcon
  busy: boolean
  disabled: boolean
  /** Élément qui explique pourquoi l'action est bloquée. */
  raisonId?: string
  erreur?: string | null
  onAction: (livraison: Livraison) => void
  variant?: 'primary' | 'accent'
  positionAgent?: { latitude: number; longitude: number } | null
}

/** Carte de livraison utilisée par la tournée et les livraisons disponibles. */
export function LivraisonCard({
  livraison,
  nomsProduits,
  actionLabel,
  actionIcon,
  busy,
  disabled,
  raisonId,
  erreur = null,
  onAction,
  variant = 'primary',
  positionAgent = null,
}: LivraisonCardProps) {
  const distances = [
    { trajet: 'Vous → dépôt', km: livraison.distance_agent_depot_km },
    { trajet: 'Dépôt → client', km: livraison.distance_depot_client_km },
  ].flatMap(({ trajet, km }) => (km === null ? [] : [`${trajet} : ${formatDistance(km)}`]))
  const itineraire =
    livraison.latitude !== null && livraison.longitude !== null
      ? lienItineraire(
          { latitude: livraison.latitude, longitude: livraison.longitude },
          positionAgent,
        )
      : null

  return (
    <article className="flex animate-fade flex-col rounded-2xl border border-line p-4 transition hover:border-brand-200 hover:shadow-raised">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-slate-900">Commande #{livraison.id}</h3>
        <StatusBadge statut={livraison.statut} />
      </div>

      <ul className="mt-3 space-y-2 text-sm text-slate-700">
        <li className="flex items-center gap-2">
          <Phone aria-hidden="true" className="size-4 shrink-0 text-brand-500" />
          <a
            href={`tel:${livraison.client_telephone}`}
            className="inline-flex min-h-11 items-center hover:underline sm:min-h-0"
          >
            {livraison.client_telephone}
          </a>
        </li>
        <li className="flex items-center gap-2">
          <Store aria-hidden="true" className="size-4 shrink-0 text-brand-500" />
          {livraison.point_depot ?? 'Dépôt non renseigné'}
        </li>
        <li className="flex items-center gap-2">
          <Navigation aria-hidden="true" className="size-4 shrink-0 text-brand-500" />
          {itineraire ? (
            <a
              href={itineraire}
              target="_blank"
              rel="noreferrer"
              aria-label={`Itinéraire vers le client de la commande #${livraison.id}`}
              className="inline-flex min-h-11 min-w-0 items-center gap-1 text-brand-700 underline underline-offset-2 sm:min-h-0"
            >
              Itinéraire vers le client
              <ExternalLink aria-hidden="true" className="size-4 shrink-0" />
            </a>
          ) : (
            'Position du client non renseignée'
          )}
        </li>
        {distances.length > 0 ? (
          <li className="flex items-center gap-2">
            <Ruler aria-hidden="true" className="size-4 shrink-0 text-brand-500" />
            {distances.join(' · ')}
          </li>
        ) : null}
        <li className="flex items-center gap-2">
          <CalendarClock aria-hidden="true" className="size-4 shrink-0 text-brand-500" />
          Commande du {formatDateTime(livraison.date_heure)}
        </li>
      </ul>

      <ul className="mt-3 rounded-xl bg-surface px-3 py-2 text-sm text-slate-700">
        {livraison.lignes.map((ligne) => (
          <li key={ligne.produit_id}>
            {ligne.quantite} × {nomsProduits.get(ligne.produit_id) ?? 'Boisson'}
          </li>
        ))}
        <li className="mt-1 flex items-center justify-between border-t border-line pt-1 font-semibold text-slate-900">
          Total <span>{formatFcfa(livraison.montant_percu)}</span>
        </li>
      </ul>

      {erreur ? (
        <div className="mt-3">
          <FormAlert variant="error">{erreur}</FormAlert>
        </div>
      ) : null}

      <div className="mt-auto pt-4">
        <Button
          variant={variant}
          icon={actionIcon}
          loading={busy}
          disabled={disabled}
          aria-describedby={raisonId}
          onClick={() => onAction(livraison)}
          className="w-full"
        >
          {busy ? 'Traitement…' : actionLabel}
        </Button>
      </div>
    </article>
  )
}

export function LivraisonCardSkeleton() {
  return (
    <div className="rounded-2xl border border-line p-4">
      <div className="flex items-center justify-between gap-2">
        <Skeleton className="h-5 w-28" />
        <Skeleton className="h-6 w-20 rounded-full" />
      </div>
      <Skeleton className="mt-4 h-4 w-28" />
      <Skeleton className="mt-3 h-4 w-44" />
      <Skeleton className="mt-3 h-4 w-36" />
      <Skeleton className="mt-4 h-20" />
      <Skeleton className="mt-4 h-11 sm:h-10" />
    </div>
  )
}
