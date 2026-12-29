import { Check, LocateFixed, MapPinCheck, SearchX, ShoppingCart } from 'lucide-react'
import { useMemo, useState } from 'react'

import { agentApiRoutes, type ProduitAgent } from '../../api/agent'
import { getErrorMessage } from '../../api/errors'
import { FiltreCatalogue } from '../FiltreCatalogue'
import { FormAlert } from '../FormAlert'
import { ProduitImage } from '../ProduitImage'
import { RetryError } from '../RetryError'
import { Button } from '../ui/Button'
import { Card, CardHeader } from '../ui/Card'
import { EmptyState } from '../ui/EmptyState'
import { Input, Select } from '../ui/Field'
import { SkeletonList } from '../ui/Skeleton'
import { Stepper } from '../ui/Stepper'
import { useToast } from '../ui/toastContext'
import type { ApiResource } from '../../hooks/useApiResource'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { filtrerProduits } from '../../utils/catalogue'
import { lirePosition, type Coordonnees } from '../../utils/geolocation'
import { formatFcfa } from '../../utils/format'
import { Montant } from '../ui/Montant'

interface VenteFormProps {
  produits: ApiResource<ProduitAgent[]>
  depots: Array<{ id: number; nom: string }>
  onSaved: () => void
}

/** Saisie d'une vente multi-lignes avec capture GPS facultative. */
export function VenteForm({ produits, depots, onSaved }: VenteFormProps) {
  const toast = useToast()
  const [telephone, setTelephone] = useState('')
  const [telephoneErreur, setTelephoneErreur] = useState<string | null>(null)
  const [depotId, setDepotId] = useState('')
  const [quantites, setQuantites] = useState<Record<number, number>>({})
  const [recherche, setRecherche] = useState('')
  const [typeChoisi, setTypeChoisi] = useState<string | null>(null)
  const [coordonnees, setCoordonnees] = useState<Coordonnees | null>(null)
  const [localisationEnCours, setLocalisationEnCours] = useState(false)
  const [envoiEnCours, setEnvoiEnCours] = useState(false)
  const [gpsErreur, setGpsErreur] = useState<string | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const rechercheStable = useDebouncedValue(recherche)

  const lignes = useMemo(
    () =>
      Object.entries(quantites).flatMap(([id, quantite]) => {
        const produit = (produits.data ?? []).find((p) => p.id === Number(id))
        return produit ? [{ produit, quantite }] : []
      }),
    [quantites, produits.data],
  )
  const produitsFiltres = useMemo(
    () => filtrerProduits(produits.data ?? [], rechercheStable, typeChoisi),
    [produits.data, rechercheStable, typeChoisi],
  )
  const total = lignes.reduce(
    (somme, ligne) => somme + ligne.produit.prix * ligne.quantite,
    0,
  )

  const articles = lignes.reduce((somme, ligne) => somme + ligne.quantite, 0)

  function ajusterQuantite(produitId: number, delta: number): void {
    setQuantites((courantes) => {
      const suivante = Math.max(0, (courantes[produitId] ?? 0) + delta)
      const copie = { ...courantes }
      if (suivante === 0) delete copie[produitId]
      else copie[produitId] = suivante
      return copie
    })
  }

  async function capturerGps(): Promise<void> {
    setLocalisationEnCours(true)
    setGpsErreur(null)
    try {
      setCoordonnees(await lirePosition())
    } catch (capture) {
      setCoordonnees(null)
      setGpsErreur(getErrorMessage(capture, 'Impossible de lire votre position.'))
    } finally {
      setLocalisationEnCours(false)
    }
  }

  async function enregistrer(): Promise<void> {
    setErreur(null)
    if (!telephone.trim()) {
      setTelephoneErreur('Renseignez le téléphone du client.')
      return
    }
    if (lignes.length === 0) {
      setErreur('Ajoutez au moins une boisson.')
      return
    }

    setEnvoiEnCours(true)
    try {
      const vente = await agentApiRoutes.creerVente({
        client_telephone: telephone.replace(/\s/g, ''),
        point_depot_id: depotId ? Number(depotId) : null,
        latitude: coordonnees?.latitude ?? null,
        longitude: coordonnees?.longitude ?? null,
        montant_percu: total,
        lignes: lignes.map(({ produit, quantite }) => ({
          produit_id: produit.id,
          quantite,
        })),
      })
      toast(`Vente #${vente.id} enregistrée`)
      setTelephone('')
      setDepotId('')
      setQuantites({})
      setCoordonnees(null)
      onSaved()
    } catch (envoi) {
      setErreur(getErrorMessage(envoi, 'Enregistrement de la vente impossible.'))
    } finally {
      setEnvoiEnCours(false)
    }
  }

  return (
    <Card id="vente">
      <CardHeader
        icon={ShoppingCart}
        title="Saisir une vente"
        subtitle="Pour un client qui achète sans avoir commandé"
      />
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          void enregistrer()
        }}
        className="mt-4 space-y-4"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Téléphone du client"
            type="tel"
            value={telephone}
            onChange={(event) => {
              setTelephone(event.target.value)
              setTelephoneErreur(null)
            }}
            autoComplete="off"
            placeholder="90 00 00 00"
            error={telephoneErreur}
          />
          {depots.length > 0 ? (
            <Select
              label="Point de dépôt"
              hint="Conseillé : le gestionnaire verra d’où vient la vente."
              value={depotId}
              onChange={(event) => setDepotId(event.target.value)}
            >
              <option value="">Vente sans dépôt</option>
              {depots.map((depot) => (
                <option key={depot.id} value={depot.id}>
                  {depot.nom}
                </option>
              ))}
            </Select>
          ) : null}
        </div>

        <fieldset className="min-w-0">
          <legend className="mb-2 text-sm font-semibold text-slate-800">Boissons</legend>
          <FiltreCatalogue
            produits={produits.data ?? []}
            recherche={recherche}
            onRecherche={setRecherche}
            type={typeChoisi}
            onType={setTypeChoisi}
            resultats={produitsFiltres.length}
          />
          <div className="mt-3 max-h-80 overflow-y-auto rounded-xl border border-line px-3">
            {produits.error && !produits.data ? (
              <div className="py-3">
                <RetryError
                  message={produits.error}
                  onRetry={() => {
                    void produits.reload()
                  }}
                />
              </div>
            ) : !produits.data ? (
              <div className="py-3">
                <SkeletonList rows={4} className="h-11" />
              </div>
            ) : produitsFiltres.length === 0 ? (
              <EmptyState icon={SearchX} title="Aucune boisson trouvée" />
            ) : (
              <ul className="divide-y divide-line">
                {produitsFiltres.map((produit) => (
                  <li key={produit.id} className="flex items-center gap-3 py-3">
                    <ProduitImage
                      decorative
                      nom={produit.nom}
                      className="w-12 shrink-0 rounded-xl"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium leading-snug text-slate-900">
                        {produit.nom}
                      </p>
                      <p className="text-sm text-slate-600">{formatFcfa(produit.prix)}</p>
                    </div>
                    <Stepper
                      nom={produit.nom}
                      quantite={quantites[produit.id] ?? 0}
                      onChange={(delta) => ajusterQuantite(produit.id, delta)}
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </fieldset>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="secondary"
            icon={coordonnees ? MapPinCheck : LocateFixed}
            loading={localisationEnCours}
            onClick={() => {
              void capturerGps()
            }}
          >
            {localisationEnCours
              ? 'Localisation…'
              : coordonnees
                ? 'Actualiser ma position'
                : 'Ajouter ma position'}
          </Button>
          <p className="text-sm text-slate-600">
            {coordonnees
              ? 'Position ajoutée à la vente'
              : 'Facultatif'}
          </p>
        </div>
        {gpsErreur ? <FormAlert variant="error">{gpsErreur}</FormAlert> : null}

        <div className="flex items-center justify-between rounded-xl bg-surface px-4 py-3">
          <span className="text-sm font-medium text-slate-700">
            Total{articles > 0 ? ` · ${articles} article${articles > 1 ? 's' : ''}` : ''}
          </span>
          <strong>
            <Montant valeur={total} className="text-2xl text-slate-900" />
          </strong>
        </div>

        {erreur ? <FormAlert variant="error">{erreur}</FormAlert> : null}

        <Button
          type="submit"
          variant="accent"
          size="lg"
          icon={Check}
          loading={envoiEnCours}
          className="w-full"
        >
          {envoiEnCours ? 'Enregistrement…' : 'Enregistrer la vente'}
        </Button>
      </form>
    </Card>
  )
}
