'use client'
import { useSyncExternalStore } from 'react'
import { Film } from './interfaces'

// Saved in the browser (localStorage): no account needed, survives closing the tab
const KEY = 'my-list'
const EMPTY: Film[] = []
const listeners = new Set<() => void>()
let cache: Film[] | null = null

const read = (): Film[] => {
  if (cache) return cache
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || '[]')
    cache = Array.isArray(parsed) ? parsed : []
  } catch {
    cache = [] // corrupted value: start over instead of crashing the page
  }
  return cache!
}

const write = (list: Film[]) => {
  cache = list
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
  } catch {
    // storage full or blocked (private mode): the list still works for this visit
  }
  listeners.forEach((l) => l())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  // keep other open tabs in sync
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null
      listener()
    }
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

const same = (a: Film, b: Film) => a.id === b.id && a.mediaType === b.mediaType

export const useMyList = () => {
  const list = useSyncExternalStore(subscribe, read, () => EMPTY)

  const has = (film: Film) => list.some((f) => same(f, film))

  const toggle = (film: Film) =>
    write(
      has(film)
        ? list.filter((f) => !same(f, film))
        : // only what a card needs; seasons can be large
          [{ ...film, seasons: [] }, ...list]
    )

  return { list, has, toggle }
}
