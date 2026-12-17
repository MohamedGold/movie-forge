import { getServerSession } from 'next-auth'
import { NextRequest, NextResponse } from 'next/server'
import { authOptions } from '@/lib/auth'
import {
  MAX_PLAYERS,
  chooseCandidates,
  cleanCode,
  cleanFilters,
  cleanId,
  cleanName,
  rooms,
  tally,
  view,
  viewWithTitles,
} from '@/lib/rooms'

export const dynamic = 'force-dynamic'

type Ctx = { params: { code: string } }

const fail = (error: string, status: number) => NextResponse.json({ error }, { status })

// The host deletes the room for everyone
export async function DELETE(req: NextRequest, { params }: Ctx) {
  const code = cleanCode(params.code)
  const me = cleanId(req.nextUrl.searchParams.get('me'))
  if (!code || !me) return fail('Room not found', 404)
  try {
    const { deletedCount } = await (await rooms()).deleteOne({ _id: code, hostId: me })
    return deletedCount ? NextResponse.json({ ok: true }) : fail('Only the host can delete the room', 403)
  } catch (e) {
    console.error(e)
    return fail('Could not reach the database', 503)
  }
}

// Every phone in the room polls this every couple of seconds
export async function GET(req: NextRequest, { params }: Ctx) {
  const code = cleanCode(params.code)
  if (!code) return fail('Room not found', 404)
  try {
    const room = await (await rooms()).findOne({ _id: code })
    if (!room) return fail('Room not found', 404)
    return NextResponse.json(await viewWithTitles(room, cleanId(req.nextUrl.searchParams.get('me'))))
  } catch (e) {
    console.error(e)
    return fail('Could not reach the database', 503)
  }
}

// join | start | vote | reveal | again
export async function POST(req: NextRequest, { params }: Ctx) {
  const code = cleanCode(params.code)
  const body = await req.json().catch(() => null)
  const me = cleanId(body?.playerId)
  if (!code) return fail('Room not found', 404)
  if (!me) return fail('Bad player', 400)

  try {
    const col = await rooms()
    const room = await col.findOne({ _id: code })
    if (!room) return fail('Room not found', 404)
    const isPlayer = room.players.some((p) => p.id === me)

    switch (body?.action) {
      case 'join': {
        const name = cleanName(body?.name)
        if (!name) return fail('Name required', 400)
        // a lists room needs everyone's account, so their My List can join the pool
        const email = (await getServerSession(authOptions))?.user?.email?.toLowerCase()
        if (room.filters.source === 'lists' && !email) return fail('Sign in first', 401)
        if (isPlayer) {
          await col.updateOne(
            { _id: code, 'players.id': me },
            { $set: { 'players.$.name': name, ...(email && { 'players.$.email': email }) } }
          )
        } else {
          if (room.players.length >= MAX_PLAYERS) return fail('This room is full', 409)
          await col.updateOne({ _id: code }, { $push: { players: { id: me, name, ...(email && { email }) } } })
        }
        break
      }

      case 'start':
      case 'again': {
        if (me !== room.hostId) return fail('Only the host can start', 403)
        if (room.players.length < 2) return fail('Wait for at least one friend to join', 409)
        const films = await chooseCandidates(room)
        if (films.length < 2) return fail('No titles match these filters', 422)
        await col.updateOne(
          { _id: code },
          {
            $set: {
              status: 'voting',
              candidates: films,
              votes: {},
              winnerId: null,
              tiedIds: [],
            },
            $inc: { round: 1 },
          }
        )
        break
      }

      case 'vote': {
        const filmId = Number(body?.filmId)
        if (!isPlayer) return fail('Join the room first', 403)
        if (room.status !== 'voting') return fail('Voting is closed', 409)
        if (!room.candidates.some((c) => c.id === filmId)) return fail('Bad choice', 400)
        // set only this player's vote, so two votes at the same moment can't overwrite each other
        await col.updateOne(
          { _id: code, status: 'voting', round: room.round },
          { $set: { [`votes.${me}`]: filmId } }
        )
        const now = await col.findOne({ _id: code })
        // the last vote closes the round
        if (now && now.status === 'voting' && now.players.every((p) => p.id in now.votes)) {
          await col.updateOne(
            { _id: code, status: 'voting', round: now.round },
            { $set: { status: 'done', ...tally(now) } }
          )
        }
        break
      }

      // the host picks new filters: the room goes back to the lobby, everyone stays in
      case 'filters': {
        if (me !== room.hostId) return fail('Only the host can change the filters', 403)
        const filters = cleanFilters(body?.filters)
        if (filters.source === 'lists' && !(await getServerSession(authOptions))?.user?.email) {
          return fail('Sign in to pick from your lists', 401)
        }
        await col.updateOne(
          { _id: code },
          { $set: { filters, status: 'lobby', candidates: [], votes: {}, winnerId: null, tiedIds: [] } }
        )
        break
      }

      case 'reveal': {
        // the host can close voting when someone is gone for good
        if (me !== room.hostId) return fail('Only the host can reveal', 403)
        if (room.status !== 'voting' || !Object.keys(room.votes).length) return fail('No votes yet', 409)
        await col.updateOne(
          { _id: code, status: 'voting', round: room.round },
          { $set: { status: 'done', ...tally(room) } }
        )
        break
      }

      default:
        return fail('Unknown action', 400)
    }

    const updated = await col.findOne({ _id: code })
    return NextResponse.json(await viewWithTitles(updated!, me))
  } catch (e) {
    console.error(e)
    return fail('Could not reach the database', 503)
  }
}
