import { Film, Season } from '@/interfaces'
import { MediaType } from '@/types'

export const mergeClassName = (val1: string, val2?: string) => {
  return val1 + ' ' + (val2 || '')
}

export const formatResult = (obj: any, mediaType?: MediaType): Film => {
  return {
    id: obj.id,
    // Arabic titles by their own name (كريبتو, not Crypto); TMDB's English names for them are often loose translations
    title: (obj.original_language === 'ar' && (obj.original_title || obj.original_name)) || obj.title || obj.name,
    description: obj.overview,
    originalLanguage: obj.original_language,
    originCountry: obj.origin_country,
    coverPath: obj.backdrop_path,
    posterPath: obj.poster_path || obj.profile_path, // people have a profile photo instead
    genreIds: obj.genre_ids || obj.genres?.map((g: any) => g.id) || [],
    mediaType: mediaType || obj.media_type,
    releaseDate: obj.release_date || obj.first_air_date, // تاريخ الإصدار
    rating: obj.vote_average, // تقييم الفيلم أو المسلسل
    votes: obj.vote_count,
    views: obj.popularity, // عدد المشاهدات إذا كانت متاحة
    seasons:
      obj.seasons?.map(
        (season: any) =>
          ({
            id: season.id,
            filmName: obj.title,
            name: season.name,
            posterPath: season.poster_path,
            seasonNumber: season.season_number,
            airDate: season.air_date,
            episodes: [],
          } satisfies Season)
      ) || [],
  }
}

export const isFilm = (film: any): film is Film => {
  return <Film>film !== undefined
}

// TMDB sizes: w185 (cast), w500 (posters), w1280 (backdrops); 'original' is up to 4K and far too heavy for cards
// w342: the size a card shows at (w500 was 2-3x the bytes for the same look); big posters ask for w500
export const tmdbImageSrc = (path: string, size = 'w342') => {
  if (!path) return ''
  return `https://image.tmdb.org/t/p/${size}${path}`
}

export const mergeFilms = (movies: Film[], tvs: Film[], limit = 11) => {
  const arrs: Film[] = []

  for (let i = 0; i < limit; i++) {
    let film: unknown

    if (i % 2 === 1) {
      if (tvs[i - 1]) {
        film = tvs[i - 1]
      }
    } else {
      if (movies[i - 1]) {
        film = movies[i - 1]
      }
    }
    if (isFilm(film)) arrs.push(film)
  }

  return arrs
}

// maxresdefault (1280x720) is missing on some videos; Image falls back to fallbackSrc
export const youtubeThubnail = (key: string) => {
  return `https://img.youtube.com/vi/${key}/maxresdefault.jpg`
}

export const youtubeThubnailFallback = (key: string) => {
  return `https://img.youtube.com/vi/${key}/hqdefault.jpg`
}

export const formateDate = (val: string) => {
  const d = new Date(val)
  return d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear()
}

// Each genre gets its own tint so a row of chips reads at a glance; full class strings so Tailwind keeps them
const GENRE_TINTS: Record<number, string> = {
  28: 'before:bg-red-400', // Action
  10759: 'before:bg-red-400', // Action & Adventure
  12: 'before:bg-orange-400', // Adventure
  16: 'before:bg-pink-400', // Animation
  35: 'before:bg-amber-400', // Comedy
  80: 'before:bg-zinc-400', // Crime
  99: 'before:bg-teal-400', // Documentary
  18: 'before:bg-violet-400', // Drama
  10751: 'before:bg-lime-400', // Family
  10762: 'before:bg-lime-400', // Kids
  14: 'before:bg-fuchsia-400', // Fantasy
  10765: 'before:bg-sky-400', // Sci-Fi & Fantasy
  878: 'before:bg-sky-400', // Science Fiction
  36: 'before:bg-yellow-400', // History
  27: 'before:bg-rose-400', // Horror
  10402: 'before:bg-cyan-400', // Music
  9648: 'before:bg-indigo-400', // Mystery
  10749: 'before:bg-rose-400', // Romance
  10766: 'before:bg-rose-400', // Soap
  53: 'before:bg-orange-400', // Thriller
  10752: 'before:bg-emerald-400', // War
  10768: 'before:bg-emerald-400', // War & Politics
  37: 'before:bg-amber-400', // Western
  10763: 'before:bg-slate-400', // News
  10764: 'before:bg-teal-400', // Reality
  10767: 'before:bg-cyan-400', // Talk
  10770: 'before:bg-slate-400', // TV Movie
}

export const genreChipClass = (id: number) =>
  `inline-flex items-center gap-1.5 rounded-md bg-black/45 px-2 py-0.5 font-medium text-white/90 ring-1 ring-white/10 backdrop-blur-md before:size-1.5 before:shrink-0 before:rounded-full before:content-[''] ${
    GENRE_TINTS[id] ?? 'before:bg-white/60'
  }`
