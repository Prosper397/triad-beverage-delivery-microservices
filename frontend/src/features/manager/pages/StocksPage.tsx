import { Boxes, CircleAlert, PackagePlus, Pencil, SearchX, TriangleAlert } from 'lucide-react'
import { useMemo, useState } from 'react'

import { getErrorMessage, managerApiRoutes } from '@/api'
import { Badge, type Tone } from '@/components/ui/Badge'
import { Button, IconButton } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { DataTable, type Column } from '@/components/ui/DataTable'
import { EmptyState } from '@/components/ui/EmptyState'
import { SearchInput, Select } from '@/components/ui/Field'
import { ResourceView } from '@/components/ui/ResourceView'
import { StatCard } from '@/components/ui/StatCard'
import { Tabs } from '@/components/ui/Tabs'
import { useToast } from '@/components/ui/toastContext'
import { useApiResource } from '@/hooks/useApiResource'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import type { NiveauStock, StockGestion } from '@/types'
import { formatNombre } from '@/utils/format'

import { PageHeader } from '../components/PageHeader'
import { StockModal, type ModeStock } from '../components/StockModal'
import { useManagerEvents } from '../managerContext'

type Filtre = 'tous' | 'bas' | 'rupture'

const NIVEAUX: Record<NiveauStock, { libelle: string; tone: Tone; urgence: number }> = {
  rupture: { libelle: 'Rupture', tone: 'danger', urgence: 0 },
  bas: { libelle: 'Stock bas', tone: 'warning', urgence: 1 },
  ok: { libelle: 'Suffisant', tone: 'success', urgence: 2 },
}
const AJOUTS_RAPIDES = [1, 10] as const

const cle = ({ point_depot_id, produit_id }: StockGestion) => `${point_depot_id}-${produit_id}`

