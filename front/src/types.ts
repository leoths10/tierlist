export type User = {
  id: number
  name: string
  email: string
}

export type Item = {
  id: number
  tier_list_id: number
  tier_id: number | null
  label: string
  image_path: string | null
  image_url: string | null
  position: number
}

export type Tier = {
  id: number
  tier_list_id: number
  label: string
  color: string
  position: number
}

export type TierListSummary = {
  id: number
  slug: string
  title: string
  description: string | null
  is_public: boolean
  items_count?: number
  updated_at: string
}

export type TierListDetail = TierListSummary & {
  user_id: number
  tiers: Tier[]
  items: Item[]
  user?: { id: number; name: string }
  can_edit: boolean
}

/** Identifiant de zone de dépôt : un rang, ou le pool d'items non classés. */
export const POOL_ID = 'pool'
export type ContainerId = number | typeof POOL_ID

/**
 * Les zones de dépôt sont enregistrées auprès de dnd-kit sous un id préfixé,
 * pour ne jamais les confondre avec les ids de cartes (de simples nombres).
 */
export const CONTAINER_PREFIX = 'container:'

export function containerDroppableId(container: ContainerId): string {
  return `${CONTAINER_PREFIX}${container}`
}

/** Inverse de containerDroppableId ; null si l'id n'est pas celui d'un conteneur. */
export function parseContainerId(id: string): ContainerId | null {
  if (!id.startsWith(CONTAINER_PREFIX)) return null
  const raw = id.slice(CONTAINER_PREFIX.length)
  return raw === POOL_ID ? POOL_ID : Number(raw)
}
