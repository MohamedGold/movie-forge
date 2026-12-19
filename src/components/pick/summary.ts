import { ANIME, type PickFilters } from '@/api/tmdb-api'
import { countryName } from '@/countries'
import { certLabel } from '@/ages'
import { ratingLabel } from '@/ratings'
import type { Genre } from '@/interfaces'

// "2015–2020", "from 2015", "until 1999", "2024"
export const yearsLabel = (from?: number, to?: number) =>
  from && to ? (from === to ? String(from) : `${from}–${to}`) : from ? `from ${from}` : to ? `until ${to}` : ''

// Where the reel's titles come from, under the page title
export const sourceLabel = (f: PickFilters, room = false) =>
  f.source === 'lists'
    ? room
      ? "From everyone's list"
      : 'From your list'
    : `From all ${f.genres.includes(ANIME) ? 'anime' : f.mediaType === 'tv' ? 'TV shows' : 'movies'}`

// "TV shows · Action, Comedy · new releases": what a room is picking from
export const filtersSummary = (f: PickFilters, genres: Genre[]) =>
  [
    f.genres.includes(ANIME)
      ? `Anime ${f.mediaType === 'tv' ? 'series' : 'movies'}`
      : f.country
      ? `${countryName(f.country)} ${f.mediaType === 'tv' ? 'TV shows' : 'movies'}`
      : f.mediaType === 'tv'
        ? 'TV shows'
        : 'Movies',
    f.genres.some((id) => id !== ANIME)
      ? f.genres
          .filter((id) => id !== ANIME)
          .map((id) => genres.find((g) => g.id === id)?.name)
          .filter(Boolean)
          .join(', ')
      : 'any genre',
    f.person ? `with ${f.person.name}` : '',
    f.cert ? `age ${certLabel(f.cert)}` : '',
    f.minRating ? ratingLabel(f.minRating) : '',
    f.recent ? 'new releases' : yearsLabel(f.yearFrom, f.yearTo),
    f.source === 'lists' ? "from everyone's My List" : '',
  ]
    .filter(Boolean)
    .join(' · ')
