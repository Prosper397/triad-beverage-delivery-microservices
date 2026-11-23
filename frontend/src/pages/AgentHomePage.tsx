import { useCallback, useMemo, useState } from 'react'

import { agentApiRoutes, type Livraison } from '../api/agent'
import { getErrorMessage } from '../api/errors'
import { ROLE_LABEL } from '../auth/roles'
import { useAuth } from '../auth/useAuth'
import { AgentObjectifsCard } from '../components/agent/AgentObjectifsCard'
import { LivraisonCard } from '../components/agent/LivraisonCard'
import { VenteForm } from '../components/agent/VenteForm'
import { FormAlert } from '../components/FormAlert'
import { RetryError } from '../components/RetryError'
import { useApiResource } from '../hooks/useApiResource'
import { lirePosition } from '../utils/geolocation'
import { formatDateTime, formatFcfa } from '../utils/format'

const CARD = 'rounded-2xl border border-slate-200 bg-white p-4 shadow-sm'

export function AgentHomePage() {
  const { signOut } = useAuth()

  const profil = useApiResource(agentApiRoutes.me)
  const objectifs = useApiResource(agentApiRoutes.objectifs)
  const tournee = useApiResource(agentApiRoutes.tournee)
  const disponibles = useApiResource(agentApiRoutes.disponibles)
  const ventes = useApiResource(agentApiRoutes.mesVentes)
  const produits = useApiResource(agentApiRoutes.produits)

  const [actionEnCours, setActionEnCours] = useState<number | null>(null)
  const [actionErreur, setActionErreur] = useState<string | null>(null)

  const depots = useMemo(() => {
    const connus = new Map<number, string>()
    for (const livraison of [
      ...(disponibles.data ?? []),
      ...(tournee.data ?? []),
    ]) {
      if (livraison.point_depot_id && livraison.point_depot) {
        connus.set(livraison.point_depot_id, livraison.point_depot)
      }
    }
    return Array.from(connus, ([id, nom]) => ({ id, nom }))
  }, [disponibles.data, tournee.data])

  const { reload: reloadObjectifs } = objectifs
  const { reload: reloadTournee } = tournee
  const { reload: reloadDisponibles } = disponibles
  const { reload: reloadVentes } = ventes

  const recharger = useCallback(() => {
    void reloadObjectifs()
    void reloadTournee()
    void reloadDisponibles()
    void reloadVentes()
  }, [reloadObjectifs, reloadTournee, reloadDisponibles, reloadVentes])

  async function prendre(livraison: Livraison): Promise<void> {
    setActionEnCours(livraison.id)
    setActionErreur(null)
    try {
      await agentApiRoutes.prendre(livraison.id)
      recharger()
    } catch (erreur) {
      setActionErreur(getErrorMessage(erreur, 'Prise en charge impossible.'))
    } finally {
      setActionEnCours(null)
    }
  }

  async function livrer(livraison: Livraison): Promise<void> {
    setActionEnCours(livraison.id)
    setActionErreur(null)
    try {
      const coordonnees = await lirePosition()
      await agentApiRoutes.livrer(
        livraison.id,
        coordonnees.latitude,
        coordonnees.longitude,
      )
      recharger()
    } catch (erreur) {
      setActionErreur(getErrorMessage(erreur, 'Livraison impossible.'))
    } finally {
      setActionEnCours(null)
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-slate-900 text-white">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
              Triad
            </p>
            <h1 className="truncate text-base font-semibold">
              {ROLE_LABEL.agent}
            </h1>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="shrink-0 rounded-lg border border-white/30 px-3 py-1.5 text-xs font-medium transition hover:bg-white/10"
          >
            Déconnexion
          </button>
        </div>
      </header>

      <main className="flex-1 space-y-4 px-4 py-5">
        <section className={CARD}>
          <h2 className="text-lg font-semibold text-slate-900">Mon profil</h2>
          {profil.error && !profil.data ? (
            <div className="mt-3">
              <RetryError
                message={profil.error}
                onRetry={() => {
                  void profil.reload()
                }}
              />
            </div>
          ) : profil.data ? (
            <dl className="mt-3 space-y-1 text-sm text-slate-600">
              <div className="flex justify-between gap-3">
                <dt className="text-slate-400">Nom</dt>
                <dd className="text-right font-medium">{profil.data.nom}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-400">Téléphone</dt>
                <dd className="font-medium">{profil.data.telephone}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-400">Double authentification</dt>
                <dd className="font-medium">
                  {profil.data.deux_fa_actif ? 'Activée' : 'Désactivée'}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="mt-3 text-xs text-slate-400">Chargement du profil…</p>
          )}
        </section>

        <AgentObjectifsCard
          objectifs={objectifs.data}
          loading={objectifs.loading}
          error={objectifs.error}
          onRetry={() => {
            void objectifs.reload()
          }}
        />

        {actionErreur ? (
          <FormAlert variant="error">{actionErreur}</FormAlert>
        ) : null}

        <section className={CARD}>
          <h2 className="text-sm font-semibold text-slate-900">
            Livraisons disponibles
          </h2>
          {disponibles.error && !disponibles.data ? (
            <div className="mt-3">
              <RetryError
                message={disponibles.error}
                onRetry={() => {
                  void disponibles.reload()
                }}
              />
            </div>
          ) : !disponibles.data ? (
            <p className="mt-3 text-xs text-slate-400">Chargement…</p>
          ) : disponibles.data.length === 0 ? (
            <p className="mt-3 text-xs text-slate-400">
              Aucune livraison disponible pour le moment.
            </p>
          ) : (
            <div className="mt-3 space-y-3">
              {disponibles.data.map((livraison) => (
                <LivraisonCard
                  key={livraison.id}
                  livraison={livraison}
                  actionLabel="Prendre en charge"
                  busy={actionEnCours === livraison.id}
                  onAction={(selection) => {
                    void prendre(selection)
                  }}
                />
              ))}
            </div>
          )}
        </section>

        <section className={CARD}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900">
              Ma tournée du jour
            </h2>
            <button
              type="button"
              onClick={() => {
                void tournee.reload()
              }}
              className="text-[11px] font-semibold text-brand-600 underline"
            >
              Actualiser
            </button>
          </div>
          {tournee.error && !tournee.data ? (
            <div className="mt-3">
              <RetryError
                message={tournee.error}
                onRetry={() => {
                  void tournee.reload()
                }}
              />
            </div>
          ) : !tournee.data ? (
            <p className="mt-3 text-xs text-slate-400">Chargement…</p>
          ) : tournee.data.length === 0 ? (
            <p className="mt-3 text-xs text-slate-400">
              Aucune livraison en cours aujourd’hui.
            </p>
          ) : (
            <div className="mt-3 space-y-3">
              {tournee.data.map((livraison) => (
                <LivraisonCard
                  key={livraison.id}
                  livraison={livraison}
                  actionLabel="Terminer avec GPS"
                  variant="outline"
                  busy={actionEnCours === livraison.id}
                  onAction={(selection) => {
                    void livrer(selection)
                  }}
                />
              ))}
            </div>
          )}
        </section>

        {produits.error && !produits.data ? (
          <RetryError
            message={produits.error}
            onRetry={() => {
              void produits.reload()
            }}
          />
        ) : (
          <VenteForm
            produits={produits.data ?? []}
            depots={depots}
            onSaved={recharger}
          />
        )}

        <section className={CARD}>
          <h2 className="text-sm font-semibold text-slate-900">Mes ventes</h2>
          {ventes.error && !ventes.data ? (
            <div className="mt-3">
              <RetryError
                message={ventes.error}
                onRetry={() => {
                  void ventes.reload()
                }}
              />
            </div>
          ) : !ventes.data ? (
            <p className="mt-3 text-xs text-slate-400">Chargement…</p>
          ) : ventes.data.length === 0 ? (
            <p className="mt-3 text-xs text-slate-400">
              Aucune vente enregistrée.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {ventes.data.map((vente) => (
                <li
                  key={vente.id}
                  className="flex items-center justify-between gap-2 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-700">
                      #{vente.id} · {vente.client_telephone}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {formatDateTime(vente.date_heure)} ·{' '}
                      {vente.point_depot ?? 'Dépôt non précisé'}
                    </p>
                  </div>
                  <span className="shrink-0 font-semibold">
                    {formatFcfa(vente.montant_percu)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  )
}
