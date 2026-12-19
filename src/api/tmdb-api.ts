import { countryParams } from '@/countries'
import { certParams, toAge } from '@/ages'
import { ratingParams } from '@/ratings'
import { Cast, Episode, Film, Genre, Person, Season, Trailer } from '@/interfaces'
import { MediaType } from '@/types'
import { formatResult } from '@/utilts'
import axios, { AxiosResponse } from 'axios'


const axiosClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_TMDB_API_URL, // Updated variable name
})

axiosClient.interceptors.request.use((config) => {
  return {
    ...config,
    params: {
      ...config.params,
      api_key: process.env.NEXT_PUBLIC_TMDB_API_KEY, // Updated variable name
    },
  }
})



export const getTrendings = async (mediaType: MediaType): Promise<Film[]> => {
  try {
    const { data } = await axiosClient.get<
      any,
      AxiosResponse<{
        results: unknown[]
      }>
    >(`/trending/${mediaType}/week`)

    return data.results.map((val) => formatResult(val, mediaType))
  } catch (error) {
    console.error('Error fetching trendings:', error)
  }

  return []
}

export const getInTheaters = async (): Promise<Film[]> => {
  try {
    const { data } = await axiosClient.get<
      any,
      AxiosResponse<{
        results: unknown[]
      }>
    >(`/movie/now_playing`)

    return data.results.map((val) => formatResult(val, 'movie'))
  } catch (error) {
    console.error(error)
  }

  return []
}

export const getPopular = async (
  mediaType: MediaType,
  page = 1
): Promise<Film[]> => {
  try {
    const { data } = await axiosClient.get<
      any,
      AxiosResponse<{
        results: unknown[]
      }>
    >(`/${mediaType}/popular`, {
      params: {
        page,
      },
    })

    return data.results.map((val) => formatResult(val, mediaType))
  } catch (error) {
    console.error(error)
  }

  return []
}

// Pick for Me's own "Anime" marker: TMDB files anime under Animation, and tells it apart only by keyword
export const ANIME = -1
const ANIMATION = 16
const ANIME_KEYWORD = 210024

// Series are filtered by the movie genres too. TMDB's series genres merge some (Action & Adventure)
// and lack others (Horror, Thriller, Romance, History, Music): those go by the tag people put on the series.
const TV_GENRE: Record<number, number> = { 28: 10759, 12: 10759, 14: 10765, 878: 10765, 10752: 10768 }
const TV_KEYWORD: Record<number, number> = { 27: 315058, 53: 316362, 10749: 9840, 36: 15126, 10402: 4344 }
const TV_MOVIE = 10770

// Genre ids (movie ids, Animation for anime) as TMDB discover params: every genre must match.
// Anime: Animation + the anime keyword. Plain Animation leaves anime out.
const genreParams = (mediaType: MediaType, ids: number[], anime?: boolean): Record<string, string | number> => {
  const tagged = (id: number) => mediaType === 'tv' && id in TV_KEYWORD
  const genres = new Set(ids.filter((id) => !tagged(id)).map((id) => (mediaType === 'tv' ? TV_GENRE[id] ?? id : id)))
  const keywords = ids.filter(tagged).map((id) => TV_KEYWORD[id])
  if (anime) {
    genres.add(ANIMATION)
    keywords.push(ANIME_KEYWORD)
  }
  return {
    ...(genres.size && { with_genres: Array.from(genres).join(',') }),
    ...(keywords.length && { with_keywords: keywords.join(',') }),
    ...(!anime && genres.has(ANIMATION) && { without_keywords: ANIME_KEYWORD }),
  }
}
const idsOf = (genres?: string) => (genres ? genres.split(',').map(Number) : [])

