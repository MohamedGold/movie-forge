import { MediaType } from './types'

export interface CustomComponentProps {
  children?: React.ReactNode
  className?: string
}

export interface Episode {
  id: number
  title: string
  overview: string
  airDate: string
  stillPath:string
  episodeNumber:number
}

export interface Season {
  id: number
  filmName:string
  name:string
  seasonNumber: number
  posterPath: string
  episodes: Episode[]
  airDate:string
}

export interface Film {
  id: number
  mediaType: MediaType
  title: string
  description: string
  descriptionAr?: string // TMDB's Arabic summary, when someone wrote one (detail page only)
  originalLanguage?: string
  originCountry?: string[] // TMDB codes (EG, KR); lists carry it for TV only, movies only in their own record
  // detail page only
  runtime?: number // minutes
  seasonCount?: number
  episodeCount?: number
  nextEpisode?: { season: number; episode: number; date: string } // a show still airing
  showStatus?: 'Ended' | 'Canceled' // a show that won't get new episodes
  votes?: number // how many rated it: a 10 from one vote means little
  ageRating?: string // +13, +18, All ages
  ageCert?: string // the code behind it, "US:PG-13": links to that filter
  collection?: { id: number; name: string }
  watched?: boolean // My List only
  remind?: boolean // My List only: not out yet, tell me when it is
  posterPath: string
  coverPath: string
  genreIds: number[]
  seasons: Season[]
  rating?: number // تقييم الفيلم أو المسلسل
  genres?: number[] // قائمة التصنيفات
  views: number // عدد المشاهدات
  releaseDate: string
  genreNames?: string[] // Mapped genre names (optional field)
}

export interface Person {
  id: number
  name: string
  englishName?: string // set when name is the Arabic one
  biography: string
  birthday: string | null
  deathday: string | null
  placeOfBirth: string | null
  profilePath: string
  knownFor: string
  credits: Film[]
}

export interface Cast {
  id: number
  name: string
  characterName: string
  profilePath: string
}

export interface Trailer {
  id: number
  key: string
}

export interface Genre {
  id: number
  name: string
  seriesOnly?: boolean // TMDB's own series genre: names a series' genre, not offered as a filter
}


