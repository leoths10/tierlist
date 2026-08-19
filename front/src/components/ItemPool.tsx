import { useDroppable } from '@dnd-kit/core'
import { SortableContext, rectSortingStrategy } from '@dnd-kit/sortable'
import ItemCard from './ItemCard'
import { POOL_ID, containerDroppableId } from '../types'
import type { Item } from '../types'

type Props = {
  items: Item[]
  editable: boolean
  /** Zone actuellement visée par le drag (piloté par la page, pas par isOver). */
  isTarget: boolean
  onDeleteItem: (item: Item) => void
}

export default function ItemPool({ items, editable, isTarget, onDeleteItem }: Props) {
  const { setNodeRef } = useDroppable({ id: containerDroppableId(POOL_ID) })

  return (
    <section className="space-y-2">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">Items non classés</h2>
      <SortableContext items={items.map((item) => item.id)} strategy={rectSortingStrategy}>
        <div
          ref={setNodeRef}
          className={`flex min-h-[6.5rem] flex-wrap content-start gap-2 rounded-lg border border-dashed p-3 transition-colors ${
            isTarget ? 'border-indigo-400 bg-indigo-500/20' : 'border-slate-700 bg-slate-900/40'
          }`}
        >
          {items.map((item) => (
            <ItemCard key={item.id} item={item} editable={editable} onDelete={onDeleteItem} />
          ))}
          {items.length === 0 && (
            <span className="self-center px-2 text-xs text-slate-600">
              Tous les items sont classés.
            </span>
          )}
        </div>
      </SortableContext>
    </section>
  )
}