export const getTopRated = async (
  mediaType: MediaType,
  page = 1,
  genreId?: string, // genreId is optional
  country?: string,
  anime?: boolean,
  release: { recent?: boolean; yearFrom?: number; yearTo?: number } = {},
  cert?: string
): Promise<{
  films: Film[]
  totalPages: number
}> => {
  try {
    const span = releaseParams(mediaType, release)
    // Use /discover endpoint only if a genreId is specified
    const endpoint = genreId || country || anime || cert || Object.keys(span).length
      ? `/discover/${mediaType}`
      : `/${mediaType}/top_rated`

    // Set parameters accordingly
    const params: Record<string, string | number> = {
      page,
    }

    if (genreId || country || anime || cert || Object.keys(span).length) {
      Object.assign(params, span, certParams(cert))
      // Apply the genre filter with proper sorting for top-rated
      Object.assign(params, genreParams(mediaType, idsOf(genreId), anime))
      params.sort_by = 'vote_average.desc' // Sort by vote_average to fetch top-rated results
      // a threshold so the results are actually "top-rated"; smaller film industries get far fewer votes
      params['vote_count.gte'] = country || anime ? 30 : 200
    }
    Object.assign(params, countryParams(country))

    const { data } = await axiosClient.get<{
      results: unknown[]
      total_pages: number
    }>(endpoint, {
      params,
    })

    // Map the genre names correctly for TV shows
    const genreMapping: { [key: string]: string } = {
      Action: 'Action & Adventure',
      'Science Fiction': 'Sci-Fi & Fantasy',
    }

    const films = data.results.map((val) => {
      const film = formatResult(val, mediaType)
      // Add genre name mapping logic for TV shows
      if (mediaType === 'tv' && film.genreIds) {
        film.genreNames = film.genreIds.map((genreId) => {
          return genreMapping[genreId] || `Genre ${genreId}`
        })
      }

      return film
    })

    return {
      films,
      totalPages: data.total_pages,
    }
  } catch (error) {
    console.error('Error fetching top-rated:', error)
    return {
      films: [],
      totalPages: 0,
    }
  }
}

// How many query words appear in the title; 'avenger' counts for 'avengers' (prefix match)
export const matchScore = (title: string, words: string[]) => {
  const titleWords = title.toLowerCase().split(/[^a-z0-9\u00c0-\u024f\u0600-\u06ff]+/)
  return words.filter((w) =>
    titleWords.some((t) => t.startsWith(w.toLowerCase()))
  ).length
}

// Arab actors by their Arabic name: TMDB keeps it among the person's other names
const ARABIC = /[\u0600-\u06FF]/
const arabicNames = new Map<number, Promise<string | undefined>>()
const arabicName = (id: number) => {
  if (!arabicNames.has(id)) {
    arabicNames.set(
      id,
      axiosClient
        .get<{ also_known_as?: string[] }>(`/person/${id}`)
        .then(({ data }) => data.also_known_as?.find((n) => ARABIC.test(n))?.trim())
        .catch(() => undefined)
    )
  }
  return arabicNames.get(id)!
}

// One spelling of Arabic letters people write either way: أ إ آ ا, ة ه, ى ي, no diacritics
export const normalizeArabic = (s: string) =>
  s
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim()

// The ways a loosely typed Arabic query may be written on TMDB (a few, not every combination)
const arabicSpellings = (query: string) => {
  const plain = normalizeArabic(query).split(' ')
  const endings = plain.map((w) => w.replace(/ه$/, 'ة').replace(/ي$/, 'ى'))
  const hamza = (words: string[], h: string) =>
    words.map((w) => (w.startsWith('ا') && !w.startsWith('ال') ? h + w.slice(1) : w)).join(' ')
  // each base with no hamza, أ or إ: احمد / أحمد, امينه / أمينة
  return [...new Set([query.trim(), ...[plain, endings].flatMap((w) => [w.join(' '), hamza(w, 'أ'), hamza(w, 'إ')])])]
}

