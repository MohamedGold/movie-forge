import { NextRequest, NextResponse } from 'next/server'
import { getDb } from '@/lib/mongodb'

export const dynamic = 'force-dynamic'

type CacheDoc = { _id: string; keys: string[]; at: Date }
const JIKAN = 'https://api.jikan.moe/v4' // free MyAnimeList API, no key
const DAY = 24 * 3600 * 1000

const youtubeId = (v: any): string | null =>
  v?.youtube_id ?? String(v?.embed_url ?? v?.url ?? '').match(/(?:embed\/|v=|youtu\.be\/)([\w-]{11})/)?.[1] ?? null

// shortcut: per server instance only; a cold instance tries Jikan once more
let downUntil = 0 // Jikan didn't answer: don't make every trailer wait on it for a while
const jikan = async (path: string) => {
  if (Date.now() < downUntil) throw new Error('Jikan down')
  try {
    const res = await fetch(`${JIKAN}${path}`, { signal: AbortSignal.timeout(4000) })
    if (res.status >= 500) throw new Error(`Jikan ${res.status}`)
    if (!res.ok) throw Object.assign(new Error(`Jikan ${res.status}`), { soft: true })
    return res.json()
  } catch (e: any) {
    if (!e.soft) downUntil = Date.now() + 10 * 60 * 1000
    throw e
  }
}

// Every trailer and PV MyAnimeList shows for an anime. MAL often links the studio's own PV,
// which plays in countries where the English dub trailer TMDB lists is blocked.
export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get('q') ?? '').replace(/\s+/g, ' ').trim().slice(0, 150)
  const type = req.nextUrl.searchParams.get('type') === 'movie' ? 'movie' : 'tv'
  const year = Number(req.nextUrl.searchParams.get('year')) || 0
  if (!q) return NextResponse.json({ keys: [] })
  const id = `${type}|${year}|${q.toLowerCase()}`

  let col
  try {
    col = (await getDb()).collection<CacheDoc>('malTrailers')
    await col.createIndex({ at: 1 }, { expireAfterSeconds: (30 * DAY) / 1000 })
    const hit = await col.findOne({ _id: id })
    if (hit) return NextResponse.json({ keys: hit.keys })
  } catch {
    col = null
  }

  try {
    const found = await jikan(`/anime?q=${encodeURIComponent(q)}&limit=5&type=${type}`)
    const list: any[] = found.data ?? []
    // same title can have several seasons: prefer the one that started the year TMDB says
    const anime = list.find((a) => year && a.aired?.prop?.from?.year === year) ?? list[0]
    if (!anime) return NextResponse.json({ keys: [] })
    const keys = [youtubeId(anime.trailer)]
    try {
      const videos = await jikan(`/anime/${anime.mal_id}/videos`)
      for (const p of videos.data?.promo ?? []) keys.push(youtubeId(p.trailer))
    } catch {} // the main trailer alone still helps
    const unique = Array.from(new Set(keys.filter(Boolean) as string[])).slice(0, 8)
    await col?.updateOne({ _id: id }, { $set: { keys: unique, at: new Date() } }, { upsert: true }).catch(() => {})
    return NextResponse.json({ keys: unique })
  } catch {
    return NextResponse.json({ keys: [] }) // Jikan down or slow: nothing cached, try again next time
  }
}
