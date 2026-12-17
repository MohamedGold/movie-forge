import { NextRequest, NextResponse } from 'next/server'
import { getDb } from '@/lib/mongodb'

export const dynamic = 'force-dynamic'

type CacheDoc = { _id: string; keys: string[]; q?: string; at: Date }
const DAY = 24 * 3600 * 1000
const TRAILER = /trailer|teaser|\bpv\b|promo|preview|予告|tráiler|bande[- ]annonce|fragman|예고편|اعلان|إعلان|برومو|تريلر/i
const NOT_TRAILER = /episode|\bep\.? ?\d|full (movie|episode|anime|series)|eng(lish)? (sub|dub)|reaction|review|explained|breakdown|recap|ending|opening|\bost\b|fan[- ]?made|concept|gameplay|game ?trailers|\bvideo ?game|الحلقة|مراجعة/i
// "trailer" in the title's own language: an Egyptian film's trailer is titled اعلان, not trailer
const TRAILER_WORD: Record<string, string> = { ar: 'اعلان', ja: 'PV', ko: '예고편', es: 'tráiler', fr: 'bande annonce', tr: 'fragman' }

// lower case, no punctuation, Arabic letter variants folded, so "كريبتو" matches "فيلم كريبتو | الإعلان"
const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[إأآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[\u064B-\u0652]/g, '') // harakat
    .replace(new RegExp('[^\\p{L}\\p{N}]+', 'gu'), ' ')
    .trim()
// a one-word name ("Snack", "تصبيرة") also turns up ads and clips: those videos must say they're about a film or show
const SCREEN_WORD = /film|movie|series|season|anime|cinema|فيلم|مسلسل|سينما|映画|アニメ|영화|드라마/i

// the part of a name a video title will carry: before any subtitle, at most 3 words
const nameKey = (name: string) => norm(name.split(/[:\-–(|]/)[0]).split(' ').slice(0, 3).join(' ')

// YouTube search for a title's trailer, used when the trailers TMDB lists can't play here.
// Built from TMDB's own record of the title (original name and language), so an Egyptian
// "Crypto" isn't mixed up with a foreign one. The free quota is about 100 searches a day,
// so each title+country is cached for a month.
export async function GET(req: NextRequest) {
  const type = req.nextUrl.searchParams.get('type') === 'tv' ? 'tv' : 'movie'
  const tmdbId = Number(req.nextUrl.searchParams.get('id'))
  const key = process.env.YOUTUBE_API_KEY
  if (!Number.isInteger(tmdbId) || tmdbId <= 0 || !key) return NextResponse.json({ keys: [] })
  const region = /^[A-Z]{2}$/.test(req.headers.get('x-vercel-ip-country') ?? '') ? req.headers.get('x-vercel-ip-country')! : ''
  const id = `${type}|${tmdbId}|${region}`

  let col
  try {
    col = (await getDb()).collection<CacheDoc>('trailerSearches')
    await col.createIndex({ at: 1 }, { expireAfterSeconds: (30 * DAY) / 1000 })
    const hit = await col.findOne({ _id: id })
    if (hit) return NextResponse.json({ keys: hit.keys, q: hit.q })
  } catch {
    col = null // no cache today: still search
  }

  try {
    const tmdb = await fetch(
      `${process.env.NEXT_PUBLIC_TMDB_API_URL}/${type}/${tmdbId}?api_key=${process.env.NEXT_PUBLIC_TMDB_API_KEY}`
    ).then((r) => (r.ok ? r.json() : null))
    if (!tmdb) return NextResponse.json({ keys: [] })
    const title: string = tmdb.title ?? tmdb.name ?? ''
    const original: string = tmdb.original_title ?? tmdb.original_name ?? title
    const lang: string = tmdb.original_language ?? 'en'
    const year = String(tmdb.release_date ?? tmdb.first_air_date ?? '').slice(0, 4)
    const local = lang !== 'en' && original && original !== title
    // the original-language search first; the English name only if that finds nothing (each costs quota)
    const queries = local ? [`${original} ${year} ${TRAILER_WORD[lang] ?? 'trailer'}`, `${title} ${year} trailer`] : [`${title} ${year} trailer`]
    const names = Array.from(new Set([nameKey(title), nameKey(original)].filter(Boolean)))
    let keys: string[] = []
    for (const q of queries) {
      const url = new URL('https://www.googleapis.com/youtube/v3/search')
      Object.entries({
        part: 'snippet', // titles, to keep real trailers of this title only (same quota cost as id)
        type: 'video',
        videoEmbeddable: 'true', // only videos allowed to play inside other sites
        maxResults: '15',
        q: q.replace(/\s+/g, ' ').trim(),
        key,
        ...(lang.length === 2 && { relevanceLanguage: lang }),
        ...(region && { regionCode: region }),
      }).forEach(([k, v]) => url.searchParams.set(k, v))
      const res = await fetch(url)
      if (!res.ok) return NextResponse.json({ keys: [] }) // quota used up or bad key: the modal falls back
      // search also turns up whole episodes, reviews, and other films with the same name:
      // keep videos that call themselves a trailer and carry this title's name
      const data = await res.json()
      keys = (data.items ?? [])
        .filter((i: any) => {
          const t = String(i.snippet?.title ?? '')
          return (
            TRAILER.test(t) &&
            !NOT_TRAILER.test(t) &&
            names.some((n) => ` ${norm(t)} `.includes(` ${n} `) && (n.includes(' ') || SCREEN_WORD.test(t)))
          )
        })
        .map((i: any) => i.id?.videoId)
        .filter(Boolean)
        .slice(0, 8)
      if (keys.length) break
    }
    // q: the search in the title's own language, for the "Search on YouTube" link
    await col?.updateOne({ _id: id }, { $set: { keys, q: queries[0], at: new Date() } }, { upsert: true }).catch(() => {})
    return NextResponse.json({ keys, q: queries[0] })
  } catch {
    return NextResponse.json({ keys: [] })
  }
}
