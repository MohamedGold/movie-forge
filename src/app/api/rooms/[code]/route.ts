import { getServerSession } from 'next-auth'
import { NextRequest, NextResponse } from 'next/server'
import { authOptions } from '@/lib/auth'
import {
  MAX_PLAYERS,
  REACTIONS,
  SEEN_EVERY_MS,
  chooseCandidates,
  cleanCode,
  cleanFilters,
  cleanId,
  cleanName,
  rooms,
  tally,
  viewWithTitles,
} from '@/lib/rooms'

export const dynamic = 'force-dynamic'

type Ctx = { params: Promise<{ code: string }> }

const fail = (error: string, status: number) => NextResponse.json({ error }, { status })

// Takes a player and their vote out; if everyone left has voted, the round closes
const removePlayer = async (code: string, id: string) => {
  const col = await rooms()
  await col.updateOne({ _id: code }, { $pull: { players: { id } }, $unset: { [`votes.${id}`]: '' } })
  const now = await col.findOne({ _id: code })
  if (now?.status === 'voting' && Object.keys(now.votes).length && now.players.every((p) => p.id in now.votes)) {
    await col.updateOne({ _id: code, status: 'voting', round: now.round }, { $set: { status: 'done', ...tally(now) } })
  }
}

// The host deletes the room for everyone
export async function DELETE(req: NextRequest, { params }: Ctx) {
  const code = cleanCode((await params).code)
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
  const code = cleanCode((await params).code)
  if (!code) return fail('Room not found', 404)
  try {
    const col = await rooms()
    const room = await col.findOne({ _id: code })
    if (!room) return fail('Room not found', 404)
    const me = cleanId(req.nextUrl.searchParams.get('me'))
    // mark me as here; written at most every SEEN_EVERY_MS, not on every poll
    if (me && room.players.some((p) => p.id === me)) {
      const now = new Date()
      await col.updateOne(
        { _id: code },
        { $set: { 'players.$[p].seen': now } },
        { arrayFilters: [{ 'p.id': me, 'p.seen': { $not: { $gte: new Date(now.getTime() - SEEN_EVERY_MS) } } }] }
      )
    }
    return NextResponse.json(await viewWithTitles(room, me))
  } catch (e) {
    console.error(e)
    return fail('Could not reach the database', 503)
  }
}

// join | start | vote | react | reveal | again | filters | kick | leave
export async function POST(req: NextRequest, { params }: Ctx) {
  const code = cleanCode((await params).code)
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
            { $set: { 'players.$.name': name, 'players.$.seen': new Date(), ...(email && { 'players.$.email': email }) } }
          )
        } else {
          if (room.players.length >= MAX_PLAYERS) return fail('This room is full', 409)
          await col.updateOne({ _id: code }, { $push: { players: { id: me, name, seen: new Date(), ...(email && { email }) } } })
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
              reactions: {},
              winnerId: null,
              tiedIds: [],
            },
            $inc: { round: 1 },
          }
        )
        break
      }

      // a quick feeling about one title (😍 🔥 😴); the same one again takes it back
      case 'react': {
        const filmId = Number(body?.filmId)
        const emoji = body?.emoji
        if (!isPlayer) return fail('Join the room first', 403)
        if (room.status === 'lobby') return fail('Nothing to react to yet', 409)
        if (!room.candidates.some((c) => c.id === filmId)) return fail('Bad choice', 400)
        if (!REACTIONS.includes(emoji)) return fail('Bad reaction', 400)
        const path = `reactions.${me}.${filmId}`
        await col.updateOne(
          { _id: code, round: room.round },
          room.reactions?.[me]?.[filmId] === emoji ? { $unset: { [path]: '' } } : { $set: { [path]: emoji } }
        )
        break
      }

      case 'vote': {
        const filmId = Number(body?.filmId)
        if (!isPlayer) return fail('Join the room first', 403)
        if (room.status !== 'voting') return fail('Voting is closed', 409)
        if (!room.candidates.some((c) => c.id === filmId)) return fail('Bad choice', 400)
        // tapping my own pick again takes the vote back
        // set only this player's vote, so two votes at the same moment can't overwrite each other
        await col.updateOne(
          { _id: code, status: 'voting', round: room.round },
          room.votes[me] === filmId ? { $unset: { [`votes.${me}`]: '' } } : { $set: { [`votes.${me}`]: filmId } }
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
          { $set: { filters, status: 'lobby', candidates: [], votes: {}, reactions: {}, winnerId: null, tiedIds: [] } }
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

      // the host takes someone out, by their place in the list (the browser never sees ids)
      case 'kick': {
        if (me !== room.hostId) return fail('Only the host can remove players', 403)
        const target = room.players[Number(body?.index)]
        if (!target || target.id === room.hostId) return fail('Bad player', 400)
        await removePlayer(code, target.id)
        break
      }

      // a friend leaves; the host deletes the room instead
      case 'leave': {
        if (me === room.hostId) return fail('The host deletes the room instead', 409)
        await removePlayer(code, me)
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
