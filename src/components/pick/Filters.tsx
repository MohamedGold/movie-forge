'use client'
import { COUNTRIES } from '@/countries'
import { ANIME, PickFilters } from '@/api/tmdb-api'
import { useGlobalContext } from '@/app/RootLayout'

// talk, news and reality shows aren't something you pick for a movie night
const HIDDEN_GENRES = [10763, 10764, 10767]

const pill = (on: boolean) =>
  `rounded-full px-3.5 py-1.5 text-sm font-medium ring-1 transition ${
    on
      ? 'bg-indigo-700 text-white ring-indigo-400/50 shadow-lg shadow-indigo-950/50'
      : 'bg-white/[0.05] text-white/75 ring-white/10 hover:bg-white/[0.1] hover:text-white'
  }`

export default function Filters({
  value,
  onChange,
}: {
  value: PickFilters
  onChange: (f: PickFilters) => void
}) {
  const { genres } = useGlobalContext()
  const list = genres[value.mediaType].filter((g) => !HIDDEN_GENRES.includes(g.id))
  const toggleGenre = (id: number) =>
    onChange({
      ...value,
      genres: value.genres.includes(id) ? value.genres.filter((g) => g !== id) : [...value.genres, id],
    })

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="flex rounded-full bg-white/[0.05] p-1 ring-1 ring-white/10">
        {(['movie', 'tv'] as const).map((t) => (
          <button
            key={t}
            onClick={() => onChange({ ...value, mediaType: t, genres: [] })}
            className={`rounded-full px-6 py-2 text-sm font-semibold transition ${
              value.mediaType === t ? 'bg-indigo-700 text-white shadow-lg shadow-indigo-950/50' : 'text-white/65 hover:text-white'
            }`}
          >
            {t === 'movie' ? 'Movie' : 'TV Show'}
          </button>
        ))}
      </div>

      <div className="flex flex-col items-center gap-2">
        <div className="flex flex-wrap justify-center gap-2">
          <button className={pill(value.source !== 'lists')} onClick={() => onChange({ ...value, source: 'discover' })}>
            Discover new
          </button>
          <button className={pill(value.source === 'lists')} onClick={() => onChange({ ...value, source: 'lists', country: undefined })}>
            From My List
          </button>
        </div>
        <p className="text-center text-xs text-white/50">
          {value.source === 'lists'
            ? "Alone it spins your list; with friends it mixes everyone's lists. Needs Google sign-in."
            : 'Well-rated titles from the whole catalog'}
        </p>
      </div>

      <div className="flex max-w-3xl flex-col items-center gap-3">
        <p className="text-sm text-white/60">Pick genres, or leave it on Any</p>
        <div className="flex flex-wrap justify-center gap-2">
          <button className={pill(!value.genres.length)} onClick={() => onChange({ ...value, genres: [] })}>
            Any
          </button>
          {list.flatMap((g) => [g, ...(g.id === 16 ? [{ id: ANIME, name: 'Anime' }] : [])]).map((g) => (
            <button key={g.id} className={pill(value.genres.includes(g.id))} onClick={() => toggleGenre(g.id)}>
              {g.name}
            </button>
          ))}
        </div>
      </div>

      {/* My List titles don't carry a country, so this only narrows Discover */}
      {value.source !== 'lists' && (
        <div className="flex max-w-3xl flex-col items-center gap-3">
          <p className="text-sm text-white/60">Country</p>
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
        </div>
      )}

      <label className="flex cursor-pointer select-none items-center gap-3 text-sm text-white/80">
        <span
          role="switch"
          aria-checked={value.recent}
          className={`relative h-6 w-11 rounded-full ring-1 transition ${
            value.recent ? 'bg-indigo-700 ring-indigo-400/50' : 'bg-white/10 ring-white/15'
          }`}
        >
          <span
            className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${
              value.recent ? 'left-[22px]' : 'left-0.5'
            }`}
          />
        </span>
        <input
          type="checkbox"
          className="sr-only"
          checked={value.recent}
          onChange={(e) => onChange({ ...value, recent: e.target.checked })}
        />
        New releases only (last 2 years)
      </label>
    </div>
  )
}
