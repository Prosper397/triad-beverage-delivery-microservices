import {
  CircleUserRound,
  Layers,
  MapPinned,
  Ruler,
  ShieldCheck,
  ShieldOff,
  Target,
} from 'lucide-react'
import { useState, type FormEvent } from 'react'

import { managerApiRoutes } from '@/api'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { Input } from '@/components/ui/Field'
import { FormAlert } from '@/components/ui/FormAlert'
import { ResourceView } from '@/components/ui/ResourceView'
import { Skeleton, SkeletonGroup, SkeletonList } from '@/components/ui/Skeleton'
import { useToast } from '@/components/ui/toastContext'
import { useAction } from '@/hooks/useAction'
import { useApiResource } from '@/hooks/useApiResource'
import type { ParametresGestion } from '@/types'
import { formatDistance } from '@/utils/format'

import { PageHeader } from '../components/PageHeader'
import { useManagerContext } from '../managerContext'

const ERREUR_DISTANCE = 'Saisissez une distance entre 0,01 et 1000 km.'

const lireKm = (texte: string) => Number(texte.replace(',', '.'))
const estDistanceValide = (km: number) => Number.isFinite(km) && km >= 0.01 && km <= 1_000

function ReglesForm({ initiales }: { initiales: ParametresGestion }) {
  const toast = useToast()
  const [distance, setDistance] = useState(String(initiales.distance_max_km))
  const [zone, setZone] = useState(String(initiales.zone_livraison_km))
  const [objectif, setObjectif] = useState(String(initiales.objectif_livraisons_jour))
  const [plafond, setPlafond] = useState(String(initiales.max_livraisons_en_cours))
  const [actuels, setActuels] = useState(initiales)
  const [soumis, setSoumis] = useState(false)
  const { enCours, erreur, executer } = useAction('Enregistrement impossible.')

  const km = lireKm(distance)
  const zoneKm = lireKm(zone)
  const nombre = Number(objectif)
  const maximum = Number(plafond)
  const kmValide = estDistanceValide(km)
  const zoneValide = estDistanceValide(zoneKm)
  const plafondValide = Number.isInteger(maximum) && maximum >= 1 && maximum <= 100
  const objectifValide = Number.isInteger(nombre) && nombre >= 1 && nombre <= 1_000

  async function enregistrer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSoumis(true)
    if (!zoneValide || !kmValide || !objectifValide || !plafondValide) return
    await executer(async () => {
      const enregistres = await managerApiRoutes.enregistrerParametres({
        distance_max_km: km,
        zone_livraison_km: zoneKm,
        objectif_livraisons_jour: nombre,
        max_livraisons_en_cours: maximum,
      })
      setActuels(enregistres)
      setDistance(String(enregistres.distance_max_km))
      setZone(String(enregistres.zone_livraison_km))
      setObjectif(String(enregistres.objectif_livraisons_jour))
      setPlafond(String(enregistres.max_livraisons_en_cours))
      toast('C’est enregistré ! Les nouvelles règles sont appliquées.')
    })
  }

  return (
    <form noValidate onSubmit={enregistrer} className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader icon={MapPinned} title="Zone de livraison" />
          <div className="mt-4 space-y-3">
            <Input
              label="Rayon autour du point de dépôt (en km)"
              inputMode="decimal"
              value={zone}
              onChange={(event) => setZone(event.target.value)}
              error={soumis && !zoneValide ? ERREUR_DISTANCE : null}
            />
            <p className="text-sm leading-relaxed text-slate-600">
              Un client peut commander s’il se trouve dans cette zone. La commande est livrée à sa
              position.
            </p>
            <p className="rounded-xl bg-surface px-3 py-2 text-sm text-slate-700">
              Actuellement : <strong>{formatDistance(actuels.zone_livraison_km)}</strong>.
            </p>
          </div>
        </Card>
        <Card>
          <CardHeader icon={Ruler} title="Confirmation de livraison" />
          <div className="mt-4 space-y-3">
            <Input
              label="Distance maximale au client (en km)"
              inputMode="decimal"
              value={distance}
              onChange={(event) => setDistance(event.target.value)}
              error={soumis && !kmValide ? ERREUR_DISTANCE : null}
            />
            <p className="text-sm leading-relaxed text-slate-600">
              L’agent doit être à cette distance du client, ou moins, pour confirmer une livraison.
            </p>
            <p className="rounded-xl bg-surface px-3 py-2 text-sm text-slate-700">
              Actuellement : <strong>{formatDistance(actuels.distance_max_km)}</strong>.
            </p>
          </div>
        </Card>
        <Card>
          <CardHeader icon={Layers} title="Livraisons en même temps" />
          <div className="mt-4 space-y-3">
            <Input
              label="Livraisons en cours par agent (maximum)"
              inputMode="numeric"
              value={plafond}
              onChange={(event) => setPlafond(event.target.value)}
              error={soumis && !plafondValide ? 'Saisissez un nombre entier entre 1 et 100.' : null}
            />
            <p className="text-sm leading-relaxed text-slate-600">
              Un agent qui atteint ce nombre doit terminer une livraison avant d’en prendre une
              autre.
            </p>
            <p className="rounded-xl bg-surface px-3 py-2 text-sm text-slate-700">
              Actuellement : <strong>{actuels.max_livraisons_en_cours}</strong> au maximum.
            </p>
          </div>
        </Card>
        <Card>
          <CardHeader icon={Target} title="Objectif quotidien" />
          <div className="mt-4 space-y-3">
            <Input
              label="Livraisons par jour et par agent"
              inputMode="numeric"
              value={objectif}
              onChange={(event) => setObjectif(event.target.value)}
              error={
                soumis && !objectifValide ? 'Saisissez un nombre entier entre 1 et 1000.' : null
              }
            />
            <p className="text-sm leading-relaxed text-slate-600">
              C’est le nombre de livraisons visé par agent et par jour. Chaque agent voit sa
              progression vers cet objectif sur son écran.
            </p>
            <p className="rounded-xl bg-surface px-3 py-2 text-sm text-slate-700">
              Actuellement :{' '}
              <strong>
                {actuels.objectif_livraisons_jour} livraison
                {actuels.objectif_livraisons_jour > 1 ? 's' : ''} par jour
              </strong>
              .
            </p>
          </div>
        </Card>
      </div>
      {erreur ? <FormAlert variant="error">{erreur}</FormAlert> : null}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" loading={enCours}>
          Enregistrer les règles
        </Button>
        <p className="text-sm text-slate-600">
          Le changement s’applique tout de suite pour tout le monde.
        </p>
      </div>
    </form>
  )
}

