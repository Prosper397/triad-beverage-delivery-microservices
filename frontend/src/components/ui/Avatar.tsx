function initiales(nom: string): string {
  const mots = nom.trim().split(/\s+/)
  return mots
    .slice(0, 2)
    .map((mot) => mot.charAt(0).toUpperCase())
    .join('')
}

export function Avatar({ nom, className = 'size-9' }: { nom: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full bg-accent-100 text-xs font-bold text-accent-800 ${className}`}
    >
      {initiales(nom)}
    </span>
  )
}
