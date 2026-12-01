import { AlertTriangle, Trash2 } from 'lucide-react'
import type { DuplicateGroup, DuplicateItem } from './duplicates'

type Props = {
  groups: DuplicateGroup[]
  onRemove: (item: DuplicateItem) => void
}

/** Aviso de possíveis lançamentos repetidos, com botão para excluir só o que está sobrando. */
export default function DuplicatesPanel({ groups, onRemove }: Props) {
  if (groups.length === 0) return null
  return (
    <details className="duplicates-panel" open>
      <summary><AlertTriangle size={16} /> {groups.length === 1 ? 'Encontrei 1 possível repetição que pode estar' : `Encontrei ${groups.length} possíveis repetições que podem estar`} inflando os totais</summary>
      <p className="duplicates-help">Confira cada caso. Só o item marcado como <strong>repetido</strong> tem o botão de excluir; o que está marcado como <strong>fica</strong> não é mexido.</p>
      {groups.map((group) => (
        <div className="duplicates-group" key={group.key}>
          <p className="duplicates-reason">{group.reason}</p>
          {group.items.map((item) => (
            <div className={`duplicates-item${item.keep ? ' duplicates-keep' : ''}`} key={`${item.collection}:${item.id}`}>
              <span><strong>{item.title}</strong><small>{item.detail}</small></span>
              {item.keep
                ? <span className="duplicates-tag">fica</span>
                : <button className="ghost-button danger-hover" type="button" onClick={() => onRemove(item)}><Trash2 size={14} />Excluir repetido</button>}
            </div>
          ))}
        </div>
      ))}
    </details>
  )
}
