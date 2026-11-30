import { useMemo, useState } from 'react'
import { CalendarDays, CheckCircle2, Clock3, CreditCard, Pencil, Wallet } from 'lucide-react'
import { paymentLabel } from './payment'

export type BillRow = {
  key: string
  id: string
  type: 'expense'
  date: string
  description: string
  category: string
  amount: number
  status: 'paid' | 'planned'
  card?: string
  payment?: string
  planId?: string
  installmentNumber?: number
  installmentTotal?: number
  recurringId?: string
  recurringMonth?: string
}

export type EndingRow = { id: string; description: string; amount: number; date: string; total: number; card?: string; payment?: string }

type Props = {
  ending: EndingRow[]
  next: { label: string; total: number; count: number; ending: EndingRow[]; onOpen: () => void }
  monthLabel: string
  rows: BillRow[]
  today: string
  knownCards: string[]
  onToggle: (row: BillRow) => void
  onEdit: (row: BillRow) => void
}

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

function dayLabel(date: string) {
  const parsed = new Date(`${date}T12:00:00`)
  if (Number.isNaN(parsed.getTime())) return date
  const text = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' }).format(parsed).replace(/\./g, '')
  return text.charAt(0).toLocaleUpperCase('pt-BR') + text.slice(1)
}

function kindLabel(row: BillRow) {
  if (row.installmentNumber && row.installmentTotal) return `Parcela ${row.installmentNumber}/${row.installmentTotal}`
  if (row.recurringId) return 'Recorrente'
  return 'Avulsa'
}

