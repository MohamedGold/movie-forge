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
