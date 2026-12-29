import { Check, LocateFixed, MapPinCheck, SearchX, ShoppingCart } from 'lucide-react'
import { useMemo, useState } from 'react'

import { FiltreCatalogue } from '@/components/produits/FiltreCatalogue'
import { ProduitImage } from '@/components/produits/ProduitImage'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { Input, Select } from '@/components/ui/Field'
import { FormAlert } from '@/components/ui/FormAlert'
import { Montant } from '@/components/ui/Montant'
import { RetryError } from '@/components/ui/RetryError'
import { SkeletonList } from '@/components/ui/Skeleton'
import { Stepper } from '@/components/ui/Stepper'
import type { ApiResource } from '@/hooks/useApiResource'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import type { ProduitBase } from '@/types'
import { filtrerProduits } from '@/utils/catalogue'
import { formatFcfa } from '@/utils/format'

import { useSaisieVente } from '../hooks/useSaisieVente'

interface VenteFormProps {
  produits: ApiResource<ProduitBase[]>
  depots: Array<{ id: number; nom: string }>
  onSaved: () => void
}

/** Saisie d'une vente multi-lignes avec capture GPS facultative. */
export function VenteForm({ produits, depots, onSaved }: VenteFormProps) {
  const {
    panier,
    telephone,
    changerTelephone,
    telephoneErreur,
    depotId,
    setDepotId,
    coordonnees,
    capturerPosition,
    localisationEnCours,
    gpsErreur,
    enregistrer,
    envoiEnCours,
    erreur,
  } = useSaisieVente(produits.data, onSaved)
  const { articles, total } = panier
  const [recherche, setRecherche] = useState('')
  const [typeChoisi, setTypeChoisi] = useState<string | null>(null)
  const rechercheStable = useDebouncedValue(recherche)

  const produitsFiltres = useMemo(
    () => filtrerProduits(produits.data ?? [], rechercheStable, typeChoisi),
    [produits.data, rechercheStable, typeChoisi],
  )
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
            onChange={(event) => changerTelephone(event.target.value)}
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
                      quantite={panier.quantite(produit.id)}
                      onChange={(delta) => panier.ajuster(produit.id, delta)}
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
              void capturerPosition()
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
