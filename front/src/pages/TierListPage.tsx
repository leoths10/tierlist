import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MeasuringStrategy,
  PointerSensor,
  closestCenter,
  pointerWithin,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import type {
  CollisionDetection,
  DragEndEvent,
  DragOverEvent,
  DragStartEvent,
  UniqueIdentifier,
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { api, apiError } from '../api/client'
import { POOL_ID, parseContainerId } from '../types'
import type { ContainerId, Item, Tier, TierListDetail } from '../types'
import TierRow from '../components/TierRow'
import ItemPool from '../components/ItemPool'
import { ItemCardBody } from '../components/ItemCard'
import AddItemForm from '../components/AddItemForm'

export default function TierListPage() {
  const { slug } = useParams<{ slug: string }>()
  const [list, setList] = useState<TierListDetail | null>(null)
  const [items, setItems] = useState<Item[]>([])
  const [tiers, setTiers] = useState<Tier[]>([])
  const [activeItem, setActiveItem] = useState<Item | null>(null)
  // Zone actuellement visée : sert uniquement au surlignage, pas au déplacement.
  const [overContainer, setOverContainer] = useState<ContainerId | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!slug) return
    setLoading(true)
    api
      .get<{ data: TierListDetail }>(`/tier-lists/${slug}`)
      .then(({ data }) => {
        setList(data.data)
        setTiers(data.data.tiers)
        setItems(data.data.items)
      })
      .catch((err) => setError(apiError(err, 'Tier list introuvable.')))
      .finally(() => setLoading(false))
  }, [slug])

  // Miroir de `items` lisible en synchrone depuis les handlers de drag.
  const itemsRef = useRef(items)
  useEffect(() => {
    itemsRef.current = items
  }, [items])

  const editable = list?.can_edit ?? false

  const sensors = useSensors(
    // Un petit seuil évite qu'un simple clic (ex. bouton supprimer) démarre un drag.
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const itemsByContainer = useMemo(() => {
    const map = new Map<ContainerId, Item[]>()
    map.set(POOL_ID, [])
    tiers.forEach((tier) => map.set(tier.id, []))
    items.forEach((item) => {
      const key: ContainerId = item.tier_id ?? POOL_ID
      if (!map.has(key)) map.set(key, [])
      map.get(key)!.push(item)
    })
    map.forEach((list) => list.sort((a, b) => a.position - b.position))
    return map
  }, [items, tiers])

  /** Envoie l'ordre complet au back après un déplacement. */
  const persist = useCallback(
    async (nextItems: Item[]) => {
      if (!slug) return
      const placements = [
        { tier_id: null, item_ids: idsIn(nextItems, null) },
        ...tiers.map((tier) => ({ tier_id: tier.id, item_ids: idsIn(nextItems, tier.id) })),
      ]
      setSaving(true)
      try {
        await api.patch(`/tier-lists/${slug}/items/reorder`, { placements })
      } catch (err) {
        setError(apiError(err, 'Sauvegarde impossible.'))
      } finally {
        setSaving(false)
      }
    },
    [slug, tiers],
  )

  function handleDragStart(event: DragStartEvent) {
    setActiveItem(items.find((candidate) => candidate.id === event.active.id) ?? null)
  }

  /**
   * On ne déplace RIEN pendant le survol : on mémorise seulement la zone visée.
   *
   * Déplacer les items en direct redimensionnait les lignes, ce qui modifiait les
   * mesures des zones de dépôt, ce qui changeait la zone détectée… une boucle de
   * rétroaction qui rendait le drop aléatoire sur toute la grille.
   */
  function handleDragOver(event: DragOverEvent) {
    const { over } = event
    const container = over ? resolveContainer(over.id, itemsRef.current, tiers) : null
    setOverContainer(container)
  }

  function handleDragCancel() {
    setActiveItem(null)
    setOverContainer(null)
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    setActiveItem(null)
    setOverContainer(null)
    if (!over) return

    const current = itemsRef.current
    const container = resolveContainer(over.id, current, tiers)
    if (container === null) return

    const moved = current.find((item) => String(item.id) === String(active.id))
    if (!moved) return

    const targetTierId = container === POOL_ID ? null : container

    // Tout le déplacement se joue ici, en une seule passe : on retire l'item de
    // sa liste d'origine et on le réinsère à l'endroit visé.
    const others = current
      .filter((item) => (item.tier_id ?? POOL_ID) === container && item.id !== moved.id)
      .sort((a, b) => a.position - b.position)

    // Les zones de dépôt sont les lignes entières (pas les cartes) : l'item se
    // pose donc en fin de ligne. Suffisant pour classer, et sans ambiguïté.
    const ordered = [...others, moved]
    const positions = new Map(ordered.map((item, index) => [item.id, index]))

    const next = current.map((item) =>
      item.id === moved.id
        ? { ...item, tier_id: targetTierId, position: positions.get(item.id)! }
        : positions.has(item.id)
          ? { ...item, position: positions.get(item.id)! }
          : item,
    )

    setItems(next)
    itemsRef.current = next
    void persist(next)
  }

  async function handleAdded(item: Item) {
    setItems((current) => [...current, item])
  }

  async function handleDeleteItem(item: Item) {
    if (!slug || !confirm(`Supprimer « ${item.label} » ?`)) return
    const snapshot = items
    setItems((current) => current.filter((candidate) => candidate.id !== item.id))
    try {
      await api.delete(`/tier-lists/${slug}/items/${item.id}`)
    } catch (err) {
      setItems(snapshot)
      setError(apiError(err))
    }
  }

  async function handleEditTier(tier: Tier) {
    if (!slug) return
    const label = prompt('Nom du rang', tier.label)
    if (label === null) return
    const color = prompt('Couleur (hex, ex. #ff7f7f)', tier.color)
    if (color === null) return
    try {
      const { data } = await api.patch<{ data: Tier }>(`/tier-lists/${slug}/tiers/${tier.id}`, {
        label,
        color,
      })
      setTiers((current) => current.map((candidate) => (candidate.id === tier.id ? data.data : candidate)))
    } catch (err) {
      setError(apiError(err))
    }
  }

  async function handleDeleteTier(tier: Tier) {
    if (!slug || !confirm(`Supprimer le rang « ${tier.label} » ? Ses items retournent dans le pool.`)) return
    try {
      await api.delete(`/tier-lists/${slug}/tiers/${tier.id}`)
      setTiers((current) => current.filter((candidate) => candidate.id !== tier.id))
      setItems((current) =>
        current.map((item) => (item.tier_id === tier.id ? { ...item, tier_id: null } : item)),
      )
    } catch (err) {
      setError(apiError(err))
    }
  }

  async function handleAddTier() {
    if (!slug) return
    const label = prompt('Nom du nouveau rang')
    if (!label) return
    try {
      const { data } = await api.post<{ data: Tier }>(`/tier-lists/${slug}/tiers`, { label })
      setTiers((current) => [...current, data.data])
    } catch (err) {
      setError(apiError(err))
    }
  }

  async function toggleVisibility() {
    if (!slug || !list) return
    try {
      const { data } = await api.patch<{ data: TierListDetail }>(`/tier-lists/${slug}`, {
        is_public: !list.is_public,
      })
      setList((current) => (current ? { ...current, is_public: data.data.is_public } : current))
    } catch (err) {
      setError(apiError(err))
    }
  }

  if (loading) return <p className="text-slate-400">Chargement…</p>
  if (!list) return <p className="text-red-400">{error ?? 'Tier list introuvable.'}</p>

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">{list.title}</h1>
          {list.user && !editable && (
            <p className="text-sm text-slate-500">par {list.user.name}</p>
          )}
        </div>
        {editable && (
          <div className="flex items-center gap-2 text-sm">
            {saving && <span className="text-xs text-slate-500">sauvegarde…</span>}
            <button
              onClick={toggleVisibility}
              className="rounded-md border border-slate-700 px-3 py-1.5 text-slate-300 transition hover:bg-slate-800"
            >
              {list.is_public ? 'Publique' : 'Privée'}
            </button>
            <button
              onClick={handleAddTier}
              className="rounded-md border border-slate-700 px-3 py-1.5 text-slate-300 transition hover:bg-slate-800"
            >
              + Rang
            </button>
          </div>
        )}
      </header>

      {error && <p className="text-sm text-red-400">{error}</p>}

      <DndContext
        sensors={sensors}
        collisionDetection={collisionDetection}
        // Le layout ne bouge plus pendant le geste (aucun déplacement en direct) :
        // une mesure au démarrage du drag suffit et reste valable jusqu'au lâcher.
        measuring={{ droppable: { strategy: MeasuringStrategy.WhileDragging } }}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        <div className="space-y-2">
          {tiers.map((tier) => (
            <TierRow
              key={tier.id}
              tier={tier}
              items={itemsByContainer.get(tier.id) ?? []}
              editable={editable}
              isTarget={overContainer === tier.id}
              onDeleteItem={handleDeleteItem}
              onEditTier={handleEditTier}
              onDeleteTier={handleDeleteTier}
            />
          ))}
        </div>

        <ItemPool
          items={itemsByContainer.get(POOL_ID) ?? []}
          editable={editable}
          isTarget={overContainer === POOL_ID}
          onDeleteItem={handleDeleteItem}
        />

        <DragOverlay>
          {activeItem && <ItemCardBody item={activeItem} editable={false} />}
        </DragOverlay>
      </DndContext>

      {editable && slug && <AddItemForm slug={slug} onAdded={handleAdded} onError={setError} />}
    </div>
  )
}

