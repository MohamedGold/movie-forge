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

// Arabic letters in their joined forms (isolated, final, initial, medial), done before the image tool measures:
// it measures letters apart and draws them joined, which left gaps between words
const FORMS: Record<string, string> = {
  'ء': 'ﺀ', 'آ': 'ﺁﺂ', 'أ': 'ﺃﺄ', 'ؤ': 'ﺅﺆ', 'إ': 'ﺇﺈ', 'ئ': 'ﺉﺊﺋﺌ', 'ا': 'ﺍﺎ', 'ب': 'ﺏﺐﺑﺒ',
  'ة': 'ﺓﺔ', 'ت': 'ﺕﺖﺗﺘ', 'ث': 'ﺙﺚﺛﺜ', 'ج': 'ﺝﺞﺟﺠ', 'ح': 'ﺡﺢﺣﺤ', 'خ': 'ﺥﺦﺧﺨ', 'د': 'ﺩﺪ', 'ذ': 'ﺫﺬ',
  'ر': 'ﺭﺮ', 'ز': 'ﺯﺰ', 'س': 'ﺱﺲﺳﺴ', 'ش': 'ﺵﺶﺷﺸ', 'ص': 'ﺹﺺﺻﺼ', 'ض': 'ﺽﺾﺿﻀ', 'ط': 'ﻁﻂﻃﻄ', 'ظ': 'ﻅﻆﻇﻈ',
  'ع': 'ﻉﻊﻋﻌ', 'غ': 'ﻍﻎﻏﻐ', 'ف': 'ﻑﻒﻓﻔ', 'ق': 'ﻕﻖﻗﻘ', 'ك': 'ﻙﻚﻛﻜ', 'ل': 'ﻝﻞﻟﻠ', 'م': 'ﻡﻢﻣﻤ', 'ن': 'ﻥﻦﻧﻨ',
  'ه': 'ﻩﻪﻫﻬ', 'و': 'ﻭﻮ', 'ى': 'ﻯﻰ', 'ي': 'ﻱﻲﻳﻴ',
}
const LAM_ALEF: Record<string, string> = { 'آ': 'ﻵﻶ', 'أ': 'ﻷﻸ', 'إ': 'ﻹﻺ', 'ا': 'ﻻﻼ' } // isolated, final
const joinsLeft = (c?: string) => c === 'ـ' || (!!c && (FORMS[c]?.length ?? 0) === 4) // can link to the letter after it

// one word: returns null when it has a letter outside the table (then the English name is used)
export const shapeArabic = (word: string) => {
  const letters = [...word].filter((c) => !/[\u064B-\u065F\u0670]/.test(c)) // vowel marks don't join and would be misdrawn
  if (letters.some((c) => /[\u0600-\u06FF]/.test(c) && !FORMS[c] && c !== 'ـ' && !/[\u0660-\u0669]/.test(c))) return null
  let out = ''
  for (let i = 0; i < letters.length; i++) {
    const c = letters[i]
    const before = joinsLeft(letters[i - 1])
    if (c === 'ل' && LAM_ALEF[letters[i + 1]]) {
      out += [...LAM_ALEF[letters[i + 1]]][before ? 1 : 0]
      i++
      continue
    }
    const forms = FORMS[c] ? [...FORMS[c]] : null
    if (!forms) {
      out += c
      continue
    }
    const after = forms.length === 4 && !!letters[i + 1] && (!!FORMS[letters[i + 1]] || letters[i + 1] === 'ـ')
    out += forms.length === 1 ? forms[0] : before && after ? forms[3] : after ? forms[2] : before ? forms[1] : forms[0]
  }
  return out
}

type Piece = { text: string; space: boolean } // space: a space follows it
const MIRROR: Record<string, string> = { '(': ')', ')': '(', '[': ']', ']': '[', '«': '»', '»': '«' }

