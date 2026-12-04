import type { Livraison } from '../../api/agent'
import { formatDateTime, formatFcfa } from '../../utils/format'

interface LivraisonCardProps {
  livraison: Livraison
  actionLabel: string
  busy: boolean
  onAction: (livraison: Livraison) => void
  variant?: 'primary' | 'outline'
}

const BUTTON_CLASSES = {
  primary:
    'w-full rounded-lg bg-brand-600 py-2 text-xs font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50',
  outline:
    'w-full rounded-lg border border-emerald-300 bg-emerald-50 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50',
} as const

/** Carte de livraison utilisée par la tournée et les livraisons disponibles. */
export function LivraisonCard({
  livraison,
  actionLabel,
  busy,
  onAction,
  variant = 'primary',
}: LivraisonCardProps) {
  const articles = livraison.lignes.reduce(
    (total, ligne) => total + ligne.quantite,
    0,
  )

  return (
    <article className="rounded-xl border border-slate-200 p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-800">
            #{livraison.id} · {livraison.client_telephone}
          </p>
          <p className="mt-1 truncate text-[11px] text-slate-500">
            {livraison.point_depot ?? 'Dépôt non précisé'} · {articles} article(s)
          </p>
        </div>
        <p className="shrink-0 text-xs font-semibold text-slate-700">
          {formatFcfa(livraison.montant_percu)}
        </p>
      </div>

      <p className="mt-2 text-[10px] text-slate-400">
        {formatDateTime(livraison.date_heure)}
        {livraison.latitude !== null && livraison.longitude !== null
          ? ` · GPS ${livraison.latitude.toFixed(4)} / ${livraison.longitude.toFixed(4)}`
          : ''}
      </p>

      <button
        type="button"
        onClick={() => onAction(livraison)}
        disabled={busy}
        className={`mt-3 ${BUTTON_CLASSES[variant]}`}
      >
        {busy ? 'Traitement…' : actionLabel}
      </button>
    </article>
  )
}
