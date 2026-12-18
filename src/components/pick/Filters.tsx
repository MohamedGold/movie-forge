'use client'
import { COUNTRIES } from '@/countries'
import ReleaseYears from '@/components/ReleaseYears'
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
  const list = genres[value.mediaType].filter((g) => !HIDDEN_GENRES.includes(g.id) && !(anime && g.id === 16))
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
                  ? { ...value, mediaType: 'tv', genres: [ANIME], country: undefined }
                  : { ...value, mediaType: t, genres: [] }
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
            <button key={t} className={pill(value.mediaType === t)} onClick={() => onChange({ ...value, mediaType: t, genres: [ANIME] })}>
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

        {/* My List titles don't carry a country, so this only narrows Discover */}
        {value.source !== 'lists' && !anime && (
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
