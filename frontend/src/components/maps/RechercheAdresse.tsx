import { Search } from 'lucide-react'
import { useState } from 'react'

import { getErrorMessage } from '../../api/errors'
import { FormAlert } from '../FormAlert'
import { IconButton } from '../ui/Button'
import { Input } from '../ui/Field'

export interface AdresseTrouvee {
  lat: number
  lon: number
  display_name: string
}

interface RechercheAdresseProps {
  geocode: (q: string) => Promise<AdresseTrouvee>
  /** `null` au lancement d'une recherche : le résultat précédent est périmé. */
  onResultat: (adresse: AdresseTrouvee | null) => void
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
        label="Rechercher une adresse"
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
            className="size-9"
          />
        }
      />
      {erreur ? <FormAlert variant="error">{erreur}</FormAlert> : null}
    </div>
  )
}
