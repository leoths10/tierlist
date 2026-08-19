import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, apiError } from '../api/client'
import type { TierListSummary } from '../types'

export default function DashboardPage() {
  const [lists, setLists] = useState<TierListSummary[]>([])
  const [title, setTitle] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api
      .get<{ data: TierListSummary[] }>('/tier-lists')
      .then(({ data }) => setLists(data.data))
      .catch((err) => setError(apiError(err)))
      .finally(() => setLoading(false))
  }, [])

  async function handleCreate(event: React.FormEvent) {
    event.preventDefault()
    if (!title.trim()) return
    try {
      const { data } = await api.post<{ data: TierListSummary }>('/tier-lists', { title })
      setLists((current) => [data.data, ...current])
      setTitle('')
    } catch (err) {
      setError(apiError(err))
    }
  }

  async function handleDelete(slug: string) {
    if (!confirm('Supprimer cette tier list ?')) return
    try {
      await api.delete(`/tier-lists/${slug}`)
      setLists((current) => current.filter((list) => list.slug !== slug))
    } catch (err) {
      setError(apiError(err))
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">Mes tier lists</h1>
        <p className="mt-1 text-sm text-slate-400">
          Crée une liste, ajoute tes items puis classe-les par glisser-déposer.
        </p>
      </div>

      <form onSubmit={handleCreate} className="flex gap-2">
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Titre de la nouvelle tier list"
          className="flex-1 rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-white outline-none focus:border-indigo-500"
        />
        <button
          type="submit"
          className="rounded-md bg-indigo-600 px-4 py-2 font-medium text-white transition hover:bg-indigo-500"
        >
          Créer
        </button>
      </form>

      {error && <p className="text-sm text-red-400">{error}</p>}

      {loading ? (
        <p className="text-slate-400">Chargement…</p>
      ) : lists.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-700 p-8 text-center text-slate-400">
          Aucune tier list pour l'instant.
        </p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {lists.map((list) => (
            <li
              key={list.id}
              className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/60 p-4"
            >
              <div className="min-w-0">
                <Link to={`/t/${list.slug}`} className="block truncate font-semibold text-white hover:text-indigo-400">
                  {list.title}
                </Link>
                <p className="mt-0.5 text-xs text-slate-500">
                  {list.items_count ?? 0} item{(list.items_count ?? 0) > 1 ? 's' : ''}
                  {list.is_public && ' · publique'}
                </p>
              </div>
              <button
                onClick={() => handleDelete(list.slug)}
                className="ml-3 shrink-0 rounded-md border border-slate-700 px-2 py-1 text-xs text-slate-400 transition hover:border-red-500 hover:text-red-400"
              >
                Supprimer
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
