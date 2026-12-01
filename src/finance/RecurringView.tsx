import { Pause, Pencil, Play, Plus, Repeat, Trash2 } from 'lucide-react'
import type { RecurringItem } from '../types'
import type { RecurringEntry } from './recurring'
import { paymentLabel } from './payment'
import StatusButton from './StatusButton'

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

type Props = {
  items: RecurringItem[]
  /** ocorrências do mês escolhido, para mostrar/alterar o status de cada uma */
  entries: RecurringEntry[]
  monthLabel: string
  onToggle: (entry: RecurringEntry) => void
  onEdit: (item: RecurringItem) => void
  onPause: (item: RecurringItem) => void
  onDelete: (item: RecurringItem) => void
  onNew: (kind: 'expense' | 'income') => void
}

function Section({ title, kind, items, entries, monthLabel, onToggle, onEdit, onPause, onDelete, onNew }: Props & { title: string; kind: 'expense' | 'income' }) {
  const list = items.filter((item) => item.kind === kind).sort((a, b) => a.dayOfMonth - b.dayOfMonth)
  const monthly = list.filter((item) => item.active).reduce((sum, item) => sum + item.amount, 0)
  return (
    <section className="panel recurring-section">
      <div className="panel-heading">
        <div><span className="section-kicker">{kind === 'expense' ? 'Todo mês' : 'Entradas fixas'}</span><h2>{title}</h2></div>
        <button className="ghost-button" type="button" onClick={() => onNew(kind)}><Plus size={14} />{kind === 'expense' ? 'Nova recorrente' : 'Novo recebimento fixo'}</button>
      </div>
      {list.length === 0
        ? <p className="muted-small">{kind === 'expense' ? 'Nenhuma despesa recorrente ainda. Aluguel, luz, internet e assinaturas ficam aqui.' : 'Nenhum recebimento fixo ainda. Salário, por exemplo.'}</p>
        : <>
          <p className="recurring-total">{kind === 'expense' ? 'Total fixo por mês' : 'Total fixo por mês'}: <strong>{currency.format(monthly)}</strong> <small>({list.filter((item) => item.active).length} ativa(s))</small></p>
          <div className="recurring-list">{list.map((item) => {
            const entry = entries.find((candidate) => candidate.recurringId === item.id)
            return (
              <article className={`recurring-row${item.active ? '' : ' recurring-off'}`} key={item.id}>
                <span className="recurring-icon"><Repeat size={15} /></span>
                <span className="recurring-text">
                  <strong>{item.description}{!item.active && ' · pausada'}</strong>
                  <small>todo dia {item.dayOfMonth} · desde {item.startMonth.split('-').reverse().join('/')} · {item.category}{paymentLabel(item.payment, item.card) ? ` · ${paymentLabel(item.payment, item.card)}` : ''}</small>
                </span>
                <strong className="recurring-amount">{currency.format(item.amount)}</strong>
                <span className="recurring-status">{entry
                  ? <StatusButton status={entry.status} income={kind === 'income'} onClick={() => onToggle(entry)} />
                  : <small className="muted-small">{item.active ? `Sem cobrança em ${monthLabel}` : 'Pausada'}</small>}</span>
                <span className="recurring-actions">
                  <button className="icon-button" type="button" onClick={() => onEdit(item)} aria-label={`Editar ${item.description}`} title="Editar"><Pencil size={14} /></button>
                  <button className="icon-button" type="button" onClick={() => onPause(item)} aria-label={item.active ? `Pausar ${item.description}` : `Reativar ${item.description}`} title={item.active ? 'Pausar (para de aparecer nos próximos meses)' : 'Reativar'}>{item.active ? <Pause size={14} /> : <Play size={14} />}</button>
                  <button className="icon-button danger-hover" type="button" onClick={() => onDelete(item)} aria-label={`Excluir ${item.description}`} title="Excluir"><Trash2 size={14} /></button>
                </span>
              </article>
            )
          })}</div>
        </>}
    </section>
  )
}

/** Todas as recorrências num lugar só: ver, editar, pausar, excluir e marcar o mês escolhido como pago/recebido. */
export default function RecurringView(props: Props) {
  return (
    <div className="recurring-view">
      <p className="muted-small">Aqui ficam as contas que se repetem todo mês. O status mostrado é o de <strong>{props.monthLabel}</strong>: troque o mês nas setas acima para ver os outros.</p>
      <Section {...props} title="Despesas recorrentes" kind="expense" />
      <Section {...props} title="Recebimentos recorrentes" kind="income" />
    </div>
  )
}