// An Arabic name as pieces in reading order, each drawn left to right and placed right to left:
// Arabic words shaped, numbers whole, an English run as one piece; null when a letter isn't in the table
export const arabicPieces = (name: string): Piece[] | null => {
  const tokens = name.replace(/[\u200B-\u200F\u202A-\u202E\uFEFF]/g, '').match(/[A-Za-z0-9]*[A-Za-z][A-Za-z0-9]*|[0-9\u0660-\u0669]+|[\u0600-\u065F\u066A-\u06FF]+|\s+|./gu) ?? []
  const kind = (t: string) => (/[A-Za-z]/.test(t) ? 'lat' : /^[0-9\u0660-\u0669]+$/.test(t) ? 'num' : /[\u0600-\u06FF]/.test(t) ? 'ar' : /^\s+$/.test(t) ? 'sp' : 'neu')
  const pieces: Piece[] = []
  for (let i = 0; i < tokens.length; i++) {
    const k = kind(tokens[i])
    if (k === 'sp') {
      if (pieces.length) pieces[pieces.length - 1].space = true
      continue
    }
    if (k === 'lat') {
      // an English run reads left to right as a whole, up to the next Arabic word (trailing marks stay outside)
      let end = i
      for (let j = i + 1; j < tokens.length && kind(tokens[j]) !== 'ar'; j++) if (kind(tokens[j]) === 'lat' || kind(tokens[j]) === 'num') end = j
      pieces.push({ text: tokens.slice(i, end + 1).join(''), space: false })
      i = end
      continue
    }
    const shaped = k === 'ar' ? shapeArabic(tokens[i]) : null
    if (k === 'ar' && shaped === null) return null
    // joined forms are drawn as they come: letters go in right to left by hand
    const text = k === 'ar' ? [...shaped!].reverse().join('') : k === 'neu' ? MIRROR[tokens[i]] ?? tokens[i] : tokens[i]
    pieces.push({ text, space: false })
  }
  return pieces.length ? pieces : null
}

// The Arabic letters of one name from Google Fonts: a few KB, kept a day; null if it can't be had.
// A font that carries every joined form (Cairo and others lack the standalone ones)
const arabicFont = async (text: string) => {
  const css = await fetch(`https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@700&text=${encodeURIComponent(text)}`, {
    next: { revalidate: 86400 },
  })
    .then((r) => (r.ok ? r.text() : ''))
    .catch(() => '')
  const url = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/)?.[1]
  return url ? fetch(url, { next: { revalidate: 86400 } }).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null) : null
}

// the Arabic name gets this long (font + drawing) before the card falls back to the English name
const ARABIC_BUDGET_MS = 3000

export const titleImageSize = { width: 800, height: 420 } // small: WhatsApp drops heavy previews

// Backdrop, poster, title, year and rating. An Arabic title by its Arabic name when that works in time, else in English
export const titleImage = async (kind: Kind, id: string) => {
  const d = await getTitle(kind, id)
  const ok = d && d !== 'missing'
  const name: string = ok ? d.title || d.name : 'MovieForge'
  const arabicName: string | undefined = ok && d.original_language === 'ar' ? d.original_title || d.original_name : undefined
  const pieces = arabicName && /[؀-ۿ]/.test(arabicName) ? arabicPieces(arabicName) : null // null: English name
  const rating = ok && d.vote_average ? `${d.vote_average.toFixed(1)}/10` : '' // the built-in font has no star
  const facts = ok ? [kind === 'tv' ? 'TV' : 'Movie', year(d), rating].filter(Boolean).join('  ·  ') : ''
  const card = (font: ArrayBuffer | null) => new ImageResponse(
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
            {font ? (
              // the image tool lays words out left to right: each piece on its own, placed right to left
              <div style={{ display: 'flex', flexDirection: 'row-reverse', flexWrap: 'wrap', alignSelf: 'flex-start', fontFamily: 'Arabic', fontSize: arabicName!.length > 28 ? 38 : 48, fontWeight: 700, lineHeight: 1.3, marginTop: 14 }}>
                {pieces!.map((p, i) => (
                  <span key={i} style={{ marginLeft: p.space ? '0.25em' : 0 }}>
                    {p.text}
                  </span>
                ))}
              </div>
            ) : (
              <div style={{ display: 'flex', fontSize: name.length > 28 ? 38 : 48, fontWeight: 800, lineHeight: 1.1, marginTop: 18 }}>{name}</div>
            )}
            {facts && <div style={{ display: 'flex', fontSize: 22, color: 'rgba(255,255,255,0.8)', marginTop: 14 }}>{facts}</div>}
            <div style={{ display: 'flex', marginTop: 26, padding: '10px 22px', borderRadius: 999, background: '#4338ca', fontSize: 19, fontWeight: 700, alignSelf: 'flex-start' }}>
              Watch the trailer
            </div>
          </div>
        </div>
      </div>
    ),
    { ...titleImageSize, ...(font && { fonts: [{ name: 'Arabic', data: font, weight: 700 as const }] }) }
  )
  if (!pieces) return card(null)
  // drawn here, not while sending: a font the tool can't read, a slow font or slow drawing all end in the English card
  const arabicCard = async () => {
    const font = await arabicFont(pieces.map((p) => p.text).join(''))
    if (!font) throw new Error('no Arabic font')
    const res = card(font)
    return new Response(await res.arrayBuffer(), { headers: res.headers })
  }
  const timeout = new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Arabic card too slow')), ARABIC_BUDGET_MS))
  return Promise.race([arabicCard(), timeout]).catch(() => card(null))
}
