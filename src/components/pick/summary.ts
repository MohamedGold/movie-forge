import { ANIME, type PickFilters } from '@/api/tmdb-api'
import { countryName } from '@/countries'
import type { Genre } from '@/interfaces'

// "TV shows · Action, Comedy · new releases": what a room is picking from
export const filtersSummary = (f: PickFilters, genres: Genre[]) =>
  [
    f.country
      ? `${countryName(f.country)} ${f.mediaType === 'tv' ? 'TV shows' : 'movies'}`
      : f.mediaType === 'tv'
        ? 'TV shows'
        : 'Movies',
    f.genres.length
      ? f.genres
          .map((id) => (id === ANIME ? 'Anime' : genres.find((g) => g.id === id)?.name))
          .filter(Boolean)
          .join(', ')
      : 'any genre',
    f.recent ? 'new releases' : '',
    f.source === 'lists' ? "from everyone's My List" : '',
  ]
    .filter(Boolean)
    .join(' · ')
