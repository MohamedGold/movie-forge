// The last searches on this device, newest first (localStorage)
const KEY = 'recent-searches'
const MAX = 5

export const readSearches = (): string[] => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]')
    return Array.isArray(v) ? v.filter((s) => typeof s === 'string').slice(0, MAX) : []
  } catch {
    return []
  }
}

const write = (list: string[]) => localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)))

export const addSearch = (query: string) => {
  const q = query.trim().replace(/\s+/g, ' ')
  if (q) write([q, ...readSearches().filter((s) => s.toLowerCase() !== q.toLowerCase())])
}

export const removeSearch = (query: string) => write(readSearches().filter((s) => s !== query))
export const clearSearches = () => localStorage.removeItem(KEY)