/**
 * Détection de collision, strictement guidée par le pointeur.
 *
 * On n'utilise PAS rectIntersection en repli : il compare les surfaces de
 * recouvrement, or le rectangle de la carte déplacée déborde sur la ligne du
 * dessus et la faisait gagner (on visait A, S était surligné). closestCenter,
 * appliqué au seul pointeur, ne souffre pas de ce biais.
 */
const collisionDetection: CollisionDetection = (args) => {
  // On ne teste que les conteneurs (rangs + pool), jamais les cartes : une carte
  // survolée renverrait sa propre zone, mesurée à sa position d'origine, ce qui
  // désignait la mauvaise ligne.
  const containers = args.droppableContainers.filter((container) =>
    isContainerId(container.id),
  )
  const scoped = { ...args, droppableContainers: containers }

  const pointerCollisions = pointerWithin(scoped)
  if (pointerCollisions.length > 0) return pointerCollisions

  // Pointeur entre deux lignes (gap/bordure) : on prend la zone dont le centre
  // est le plus proche, en raisonnant sur la position du pointeur uniquement.
  const pointer = args.pointerCoordinates
  if (!pointer) return []

  return closestCenter({
    ...args,
    collisionRect: {
      ...args.collisionRect,
      top: pointer.y,
      bottom: pointer.y,
      left: pointer.x,
      right: pointer.x,
      width: 0,
      height: 0,
    },
  })
}

