import type { LifeData } from '../types'
import { scheduleInstallments } from './installments'

export type DuplicateItem = {
  id: string
  collection: 'expenses' | 'installmentPlans' | 'recurring'
  title: string
  detail: string
  /** true = é o lançamento que fica; false = é o repetido, que pode ser excluído */
  keep: boolean
}

export type DuplicateGroup = { key: string; reason: string; items: DuplicateItem[] }

const money = (value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const norm = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase('pt-BR').replace(/\s+/g, ' ').trim()
const dateLabel = (value: string) => value.split('-').reverse().join('/')

/**
 * Procura lançamentos que provavelmente estão sendo somados duas vezes:
 * parcelamentos e recorrências repetidos, despesas idênticas e despesas soltas que já existem
 * como parcela automática ou recorrente do mesmo mês. Nada é apagado sozinho: só aparece como aviso.
 */
export function findDuplicateGroups(data: LifeData): DuplicateGroup[] {
  const groups: DuplicateGroup[] = []
  const converted = new Set(data.installmentPlans.map((plan) => plan.sourceExpenseId).filter((id): id is string => Boolean(id)))

  // 1) Parcelamentos repetidos (mesmo nome, valor e quantidade de parcelas)
  const plansByKey = new Map<string, typeof data.installmentPlans>()
  for (const plan of data.installmentPlans) {
    const key = `${norm(plan.description)}|${plan.amount.toFixed(2)}|${plan.totalInstallments}`
    plansByKey.set(key, [...(plansByKey.get(key) ?? []), plan])
  }
  for (const [key, plans] of plansByKey) {
    if (plans.length < 2) continue
    const sorted = [...plans].sort((a, b) => b.paidInstallments.length - a.paidInstallments.length || a.firstDueDate.localeCompare(b.firstDueDate))
    groups.push({
      key: `plan:${key}`,
      reason: 'O mesmo parcelamento aparece mais de uma vez, então cada mês é somado em dobro.',
      items: sorted.map((plan, index) => ({
        id: plan.id, collection: 'installmentPlans', keep: index === 0,
        title: `${plan.description} · ${plan.totalInstallments}x de ${money(plan.amount)}`,
        detail: `1º vencimento ${dateLabel(plan.firstDueDate)} · ${plan.paidInstallments.length} parcela(s) paga(s)`,
      })),
    })
  }

  // 2) Recorrências repetidas
  const recurringByKey = new Map<string, typeof data.recurring>()
  for (const item of data.recurring) {
    const key = `${item.kind}|${norm(item.description)}|${item.amount.toFixed(2)}`
    recurringByKey.set(key, [...(recurringByKey.get(key) ?? []), item])
  }
  for (const [key, items] of recurringByKey) {
    if (items.length < 2) continue
    const sorted = [...items].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    groups.push({
      key: `rec:${key}`,
      reason: 'A mesma recorrência foi criada mais de uma vez, então todo mês aparece em dobro.',
      items: sorted.map((item, index) => ({
        id: item.id, collection: 'recurring', keep: index === 0,
        title: `${item.description} · ${money(item.amount)}`,
        detail: `${item.kind === 'income' ? 'Recebimento' : 'Despesa'} todo dia ${item.dayOfMonth} · desde ${item.startMonth.split('-').reverse().join('/')}${item.active ? '' : ' · pausada'}`,
      })),
    })
  }

  // 3) Despesas avulsas idênticas (mesmo nome, valor e data)
  const flagged = new Set<string>()
  const expensesByKey = new Map<string, typeof data.expenses>()
  for (const expense of data.expenses) {
    if (converted.has(expense.id)) continue
    const key = `${norm(expense.description)}|${expense.amount.toFixed(2)}|${expense.date}`
    expensesByKey.set(key, [...(expensesByKey.get(key) ?? []), expense])
  }
  for (const [key, list] of expensesByKey) {
    if (list.length < 2) continue
    list.forEach((expense, index) => { if (index > 0) flagged.add(expense.id) })
    groups.push({
      key: `exp:${key}`,
      reason: 'Despesas idênticas (mesmo nome, valor e data).',
      items: list.map((expense, index) => ({
        id: expense.id, collection: 'expenses', keep: index === 0,
        title: `${expense.description} · ${money(expense.amount)}`,
        detail: `${dateLabel(expense.date)}${expense.unpaid ? ' · a pagar' : ' · paga'}`,
      })),
    })
  }

  // 4) Despesa solta que já existe como parcela automática ou recorrência no mesmo mês
  const planEntries = new Map<string, { id: string; label: string }>()
  for (const plan of data.installmentPlans) {
    for (const entry of scheduleInstallments(plan)) {
      planEntries.set(`${norm(plan.description)}|${plan.amount.toFixed(2)}|${entry.date.slice(0, 7)}`, { id: plan.id, label: `${plan.description} · parcela ${entry.installmentNumber}/${entry.installmentTotal}` })
    }
  }
  // Mesma parcela (valor + nº da parcela + total + mês), mesmo que o nome seja diferente (ex.: parcelas importadas do CSV antigo)
  const planByInstallment = new Map<string, { id: string; label: string }>()
  for (const plan of data.installmentPlans) {
    for (const entry of scheduleInstallments(plan)) {
      planByInstallment.set(`${plan.amount.toFixed(2)}|${entry.installmentNumber}|${entry.installmentTotal}|${entry.date.slice(0, 7)}`, { id: plan.id, label: `${plan.description} · parcela ${entry.installmentNumber}/${entry.installmentTotal}` })
    }
  }
  const recurringByNameAmount = new Map<string, typeof data.recurring[number]>()
  for (const item of data.recurring) if (item.kind === 'expense') recurringByNameAmount.set(`${norm(item.description)}|${item.amount.toFixed(2)}`, item)
  for (const expense of data.expenses) {
    if (converted.has(expense.id) || flagged.has(expense.id) || expense.id.startsWith('rec-')) continue
    const month = expense.date.slice(0, 7)
    const byInstallment = expense.installmentNumber && expense.installmentTotal
      ? planByInstallment.get(`${expense.amount.toFixed(2)}|${expense.installmentNumber}|${expense.installmentTotal}|${month}`)
      : undefined
    const plan = planEntries.get(`${norm(expense.description)}|${expense.amount.toFixed(2)}|${month}`) ?? byInstallment
    const series = recurringByNameAmount.get(`${norm(expense.description)}|${expense.amount.toFixed(2)}`)
    const recurringMatch = series && month >= series.startMonth
    if (!plan && !recurringMatch) continue
    flagged.add(expense.id)
    groups.push({
      key: `dup:${expense.id}`,
      reason: plan ? 'Esta despesa solta já existe como parcela automática do mesmo mês.' : 'Esta despesa solta já existe como recorrência do mesmo mês.',
      items: [
        plan
          ? { id: plan.id, collection: 'installmentPlans', keep: true, title: plan.label, detail: 'parcelamento automático (fica)' }
          : { id: series!.id, collection: 'recurring', keep: true, title: `${series!.description} · ${money(series!.amount)}`, detail: 'recorrência (fica)' },
        { id: expense.id, collection: 'expenses', keep: false, title: `${expense.description} · ${money(expense.amount)}`, detail: `despesa solta de ${dateLabel(expense.date)}${expense.unpaid ? ' · a pagar' : ' · paga'}` },
      ],
    })
  }
  return groups
}
