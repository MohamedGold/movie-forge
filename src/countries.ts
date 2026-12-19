// Countries the filters offer: TMDB's with_origin_country codes, named the way people say them
export const COUNTRIES: [code: string, name: string][] = [
  ['EG', 'Egyptian'],
  ['KR', 'Korean'],
  ['IN', 'Indian'],
  ['ES', 'Spanish'],
  ['JP', 'Japanese'],
  ['TR', 'Turkish'],
  ['US', 'American'],
  ['GB', 'British'],
  ['FR', 'French'],
]

export const countryName = (code?: string) => COUNTRIES.find(([c]) => c === code)?.[1]

const regions = new Intl.DisplayNames(['en'], { type: 'region' })
// any TMDB code (SY -> Syria), for countries the filter list doesn't name
export const placeName = (code: string) => regions.of(code) ?? code // United States, Syria
export const regionName = (code: string) => countryName(code) ?? placeName(code) // American, Syria: the filter chip
export const isCountryCode = (code?: string | null): code is string => !!code && /^[A-Z]{2}$/.test(code)

// TMDB lists Egypt among the countries of some foreign films (a French anthology, a US epic shot there):
// Egyptian means made in Egypt and in Arabic
const COUNTRY_LANGUAGE: Record<string, string> = { EG: 'ar' }

// Discover params for "titles from this country"
export const countryParams = (code?: string) =>
  code ? { with_origin_country: code, ...(COUNTRY_LANGUAGE[code] && { with_original_language: COUNTRY_LANGUAGE[code] }) } : {}
