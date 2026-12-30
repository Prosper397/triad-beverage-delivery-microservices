const STOCK_FAIBLE = 5

/** Quantité restante : toujours un texte, jamais la couleur seule. */
export function StockProduit({ quantite }: { quantite: number }) {
  const [texte, couleur] =
    quantite === 0
      ? ['Rupture de stock', 'text-danger']
      : quantite <= STOCK_FAIBLE
        ? [`Plus que ${quantite} en stock`, 'text-warning']
        : [`${quantite} en stock`, 'text-slate-600']
  return <p className={`text-xs font-semibold ${couleur}`}>{texte}</p>
}
