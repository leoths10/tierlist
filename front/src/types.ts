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
