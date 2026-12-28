/** Couleurs partagées par les repères et la légende. */
const ENTREES = [
  { couleur: 'bg-brand-600', texte: 'Dépôt' },
  { couleur: 'bg-blue-600', texte: 'Ma position' },
  { couleur: 'bg-accent-500', texte: 'Adresse recherchée' },
] as const

export function LegendeCarte() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-700">
      {ENTREES.map(({ couleur, texte }) => (
        <li key={texte} className="flex items-center gap-1.5">
          <span aria-hidden="true" className={`size-2.5 rounded-full ${couleur}`} />
          {texte}
        </li>
      ))}
    </ul>
  )
}