export function ParametresPage() {
  const { profil } = useManagerContext()
  const parametres = useApiResource(managerApiRoutes.parametres)

  return (
    <>
      <PageHeader
        surtitre="Règles"
        title="Paramètres"
        subtitle="Les règles appliquées aux clients et aux agents"
      />
      <div className="space-y-6">
        <ResourceView
          resource={parametres}
          skeleton={
            <SkeletonGroup className="grid gap-6 lg:grid-cols-2">
              {[0, 1, 2, 3].map((index) => (
                <Card key={index}>
                  <Skeleton className="h-10 w-48" />
                  <Skeleton className="mt-6 h-11" />
                  <Skeleton className="mt-4 h-16" />
                  <Skeleton className="mt-4 h-10" />
                </Card>
              ))}
            </SkeletonGroup>
          }
        >
          {(initiales) => <ReglesForm initiales={initiales} />}
        </ResourceView>

        <Card>
          <CardHeader icon={CircleUserRound} title="Mon profil" />
          <div className="mt-4">
            <ResourceView resource={profil} skeleton={<SkeletonList rows={1} />}>
              {(data) => (
                <dl className="grid gap-4 text-sm sm:grid-cols-3">
                  <div>
                    <dt className="text-slate-600">Nom</dt>
                    <dd className="font-semibold text-slate-900">{data.nom}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-600">Téléphone</dt>
                    <dd className="font-semibold text-slate-900">{data.telephone}</dd>
                  </div>
                  <div>
                    <dt className="mb-1 text-slate-600">Connexion en deux étapes</dt>
                    <dd>
                      <Badge
                        tone={data.deux_fa_actif ? 'success' : 'warning'}
                        icon={data.deux_fa_actif ? ShieldCheck : ShieldOff}
                      >
                        {data.deux_fa_actif ? 'Activée' : 'Désactivée'}
                      </Badge>
                    </dd>
                  </div>
                </dl>
              )}
            </ResourceView>
          </div>
        </Card>
      </div>
    </>
  )
}
