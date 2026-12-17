import { getGenres } from '@/api/tmdb-api'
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
  const { mediaType, genres: ids, recent } = room.filters
  const all = ids.length ? await getGenres(mediaType).catch(() => []) : []
  const genres = ids.map((g) => all.find((x) => x.id === g)?.name).filter(Boolean) as string[]
  return {
    room,
    host: room.players.find((p) => p.id === room!.hostId)?.name ?? 'A friend',
    what: mediaType === 'tv' ? 'a show' : 'a movie',
    details: [
      mediaType === 'tv' ? 'TV shows' : 'Movies',
      genres.length ? genres.join(', ') : 'any genre',
      recent ? 'new releases' : '',
    ]
      .filter(Boolean)
      .join(' · '),
  }
}
