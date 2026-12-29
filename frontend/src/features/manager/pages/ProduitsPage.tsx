import { Banknote, Pencil, Plus, SearchX, Tags, Trash2, Wine } from 'lucide-react'
import { useMemo, useState } from 'react'

import { managerApiRoutes } from '@/api'
import { FiltreCatalogue } from '@/components/produits/FiltreCatalogue'
import { ProduitImage } from '@/components/produits/ProduitImage'
import { TypeBadge } from '@/components/produits/TypeBoisson'
import { Button, IconButton } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { DataTable, type Column } from '@/components/ui/DataTable'
import { EmptyState } from '@/components/ui/EmptyState'
import { ConfirmDialog } from '@/components/ui/Modal'
import { Montant } from '@/components/ui/Montant'
import { ResourceView } from '@/components/ui/ResourceView'
import { StatCard } from '@/components/ui/StatCard'
import { useToast } from '@/components/ui/toastContext'
import { useApiResource } from '@/hooks/useApiResource'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import type { Produit } from '@/types'
import { filtrerProduits, libelleType } from '@/utils/catalogue'
import { formatFcfa } from '@/utils/format'

import { PageHeader } from '../components/PageHeader'
import { ProduitModal } from '../components/ProduitModal'
import { useSuppression } from '../hooks/useSuppression'

const DEFAULT_TYPES = ['soda', 'jus', 'biere', 'eau']

export function ProduitsPage() {
  const toast = useToast()
  const produits = useApiResource(managerApiRoutes.produits)
  const [recherche, setRecherche] = useState('')
  const [typeChoisi, setTypeChoisi] = useState<string | null>(null)
  const rechercheStable = useDebouncedValue(recherche)
  /** Produit en édition, « nouveau » pour une création, null si fermé. */
  const [edition, setEdition] = useState<Produit | 'nouveau' | null>(null)
  const suppression = useSuppression<Produit>(managerApiRoutes.supprimerProduit, (produit) => {
    toast(`« ${produit.nom} » supprimé`)
    void produits.reload()
  })

  const types = useMemo(
    () => [...new Set([...DEFAULT_TYPES, ...(produits.data ?? []).map((p) => p.type)])].toSorted(),
    [produits.data],
  )
  const lignes = useMemo(
    () => filtrerProduits(produits.data ?? [], rechercheStable, typeChoisi),
    [produits.data, rechercheStable, typeChoisi],
  )

  const liste = produits.data
  const prixMoyen = liste?.length
    ? liste.reduce((somme, produit) => somme + produit.prix, 0) / liste.length
    : 0

  const colonnes: ReadonlyArray<Column<Produit>> = [
    {
      key: 'nom',
      header: 'Produit',
      sortValue: (produit) => produit.nom,
      render: (produit) => (
        <span className="flex items-center gap-3 font-semibold text-slate-900">
          <ProduitImage
            decorative
            nom={produit.nom}
            imageUrl={produit.image_url}
            className="w-14 shrink-0 rounded-xl"
          />
          {produit.nom}
        </span>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      sortValue: (produit) => libelleType(produit.type),
      render: (produit) => <TypeBadge type={produit.type} />,
    },
    {
      key: 'prix',
      header: 'Prix',
      align: 'right',
      sortValue: (produit) => produit.prix,
      render: (produit) => (
        <span className="whitespace-nowrap font-semibold text-slate-900">
          {formatFcfa(produit.prix)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (produit) => (
        <span className="flex justify-end">
          <IconButton
            icon={Pencil}
            label={`Modifier ${produit.nom}`}
            onClick={() => setEdition(produit)}
          />
          <IconButton
            icon={Trash2}
            tone="danger"
            label={`Supprimer ${produit.nom}`}
            onClick={() => suppression.choisir(produit)}
          />
        </span>
      ),
    },
  ]

  return (
    <>
      <PageHeader
        surtitre="Catalogue"
        title="Produits"
        subtitle="Catalogue partagé avec les clients et les agents"
        actions={
          <Button icon={Plus} onClick={() => setEdition('nouveau')}>
            Ajouter un produit
          </Button>
        }
      />
      <div className="mb-6 grid gap-3 sm:grid-cols-3 sm:gap-4">
        <StatCard
          label="Produits"
          teinte="neutre"
          value={liste ? String(liste.length) : null}
          icon={Wine}
        />
        <StatCard
          label="Types de boissons"
          teinte="clients"
          value={liste ? String(new Set(liste.map((p) => p.type)).size) : null}
          icon={Tags}
        />
        <StatCard
          label="Prix moyen"
          teinte="agents"
          value={liste ? <Montant valeur={prixMoyen} /> : null}
          icon={Banknote}
        />
      </div>
      <Card>
        <div className="mb-4">
          <FiltreCatalogue
            produits={liste ?? []}
            recherche={recherche}
            onRecherche={setRecherche}
            type={typeChoisi}
            onType={setTypeChoisi}
            resultats={lignes.length}
          />
        </div>
        <ResourceView resource={produits}>
          {() => (
            <DataTable
              label="Produits"
              rows={lignes}
              columns={colonnes}
              rowKey={(produit) => produit.id}
              initialSort={{ key: 'nom', descending: false }}
              minWidth="min-w-[36rem]"
              empty={
                <EmptyState
                  icon={SearchX}
                  title="Aucun produit trouvé"
                  action={
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setRecherche('')
                        setTypeChoisi(null)
                      }}
                    >
                      Tout afficher
                    </Button>
                  }
                >
                  Modifiez la recherche ou ajoutez un produit.
                </EmptyState>
              }
            />
          )}
        </ResourceView>
      </Card>

      {edition ? (
        <ProduitModal
          produit={edition === 'nouveau' ? null : edition}
          types={types}
          onClose={() => setEdition(null)}
          onSaved={(message) => {
            setEdition(null)
            toast(message)
            void produits.reload()
          }}
        />
      ) : null}
      {suppression.cible ? (
        <ConfirmDialog
          title="Supprimer ce produit ?"
          message={`« ${suppression.cible.nom} » disparaîtra du catalogue des clients et des agents.`}
          confirmLabel="Supprimer"
          busy={suppression.busy}
          error={suppression.erreur}
          onConfirm={() => {
            void suppression.confirmer()
          }}
          onCancel={() => suppression.choisir(null)}
        />
      ) : null}
    </>
  )
}
