import { Map as MapIcon, PackageCheck, Receipt, ShoppingCart } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'

import { agentApiRoutes } from '@/api'
import { ErreurSection } from '@/components/erreurs/ErreurSection'
import { AppHeader, type NavSection } from '@/components/layout/AppHeader'
import type { ClientALivrer } from '@/components/maps/reperes'
import { useApiResource } from '@/hooks/useApiResource'
import { usePeriodicRefresh } from '@/hooks/usePeriodicRefresh'
import type { Coordonnees, Depot } from '@/types'

import { AgentObjectifsCard } from '../components/AgentObjectifsCard'
import { CartePanel } from '../components/CartePanel'
import { LivraisonsPanel } from '../components/LivraisonsPanel'
import { MesVentesCard } from '../components/MesVentesCard'
import { VenteForm } from '../components/VenteForm'

const SECTIONS: readonly NavSection[] = [
  { href: '#livraisons', label: 'Livraisons', icon: PackageCheck },
  { href: '#carte', label: 'Carte et trajet', icon: MapIcon },
  { href: '#vente', label: 'Saisir une vente', icon: ShoppingCart },
  { href: '#ventes', label: 'Mes ventes', icon: Receipt },
]

const REFRESH_INTERVAL_MS = 30_000

export function AgentHomePage() {
  const profil = useApiResource(agentApiRoutes.me)
  const objectifs = useApiResource(agentApiRoutes.objectifs)
  const tournee = useApiResource(agentApiRoutes.tournee)
  const [maPosition, setMaPosition] = useState<Coordonnees | null>(null)
  const disponibles = useApiResource(
    useCallback(
      (options: { signal: AbortSignal }) => agentApiRoutes.disponibles(maPosition, options),
      [maPosition],
    ),
  )
  const terminees = useApiResource(agentApiRoutes.terminees)
  const ventes = useApiResource(agentApiRoutes.mesVentes)
  const produits = useApiResource(agentApiRoutes.produits)
  const listeDepots = useApiResource(agentApiRoutes.pointsDepot)

  const depotsLivraisons = useMemo<Depot[]>(() => {
    const connus = new Map<number, Depot>()
    for (const livraison of [...(disponibles.data ?? []), ...(tournee.data ?? [])]) {
      if (
        livraison.point_depot_id &&
        livraison.point_depot &&
        livraison.depot_latitude !== null &&
        livraison.depot_longitude !== null
      ) {
        connus.set(livraison.point_depot_id, {
          id: livraison.point_depot_id,
          nom: livraison.point_depot,
          adresse: livraison.depot_adresse,
          latitude: livraison.depot_latitude,
          longitude: livraison.depot_longitude,
        })
      }
    }
    return Array.from(connus.values())
  }, [disponibles.data, tournee.data])

  const clients = useMemo<ClientALivrer[]>(
    () =>
      (tournee.data ?? []).flatMap(({ id, client_telephone, latitude, longitude }) =>
        latitude !== null && longitude !== null
          ? [{ livraisonId: id, telephone: client_telephone, latitude, longitude }]
          : [],
      ),
    [tournee.data],
  )

  // Liste complète des dépôts ; à défaut, ceux des livraisons déjà chargées.
  const depots = listeDepots.data ?? depotsLivraisons

  const nomsProduits = useMemo(
    () => new Map((produits.data ?? []).map((produit) => [produit.id, produit.nom])),
    [produits.data],
  )

  const { reload: reloadObjectifs } = objectifs
  const { reload: reloadTournee } = tournee
  const { reload: reloadDisponibles } = disponibles
  const { reload: reloadTerminees } = terminees
  const { reload: reloadVentes } = ventes

  const recharger = useCallback(async () => {
    await Promise.all([
      reloadObjectifs(),
      reloadTournee(),
      reloadDisponibles(),
      reloadTerminees(),
      reloadVentes(),
    ])
  }, [reloadObjectifs, reloadTournee, reloadDisponibles, reloadTerminees, reloadVentes])

  // Une livraison assignée par le gestionnaire apparaît sans recharger la page.
  usePeriodicRefresh(() => {
    void Promise.all([reloadObjectifs(), reloadTournee(), reloadDisponibles()])
  }, REFRESH_INTERVAL_MS)

  return (
    <div className="min-h-dvh">
      <title>Espace agent — Triad</title>
      <AppHeader role="agent" profil={profil.data} sections={SECTIONS} />

      <main
        id="contenu"
        tabIndex={-1}
        className="mx-auto max-w-7xl animate-page space-y-6 px-4 py-6 sm:px-6 lg:py-8"
      >
        <ErreurSection nom="Objectifs du jour" cle={objectifs.data}>
          <AgentObjectifsCard
            nom={profil.data?.nom ?? null}
            objectifs={objectifs.data}
            aLivrer={tournee.data?.length ?? null}
            disponibles={disponibles.data?.length ?? null}
            loading={objectifs.loading}
            error={objectifs.error}
            onRetry={() => {
              void recharger()
            }}
          />
        </ErreurSection>
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_25rem]">
          <div className="min-w-0 space-y-6">
            <ErreurSection nom="Livraisons" cle={disponibles.data}>
              <LivraisonsPanel
                disponibles={disponibles}
                tournee={tournee}
                terminees={terminees}
                nomsProduits={nomsProduits}
                positionAgent={maPosition}
                onPosition={setMaPosition}
                plafond={objectifs.data?.max_livraisons_en_cours ?? null}
                onChanged={recharger}
              />
            </ErreurSection>
            <ErreurSection nom="Saisir une vente" cle={produits.data}>
              <VenteForm
                produits={produits}
                depots={depots}
                onSaved={() => {
                  void recharger()
                }}
              />
            </ErreurSection>
          </div>
          <div className="min-w-0 space-y-6">
            <ErreurSection nom="Carte et trajet">
              <CartePanel
                depots={depots}
                depotsLivraisons={depotsLivraisons}
                clients={clients}
                position={maPosition}
                onPosition={setMaPosition}
              />
            </ErreurSection>
            <ErreurSection nom="Mes ventes directes" cle={ventes.data}>
              <MesVentesCard ventes={ventes} />
            </ErreurSection>
          </div>
        </div>
      </main>
    </div>
  )
}
