import { Film } from '@/interfaces'
import { matchesFilters, pickCandidates, PickFilters, withSeriesTags } from '@/api/tmdb-api'
import { countryName } from '@/countries'
import { isCert } from '@/ages'
import { isMinRating } from '@/ratings'
import { getDb } from './mongodb'

// A Pick for Me room with friends. Lives in MongoDB; Atlas deletes it a day after it was made.
// owners: names of the players whose My List it came from (lists rooms only)
export type RoomFilm = Omit<Film, 'seasons'> & { owners?: string[] }
export type Player = { id: string; name: string; email?: string; seen?: Date } // email stays on the server; seen: last poll
export type RoomDoc = {
  _id: string // the code in the link
  hostId: string
  filters: PickFilters
  players: Player[]
  status: 'lobby' | 'voting' | 'done'
  round: number
  candidates: RoomFilm[]
  votes: Record<string, number> // player id -> film id
  reactions?: Record<string, Record<string, string>> // player id -> film id -> emoji, this round
  winnerId: number | null
  tiedIds: number[]
  expiresAt: Date
}

// What a browser may see: other players' ids stay on the server
export type RoomView = {
  code: string
  isHost: boolean
  joined: boolean
  myVote: number | null
  filters: PickFilters
  // titles: how many of their My List titles fit the room (lists rooms, before the round starts)
  // here: has this room open right now
  players: { name: string; voted: boolean; isHost: boolean; isMe: boolean; here: boolean; titles?: number }[]
  status: RoomDoc['status']
  round: number
  candidates: RoomFilm[]
  votersByFilm: Record<number, string[]> | null // who picked what, only once the result is in
  reactions: Record<number, Record<string, number>> // film id -> emoji -> how many
  myReactions: Record<number, string>
  winnerId: number | null
  tiedIds: number[]
}

export const MAX_PLAYERS = 12
export const SEEN_EVERY_MS = 10_000 // how often a poll stamps the player as here
const AWAY_AFTER_MS = 25_000
export const CANDIDATES = 5
export const REACTIONS = ['😍', '🔥', '😴'] as const

export const rooms = async () => {
  const col = (await getDb()).collection<RoomDoc>('rooms')
  // Atlas removes a room once expiresAt passes; creating an existing index is a no-op
  await col.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })
  await col.createIndex({ 'players.id': 1 }) // "Your rooms" looks rooms up by player
  return col
}

export const cleanId = (v: unknown) =>
  typeof v === 'string' && /^[A-Za-z0-9-]{8,64}$/.test(v) ? v : null
export const cleanName = (v: unknown) =>
  typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, 20) : ''
export const cleanCode = (v: unknown) =>
  typeof v === 'string' && /^[A-Z2-9]{5}$/.test(v.toUpperCase()) ? v.toUpperCase() : null

const cleanYear = (v: unknown) => (Number.isInteger(v) && (v as number) >= 1900 && (v as number) <= 2100 ? (v as number) : undefined)

// Filters from the browser, kept to known values
export const cleanFilters = (raw: any): PickFilters => ({
  mediaType: raw?.mediaType === 'tv' ? 'tv' : 'movie',
  genres: Array.isArray(raw?.genres) ? raw.genres.filter((g: unknown) => Number.isInteger(g)).slice(0, 10) : [],
  recent: !!raw?.recent,
  source: raw?.source === 'lists' ? 'lists' : 'discover',
  ...(!raw?.recent && cleanYear(raw?.yearFrom) && { yearFrom: cleanYear(raw.yearFrom) }),
  ...(!raw?.recent && cleanYear(raw?.yearTo) && { yearTo: cleanYear(raw.yearTo) }),
  ...(raw?.source !== 'lists' && countryName(raw?.country) && !raw?.person && { country: raw.country as string }),
  ...(raw?.source !== 'lists' && !raw?.person && isCert(raw?.cert) && { cert: raw.cert as string }),
  ...(isMinRating(raw?.minRating) && { minRating: Number(raw.minRating) }),
  ...(raw?.source !== 'lists' &&
    Number.isInteger(raw?.person?.id) &&
    raw.person.id > 0 && { person: { id: raw.person.id as number, name: String(raw.person.name ?? '').replace(/\s+/g, ' ').trim().slice(0, 40) || 'this actor' } }),
})

