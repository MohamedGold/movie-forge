import { NextRequest, NextResponse } from 'next/server'
import { getDb } from '@/lib/mongodb'

export const dynamic = 'force-dynamic'

type CacheDoc = { _id: string; keys: string[]; at: Date }
const DAY = 24 * 3600 * 1000
const TRAILER = /trailer|teaser|\bpv\b|promo|preview|予告|tráiler|bande[- ]annonce|اعلان|إعلان|برومو/i
const NOT_TRAILER = /episode|\bep\.? ?\d|full (movie|episode|anime|series)|eng(lish)? (sub|dub)|reaction|review|explained|breakdown|recap|ending|opening|\bost\b|fan[- ]?made|concept/i

// YouTube search for a title's trailer, used when the trailers TMDB lists can't play here.
// The free YouTube quota is about 100 searches a day, so each query+country is cached for a month.
export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get('q') ?? '').replace(/\s+/g, ' ').trim().slice(0, 150)
  const key = process.env.YOUTUBE_API_KEY
  if (!q || !key) return NextResponse.json({ keys: [] })
  // results that play in the viewer's country; Vercel tells us where the request came from
  const region = /^[A-Z]{2}$/.test(req.headers.get('x-vercel-ip-country') ?? '') ? req.headers.get('x-vercel-ip-country')! : ''
  const id = `${q.toLowerCase()}|${region}`

  let col
  try {
    col = (await getDb()).collection<CacheDoc>('trailerSearches')
    await col.createIndex({ at: 1 }, { expireAfterSeconds: 30 * DAY / 1000 })
    const hit = await col.findOne({ _id: id })
    if (hit) return NextResponse.json({ keys: hit.keys })
  } catch {
    col = null // no cache today: still search
  }

  const url = new URL('https://www.googleapis.com/youtube/v3/search')
  Object.entries({
    part: 'snippet', // titles, to keep real trailers only (same quota cost as id)
    type: 'video',
    videoEmbeddable: 'true', // only videos allowed to play inside other sites
    maxResults: '15',
    q,
    key,
    ...(region && { regionCode: region }),
  }).forEach(([k, v]) => url.searchParams.set(k, v))
  try {
    const res = await fetch(url)
    if (!res.ok) return NextResponse.json({ keys: [] }) // quota used up or bad key: the modal falls back
    const data = await res.json()
    // search also turns up whole episodes, reactions and reviews: keep what calls itself a trailer
    const keys: string[] = (data.items ?? [])
      .filter((i: any) => {
        const t = String(i.snippet?.title ?? '')
        return TRAILER.test(t) && !NOT_TRAILER.test(t)
      })
      .map((i: any) => i.id?.videoId)
      .filter(Boolean)
      .slice(0, 8)
    await col?.updateOne({ _id: id }, { $set: { keys, at: new Date() } }, { upsert: true }).catch(() => {})
    return NextResponse.json({ keys })
  } catch {
    return NextResponse.json({ keys: [] })
  }
}
