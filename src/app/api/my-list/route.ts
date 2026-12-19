import { getServerSession } from 'next-auth'
import { NextRequest, NextResponse } from 'next/server'
import { authOptions } from '@/lib/auth'
import { getDb } from '@/lib/mongodb'
import { Film } from '@/interfaces'

export const dynamic = 'force-dynamic'

const MAX_ITEMS = 500

type Item = Pick<
  Film,
  'id' | 'mediaType' | 'title' | 'posterPath' | 'genreIds' | 'rating' | 'views' | 'releaseDate' | 'originalLanguage' | 'watched' | 'remind' | 'originCountry'
>
type ListDoc = { _id: string; items: Item[]; updatedAt: Date }

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '')
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0)

// Keep only what a card shows: the body comes from the browser and can't be trusted
const clean = (raw: any): Item | null => {
  if (!raw || !Number.isInteger(raw.id) || raw.id <= 0) return null
  if (raw.mediaType !== 'movie' && raw.mediaType !== 'tv') return null
  return {
    id: raw.id,
    mediaType: raw.mediaType,
    title: str(raw.title, 300),
    posterPath: str(raw.posterPath, 200),
    genreIds: Array.isArray(raw.genreIds)
      ? raw.genreIds.filter(Number.isInteger).slice(0, 10)
      : [],
    rating: num(raw.rating),
    views: num(raw.views),
    releaseDate: str(raw.releaseDate, 20),
    originalLanguage: str(raw.originalLanguage, 10), // tells anime (ja) from other animation
    originCountry: Array.isArray(raw.originCountry) ? raw.originCountry.filter((c: unknown) => typeof c === 'string' && /^[A-Z]{2}$/.test(c)).slice(0, 5) : [],
    ...(raw.remind === true && { remind: true }),
  }
}

const addCountry = async (item: Item) => {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_TMDB_API_URL}/${item.mediaType}/${item.id}?api_key=${process.env.NEXT_PUBLIC_TMDB_API_KEY}`,
      { next: { revalidate: 86400 } }
    )
    const codes = res.ok ? (await res.json()).origin_country : null
    if (Array.isArray(codes)) item.originCountry = codes.filter((c: unknown) => typeof c === 'string' && /^[A-Z]{2}$/.test(c)).slice(0, 5)
  } catch {} // saved without a country; nothing else depends on it
}

const withUser = async (
  run: (lists: Awaited<ReturnType<typeof collection>>, email: string) => Promise<void>
) => {
  const session = await getServerSession(authOptions)
  const email = session?.user?.email?.toLowerCase()
  if (!email) return NextResponse.json({ error: 'Sign in first' }, { status: 401 })
  try {
    const lists = await collection()
    await run(lists, email)
    const doc = await lists.findOne({ _id: email })
    return NextResponse.json({ items: doc?.items ?? [] })
  } catch (e) {
    console.error('my-list', e)
    return NextResponse.json({ error: 'Could not reach the database' }, { status: 503 })
  }
}

const collection = async () => (await getDb()).collection<ListDoc>('lists')

// Release dates move: re-read them for titles with a reminder, so "Out now" goes by today's date.
// Cached 6h per title by Next, so opening the list often costs TMDB nothing.
const MAX_REFRESH = 30
const refreshReminders = async (lists: Awaited<ReturnType<typeof collection>>, email: string) => {
  const doc = await lists.findOne({ _id: email })
  const reminded = (doc?.items ?? []).filter((i) => i.remind).slice(0, MAX_REFRESH)
  await Promise.all(
    reminded.map(async (item) => {
      try {
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_TMDB_API_URL}/${item.mediaType}/${item.id}?api_key=${process.env.NEXT_PUBLIC_TMDB_API_KEY}`,
          { next: { revalidate: 21600 } }
        )
        if (!res.ok) return
        const data = await res.json()
        const date = str(item.mediaType === 'movie' ? data.release_date : data.first_air_date, 20)
        if (date === item.releaseDate) return
        await lists.updateOne(
          { _id: email, items: { $elemMatch: { id: item.id, mediaType: item.mediaType } } },
          { $set: { 'items.$.releaseDate': date } }
        )
      } catch {} // keep the old date; the next load tries again
    })
  )
}

export const GET = () => withUser(refreshReminders)

// body: { items: Film[] } — adds them to the top, skipping ones already saved
export const POST = async (req: NextRequest) => {
  const body = await req.json().catch(() => null)
  const items = (Array.isArray(body?.items) ? body.items : [])
    .slice(0, MAX_ITEMS)
    .map(clean)
    .filter(Boolean) as Item[]
  if (!items.length) return NextResponse.json({ error: 'Nothing to add' }, { status: 400 })

  return withUser(async (lists, email) => {
    // movie cards don't know their country: look it up for a heart tap or two (not a whole imported list)
    if (items.length <= 5) await Promise.all(items.filter((i) => !i.originCountry?.length).map(addCountry))
    await lists.updateOne(
      { _id: email },
      { $setOnInsert: { items: [] } },
      { upsert: true }
    )
    // one atomic push per item, so quick taps on several hearts never overwrite each other;
    // reversed so the first item ends up on top
    for (const item of [...items].reverse()) {
      await lists.updateOne(
        { _id: email, items: { $not: { $elemMatch: { id: item.id, mediaType: item.mediaType } } } },
        {
          $push: { items: { $each: [item], $position: 0, $slice: MAX_ITEMS } },
          $set: { updatedAt: new Date() },
        }
      )
    }
  })
}

// body: { id, mediaType, watched?, remind? } sets those marks on one title
export const PATCH = async (req: NextRequest) => {
  const body = await req.json().catch(() => null)
  const id = body?.id
  const mediaType = body?.mediaType
  if (!Number.isInteger(id) || (mediaType !== 'movie' && mediaType !== 'tv')) {
    return NextResponse.json({ error: 'Bad id' }, { status: 400 })
  }
  return withUser(async (lists, email) => {
    await lists.updateOne(
      { _id: email, items: { $elemMatch: { id, mediaType } } },
      {
        $set: {
          ...(typeof body.watched === 'boolean' && { 'items.$.watched': body.watched }),
          ...(typeof body.remind === 'boolean' && { 'items.$.remind': body.remind }),
          updatedAt: new Date(),
        },
      }
    )
  })
}

// ?id=..&mediaType=.. removes one; no params clears the whole list
export const DELETE = (req: NextRequest) => {
  const params = req.nextUrl.searchParams
  const id = Number(params.get('id'))
  const mediaType = params.get('mediaType')
  const one = params.has('id')
  if (one && (!Number.isInteger(id) || (mediaType !== 'movie' && mediaType !== 'tv'))) {
    return NextResponse.json({ error: 'Bad id' }, { status: 400 })
  }

  return withUser(async (lists, email) => {
    await lists.updateOne(
      { _id: email },
      one
        ? { $pull: { items: { id, mediaType: mediaType as Item['mediaType'] } }, $set: { updatedAt: new Date() } }
        : { $set: { items: [], updatedAt: new Date() } }
    )
  })
}
