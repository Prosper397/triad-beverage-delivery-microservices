import { Search } from 'lucide-react'
import { useState } from 'react'

import { getErrorMessage } from '@/api'
import { IconButton } from '@/components/ui/Button'
import { Input } from '@/components/ui/Field'
import { FormAlert } from '@/components/ui/FormAlert'
import type { GeocodeResult } from '@/types'

interface RechercheAdresseProps {
  geocode: (q: string) => Promise<GeocodeResult>
  /** `null` au lancement d'une recherche : le résultat précédent est périmé. */
  onResultat: (adresse: GeocodeResult | null) => void
}

/** Recherche d'adresse (OpenStreetMap) : l'API renvoie le meilleur résultat. */
export function RechercheAdresse({ geocode, onResultat }: RechercheAdresseProps) {
  const [texte, setTexte] = useState('')
  const [trouvee, setTrouvee] = useState<string | null>(null)
  const [enCours, setEnCours] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)

  async function rechercher(): Promise<void> {
    const q = texte.trim()
    if (!q) {
      setErreur('Saisissez une adresse à rechercher.')
      return
    }
    setEnCours(true)
    setErreur(null)
    setTrouvee(null)
    onResultat(null)
    try {
      const resultat = await geocode(q)
      setTrouvee(resultat.display_name)
      onResultat(resultat)
    } catch (caught) {
      setErreur(getErrorMessage(caught, 'Recherche d’adresse impossible.'))
    } finally {
      setEnCours(false)
    }
  }

  return (
    <div className="space-y-2">
      <Input
        label="Rechercher une adresse (facultatif)"
        type="text"
        value={texte}
        onChange={(event) => setTexte(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return
          event.preventDefault()
          void rechercher()
        }}
        placeholder="Ex. Tokoin, Lomé"
        hint={trouvee ? `Adresse trouvée : ${trouvee}` : undefined}
        trailing={
          <IconButton
            icon={Search}
            label="Rechercher l’adresse"
            loading={enCours}
            onClick={() => {
              void rechercher()
            }}
          />
        }
      />
      {erreur ? <FormAlert variant="error">{erreur}</FormAlert> : null}
    </div>
  )
}
