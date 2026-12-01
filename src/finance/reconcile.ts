export type ReconcileItem = { key: string; description: string; amount: number; detail: string }

/** Conjuntos de contas cuja soma é exatamente `diffCents` (até 4 contas, no máximo `limit` resultados). */
export function explainDifference(items: ReconcileItem[], diffCents: number, limit = 6): ReconcileItem[][] {
  if (diffCents <= 0) return []
  const list = items.map((item) => ({ item, cents: Math.round(item.amount * 100) })).filter((entry) => entry.cents > 0 && entry.cents <= diffCents)
  list.sort((a, b) => b.cents - a.cents)
  const results: ReconcileItem[][] = []
  let work = 0
  const search = (start: number, remaining: number, picked: number[], size: number) => {
    if (results.length >= limit || work > 3_000_000) return
    if (picked.length === size) {
      if (remaining === 0) results.push(picked.map((index) => list[index].item))
      return
    }
    for (let index = start; index < list.length; index += 1) {
      work += 1
      if (list[index].cents > remaining) continue
      picked.push(index)
      search(index + 1, remaining - list[index].cents, picked, size)
      picked.pop()
      if (results.length >= limit) return
    }
  }
  for (let size = 1; size <= 4 && results.length < limit; size += 1) search(0, diffCents, [], size)
  return results
}
