'use client'
import { COUNTRIES } from '@/countries'
import { AGE_OPTIONS } from '@/ages'
import { MIN_RATINGS, ratingLabel } from '@/ratings'
import ReleaseYears from '@/components/ReleaseYears'
import { ANIME, PersonHit, PickFilters, searchPeople } from '@/api/tmdb-api'
import { useGlobalContext } from '@/app/RootLayout'
import { tmdbImageSrc } from '@/utilts'
import { useEffect, useState, useRef } from 'react'
import { MdClose, MdPerson, MdSearch } from 'react-icons/md'

// talk, news and reality shows aren't something you pick for a movie night

const pill = (on: boolean) =>
  `rounded-full px-3.5 py-1.5 text-sm font-medium ring-1 transition ${
    on
      ? 'bg-indigo-700 text-white ring-indigo-400/50 shadow-lg shadow-indigo-950/50'
      : 'bg-white/[0.05] text-white/75 ring-white/10 hover:bg-white/[0.1] hover:text-white'
  }`

const HEADING = 'text-center text-base font-bold uppercase tracking-widest text-indigo-100 mobile:text-sm'

export default function Filters({
  value,
  onChange,
}: {
  value: PickFilters
  onChange: (f: PickFilters) => void
}) {
  const { genres } = useGlobalContext()
  // Anime is a kind of its own here (anime series): the ANIME marker rides in genres, and Animation goes
  const anime = value.genres.includes(ANIME)
  const kind = anime ? 'anime' : value.mediaType
  const chosen = value.genres.filter((g) => g !== ANIME)
  const list = genres[value.mediaType].filter((g) => !g.seriesOnly && !(anime && g.id === 16))
  const toggleGenre = (id: number) =>
    onChange({
      ...value,
      genres: value.genres.includes(id) ? value.genres.filter((g) => g !== id) : [...value.genres, id],
    })

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="flex rounded-full bg-white/[0.05] p-1 ring-1 ring-white/10">
        {(['movie', 'tv', 'anime'] as const).map((t) => (
          <button
            key={t}
            onClick={() =>
              onChange(
                t === 'anime'
                  ? { ...value, mediaType: 'tv', genres: [ANIME], country: undefined, cert: undefined }
                  : { ...value, mediaType: t, genres: [], cert: undefined } // movie and TV ratings differ
              )
            }
            className={`rounded-full px-6 py-2 text-sm font-semibold transition mobile:px-4 ${
              kind === t ? 'bg-indigo-700 text-white shadow-lg shadow-indigo-950/50' : 'text-white/65 hover:text-white'
            }`}
          >
            {t === 'movie' ? 'Movie' : t === 'tv' ? 'TV Show' : 'Anime'}
          </button>
        ))}
      </div>

      {anime && (
        <div className="-mt-2 flex gap-2">
          {(['tv', 'movie'] as const).map((t) => (
            <button key={t} className={pill(value.mediaType === t)} onClick={() => onChange({ ...value, mediaType: t, genres: [ANIME], cert: undefined })}>
              {t === 'tv' ? 'Series' : 'Movies'}
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-col items-center gap-2">
        <div className="flex flex-wrap justify-center gap-2">
          <button className={pill(value.source !== 'lists')} onClick={() => onChange({ ...value, source: 'discover' })}>
            Discover new
          </button>
          <button className={pill(value.source === 'lists')} onClick={() => onChange({ ...value, source: 'lists', country: undefined, person: undefined })}>
            From My List
          </button>
        </div>
        <p className="text-center text-xs text-white/50">
          {value.source === 'lists'
            ? "Alone it spins your list; with friends it mixes everyone's lists. Needs Google sign-in."
            : 'Well-rated titles from the whole catalog'}
        </p>
      </div>

      {/* one panel, a row per filter: heading on top, choices lined up from the left */}
      <div className="w-full max-w-3xl divide-y divide-white/[0.07] rounded-2xl bg-white/[0.03] ring-1 ring-white/10 mobile:rounded-xl">
        <section className="flex flex-col gap-3 p-5 mobile:p-4">
          <div className="flex flex-col items-center gap-0.5">
            <h3 className={HEADING}>Genres</h3>
            <span className="text-xs text-white/45">{chosen.length ? `${chosen.length} picked · all must match` : 'Any genre'}</span>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <button className={pill(!chosen.length)} onClick={() => onChange({ ...value, genres: anime ? [ANIME] : [] })}>
              Any
            </button>
            {list.map((g) => (
              <button key={g.id} className={pill(value.genres.includes(g.id))} onClick={() => toggleGenre(g.id)}>
                {g.name}
              </button>
            ))}
          </div>
        </section>

        {/* Discover only: titles this actor is in */}
        {value.source !== 'lists' && (
          <section className="flex flex-col gap-3 p-5 mobile:p-4">
            <div className="flex flex-col items-center gap-0.5">
              <h3 className={HEADING}>Actor</h3>
              <span className="text-xs text-white/45">{value.person ? `Only titles with ${value.person.name}` : 'Anyone'}</span>
            </div>
            <ActorPicker value={value.person} onChange={(person) => onChange({ ...value, person, ...(person && { country: undefined, cert: undefined }) })} />
          </section>
        )}

        {/* My List titles don't carry a country, so this only narrows Discover; an actor's titles come from their credits */}
        {value.source !== 'lists' && !anime && !value.person && (
          <section className="flex flex-col gap-3 p-5 mobile:p-4">
            <h3 className={HEADING}>Country</h3>
            <div className="flex flex-wrap justify-center gap-2">
              <button className={pill(!value.country)} onClick={() => onChange({ ...value, country: undefined })}>
                Any
              </button>
              {COUNTRIES.map(([code, name]) => (
                <button key={code} className={pill(value.country === code)} onClick={() => onChange({ ...value, country: code })}>
                  {name}
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Discover only, like country: an actor's credits carry no rating */}
        {value.source !== 'lists' && !value.person && (
          <section className="flex flex-col gap-3 p-5 mobile:p-4">
            <h3 className={HEADING}>Age rating</h3>
            <div className="flex flex-wrap justify-center gap-2">
              <button className={pill(!value.cert)} onClick={() => onChange({ ...value, cert: undefined })}>
                Any
              </button>
              {AGE_OPTIONS[value.mediaType === 'tv' ? 'tv' : 'movie'].map((o) => (
                <button key={o.value} className={pill(value.cert === o.value)} onClick={() => onChange({ ...value, cert: o.value })}>
                  {o.label}
                </button>
              ))}
            </div>
          </section>
        )}

        {/* every source: Discover asks TMDB, My List and an actor's titles are checked by their score */}
        <section className="flex flex-col gap-3 p-5 mobile:p-4">
          <h3 className={HEADING}>Rating</h3>
          <div className="flex flex-wrap justify-center gap-2">
            <button className={pill(!value.minRating)} onClick={() => onChange({ ...value, minRating: undefined })}>
              Any
            </button>
            {MIN_RATINGS.map((min) => (
              <button key={min} className={pill(value.minRating === min)} onClick={() => onChange({ ...value, minRating: min })}>
                {ratingLabel(min)}
              </button>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-3 p-5 mobile:p-4">
          <h3 className={HEADING}>Released</h3>
          <ReleaseYears
            value={value}
            onChange={(w) => onChange({ ...value, recent: !!w.recent, yearFrom: w.yearFrom, yearTo: w.yearTo })}
          />
        </section>
      </div>
    </div>
  )
}

// Search box with suggestions; the picked actor shows as a chip
function ActorPicker({ value, onChange }: { value?: PickFilters['person']; onChange: (p: PickFilters['person']) => void }) {
  const [query, setQuery] = useState('')
  const [hits, setHits] = useState<PersonHit[]>([])
  useEffect(() => {
    const q = query.trim()
    if (q.length < 2) return setHits([])
    let live = true
    const t = setTimeout(() => searchPeople(q).then((h) => live && setHits(h)), 300) // wait for a pause in typing
    return () => {
      live = false
      clearTimeout(t)
    }
  }, [query])

  // a tap anywhere else cancels the search
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!query) return
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setQuery('')
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [query])

  if (value)
    return (
      <div className="flex justify-center">
        <button
          onClick={() => onChange(undefined)}
          aria-label={`Remove ${value.name}`}
          className="flex items-center gap-2 rounded-full bg-indigo-700 py-1.5 pl-4 pr-2.5 text-sm font-semibold ring-1 ring-indigo-400/50 transition hover:bg-indigo-600"
        >
          {value.name}
          <MdClose size={16} />
        </button>
      </div>
    )

  return (
    <div ref={box} className="relative mx-auto w-full max-w-sm">
      <div className="flex items-center gap-2 rounded-full bg-white/[0.05] px-4 py-2 ring-1 ring-white/10 focus-within:ring-indigo-400">
        <MdSearch size={18} className="shrink-0 text-white/45" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search an actor, e.g. Ahmed Ezz"
          aria-label="Search an actor"
          onKeyDown={(e) => e.key === 'Escape' && setQuery('')}
          className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-white/40"
        />
        {query && (
          <button onClick={() => setQuery('')} aria-label="Clear search" className="-mr-1.5 shrink-0 rounded-full p-0.5 text-white/50 transition hover:bg-white/10 hover:text-white">
            <MdClose size={18} />
          </button>
        )}
      </div>
      {hits.length > 0 && (
        <ul className="absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-2xl bg-header p-1.5 shadow-2xl shadow-black/60 ring-1 ring-white/10">
          {hits.map((p) => (
            <li key={p.id}>
              <button
                onClick={() => {
                  onChange({ id: p.id, name: p.name })
                  setQuery('')
                }}
                className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition hover:bg-white/[0.06]"
              >
                <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-white/[0.06] text-white/30">
                  {p.photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={tmdbImageSrc(p.photo, 'w92')} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <MdPerson size={22} />
                  )}
                </span>
                <span className="min-w-0">
                  <span dir="auto" className="block truncate text-sm font-semibold">{p.name}</span>
                  {p.knownFor && <span dir="auto" className="block truncate text-xs text-white/50">{p.knownFor}</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
