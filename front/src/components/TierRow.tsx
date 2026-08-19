import { useDroppable } from '@dnd-kit/core'
import { SortableContext, rectSortingStrategy } from '@dnd-kit/sortable'
import ItemCard from './ItemCard'
import { containerDroppableId } from '../types'
import type { Item, Tier } from '../types'

type Props = {
  tier: Tier
  items: Item[]
  editable: boolean
  /** Zone actuellement visée par le drag (piloté par la page, pas par isOver). */
  isTarget: boolean
  onDeleteItem: (item: Item) => void
  onEditTier: (tier: Tier) => void
  onDeleteTier: (tier: Tier) => void
}

export default function TierRow({
  tier,
  items,
  editable,
  isTarget,
  onDeleteItem,
  onEditTier,
  onDeleteTier,
}: Props) {
  const { setNodeRef } = useDroppable({ id: containerDroppableId(tier.id) })

  // Texte foncé sur les fonds de rang clairs, qui sont la norme sur ce type de grille.
  const labelStyle = { backgroundColor: tier.color }

  return (
    <div className="flex overflow-hidden rounded-lg border border-slate-800">
      <div
        style={labelStyle}
        className="flex w-24 shrink-0 flex-col items-center justify-center gap-1 self-stretch p-2 text-center"
      >
        <span className="break-words text-lg font-bold text-slate-900">{tier.label}</span>
        {editable && (
          <span className="flex gap-1">
            <button
              onClick={() => onEditTier(tier)}
              className="rounded bg-black/20 px-1.5 text-[10px] text-slate-900 hover:bg-black/35"
              title="Renommer / changer la couleur"
            >
              modifier
            </button>
            <button
              onClick={() => onDeleteTier(tier)}
              className="rounded bg-black/20 px-1.5 text-[10px] text-slate-900 hover:bg-black/35"
              title="Supprimer le rang"
            >
              ×
            </button>
          </span>
        )}
      </div>

      <SortableContext items={items.map((item) => item.id)} strategy={rectSortingStrategy}>
        {/* min-h calée sur une carte (80px) + padding, pour qu'une ligne ne change
            pas de hauteur quand on lui retire ou ajoute son premier item. */}
        <div
          ref={setNodeRef}
          className={`flex min-h-[6rem] flex-1 flex-wrap content-start gap-2 p-2 transition-colors ${
            isTarget ? 'bg-indigo-500/20 ring-2 ring-inset ring-indigo-400' : 'bg-slate-900/40'
          }`}
        >
          {items.map((item) => (
            <ItemCard key={item.id} item={item} editable={editable} onDelete={onDeleteItem} />
          ))}
          {items.length === 0 && (
            <span className="self-center px-2 text-xs text-slate-600">Dépose des items ici</span>
          )}
        </div>
      </SortableContext>
    </div>
  )
}