const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789' // no 0/O, 1/I/L
export const newCode = () =>
  Array.from({ length: 5 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('')

export const toRoomFilm = ({ seasons, ...film }: Film): RoomFilm => film

// Most votes wins; a tie is settled here once so every phone shows the same winner
export const tally = (room: Pick<RoomDoc, 'candidates' | 'votes'>) => {
  const counts = new Map<number, number>()
  Object.values(room.votes).forEach((id) => counts.set(id, (counts.get(id) ?? 0) + 1))
  const top = Math.max(0, ...counts.values())
  const tiedIds = room.candidates.map((c) => c.id).filter((id) => top > 0 && counts.get(id) === top)
  const winnerId = tiedIds[Math.floor(Math.random() * tiedIds.length)] ?? null
  return { winnerId, tiedIds: tiedIds.length > 1 ? tiedIds : [] }
}

export const view = (room: RoomDoc, me: string | null, titles?: Record<string, number>): RoomView => ({
  code: room._id,
  isHost: me === room.hostId,
  joined: room.players.some((p) => p.id === me),
  myVote: (me && room.votes[me]) || null,
  filters: room.filters,
  players: room.players.map((p) => ({
    name: p.name,
    voted: p.id in room.votes,
    isHost: p.id === room.hostId,
    isMe: p.id === me,
    here: p.id === me || (!!p.seen && Date.now() - new Date(p.seen).getTime() < AWAY_AFTER_MS),
    titles: titles?.[p.id],
  })),
  status: room.status,
  round: room.round,
  candidates: room.candidates,
  votersByFilm:
    room.status === 'done'
      ? room.players.reduce<Record<number, string[]>>((acc, p) => {
          const film = room.votes[p.id]
          if (film) (acc[film] ??= []).push(p.id === me ? 'You' : p.name)
          return acc
        }, {})
      : null,
  reactions: Object.values(room.reactions ?? {}).reduce<Record<number, Record<string, number>>>((acc, mine) => {
    for (const [film, emoji] of Object.entries(mine)) (acc[+film] ??= {})[emoji] = (acc[+film][emoji] ?? 0) + 1
    return acc
  }, {}),
  myReactions: (me && room.reactions?.[me]) || {},
  winnerId: room.status === 'done' ? room.winnerId : null,
  tiedIds: room.status === 'done' ? room.tiedIds : [],
})

const shuffle = <T,>(a: T[]) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// Each player's My List titles that fit the room's filters, and the ones they watched
const fittingLists = async (room: RoomDoc) => {
  const withAccount = room.players.filter((p) => p.email)
  const docs = await (await getDb())
    .collection<{ _id: string; items: RoomFilm[] }>('lists')
    .find({ _id: { $in: withAccount.map((p) => p.email!) } })
    .toArray()
  return Promise.all(
    withAccount.map(
      async (p) =>
        [
          p,
          // titles a player marked watched stay out
          (await withSeriesTags((docs.find((d) => d._id === p.email)?.items ?? []).filter((i) => !i.watched), room.filters)).filter((i) =>
            matchesFilters(i, room.filters)
          ),
          (docs.find((d) => d._id === p.email)?.items ?? []).filter((i) => i.watched),
        ] as const
    )
  )
}

// The room as this player sees it; in a lists lobby, with how many titles each player brings
export const viewWithTitles = async (room: RoomDoc, me: string | null) =>
  view(
    room,
    me,
    room.filters.source === 'lists' && room.status === 'lobby'
      ? Object.fromEntries((await fittingLists(room)).map(([p, items]) => [p.id, items.length]))
      : undefined
  )

// The round's titles: from everyone's My List when the room asks for it, topped up from TMDB
export const chooseCandidates = async (room: RoomDoc): Promise<RoomFilm[]> => {
  // titles from the round before go last, so asking again brings different ones when there are
  const seen = (f: { id: number }) => (room.candidates.some((c) => c.id === f.id) ? 1 : 0)
  const freshFirst = <T extends { id: number }>(films: T[]) => films.sort((a, b) => seen(a) - seen(b))
  if (room.filters.source !== 'lists') {
    return freshFirst(await pickCandidates(room.filters, CANDIDATES * 3))
      .slice(0, CANDIDATES)
      .map(toRoomFilm)
  }
  const pool = new Map<string, RoomFilm & { owners: string[] }>()
  const lists = await fittingLists(room)
  // the top-up from TMDB skips what any of you watched
  const watched = new Set(lists.flatMap(([, , w]) => w.map((i) => `${i.mediaType}-${i.id}`)))
  for (const [player, items] of lists) {
    const owner = player.name
    for (const item of items) {
      const key = `${item.mediaType}-${item.id}`
      const seen = pool.get(key)
      if (seen) seen.owners.push(owner)
      else pool.set(key, { ...item, description: '', coverPath: '', owners: [owner] })
    }
  }
  // titles more of you saved come first, the rest in random order
  const picked = shuffle([...pool.values()])
    .sort((a, b) => seen(a) - seen(b) || b.owners.length - a.owners.length)
    .slice(0, CANDIDATES)
  if (picked.length < CANDIDATES) {
    const extra = freshFirst(await pickCandidates(room.filters, CANDIDATES * 3))
    for (const f of extra) {
      if (picked.length >= CANDIDATES) break
      if (!picked.some((p) => p.id === f.id) && !watched.has(`${f.mediaType}-${f.id}`)) picked.push({ ...toRoomFilm(f), owners: [] })
    }
  }
  return picked
}

// One line of "Your rooms": enough to recognise the room and see where it stands
export type RoomCard = {
  code: string
  isHost: boolean
  host: string
  filters: PickFilters
  players: number
  voted: number
  status: RoomDoc['status']
  winner: string | null
}

export const roomCard = (room: RoomDoc, me: string): RoomCard => ({
  code: room._id,
  isHost: room.hostId === me,
  host: room.players.find((p) => p.id === room.hostId)?.name ?? '',
  filters: room.filters,
  players: room.players.length,
  voted: Object.keys(room.votes).length,
  status: room.status,
  winner: room.status === 'done' ? room.candidates.find((c) => c.id === room.winnerId)?.title ?? null : null,
})
