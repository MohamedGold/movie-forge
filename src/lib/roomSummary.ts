import { ANIME, getGenres } from '@/api/tmdb-api'
import { filtersSummary } from '@/components/pick/summary'
import { rooms, cleanCode, RoomDoc } from './rooms'

// What a shared room link says about itself: who invites, and what's being picked
export const roomSummary = async (code: string) => {
  const id = cleanCode(code)
  if (!id) return null
  let room: RoomDoc | null = null
  try {
    room = await (await rooms()).findOne({ _id: id })
  } catch {
    return null
  }
  if (!room) return null
  const { mediaType, genres: ids } = room.filters
  const all = ids.length ? await getGenres(mediaType).catch(() => []) : []
  return {
    room,
    host: room.players.find((p) => p.id === room!.hostId)?.name ?? 'A friend',
    what: ids.includes(ANIME) ? 'an anime' : mediaType === 'tv' ? 'a show' : 'a movie',
    details: filtersSummary(room.filters, all),
  }
}