/**
 * Résout l'ID dnd-kit survolé en conteneur : le pool, un rang, ou le conteneur
 * de l'item survolé. Renvoie null si l'ID n'appartient pas à cette tier list.
 *
 * dnd-kit peut transmettre les ids en chaîne : on compare donc en String()
 * plutôt qu'en strict, sinon un dépôt sur un rang n'est jamais reconnu.
 */
function resolveContainer(
  id: UniqueIdentifier,
  items: Item[],
  tiers: Tier[],
): ContainerId | null {
  // Zone de dépôt explicite (id préfixé) : c'est le cas normal.
  const container = parseContainerId(String(id))
  if (container !== null) {
    return container === POOL_ID || tiers.some((tier) => tier.id === container)
      ? container
      : null
  }

  // Sinon l'id est celui d'une carte : on prend le conteneur qui l'héberge.
  const item = items.find((candidate) => String(candidate.id) === String(id))
  return item ? (item.tier_id ?? POOL_ID) : null
}

/** Vrai pour les ids de zones de dépôt, faux pour les ids de cartes. */
function isContainerId(id: UniqueIdentifier): boolean {
  return parseContainerId(String(id)) !== null
}

function idsIn(items: Item[], tierId: number | null): number[] {
  return items
    .filter((item) => (item.tier_id ?? null) === tierId)
    .sort((a, b) => a.position - b.position)
    .map((item) => item.id)
}
