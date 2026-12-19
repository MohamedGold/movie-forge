// Age ratings: TMDB's certification codes, shown as the youngest age they allow (+13, +18, All ages)

const AGES: Record<string, string> = {
  G: 'All ages', 'TV-G': 'All ages', 'TV-Y': 'All ages', U: 'All ages', ALL: 'All ages', AL: 'All ages', TP: 'All ages',
  PG: 'Parental guidance', 'TV-PG': 'Parental guidance', 'TV-Y7': '+7', 'PG-13': '+13', 'TV-14': '+14',
  R: '+17', 'TV-MA': '+17', 'NC-17': '+18', '12A': '+12', R18: '+18',
}

// NR (not rated) and codes we can't read give nothing
export const toAge = (code?: string) => {
  const r = code?.trim().toUpperCase()
  if (!r) return undefined
  if (AGES[r]) return AGES[r]
  const n = r.match(/^(\d{1,2})\+?$/)?.[1] // most countries rate by age already: 12, 15, 18
  return n ? (+n === 0 ? 'All ages' : `+${+n}`) : undefined
}

// A filter value: "US:PG-13", or several codes of one country: "US:TV-Y|TV-G"
export const AGE_OPTIONS: Record<'movie' | 'tv', { value: string; label: string }[]> = {
  movie: [
    { value: 'US:G', label: 'All ages' },
    { value: 'US:PG', label: 'Parental guidance' },
    { value: 'US:PG-13', label: '+13' },
    { value: 'US:R', label: '+17' },
    { value: 'US:NC-17', label: '+18' },
  ],
  tv: [
    { value: 'US:TV-Y|TV-G', label: 'All ages' },
    { value: 'US:TV-Y7', label: '+7' },
    { value: 'US:TV-PG', label: 'Parental guidance' },
    { value: 'US:TV-14', label: '+14' },
    { value: 'US:TV-MA', label: '+17' },
  ],
}

export const isCert = (v?: string | null): v is string => !!v && /^[A-Z]{2}:[A-Z0-9][A-Z0-9+|-]{0,30}$/.test(v)

export const certParams = (v?: string) =>
  isCert(v) ? { certification_country: v.slice(0, 2), certification: v.slice(3) } : {}

export const certLabel = (v: string) => {
  for (const list of Object.values(AGE_OPTIONS)) {
    const o = list.find((x) => x.value === v)
    if (o) return o.label
  }
  return toAge(v.slice(3).split('|')[0]) ?? v.slice(3)
}
