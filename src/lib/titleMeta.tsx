import { tmdbImageSrc } from '@/utilts'
import { Metadata } from 'next'
import { ImageResponse } from 'next/og'
import { notFound } from 'next/navigation'

type Kind = 'movie' | 'tv'

// one fetch per title a day: link previews and the page head share it
const getTitle = async (kind: Kind, id: string) => {
  if (!/^\d{1,9}$/.test(id)) return null
  const url = `${process.env.NEXT_PUBLIC_TMDB_API_URL}/${kind}/${id}?api_key=${process.env.NEXT_PUBLIC_TMDB_API_KEY}&append_to_response=translations`
  const res = await fetch(url, { next: { revalidate: 86400 } }).catch(() => null)
  if (res?.status === 404) return 'missing' as const
  if (!res?.ok) return null // TMDB down: the page itself still loads and retries
  return res.json()
}

const year = (d: any) => (d.release_date || d.first_air_date || '').slice(0, 4)

// The card WhatsApp, Discord and others show for a movie or show link; a wrong id gets the 404 page
export const titleMetadata = async (kind: Kind, id: string): Promise<Metadata> => {
  const d = await getTitle(kind, id)
  if (d === 'missing') notFound()
  if (!d) return {}
  // Arabic titles by their own name and overview, as the page shows them (the picture keeps English: its font has no Arabic)
  const arabic = d.original_language === 'ar'
  const name = (arabic && (d.original_title || d.original_name)) || d.title || d.name
  const overviewAr: string | undefined = arabic
    ? d.translations?.translations?.find((t: any) => t.iso_639_1 === 'ar' && t.data?.overview?.trim())?.data.overview.trim()
    : undefined
  const title = `${name}${year(d) ? ` (${year(d)})` : ''} · MovieForge`
  const description = (overviewAr || d.overview || 'Trailers, cast and where it fits in your list.').slice(0, 200)
  return {
    title,
    description,
    openGraph: { title, description, siteName: 'MovieForge', type: 'website' },
    twitter: { card: 'summary_large_image', title, description },
  }
}

export const titleImageSize = { width: 800, height: 420 } // small: WhatsApp drops heavy previews

// Backdrop, poster, title, year and rating. English title: the built-in font has no Arabic
export const titleImage = async (kind: Kind, id: string) => {
  const d = await getTitle(kind, id)
  const ok = d && d !== 'missing'
  const name: string = ok ? d.title || d.name : 'MovieForge'
  const rating = ok && d.vote_average ? `${d.vote_average.toFixed(1)}/10` : '' // the built-in font has no star
  const facts = ok ? [kind === 'tv' ? 'TV' : 'Movie', year(d), rating].filter(Boolean).join('  ·  ') : ''
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', background: '#0C0B10', color: 'white', fontFamily: 'sans-serif' }}>
        {ok && d.backdrop_path && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={tmdbImageSrc(d.backdrop_path, 'w780')} width={800} height={420} style={{ position: 'absolute', objectFit: 'cover', opacity: 0.45 }} alt="" />
        )}
        <div style={{ display: 'flex', alignItems: 'center', gap: 36, padding: '0 48px', width: '100%' }}>
          {ok && d.poster_path && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={tmdbImageSrc(d.poster_path, 'w342')} width={210} height={315} style={{ borderRadius: 14, objectFit: 'cover' }} alt="" />
          )}
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
            <div style={{ display: 'flex', fontSize: 22, fontWeight: 700 }}>
              Movie<span style={{ color: '#818cf8' }}>Forge</span>
            </div>
            <div style={{ display: 'flex', fontSize: name.length > 28 ? 38 : 48, fontWeight: 800, lineHeight: 1.1, marginTop: 18 }}>{name}</div>
            {facts && <div style={{ display: 'flex', fontSize: 22, color: 'rgba(255,255,255,0.8)', marginTop: 14 }}>{facts}</div>}
            <div style={{ display: 'flex', marginTop: 26, padding: '10px 22px', borderRadius: 999, background: '#4338ca', fontSize: 19, fontWeight: 700, alignSelf: 'flex-start' }}>
              Watch the trailer
            </div>
          </div>
        </div>
      </div>
    ),
    titleImageSize
  )
}
