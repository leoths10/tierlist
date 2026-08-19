import { useRef, useState } from 'react'
import { api, apiError } from '../api/client'
import type { Item } from '../types'

type Props = {
  slug: string
  onAdded: (item: Item) => void
  onError: (message: string) => void
}

export default function AddItemForm({ slug, onAdded, onError }: Props) {
  const [label, setLabel] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (!label.trim()) return

    const form = new FormData()
    form.append('label', label.trim())
    if (file) form.append('image', file)

    setBusy(true)
    try {
      const { data } = await api.post<{ data: Item }>(`/tier-lists/${slug}/items`, form)
      onAdded(data.data)
      setLabel('')
      setFile(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
    } catch (err) {
      onError(apiError(err, "Ajout de l'item impossible."))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-800 bg-slate-900/60 p-4"
    >
      <label className="flex-1 min-w-48">
        <span className="mb-1 block text-xs uppercase tracking-wide text-slate-400">Nom de l'item</span>
        <input
          value={label}
          onChange={(event) => setLabel(event.target.value)}
          placeholder="ex. Pizza margherita"
          className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-white outline-none focus:border-indigo-500"
        />
      </label>

      <label className="flex-1 min-w-48">
        <span className="mb-1 block text-xs uppercase tracking-wide text-slate-400">Image (optionnel)</span>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/gif,image/webp"
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          className="w-full text-sm text-slate-400 file:mr-3 file:rounded-md file:border-0 file:bg-slate-700 file:px-3 file:py-1.5 file:text-white"
        />
      </label>

      <button
        type="submit"
        disabled={busy}
        className="rounded-md bg-indigo-600 px-4 py-2 font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
      >
        {busy ? 'Ajout…' : 'Ajouter'}
      </button>
    </form>
  )
}
