import { Film } from '@/interfaces'
import { PickFilters } from '@/api/tmdb-api'
import { getDb } from './mongodb'

// A Pick for Me room with friends. Lives in MongoDB; Atlas deletes it a day after it was made.
export type RoomFilm = Omit<Film, 'seasons'>
export type Player = { id: string; name: string }
export type RoomDoc = {
  _id: string // the code in the link
  hostId: string
  filters: PickFilters
  players: Player[]
  status: 'lobby' | 'voting' | 'done'
  round: number
  candidates: RoomFilm[]
  votes: Record<string, number> // player id -> film id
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
  players: { name: string; voted: boolean; isHost: boolean; isMe: boolean }[]
  status: RoomDoc['status']
  round: number
  candidates: RoomFilm[]
  votesByFilm: Record<number, number> | null // only once the result is in
  winnerId: number | null
  tiedIds: number[]
}

export const MAX_PLAYERS = 12
export const CANDIDATES = 5

export const rooms = async () => {
  const col = (await getDb()).collection<RoomDoc>('rooms')
  // Atlas removes a room once expiresAt passes; creating an existing index is a no-op
  await col.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })
  return col
}

export const cleanId = (v: unknown) =>
  typeof v === 'string' && /^[A-Za-z0-9-]{8,64}$/.test(v) ? v : null
export const cleanName = (v: unknown) =>
  typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, 20) : ''
export const cleanCode = (v: unknown) =>
  typeof v === 'string' && /^[A-Z2-9]{5}$/.test(v.toUpperCase()) ? v.toUpperCase() : null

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

export const view = (room: RoomDoc, me: string | null): RoomView => ({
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
  })),
  status: room.status,
  round: room.round,
  candidates: room.candidates,
  votesByFilm:
    room.status === 'done'
      ? Object.values(room.votes).reduce<Record<number, number>>((acc, id) => {
          acc[id] = (acc[id] ?? 0) + 1
          return acc
        }, {})
      : null,
  winnerId: room.status === 'done' ? room.winnerId : null,
  tiedIds: room.status === 'done' ? room.tiedIds : [],
})
