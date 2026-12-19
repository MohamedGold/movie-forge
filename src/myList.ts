'use client'
import { signIn, useSession } from 'next-auth/react'
import { useEffect, useSyncExternalStore } from 'react'
import { Film } from './interfaces'

// The list lives in MongoDB under the user's Google account (see /api/my-list).
// This module keeps one shared copy in memory so every heart and counter updates together.
type Status = 'loading' | 'guest' | 'ready'
type State = { status: Status; list: Film[] }

const OLD_LOCAL_KEY = 'my-list' // lists saved on the device before accounts existed
const PENDING_KEY = 'my-list-pending' // the film a guest tapped before signing in

let state: State = { status: 'loading', list: [] }
const listeners = new Set<() => void>()
const set = (next: Partial<State>) => {
  state = { ...state, ...next }
  listeners.forEach((l) => l())
}
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}
const SERVER_STATE: State = { status: 'loading', list: [] }

const same = (a: Film, b: Film) => a.id === b.id && a.mediaType === b.mediaType

const api = async (init?: RequestInit, query = '') => {
  const res = await fetch(`/api/my-list${query}`, {
    ...init,
    headers: { 'Content-Type': 'application/json' },
  })
  if (!res.ok) throw new Error(`my-list ${res.status}`)
  const { items } = (await res.json()) as { items: Film[] }
  set({ status: 'ready', list: items })
}

const readJson = (storage: Storage, key: string) => {
  try {
    return JSON.parse(storage.getItem(key) || 'null')
  } catch {
    return null
  }
}

// Runs once per sign-in: brings in the device list and the pending film, then loads the account's list
const syncAfterSignIn = async () => {
  const local = readJson(localStorage, OLD_LOCAL_KEY)
  const pending = readJson(sessionStorage, PENDING_KEY)
  const toAdd = [pending, ...(Array.isArray(local) ? local : [])].filter(Boolean)
  try {
    if (toAdd.length) {
      await api({ method: 'POST', body: JSON.stringify({ items: toAdd }) })
      localStorage.removeItem(OLD_LOCAL_KEY)
      sessionStorage.removeItem(PENDING_KEY)
    } else {
      await api()
    }
  } catch {
    set({ status: 'ready' }) // keep the page usable; the next action retries
  }
}

// Mounted once in RootLayout: follows the session and keeps the list in step with it
export const useMyListSync = () => {
  const { status } = useSession()
  useEffect(() => {
    if (status === 'authenticated') syncAfterSignIn()
    if (status === 'unauthenticated') set({ status: 'guest', list: [] })
  }, [status])

  // coming back from another tab: pick up titles added there
  useEffect(() => {
    if (status !== 'authenticated') return
    const refresh = () => document.visibilityState === 'visible' && api().catch(() => {})
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [status])
}

export const useMyList = () => {
  const { status, list } = useSyncExternalStore(subscribe, () => state, () => SERVER_STATE)

  const has = (film: Film) => list.some((f) => same(f, film))

  const toggle = async (film: Film) => {
    if (status !== 'ready') {
      sessionStorage.setItem(PENDING_KEY, JSON.stringify(film))
      signIn('google')
      return
    }
    const before = list
    const saved = has(film)
    // update the screen first, then the server; undo if the server says no
    set({ list: saved ? list.filter((f) => !same(f, film)) : [film, ...list] })
    try {
      await (saved
        ? api({ method: 'DELETE' }, `?id=${film.id}&mediaType=${film.mediaType}`)
        : api({ method: 'POST', body: JSON.stringify({ items: [film] }) }))
    } catch {
      set({ list: before })
      alert('Could not update My List. Please try again.')
    }
  }

  // marks on a saved title: watched, remind
  const mark = async (film: Film, marks: Pick<Film, 'watched' | 'remind'>) => {
    const before = list
    set({ list: list.map((f) => (same(f, film) ? { ...f, ...marks } : f)) })
    try {
      await api({ method: 'PATCH', body: JSON.stringify({ id: film.id, mediaType: film.mediaType, ...marks }) })
    } catch {
      set({ list: before })
      alert('Could not update My List. Please try again.')
    }
  }

  const clearAll = async () => {
    const before = list
    set({ list: [] })
    try {
      await api({ method: 'DELETE' })
    } catch {
      set({ list: before })
      alert('Could not clear My List. Please try again.')
    }
  }

  const setWatched = (film: Film, watched: boolean) => mark(film, { watched })
  const get = (film: Film) => list.find((f) => same(f, film))

  return { status, list, has, get, toggle, mark, setWatched, clearAll }
}
