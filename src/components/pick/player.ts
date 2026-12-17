'use client'
// A browser's identity in Pick for Me rooms: no account needed, just a random id and a name
const ID_KEY = 'pick-player-id'
const NAME_KEY = 'pick-name'

export const playerId = () => {
  let id = localStorage.getItem(ID_KEY)
  if (!id) {
    id = crypto.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36)
    localStorage.setItem(ID_KEY, id)
  }
  return id
}

export const savedName = () => localStorage.getItem(NAME_KEY) || ''
export const saveName = (name: string) => localStorage.setItem(NAME_KEY, name)
