import { CheckCircle2, Circle } from 'lucide-react'

type Props = {
  status: 'paid' | 'planned'
  /** recebimentos dizem "recebido" em vez de "pago" */
  income?: boolean
  onClick: () => void
}

/** Botão de status: o texto diz a ação ("Marcar como pago") e, depois de pago, mostra "Pago" e permite desfazer. */
export default function StatusButton({ status, income = false, onClick }: Props) {
  const paid = status === 'paid'
  const label = paid ? (income ? 'Recebido' : 'Pago') : (income ? 'Marcar como recebido' : 'Marcar como pago')
  const title = paid ? 'Toque para voltar a pendente' : income ? 'Toque para marcar como recebido' : 'Toque para marcar como pago'
  return (
    <button type="button" className={`status-chip status-${status}`} onClick={onClick} title={title} aria-label={`${label}. ${title}`}>
      {paid ? <CheckCircle2 size={14} /> : <Circle size={14} />}{label}
    </button>
  )
}
