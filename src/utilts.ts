import { Film, Season } from '@/interfaces'
import { MediaType } from '@/types'

export const mergeClassName = (val1: string, val2?: string) => {
  return val1 + ' ' + (val2 || '')
}

export const formatResult = (obj: any, mediaType?: MediaType): Film => {
  return {
    id: obj.id,
    title: obj.title || obj.name,
    description: obj.overview,
    coverPath: obj.backdrop_path,
    posterPath: obj.poster_path || obj.profile_path, // people have a profile photo instead
    genreIds: obj.genre_ids || obj.genres?.map((g: any) => g.id) || [],
    mediaType: mediaType || obj.media_type,
    releaseDate: obj.release_date || obj.first_air_date, // تاريخ الإصدار
    rating: obj.vote_average, // تقييم الفيلم أو المسلسل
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
export const tmdbImageSrc = (path: string, size = 'w500') => {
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
  28: 'bg-red-600/80 text-white ring-red-300/50', // Action
  10759: 'bg-red-600/80 text-white ring-red-300/50', // Action & Adventure
  12: 'bg-orange-600/80 text-white ring-orange-300/50', // Adventure
  16: 'bg-pink-600/80 text-white ring-pink-300/50', // Animation
  35: 'bg-amber-600/80 text-white ring-amber-300/50', // Comedy
  80: 'bg-zinc-600/80 text-white ring-zinc-300/50', // Crime
  99: 'bg-teal-600/80 text-white ring-teal-300/50', // Documentary
  18: 'bg-violet-600/80 text-white ring-violet-300/50', // Drama
  10751: 'bg-lime-600/80 text-white ring-lime-300/50', // Family
  10762: 'bg-lime-600/80 text-white ring-lime-300/50', // Kids
  14: 'bg-fuchsia-600/80 text-white ring-fuchsia-300/50', // Fantasy
  10765: 'bg-sky-600/80 text-white ring-sky-300/50', // Sci-Fi & Fantasy
  878: 'bg-sky-600/80 text-white ring-sky-300/50', // Science Fiction
  36: 'bg-yellow-600/80 text-white ring-yellow-300/50', // History
  27: 'bg-rose-600/80 text-white ring-rose-300/50', // Horror
  10402: 'bg-cyan-600/80 text-white ring-cyan-300/50', // Music
  9648: 'bg-indigo-600/80 text-white ring-indigo-300/50', // Mystery
  10749: 'bg-rose-600/80 text-white ring-rose-300/50', // Romance
  10766: 'bg-rose-600/80 text-white ring-rose-300/50', // Soap
  53: 'bg-orange-600/80 text-white ring-orange-300/50', // Thriller
  10752: 'bg-emerald-600/80 text-white ring-emerald-300/50', // War
  10768: 'bg-emerald-600/80 text-white ring-emerald-300/50', // War & Politics
  37: 'bg-amber-600/80 text-white ring-amber-300/50', // Western
  10763: 'bg-slate-600/80 text-white ring-slate-300/50', // News
  10764: 'bg-teal-600/80 text-white ring-teal-300/50', // Reality
  10767: 'bg-cyan-600/80 text-white ring-cyan-300/50', // Talk
  10770: 'bg-slate-600/80 text-white ring-slate-300/50', // TV Movie
}

export const genreChipClass = (id: number) =>
  `rounded-full px-2 py-0.5 font-semibold ring-1 backdrop-blur-sm ${
    GENRE_TINTS[id] ?? 'bg-white/15 text-white ring-white/30'
  }`
