import axios from 'axios'

const TOKEN_KEY = 'tierlist.token'

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

export const api = axios.create({
  baseURL: '/api',
  headers: { Accept: 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = tokenStore.get()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Un 401 signifie que le token est mort : on nettoie pour éviter les boucles.
    if (error.response?.status === 401) {
      tokenStore.clear()
    }
    return Promise.reject(error)
  },
)

/** Extrait un message lisible d'une erreur de validation Laravel. */
export function apiError(error: unknown, fallback = 'Une erreur est survenue.'): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { message?: string; errors?: Record<string, string[]> }
      | undefined
    const firstError = data?.errors ? Object.values(data.errors)[0]?.[0] : undefined
    return firstError ?? data?.message ?? fallback
  }
  return fallback
}
