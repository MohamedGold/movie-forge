import { Film } from './interfaces'

// Titles opened on this device, newest first (no account needed)
const KEY = 'recently-viewed'
const MAX = 20

export const readRecent = (): Film[] => {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]')
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

export const addRecent = (film: Film) => {
  // only what a card needs: the full record (cast, seasons) would fill the storage
  const { id, mediaType, title, posterPath, coverPath, genreIds, rating, views, releaseDate, originCountry, originalLanguage, description } = film
  const slim = { id, mediaType, title, posterPath, coverPath, genreIds, rating, views, releaseDate, originCountry, originalLanguage, description, seasons: [] }
  const rest = readRecent().filter((f) => !(f.id === id && f.mediaType === mediaType))
  try {
    localStorage.setItem(KEY, JSON.stringify([slim, ...rest].slice(0, MAX)))
  } catch {} // private mode or full storage: the row just stays as it was
}

export const clearRecent = () => localStorage.removeItem(KEY)
