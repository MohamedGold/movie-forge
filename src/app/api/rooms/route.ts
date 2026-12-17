import { getServerSession } from 'next-auth'
import { NextRequest, NextResponse } from 'next/server'
import { authOptions } from '@/lib/auth'
import { MediaType } from '@/types'
import { cleanId, cleanName, newCode, roomCard, rooms, view, RoomDoc } from '@/lib/rooms'

export const dynamic = 'force-dynamic'

// The rooms this browser's player is in, newest first (they expire after a day anyway)
export async function GET(req: NextRequest) {
  const me = cleanId(req.nextUrl.searchParams.get('me'))
  if (!me) return NextResponse.json({ rooms: [] })
  try {
    const found = await (await rooms()).find({ 'players.id': me }).sort({ expiresAt: -1 }).limit(10).toArray()
    return NextResponse.json({ rooms: found.map((r) => roomCard(r, me)) })
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: 'Could not reach the database' }, { status: 503 })
  }
}

// Create a room; the creator joins as host
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  const playerId = cleanId(body?.playerId)
  const name = cleanName(body?.name)
  const mediaType: MediaType = body?.filters?.mediaType === 'tv' ? 'tv' : 'movie'
  const genres = Array.isArray(body?.filters?.genres)
    ? body.filters.genres.filter((g: unknown) => Number.isInteger(g)).slice(0, 10)
    : []
  if (!playerId || !name) return NextResponse.json({ error: 'Name required' }, { status: 400 })
  const source = body?.filters?.source === 'lists' ? 'lists' : 'discover'
  // the email comes from the session, never from the browser
  const email = (await getServerSession(authOptions))?.user?.email?.toLowerCase()
  if (source === 'lists' && !email) {
    return NextResponse.json({ error: 'Sign in to pick from your lists' }, { status: 401 })
  }

  try {
    const col = await rooms()
    for (let attempt = 0; attempt < 5; attempt++) {
      const room: RoomDoc = {
        _id: newCode(),
        hostId: playerId,
        filters: { mediaType, genres, recent: !!body?.filters?.recent, source },
        players: [{ id: playerId, name, ...(email && { email }) }],
        status: 'lobby',
        round: 0,
        candidates: [],
        votes: {},
        winnerId: null,
        tiedIds: [],
        expiresAt: new Date(Date.now() + 24 * 3600 * 1000),
      }
      try {
        await col.insertOne(room)
        return NextResponse.json(view(room, playerId))
      } catch (e: any) {
        if (e?.code !== 11000) throw e // 11000: that code is taken, try another
      }
    }
    throw new Error('no free code')
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: 'Could not reach the database' }, { status: 503 })
  }
}
