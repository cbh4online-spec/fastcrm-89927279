/** Só preços reais (> 0): registos a zero ou vazios vinham de fichas por preencher e mostravam "Mín: €0.00". */
export function validPriceHistory<T extends { price: number | string | null }>(history: T[]): T[] {
  return history.filter((h) => {
    const price = Number(h.price);
    return Number.isFinite(price) && price > 0;
  });
}

export function formatEuro(value: number, currency = "EUR"): string {
  return new Intl.NumberFormat("pt-PT", { style: "currency", currency }).format(value);
}
