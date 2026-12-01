import { Check, RotateCcw, X } from 'lucide-react'

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

type Props = {
  count: number
  total: number
  /** "pagas" para despesas, "recebidas" quando só há recebimentos selecionados */
  doneLabel: string
  onDone: () => void
  onPending: () => void
  onClear: () => void
}

/** Barra fixa no rodapé da lista: aparece quando há itens marcados e aplica pago/pendente em todos de uma vez. */
export default function BulkBar({ count, total, doneLabel, onDone, onPending, onClear }: Props) {
  if (count === 0) return null
  return (
    <div className="bulk-bar" role="region" aria-label="Ações para os itens selecionados">
      <span className="bulk-bar-info"><strong>{count}</strong> selecionada{count === 1 ? '' : 's'} · {currency.format(total)}</span>
      <div className="bulk-bar-actions">
        <button className="bulk-done" type="button" onClick={onDone}><Check size={15} />Marcar como {doneLabel}</button>
        <button className="bulk-pending" type="button" onClick={onPending}><RotateCcw size={15} />Voltar para pendentes</button>
        <button className="bulk-clear" type="button" onClick={onClear} aria-label="Limpar seleção"><X size={15} /></button>
      </div>
    </div>
  )
}
