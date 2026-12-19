// Minimum TMDB score filter: ★ 6+, 7+, 8+. No 5+: nearly everything clears it.
export const MIN_RATINGS = [6, 7, 8] as const
export type MinRating = (typeof MIN_RATINGS)[number]

export const isMinRating = (v: unknown): v is MinRating => MIN_RATINGS.includes(Number(v) as MinRating)

export const ratingLabel = (min: number) => `★ ${min}+`

// A score means little from a handful of votes; small film industries (a country filter) get far fewer
export const ratingParams = (min: number | undefined, mediaType: 'movie' | 'tv', country?: string) =>
  min ? { 'vote_average.gte': min, 'vote_count.gte': country ? 10 : mediaType === 'movie' ? 100 : 50 } : {}