// TMDB only matches whole words, so "avenger doomsday" finds nothing.
// Fallback: search each word on its own and rank the merged results by how many words they match.
const searchByWords = async (words: string[]): Promise<Film[]> => {
  const keywords = words.filter((w) => w.length >= 3).slice(0, 4)
  const responses = await Promise.all(
    keywords.map((w) =>
      axiosClient
        .get<{ results: any[] }>('/search/multi', { params: { query: w } })
        .then((r) => r.data.results)
        .catch(() => [])
    )
  )

  const seen = new Set<string>()
  return responses
    .flat()
    .filter((r) => {
      const key = `${r.media_type}-${r.id}`
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .map((r) => ({ r, score: matchScore(r.title || r.name || '', keywords) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || b.r.popularity - a.r.popularity)
    .slice(0, 20)
    .map(({ r }) => formatResult(r))
}

export const search = async (
  query: string,
  page = 1
): Promise<{
  totalPages:number
  totalResults: number
  films: Film[]
}> => {
  try {
    // Arabic is typed loosely (احمد for أحمد), and TMDB matches letters exactly: search the spellings too
    const spellings = ARABIC.test(query) ? arabicSpellings(query) : [query]
    const pages = await Promise.all(
      spellings.map((q) =>
        axiosClient
          .get<{ total_pages: number; total_results: number; results: any[] }>('/search/multi', { params: { query: q, page } })
          .then((r) => r.data)
          .catch(() => ({ total_pages: 0, total_results: 0, results: [] }))
      )
    )
    const seen = new Set<string>()
    const data = {
      total_pages: Math.max(...pages.map((d) => d.total_pages)),
      total_results: Math.max(...pages.map((d) => d.total_results)),
      results: pages
        .flatMap((d) => d.results)
        .filter((r) => !seen.has(`${r.media_type}-${r.id}`) && !!seen.add(`${r.media_type}-${r.id}`)),
    }

    const words = query.trim().split(/\s+/)
    if (data.total_results === 0 && page === 1 && words.length > 1) {
      const films = await searchByWords(words)
      return { totalPages: 1, totalResults: films.length, films }
    }

    // people known for Arabic titles show their Arabic name
    const films = await Promise.all(
      data.results.map(async (r: any) => {
        const film = formatResult(r)
        if (r.media_type === 'person' && r.known_for?.some((k: any) => k.original_language === 'ar')) {
          film.title = (await arabicName(r.id)) || film.title
        }
        return film
      })
    )
    if (ARABIC.test(query)) {
      // the exact name first, then names holding more of the words typed, then the more popular (spaces ignored: عبد العزيز = عبدالعزيز)
      const squash = (t: string) => normalizeArabic(t).replace(/ /g, '')
      const typed = normalizeArabic(query).split(' ')
      const hits = (f: Film) =>
        (squash(f.title) === squash(query) ? 100 : 0) + typed.filter((w) => squash(f.title).includes(w)).length
      films.sort((x, y) => hits(y) - hits(x) || y.views - x.views)
    }
    return { totalPages: data.total_pages, totalResults: data.total_results, films }
  } catch (error) {
    console.error(error)
  }

  return {
    totalPages:0,
    totalResults: 0,
    films: [],
  }
}

export const getGenres = async (mediaType: MediaType): Promise<Genre[]> => {
  try {
    const { data } = await axiosClient.get<
      any,
      AxiosResponse<{
        genres: Genre[]
      }>
    >(`/genre/${mediaType}/list`)

    if (mediaType === 'tv') {
      // filters offer the movie list (see TV_GENRE); TMDB's own series genres stay to name a series' genres
      const { data: movie } = await axiosClient.get<{ genres: Genre[] }>('/genre/movie/list')
      const offered = movie.genres.filter((g) => g.id !== TV_MOVIE)
      return [
        ...offered,
        ...data.genres.filter((g) => !offered.some((o) => o.id === g.id)).map((g) => ({ ...g, seriesOnly: true })),
      ]
    }

    return data.genres
  } catch (error) {
    console.error('Failed to fetch genres:', error)
    throw error // Re-throw the error after logging it
  }
}
// The US rating when there is one, else the title's own country's
const ageRating = (data: any, mediaType: MediaType): { label: string; cert: string } | undefined => {
  const order = ['US', ...(data.origin_country ?? []), 'GB']
  if (mediaType === 'tv') {
    const list: { iso_3166_1: string; rating: string }[] = data.content_ratings?.results ?? []
    for (const c of order) {
      const code = list.find((x) => x.iso_3166_1 === c)?.rating
      const label = toAge(code)
      if (label) return { label, cert: `${c}:${code}` }
    }
    return undefined
  }
  const list: { iso_3166_1: string; release_dates: { certification: string }[] }[] = data.release_dates?.results ?? []
  for (const c of order) {
    const code = list.find((x) => x.iso_3166_1 === c)?.release_dates.map((d) => d.certification).find((x) => toAge(x))
    if (code) return { label: toAge(code)!, cert: `${c}:${code}` }
  }
  return undefined
}

// The films of a series (Dune 1, 2, 3), oldest first
export const getCollection = async (id: number): Promise<Film[]> => {
  try {
    const { data } = await axiosClient.get<any>(`/collection/${id}`)
    return (data.parts ?? [])
      .map((p: any) => formatResult(p, 'movie'))
      .sort((a: Film, b: Film) => (a.releaseDate || '9999').localeCompare(b.releaseDate || '9999'))
  } catch (error) {
    console.error(error)
    return []
  }
}

export const getDetail = async (
  mediaType: MediaType,
  id: number
): Promise<null | Film> => {
  try {
    // translations: TMDB's Arabic summary rides along, no second request
    // ratings ride along too: release_dates for movies, content_ratings for TV
    const ratings = mediaType === 'tv' ? 'content_ratings' : 'release_dates'
    const { data } = await axiosClient.get(`/${mediaType}/${id}`, { params: { append_to_response: `translations,${ratings}` } })
    const film = formatResult(data, mediaType)
    film.runtime = data.runtime || data.episode_run_time?.[0] || undefined
    film.seasonCount = data.number_of_seasons
    film.episodeCount = data.number_of_episodes
    const next = data.next_episode_to_air
    if (next?.air_date) film.nextEpisode = { season: next.season_number, episode: next.episode_number, date: next.air_date }
    if (data.status === 'Ended' || data.status === 'Canceled') film.showStatus = data.status
    const age = ageRating(data, mediaType)
    film.ageRating = age?.label
    film.ageCert = age?.cert
    if (data.belongs_to_collection) film.collection = { id: data.belongs_to_collection.id, name: data.belongs_to_collection.name }
    const arabic: string | undefined = data.translations?.translations
      ?.filter((t: any) => t.iso_639_1 === 'ar')
      .map((t: any) => String(t.data?.overview ?? '').trim())
      .find(Boolean)
    if (arabic) {
      film.descriptionAr = arabic
      if (data.original_language === 'ar') film.description = arabic // Arabic films read in Arabic
    }
    return film
  } catch (error) {
    console.error(error)
  }

  return null
}

export const getCasts = async (
  mediaType: MediaType,
  id: number,
  arabic = false
): Promise<Cast[]> => {
  try {
    const { data } = await axiosClient.get<
      any,
      AxiosResponse<{
        cast: any[]
      }>
    >(`/${mediaType}/${id}/credits`)

    return await Promise.all(
      (data.cast ?? []).map(async (cast, i) => ({
        id: cast.id,
        characterName: cast.character,
        // an Arabic title's cast by their Arabic names (the first 20, so a long cast stays quick)
        name: (arabic && i < 20 && (await arabicName(cast.id))) || cast.name,
        profilePath: cast.profile_path,
      }))
    )
  } catch (error) {
    console.error(error)
  }

  return []
}

// Anime: the trailers and PVs MyAnimeList shows, plus AniList's; empty for anything else
const animeTrailer = async (mediaType: MediaType, id: number): Promise<Trailer[]> => {
  try {
    const { data: d } = await axiosClient.get<any>(`/${mediaType}/${id}`)
    const isAnime = d.original_language === 'ja' && d.genres?.some((g: { id: number }) => g.id === ANIMATION)
    if (!isAnime) return []
    const name = d.name ?? d.title
    const year = String(d.first_air_date ?? d.release_date ?? '').slice(0, 4)
    // MyAnimeList (via our server, which caches it) and AniList, side by side; either can be down
    const [mal, anilist] = await Promise.all([
      fetch(`/api/mal-trailers?q=${encodeURIComponent(name)}&type=${mediaType}&year=${year}`)
        .then((r) => r.json())
        .then((j) => (Array.isArray(j.keys) ? (j.keys as string[]) : []))
        .catch(() => []),
      fetch('https://graphql.anilist.co', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: 'query($s:String,$f:[MediaFormat]){Media(search:$s,type:ANIME,format_in:$f){trailer{id site}}}',
          variables: { s: name, f: mediaType === 'movie' ? ['MOVIE'] : ['TV', 'TV_SHORT', 'ONA'] },
        }),
      })
        .then((r) => r.json())
        .then((j) => {
          const t = j?.data?.Media?.trailer
          return t?.site === 'youtube' ? [t.id as string] : []
        })
        .catch(() => []),
    ])
    return Array.from(new Set([...mal, ...anilist])).map((key) => ({ id: 0, key }))
  } catch {
    return []
  }
}

export const getTrailers = async (
  mediaType: MediaType,
  id: number
): Promise<Trailer[]> => {
  try {
    const { data } = await axiosClient.get<
      any,
      AxiosResponse<{
        results: any[]
      }>
    >(`/${mediaType}/${id}/videos`, {
      // Japanese too: many anime only have their trailer in Japanese
      params: { include_video_language: 'en,ja,null' },
    })

    const youtube = data.results.filter((res) => res.site.toLowerCase() === 'youtube')
    const trailers = youtube.filter((res) => res.name.toLowerCase().includes('trailer'))
    // official trailers first, then teasers, then shorts/clips; newest first within each
    const rank = (res: any) =>
      (res.type === 'Trailer' ? 0 : res.type === 'Teaser' ? 4 : 8) +
      (res.official ? 0 : 2) +
      (/official trailer/i.test(res.name) ? 0 : 1) +
      // English first: Japanese studio trailers often refuse to play on other sites
      (res.iso_639_1 === 'en' ? 0 : 16)
    // no video named "trailer": a teaser or clip still beats nothing
    const sorted: Trailer[] = (trailers.length ? trailers : youtube)
      .sort(
        (a, b) =>
          rank(a) - rank(b) ||
          String(b.published_at ?? '').localeCompare(String(a.published_at ?? ''))
      )
      .map((res) => ({ id: res.id, key: res.key }))
    // anime: AniList often lists another upload, worth a try when TMDB's are blocked in the viewer's country
    const extra = (await animeTrailer(mediaType, id)).filter((t) => !sorted.some((s) => s.key === t.key))
    return [...sorted, ...extra]
  } catch (error) {
    console.error(error)
    return []
  }

  return []
}

// Titles like this one: same kind (movie or show), same language (Egyptian films for an Egyptian film,
// anime for an anime) and its genres, all of them first, then any of them. TMDB's own
// recommendations ignore language, so an Egyptian comedy got American ones.
export const getRecommendations = async (mediaType: MediaType, id: number): Promise<Film[]> => {
  try {
    const { data: d } = await axiosClient.get<any>(`/${mediaType}/${id}`)
    const lang: string = d.original_language
    const genres: number[] = (d.genres ?? []).map((g: { id: number }) => g.id)
    const params: Record<string, string | number> = {
      sort_by: 'popularity.desc',
      with_original_language: lang,
      // few people rate Arabic titles on TMDB; English ones need votes to keep out the obscure
      'vote_count.gte': lang === 'en' ? 100 : lang === 'ar' ? 0 : 10,
    }
    if (lang === 'ar' && d.origin_country?.[0]) params.with_origin_country = d.origin_country[0] // Egyptian, not any Arabic
    const found: Film[] = []
    for (const joiner of genres.length ? [',', '|'] : ['']) {
      const { data } = await axiosClient.get<{ results: unknown[] }>(`/discover/${mediaType}`, {
        params: { ...params, ...(joiner && { with_genres: genres.join(joiner) }) },
      })
      for (const r of data.results.map((val) => formatResult(val, mediaType)))
        if (r.id !== id && !found.some((f) => f.id === r.id)) found.push(r)
      if (found.length >= 12) break
    }
    return found.slice(0, 20)
  } catch (error) {
    console.error(error)
  }

  return []
}

export const getSeason = async (
  tvId: number,
  seasonNumber: number
): Promise<Season | null> => {
  try {
    const { data } = await axiosClient.get<any, any>(
      `/tv/${tvId}/season/${seasonNumber}`
    )

    const film = await getDetail('tv', tvId)

    return {
      id: data.id,
      filmName: film?.title || '',
      name: data.name,
      posterPath: data.poster_path,
      seasonNumber: data.season_number,
      airDate: data.air_date,
      episodes: data.episodes.map(
        (episode: any) =>
          ({
            id: episode.id,
            title: episode.name,
            overview: episode.overview,
            airDate: episode.air_date,
            stillPath: episode.still_path,
            episodeNumber: episode.episode_number,
          } satisfies Episode)
      ),
    }
  } catch (error) {
    console.error(error)
  }

  return null
}


export const discover = async (
  mediaType: MediaType,
  page = 1,
  genreId?: string, // Add genreId as an optional parameter
  country?: string, // TMDB origin country code, e.g. KR
  anime?: boolean,
  release: { recent?: boolean; yearFrom?: number; yearTo?: number } = {},
  cert?: string, // age rating, "US:PG-13"
  minRating?: number // ★ 6+, 7+, 8+
): Promise<{
  films: Film[]
  totalPages: number
}> => {
  try {
    const { data } = await axiosClient.get<
      any,
      AxiosResponse<{
        total_pages: number
        results: unknown[]
      }>
    >(`/discover/${mediaType}`, {
      params: {
        page,
        ...genreParams(mediaType, idsOf(genreId), anime),
        ...countryParams(country),
        ...releaseParams(mediaType, release),
        ...certParams(cert),
        ...ratingParams(minRating, mediaType === 'tv' ? 'tv' : 'movie', country),
      },
    })

    return {
      films: data.results.map((val) => formatResult(val, mediaType)),
      totalPages: data.total_pages,
    }
  } catch (error) {
    console.error('Error fetching :', error)
  }

  return {
    films: [],
    totalPages: 0,
  }
}

// TMDB TV genres: News, Reality, Talk
const NOT_ACTING_GENRES = [10763, 10764, 10767]

export const getPerson = async (id: number): Promise<Person | null> => {
  try {
    const { data } = await axiosClient.get<any>(`/person/${id}`, {
      params: { append_to_response: 'combined_credits' },
    })

    // An actor often appears twice in the same title (several roles): keep one card per title
    const seen = new Set<string>()
    const credits = (data.combined_credits?.cast ?? [])
      .filter((c: any) => c.poster_path && (c.media_type === 'movie' || c.media_type === 'tv'))
      // guest spots on talk/news/reality shows and playing themselves are not their filmography
      .filter((c: any) => !c.genre_ids?.some((g: number) => NOT_ACTING_GENRES.includes(g)))
      .filter((c: any) => !/\b(self|himself|herself|themselves)\b/i.test(c.character ?? ''))
      .filter((c: any) => {
        const key = `${c.media_type}-${c.id}`
        if (seen.has(key)) return false
        seen.add(key)
        return true
      })
      .sort((a: any, b: any) => b.popularity - a.popularity)
      .map((c: any) => formatResult(c))

    // mostly Arabic work: an Arab actor, so the Arabic name leads
    const all = data.combined_credits?.cast ?? []
    const arabicWork = all.filter((c: any) => c.original_language === 'ar').length
    const nameAr = all.length && arabicWork * 2 >= all.length ? data.also_known_as?.find((n: string) => ARABIC.test(n))?.trim() : undefined

    return {
      id: data.id,
      name: nameAr || data.name,
      ...(nameAr && { englishName: data.name }),
      biography: data.biography,
      birthday: data.birthday,
      deathday: data.deathday,
      placeOfBirth: data.place_of_birth,
      profilePath: data.profile_path,
      knownFor: data.known_for_department,
      credits,
    }
  } catch (error) {
    console.error(error)
  }

  return null
}

export type PickFilters = {
  mediaType: MediaType
  genres: number[]
  recent: boolean
  source?: 'discover' | 'lists' // lists: from My List (yours alone, or everyone's in a room)
  country?: string // TMDB origin country code; Discover only (saved titles don't carry one)
  yearFrom?: number // release years, both ends included; either can be left open
  yearTo?: number
  person?: { id: number; name: string } // titles this actor is in; Discover only
  cert?: string // age rating, "US:PG-13"; Discover only
  minRating?: number // ★ 6+, 7+, 8+; every source
}

const TWO_YEARS = 2 * 365 * 24 * 3600 * 1000

// Release window as TMDB discover params: "last 2 years", or a span of years (either end open)
export const releaseParams = (mediaType: MediaType, w: { recent?: boolean; yearFrom?: number; yearTo?: number }) => {
  const [gte, lte] = mediaType === 'movie' ? ['primary_release_date.gte', 'primary_release_date.lte'] : ['first_air_date.gte', 'first_air_date.lte']
  const p: Record<string, string> = {}
  if (w.recent) p[gte] = new Date(Date.now() - TWO_YEARS).toISOString().slice(0, 10)
  else {
    if (w.yearFrom) p[gte] = `${w.yearFrom}-01-01`
    if (w.yearTo) p[lte] = `${w.yearTo}-12-31`
  }
  return p
}

const inWindow = (date: string | undefined, w: { recent?: boolean; yearFrom?: number; yearTo?: number }) => {
  if (!w.recent && !w.yearFrom && !w.yearTo) return true
  if (!date) return false
  const year = new Date(date).getFullYear()
  return w.recent
    ? Date.parse(date) >= Date.now() - TWO_YEARS
    : (!w.yearFrom || year >= w.yearFrom) && (!w.yearTo || year <= w.yearTo)
}

// Does a saved title fit the filters? Used when picking from My List.
// keywords: a series' tags, fetched by withSeriesTags; until then a tag genre (Horror…) counts as a maybe
export const matchesFilters = (
  f: Pick<Film, 'mediaType' | 'genreIds' | 'releaseDate'> & { rating?: number; keywords?: number[] },
  filters: PickFilters
) =>
  f.mediaType === filters.mediaType &&
  // shortcut: saved titles carry no keywords, so in My List Anime matches any animation
  filters.genres.every((g) =>
    g === ANIME
      ? f.genreIds?.includes(ANIMATION)
      : f.mediaType === 'tv' && g in TV_KEYWORD
      ? !f.keywords || f.keywords.includes(TV_KEYWORD[g])
      : f.genreIds?.includes(f.mediaType === 'tv' ? TV_GENRE[g] ?? g : g)
  ) &&
  inWindow(f.releaseDate, filters) &&
  // only what is out: a saved title still to come can't be watched tonight
  !!f.releaseDate &&
  Date.parse(f.releaseDate) <= Date.now() &&
  (!filters.minRating || (f.rating ?? 0) >= filters.minRating)

// a room's lobby asks every couple of seconds: each series' tags are fetched once
const seriesTags = new Map<number, Promise<number[] | undefined>>()

// Saved series with their tags, when the filters ask for a tag genre (Horror…); others as they are
export const withSeriesTags = async <T extends Pick<Film, 'id' | 'mediaType'>>(items: T[], filters: PickFilters) => {
  if (filters.mediaType !== 'tv' || !filters.genres.some((g) => g in TV_KEYWORD)) return items
  return Promise.all(
    items.map(async (item) => {
      if (item.mediaType !== 'tv') return item
      if (!seriesTags.has(item.id)) {
        seriesTags.set(
          item.id,
          axiosClient
            .get<{ results: { id: number }[] }>(`/tv/${item.id}/keywords`)
            .then(({ data }) => data.results.map((k) => k.id))
            .catch(() => (seriesTags.delete(item.id), undefined)) // a failed fetch is tried again next time
        )
      }
      return { ...item, keywords: await seriesTags.get(item.id) }
    })
  )
}

// Well-rated titles that match the filters, from a random results page, shuffled.
// Used by Pick for Me: the solo reel in the browser and the friends room on the server.
export type PersonHit = { id: number; name: string; photo: string; knownFor: string }

// A name's consonants, vowels and doubled letters dropped: Ahmed / Ahmad -> hmd, Mohamed / Muhammad -> mhmd, Ezz / Ez -> z
const skeleton = (name: string) =>
  name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z ]/g, '')
    .replace(/[aeiouy]/g, '')
    .replace(/(.)\1+/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()

// Actors for the Pick for Me search box. Spelling needn't be exact (like the main search):
// Arabic is tried with and without hamza (احمد عز), English names by their consonants (Ahmed Ezz finds Ahmad Ezz)
export const searchPeople = async (query: string): Promise<PersonHit[]> => {
  const arabic = ARABIC.test(query)
  const words = query.trim().split(/\s+/)
  const queries = arabic ? arabicSpellings(query) : [query.trim(), ...(words.length > 1 ? words.filter((w) => w.length >= 3) : [])]
  try {
    const pages = await Promise.all(
      queries.slice(0, 6).map((q) =>
        axiosClient
          .get<{ results: any[] }>('/search/person', { params: { query: q } })
          .then((r) => r.data.results)
          .catch(() => [])
      )
    )
    const seen = new Set<number>()
    const people = pages.flat().filter((p) => p.known_for_department === 'Acting' && !seen.has(p.id) && !!seen.add(p.id))
    // how well a name fits what was typed: all of it, then word by word
    const typed = arabic ? normalizeArabic(query).replace(/ /g, '') : skeleton(query)
    const typedWords = (arabic ? normalizeArabic(query) : skeleton(query)).split(' ').filter(Boolean)
    const score = (p: any) => {
      const names: string[] = [p.name, p.original_name].filter(Boolean)
      let best = 0
      for (const n of names) {
        const mine = ARABIC.test(n) ? normalizeArabic(n) : skeleton(n)
        if (mine.replace(/ /g, '') === typed) best = Math.max(best, 100)
        const got = typedWords.filter((w) => mine.split(' ').some((m) => m === w || (w.length > 2 && m.startsWith(w)))).length
        best = Math.max(best, got * 10)
      }
      return best
    }
    const ranked = people
      .map((p) => ({ p, s: score(p) }))
      // a single exact search found them by itself (an aka name, say); word searches must match the words
      .filter(({ s }) => s > 0 || queries.length === 1 || arabic)
      .sort((a, b) => b.s - a.s || b.p.popularity - a.p.popularity)
      .slice(0, 6)
    // Arab actors show their Arabic name, typed in either language (like the main search)
    return Promise.all(
      ranked.map(async ({ p }) => ({
        id: p.id,
        name: (p.known_for?.some((k: any) => k.original_language === 'ar') && (await arabicName(p.id))) || p.name,
        photo: p.profile_path,
        knownFor: (p.known_for ?? []).map((k: any) => (k.original_language === 'ar' && (k.original_title || k.original_name)) || k.title || k.name).filter(Boolean).slice(0, 2).join(', '),
      }))
    )
  } catch (error) {
    console.error(error)
    return []
  }
}

// What the actor acted in (not talk shows or playing themselves) that fits the other filters
const personCandidates = async (f: PickFilters, person: number, count: number): Promise<Film[]> => {
  try {
    const { data } = await axiosClient.get<{ cast: any[] }>(`/person/${person}/${f.mediaType === 'tv' ? 'tv' : 'movie'}_credits`)
    const today = new Date().toISOString().slice(0, 10)
    const seen = new Set<number>()
    const films = data.cast
      .filter((c) => !/\b(self|himself|herself|narrator)\b/i.test(c.character ?? '') && !(c.genre_ids ?? []).some((g: number) => NOT_ACTING_GENRES.includes(g)))
      .filter((c) => !seen.has(c.id) && seen.add(c.id))
      .map((c) => formatResult(c, f.mediaType))
      .filter((film) => film.posterPath && film.releaseDate && film.releaseDate <= today && matchesFilters(film, f))
      .sort((a, b) => b.views - a.views)
      .slice(0, 30) // the ones people know
    for (let i = films.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[films[i], films[j]] = [films[j], films[i]]
    }
    return films.slice(0, count)
  } catch (error) {
    console.error(error)
    return []
  }
}

export const pickCandidates = async (f: PickFilters, count: number): Promise<Film[]> => {
  if (f.person) return personCandidates(f, f.person.id, count)
  const params: Record<string, string | number> = {
    sort_by: 'popularity.desc',
    'vote_average.gte': 6.5,
    'vote_count.gte': f.mediaType === 'movie' ? 300 : 100,
  }
  const min = f.minRating ?? 0
  if (min) params['vote_average.gte'] = min
  Object.assign(params, certParams(f.cert))
  if (f.country) {
    Object.assign(params, countryParams(f.country))
    // a country's own titles: all of them, most popular first; few people rate Egyptian films on TMDB
    params['vote_count.gte'] = min ? 10 : 0
    params['vote_average.gte'] = min
    params[f.mediaType === 'movie' ? 'primary_release_date.lte' : 'first_air_date.lte'] = new Date().toISOString().slice(0, 10)
  }
  // every chosen genre, not any of them: Animation + Crime + Drama means all three
  Object.assign(params, genreParams(f.mediaType, f.genres.filter((g) => g !== ANIME), f.genres.includes(ANIME)))
  if (f.mediaType === 'tv') params.without_genres = NOT_ACTING_GENRES.join(',')
  // a year span ending in the future still leaves out what hasn't come out (country picks set "today")
  const span = releaseParams(f.mediaType, f)
  for (const [k, v] of Object.entries(span)) params[k] = k.endsWith('.lte') && params[k] && String(params[k]) < v ? params[k] : v
  const get = (page: number) =>
    axiosClient.get<{ results: unknown[]; total_pages: number; total_results: number }>(`/discover/${f.mediaType}`, {
      params: { ...params, page },
    })
  try {
    let first = await get(1)
    // too few titles (new Egyptian films get a handful of votes): loosen the rating bar step by step
    // never below rated-by-someone and 5+/10: unrated and badly rated titles aren't worth a movie night
    for (const loose of [{ 'vote_count.gte': 5 }, { 'vote_count.gte': 1, 'vote_average.gte': 6 }, { 'vote_count.gte': 1, 'vote_average.gte': 5 }]) {
      if (f.country || first.data.total_results >= Math.min(count, 5)) break // country: already no floor
      // a chosen ★ minimum never loosens
      Object.assign(params, loose, min && { 'vote_average.gte': Math.max(min, (loose as Record<string, number>)['vote_average.gte'] ?? 0) })
      first = await get(1)
    }
    // the top pages hold the titles people actually know
    const page = 1 + Math.floor(Math.random() * Math.min(first.data.total_pages, 8))
    const { data } = page === 1 ? first : await get(page)
    const toFilms = (results: unknown[]) =>
      results.map((r) => formatResult(r, f.mediaType)).filter((film) => film.posterPath)
    const films = toFilms(data.results)
    for (let i = films.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[films[i], films[j]] = [films[j], films[i]]
    }
    // the last page can be nearly empty: fill up from the first one
    if (films.length < count && page !== 1) {
      for (const film of toFilms(first.data.results)) {
        if (films.length >= count) break
        if (!films.some((x) => x.id === film.id)) films.push(film)
      }
    }
    return films.slice(0, count)
  } catch (error) {
    console.error(error)
    return []
  }
}

// Not out yet: the next 12 months, the most anticipated first (TMDB popularity), soonest first after that
export const getComingSoon = async (mediaType: MediaType): Promise<Film[]> => {
  const day = (offset: number) => new Date(Date.now() + offset).toISOString().slice(0, 10)
  const [gte, lte] = mediaType === 'movie' ? ['primary_release_date.gte', 'primary_release_date.lte'] : ['first_air_date.gte', 'first_air_date.lte']
  try {
    const pages = await Promise.all(
      [1, 2, 3].map((page) =>
        axiosClient
          .get<{ results: unknown[] }>(`/discover/${mediaType}`, {
            params: { page, sort_by: 'popularity.desc', [gte]: day(86400000), [lte]: day(365 * 86400000) },
          })
          .then((r) => r.data.results)
          .catch(() => [])
      )
    )
    const seen = new Set<number>()
    return pages
      .flat()
      .map((r) => formatResult(r, mediaType))
      .filter((f) => f.posterPath && f.releaseDate && !seen.has(f.id) && !!seen.add(f.id))
      .sort((a, b) => a.releaseDate.localeCompare(b.releaseDate))
  } catch (error) {
    console.error(error)
    return []
  }
}