export function StocksPage() {
  const toast = useToast()
  const stocks = useApiResource(managerApiRoutes.stocks)
  const [depot, setDepot] = useState('')
  const [niveau, setNiveau] = useState<Filtre>('tous')
  const [recherche, setRecherche] = useState('')
  const rechercheStable = useDebouncedValue(recherche)
  const [ajoutEnCours, setAjoutEnCours] = useState<string | null>(null)
  /**
   * Niveaux d'avant réapprovisionnement, pour le tri et le filtre : la ligne reste
   * sous le doigt, sinon un second appui sur « +10 » toucherait un autre produit.
   */
  const [niveauxFiges, setNiveauxFiges] = useState<ReadonlyMap<string, NiveauStock>>(new Map())
  const [edition, setEdition] = useState<{ stock: StockGestion; mode: ModeStock } | null>(null)

  // Une commande ou une annulation change les quantités.
  useManagerEvents(() => {
    void stocks.reload()
  })

  const depots = useMemo(
    () => [...new Map((stocks.data ?? []).map((s) => [s.point_depot_id, s.point_depot]))],
    [stocks.data],
  )
  const duDepot = useMemo(
    () => (stocks.data ?? []).filter((s) => !depot || s.point_depot_id === Number(depot)),
    [stocks.data, depot],
  )
  const lignes = useMemo(() => {
    const terme = rechercheStable.trim().toLowerCase()
    return duDepot.filter(
      (stock) =>
        (niveau === 'tous' || (niveauxFiges.get(cle(stock)) ?? stock.niveau) === niveau) &&
        stock.produit.toLowerCase().includes(terme),
    )
  }, [duDepot, niveau, niveauxFiges, rechercheStable])

  const compter = (cible: NiveauStock) => duDepot.filter((s) => s.niveau === cible).length
  const nombre = (valeur: number) => (stocks.data ? formatNombre(valeur) : null)

  function changerNiveau(choix: Filtre): void {
    setNiveauxFiges(new Map())
    setNiveau(choix)
  }

  function remplacer(avant: StockGestion, maj: StockGestion): void {
    setNiveauxFiges((figes) =>
      figes.has(cle(avant)) ? figes : new Map(figes).set(cle(avant), avant.niveau),
    )
    stocks.modifier((liste) => liste.map((stock) => (cle(stock) === cle(maj) ? maj : stock)))
  }

  async function ajouter(stock: StockGestion, quantite: number): Promise<void> {
    setAjoutEnCours(cle(stock))
    try {
      remplacer(
        stock,
        await managerApiRoutes.reapprovisionner(stock.point_depot_id, stock.produit_id, quantite),
      )
    } catch (erreur) {
      toast(getErrorMessage(erreur, 'Réapprovisionnement impossible.'), 'error')
    } finally {
      setAjoutEnCours(null)
    }
  }

  const colonnes: ReadonlyArray<Column<StockGestion>> = [
    {
      key: 'produit',
      header: 'Produit',
      sortValue: (stock) => stock.produit,
      render: (stock) => <span className="font-semibold text-slate-900">{stock.produit}</span>,
    },
    {
      key: 'quantite',
      header: 'Quantité',
      align: 'right',
      sortValue: (stock) => stock.quantite,
      render: (stock) => (
        <span aria-live="polite" className="text-base font-bold text-slate-900">
          {formatNombre(stock.quantite)}
        </span>
      ),
    },
    {
      key: 'niveau',
      header: 'Niveau',
      sortValue: (stock) => NIVEAUX[niveauxFiges.get(cle(stock)) ?? stock.niveau].urgence,
      render: (stock) => (
        <Badge tone={NIVEAUX[stock.niveau].tone}>{NIVEAUX[stock.niveau].libelle}</Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Réapprovisionner',
      render: (stock) => {
        const nom = `${stock.produit}, ${stock.point_depot}`
        return (
          <span className="flex items-center gap-2">
            {AJOUTS_RAPIDES.map((quantite) => (
              <Button
                key={quantite}
                variant="secondary"
                size="sm"
                disabled={ajoutEnCours === cle(stock)}
                aria-label={`Ajouter ${quantite} : ${nom}`}
                onClick={() => {
                  void ajouter(stock, quantite)
                }}
              >
                +{quantite}
              </Button>
            ))}
            <IconButton
              icon={PackagePlus}
              label={`Réapprovisionner ${nom}`}
              onClick={() => setEdition({ stock, mode: 'reapprovisionner' })}
            />
            <IconButton
              icon={Pencil}
              label={`Corriger ${nom}`}
              onClick={() => setEdition({ stock, mode: 'corriger' })}
            />
          </span>
        )
      },
    },
    {
      key: 'depot',
      header: 'Point de dépôt',
      sortValue: (stock) => stock.point_depot,
      render: (stock) => stock.point_depot,
    },
    {
      key: 'seuil',
      header: 'Seuil d’alerte',
      align: 'right',
      sortValue: (stock) => stock.seuil_alerte,
      render: (stock) => stock.seuil_alerte,
    },
  ]

  return (
    <>
      <PageHeader
        surtitre="Approvisionnement"
        title="Stocks"
        subtitle="Quantités vendables dans chaque point de dépôt"
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Unités en stock"
          teinte="neutre"
          value={nombre(duDepot.reduce((somme, { quantite }) => somme + quantite, 0))}
          icon={Boxes}
        />
        <StatCard
          label="Stocks bas"
          teinte="agents"
          value={nombre(compter('bas'))}
          icon={TriangleAlert}
        />
        <StatCard
          label="Ruptures"
          teinte="clients"
          value={nombre(compter('rupture'))}
          icon={CircleAlert}
        />
      </div>
      <Card>
        <div className="mb-4 grid items-end gap-3 sm:grid-cols-2">
          <Select
            label="Point de dépôt"
            value={depot}
            onChange={(event) => setDepot(event.target.value)}
          >
            <option value="">Tous les dépôts</option>
            {depots.map(([id, nom]) => (
              <option key={id} value={id}>
                {nom}
              </option>
            ))}
          </Select>
          <SearchInput value={recherche} onChange={setRecherche} label="Rechercher une boisson" />
        </div>
        <Tabs<Filtre>
          label="Filtrer par niveau"
          value={niveau}
          onChange={changerNiveau}
          tabs={[
            { value: 'tous', label: 'Tous' },
            { value: 'bas', label: 'Stock bas' },
            { value: 'rupture', label: 'Ruptures' },
          ]}
        >
          <ResourceView resource={stocks}>
            {() => (
              <DataTable
                label="Stocks"
                rows={lignes}
                columns={colonnes}
                rowKey={cle}
                initialSort={{ key: 'niveau', descending: false }}
                minWidth="min-w-[48rem]"
                empty={
                  <EmptyState
                    icon={SearchX}
                    title="Aucun stock à afficher"
                    action={
                      <Button
                        variant="secondary"
                        onClick={() => {
                          setDepot('')
                          changerNiveau('tous')
                          setRecherche('')
                        }}
                      >
                        Tout afficher
                      </Button>
                    }
                  >
                    Aucun produit ne correspond à ces filtres.
                  </EmptyState>
                }
              />
            )}
          </ResourceView>
        </Tabs>
      </Card>
      {edition ? (
        <StockModal
          stock={edition.stock}
          mode={edition.mode}
          onClose={() => setEdition(null)}
          onSaved={(maj) => {
            setEdition(null)
            remplacer(edition.stock, maj)
            toast(`${maj.produit} : ${maj.quantite} en stock (${maj.point_depot})`)
          }}
        />
      ) : null}
    </>
  )
}
