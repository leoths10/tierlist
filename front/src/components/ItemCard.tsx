import { useSortable } from '@dnd-kit/sortable'
import type { Item } from '../types'

type Props = {
  item: Item
  editable: boolean
  onDelete?: (item: Item) => void
}

/** Rendu visuel seul — réutilisé par la carte sortable et par l'overlay de drag. */
export function ItemCardBody({ item, editable, onDelete }: Props) {
  return (
    <div className="dnd-none group relative h-20 w-20 overflow-hidden rounded-md border border-slate-700 bg-slate-800 shadow">
      {item.image_url ? (
        <img src={item.image_url} alt={item.label} className="h-full w-full object-cover" draggable={false} />
      ) : (
        <div className="flex h-full w-full items-center justify-center p-1 text-center text-xs font-medium text-slate-300">
          {item.label}
        </div>
      )}

      {item.image_url && (
        <span className="absolute inset-x-0 bottom-0 truncate bg-black/70 px-1 py-0.5 text-center text-[10px] text-slate-200">
          {item.label}
        </span>
      )}

      {editable && onDelete && (
        <button
          onClick={() => onDelete(item)}
          onPointerDown={(event) => event.stopPropagation()}
          className="absolute right-0.5 top-0.5 hidden h-5 w-5 items-center justify-center rounded bg-black/70 text-xs text-red-400 group-hover:flex"
          title="Supprimer l'item"
        >
          ×
        </button>
      )}
    </div>
  )
}

export default function ItemCard({ item, editable, onDelete }: Props) {
  const { attributes, listeners, setNodeRef, isDragging } = useSortable({
    id: item.id,
    disabled: !editable,
  })

  return (
    <div
      ref={setNodeRef}
      style={{
        // Aucune translation : la carte reste à sa place en simple empreinte,
        // c'est le DragOverlay qui suit le pointeur. La déplacer ferait bouger
        // le layout et fausserait les mesures des zones de dépôt.
        opacity: isDragging ? 0.35 : 1,
        pointerEvents: isDragging ? 'none' : undefined,
      }}
      {...attributes}
      {...listeners}
      className={editable ? 'cursor-grab active:cursor-grabbing' : undefined}
    >
      <ItemCardBody item={item} editable={editable} onDelete={onDelete} />
    </div>
  )
}