/** Tudo que vence no mês escolhido: parcelas, recorrentes e despesas avulsas, com o que já foi pago e o que falta. */
export default function BillsView({ monthLabel, rows, today, knownCards, onToggle, onEdit, ending, next }: Props) {
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'paid'>('all')
  const [cardFilter, setCardFilter] = useState('Todos')

  const scoped = useMemo(() => rows.filter((row) => {
    if (cardFilter === '__none') return !row.card
    return cardFilter === 'Todos' || row.card === cardFilter
  }), [cardFilter, rows])

  const total = scoped.reduce((sum, row) => sum + row.amount, 0)
  const paid = scoped.filter((row) => row.status === 'paid').reduce((sum, row) => sum + row.amount, 0)
  const open = total - paid
  const overdueRows = scoped.filter((row) => row.status === 'planned' && row.date < today)
  const overdue = overdueRows.reduce((sum, row) => sum + row.amount, 0)
  const percent = total > 0 ? Math.round((paid / total) * 100) : 0
  const allTotal = rows.reduce((sum, row) => sum + row.amount, 0)
  const difference = next.total - allTotal
  const endingTotal = ending.reduce((sum, item) => sum + item.amount, 0)
  const nextEndingTotal = next.ending.reduce((sum, item) => sum + item.amount, 0)

  const visible = scoped.filter((row) => statusFilter === 'all' || (statusFilter === 'open' ? row.status === 'planned' : row.status === 'paid'))
  const days = useMemo(() => {
    const groups = new Map<string, BillRow[]>()
    for (const row of visible) groups.set(row.date, [...(groups.get(row.date) ?? []), row])
    return [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0]))
  }, [visible])

  const byPayment = useMemo(() => {
    const groups = new Map<string, { label: string; total: number; open: number }>()
    for (const row of scoped) {
      const label = paymentLabel(row.payment, row.card) || 'Não informado'
      const entry = groups.get(label) ?? { label, total: 0, open: 0 }
      entry.total += row.amount
      if (row.status === 'planned') entry.open += row.amount
      groups.set(label, entry)
    }
    return [...groups.values()].sort((a, b) => b.total - a.total)
  }, [scoped])

  return (
    <div className="bills-view">
      <section className="finance-metrics bills-metrics" aria-label={`Contas de ${monthLabel}`}>
        <article className="finance-metric finance-metric-blue"><div className="finance-metric-top"><span>Total do mês</span><span className="finance-metric-icon"><Wallet size={17} /></span></div><strong>{currency.format(total)}</strong><small>{scoped.length} conta(s) com vencimento em {monthLabel}</small></article>
        <article className="finance-metric finance-metric-green"><div className="finance-metric-top"><span>Já pago</span><span className="finance-metric-icon"><CheckCircle2 size={17} /></span></div><strong>{currency.format(paid)}</strong><small>{percent}% do total do mês</small></article>
        <article className="finance-metric finance-metric-pink"><div className="finance-metric-top"><span>Falta pagar</span><span className="finance-metric-icon"><Clock3 size={17} /></span></div><strong>{currency.format(open)}</strong><small>{scoped.filter((row) => row.status === 'planned').length} conta(s) em aberto</small></article>
        <article className="finance-metric finance-metric-lavender"><div className="finance-metric-top"><span>Em atraso</span><span className="finance-metric-icon"><CalendarDays size={17} /></span></div><strong>{currency.format(overdue)}</strong><small>{overdueRows.length ? `${overdueRows.length} conta(s) passaram do vencimento` : 'Nada atrasado'}</small></article>
      </section>

      <div className="bills-forecast">
        <section className="panel bills-forecast-card">
          <span className="section-kicker">Mês que vem</span>
          <h2>{next.label}</h2>
          <strong className="bills-forecast-value">{currency.format(next.total)}</strong>
          <p>{next.count ? `${next.count} conta(s) já previstas` : 'Nenhuma conta prevista ainda'}{next.count > 0 || allTotal > 0 ? ` · ${difference === 0 ? 'igual a' : `${currency.format(Math.abs(difference))} ${difference < 0 ? 'a menos que' : 'a mais que'}`} ${monthLabel}` : ''}</p>
          {next.ending.length > 0 && <div className="bills-ending-list"><h3>Terminam em {next.label}</h3>{next.ending.map((item) => <div className="bills-ending-row" key={item.id}><span>{item.description}<small>última parcela ({item.total}/{item.total}) · {dayLabel(item.date)}</small></span><strong>{currency.format(item.amount)}</strong></div>)}<p className="bills-ending-note">Depois disso, libera {currency.format(nextEndingTotal)} por mês.</p></div>}
          <button className="ghost-button" type="button" onClick={next.onOpen}><CalendarDays size={14} />Ver as contas de {next.label}</button>
        </section>
        <section className="panel bills-forecast-card">
          <span className="section-kicker">Quitando</span>
          <h2>Terminam em {monthLabel}</h2>
          {ending.length ? <div className="bills-ending-list">{ending.map((item) => <div className="bills-ending-row" key={item.id}><span>{item.description}<small>última parcela ({item.total}/{item.total}) · {dayLabel(item.date)}</small></span><strong>{currency.format(item.amount)}</strong></div>)}<p className="bills-ending-note">Depois deste mês, libera {currency.format(endingTotal)} por mês.</p></div> : <p>Nenhum parcelamento termina neste mês.</p>}
        </section>
      </div>

      <section className="panel bills-panel">
        <div className="bills-progress" aria-label={`${percent}% pago`}><span style={{ width: `${percent}%` }} /></div>
        <div className="bills-filters">
          <div className="finance-filter-tabs" role="group" aria-label="Situação">
            <button type="button" className={statusFilter === 'all' ? 'selected' : ''} onClick={() => setStatusFilter('all')}>Todas</button>
            <button type="button" className={statusFilter === 'open' ? 'selected' : ''} onClick={() => setStatusFilter('open')}>Pendentes</button>
            <button type="button" className={statusFilter === 'paid' ? 'selected' : ''} onClick={() => setStatusFilter('paid')}>Pagas</button>
          </div>
          <label className="select-wrap"><CreditCard size={14} /><select value={cardFilter} onChange={(event) => setCardFilter(event.target.value)} aria-label="Filtrar cartão"><option value="Todos">Todos os cartões</option>{knownCards.map((name) => <option key={name} value={name}>{name}</option>)}<option value="__none">Sem cartão</option></select></label>
        </div>

        {days.length ? <div className="bills-days">{days.map(([date, items]) => {
          const dayTotal = items.reduce((sum, row) => sum + row.amount, 0)
          return (
            <div className="bills-day" key={date}>
              <div className="bills-day-heading"><strong>{dayLabel(date)}</strong><span>{currency.format(dayTotal)}</span></div>
              {items.map((row) => (
                <article className={`bills-row${row.status === 'planned' ? ' bills-row-open' : ''}${row.status === 'planned' && row.date < today ? ' bills-row-late' : ''}`} key={row.key}>
                  <span className="bills-row-text"><strong>{row.description}</strong><small>{kindLabel(row)} · {row.category}{paymentLabel(row.payment, row.card) ? ` · ${paymentLabel(row.payment, row.card)}` : ''}</small></span>
                  <strong className="bills-row-amount">{currency.format(row.amount)}</strong>
                  <button className={`status-chip status-${row.status}`} type="button" onClick={() => onToggle(row)} title={row.status === 'paid' ? 'Clique para voltar a pendente' : 'Clique para marcar como paga'}>{row.status === 'paid' ? 'Pago' : 'Pendente'}</button>
                  <button className="icon-button" type="button" onClick={() => onEdit(row)} aria-label={`Editar ${row.description}`}><Pencil size={14} /></button>
                </article>
              ))}
            </div>
          )
        })}</div> : <div className="empty-state"><span className="empty-icon"><CalendarDays size={19} /></span><strong>Nenhuma conta {statusFilter === 'open' ? 'pendente' : statusFilter === 'paid' ? 'paga' : ''} neste filtro</strong><p>Despesas avulsas, parcelas e recorrentes com vencimento em {monthLabel} aparecem aqui.</p></div>}

        {byPayment.length > 0 && <div className="bills-by-payment"><h3>Por cartão e forma de pagamento</h3>{byPayment.map((item) => <div className="finance-payment-row" key={item.label}><span>{item.label}</span><strong>{currency.format(item.total)}<small>{item.open > 0 ? `${currency.format(item.open)} em aberto` : 'tudo pago'}</small></strong></div>)}</div>}
      </section>
    </div>
  )
}
