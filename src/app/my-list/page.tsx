'use client'
import Card from '@/components/Card'
import Loading from '@/components/Loading'
import Section from '@/components/Section'
import { useMyList } from '@/myList'
import { tmdbImageSrc } from '@/utilts'
import { signIn } from 'next-auth/react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { FcGoogle } from 'react-icons/fc'
import { MdCheckCircle, MdDeleteSweep, MdFavoriteBorder, MdRadioButtonUnchecked } from 'react-icons/md'
import { useState } from 'react'
import { Film } from '@/interfaces'

const KINDS = [['all', 'All'], ['movie', 'Movies'], ['tv', 'TV'], ['anime', 'Anime']] as const
const SHOWS = [['all', 'All'], ['towatch', 'To watch'], ['watched', 'Watched']] as const
const SORTS = [['added', 'Recently added'], ['rating', 'Top rated'], ['newest', 'Newest'], ['oldest', 'Oldest']] as const

// Animation from Japan; older saves have no language, so for those Animation is all there is to go on
const isAnime = (f: Film) => f.genreIds?.includes(16) && (!f.originalLanguage || f.originalLanguage === 'ja')
const year = (f: Film) => f.releaseDate || ''

const CHIP = 'rounded-full px-3 py-1 text-sm font-medium ring-1 transition'
const chip = (on: boolean) =>
  `${CHIP} ${on ? 'bg-indigo-700 text-white ring-indigo-400/40' : 'bg-white/[0.06] text-white/75 ring-white/10 hover:bg-white/[0.12]'}`

export default function MyList() {
  const { status, list, clearAll, setWatched } = useMyList()
  const router = useRouter()
  const [kind, setKind] = useState<(typeof KINDS)[number][0]>('all')
  const [show, setShow] = useState<(typeof SHOWS)[number][0]>('all')
  const [sort, setSort] = useState<(typeof SORTS)[number][0]>('added')

  const shown = list
    .filter((f) => (kind === 'all' ? true : kind === 'anime' ? isAnime(f) : f.mediaType === kind && !isAnime(f)))
    .filter((f) => (show === 'all' ? true : show === 'watched' ? f.watched : !f.watched))
  // the list itself is newest-added first
  if (sort === 'rating') shown.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
  if (sort === 'newest') shown.sort((a, b) => year(b).localeCompare(year(a)))
  if (sort === 'oldest') shown.sort((a, b) => (year(a) || '9999').localeCompare(year(b) || '9999'))

  if (status === 'loading') {
    return (
      <div className="grid min-h-[calc(100vh_-_200px)] place-items-center">
        <Loading />
      </div>
    )
  }

  if (status === 'guest') {
    return (
      <div className="flex min-h-[calc(100vh_-_200px)] flex-col items-center justify-center gap-3 px-4 text-center">
        <MdFavoriteBorder size={48} className="opacity-40" />
        <p className="text-lg font-semibold">Sign in to see My List</p>
        <p className="max-w-sm opacity-70">
          Your list is saved to your Google account, so it&apos;s there on every device.
        </p>
        <button
          onClick={() => signIn('google')}
          className="mt-2 flex items-center gap-2 rounded-full bg-white px-5 py-2.5 font-semibold text-black hover:bg-white/85"
        >
          <FcGoogle size={20} />
          Continue with Google
        </button>
      </div>
    )
  }

  return (
    <div className="min-h-[calc(100vh_-_200px)] pt-6">
      {list.length > 0 && (
        <div className="flex justify-center px-3">
          <button
            onClick={() => {
              if (confirm(`Remove all ${list.length} titles from My List? This can't be undone.`)) {
                clearAll()
              }
            }}
            className="flex items-center gap-2 rounded-full bg-red-600/15 px-4 py-2 text-sm font-semibold text-red-200 ring-1 ring-red-500/40 transition hover:bg-red-600/30"
          >
            <MdDeleteSweep size={20} />
            Clear all
          </button>
        </div>
      )}

      <Section title={`My List${list.length ? ` (${list.length})` : ''}`}>
        {list.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-20 text-center">
            <MdFavoriteBorder size={48} className="opacity-40" />
            <p className="text-lg font-semibold">Your list is empty</p>
            <p className="max-w-sm opacity-70">
              Tap the heart on any movie or show to save it here.
            </p>
            <Link
              href="/"
              className="mt-2 rounded-full bg-white/10 px-4 py-2 font-semibold ring-1 ring-white/30 hover:bg-white/20"
            >
              Browse movies
            </Link>
          </div>
        ) : (
          <>
          <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-3 px-3 mobile:justify-center">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Type">
              {KINDS.map(([k, label]) => (
                <button key={k} aria-pressed={kind === k} onClick={() => setKind(k)} className={chip(kind === k)}>
                  {label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Watched">
              {SHOWS.map(([k, label]) => (
                <button key={k} aria-pressed={show === k} onClick={() => setShow(k)} className={chip(show === k)}>
                  {label}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2 text-sm text-white/60">
              Sort
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as typeof sort)}
                className="rounded-full bg-header px-3 py-1 text-sm font-medium text-white ring-1 ring-white/15 focus:outline-none focus:ring-indigo-400"
              >
                {SORTS.map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {shown.length === 0 && <p className="py-16 text-center text-white/60">Nothing here with these filters.</p>}
          <div className="grid mobile:grid-cols-2 vs:grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 2xl:grid-cols-6">
            {shown.map((film) => (
              <div key={`${film.mediaType}-${film.id}`} className={`flex flex-col transition-opacity ${film.watched ? 'opacity-60 hover:opacity-100' : ''}`}>
              <Card
                film={film}
                onClick={() => router.push(`/${film.mediaType}/${film.id}`)}
                imageSrc={tmdbImageSrc(film.posterPath)}
                title={film.title}
                rating={film.rating}
                genreIds={film.genreIds}
                views={film.views}
                mediaType={film.mediaType}
                releaseDate={film.releaseDate}
              />
              <button
                onClick={() => setWatched(film, !film.watched)}
                aria-pressed={!!film.watched}
                className={`-mt-1 mb-3 flex items-center gap-1 self-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 transition ${
                  film.watched ? 'text-emerald-300 ring-emerald-400/40 hover:bg-emerald-500/10' : 'text-white/60 ring-white/15 hover:bg-white/10 hover:text-white'
                }`}
              >
                {film.watched ? <MdCheckCircle size={14} /> : <MdRadioButtonUnchecked size={14} />}
                {film.watched ? 'Watched' : 'Mark watched'}
              </button>
              </div>
            ))}
          </div>
          </>
        )}
      </Section>
    </div>
  )
}
