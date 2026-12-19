'use client'
import { getComingSoon } from '@/api/tmdb-api'
import Card from '@/components/Card'
import Loading from '@/components/Loading'
import { RemindButton } from '@/components/MyListButton'
import Section from '@/components/Section'
import { Film } from '@/interfaces'
import { MediaType } from '@/types'
import { tmdbImageSrc } from '@/utilts'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useState } from 'react'

const month = (date: string) => new Date(date).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
const dayOf = (date: string) => new Date(date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })

function ComingSoon() {
  const router = useRouter()
  const params = useSearchParams()
  const type: MediaType = params.get('type') === 'tv' ? 'tv' : 'movie'
  const [films, setFilms] = useState<Film[] | null>(null)

  useEffect(() => {
    const key = `coming-soon-${type}`
    const cached = sessionStorage.getItem(key)
    if (cached) return setFilms(JSON.parse(cached))
    setFilms(null)
    let live = true
    getComingSoon(type).then((found) => {
      if (!live) return
      setFilms(found)
      if (found.length) sessionStorage.setItem(key, JSON.stringify(found))
    })
    return () => {
      live = false
    }
  }, [type])

  // one section per month, in date order
  const months: [string, Film[]][] = []
  for (const f of films ?? []) {
    const m = month(f.releaseDate)
    if (months.at(-1)?.[0] === m) months.at(-1)![1].push(f)
    else months.push([m, [f]])
  }

  const tab = (t: MediaType, label: string) => (
    <button
      onClick={() => router.replace(t === 'tv' ? '/coming-soon?type=tv' : '/coming-soon', { scroll: false })}
      className={`rounded-full px-5 py-2 text-sm font-semibold transition ${
        type === t ? 'bg-indigo-700 text-white shadow-lg shadow-indigo-950/50' : 'text-white/65 hover:text-white'
      }`}
    >
      {label}
    </button>
  )

  return (
    <div className="min-h-[calc(100vh_-_300px)]">
      <Section className="flex flex-col items-center gap-4 pt-8 mobile:pt-5">
        <h1 className="text-center text-2xl font-semibold lg:text-3xl">Coming Soon</h1>
        <p className="-mt-2 text-center text-sm text-white/55">What&apos;s out in the next 12 months. Tap Remind me to get it on your home page the day it&apos;s out.</p>
        <div className="flex gap-1 rounded-full bg-white/[0.05] p-1 ring-1 ring-white/10">
          {tab('movie', 'Movies')}
          {tab('tv', 'TV Shows')}
        </div>
      </Section>

      {films === null ? (
        <div className="flex justify-center py-20">
          <Loading />
        </div>
      ) : films.length === 0 ? (
        <p className="py-20 text-center text-white/60">Nothing to show right now. Try again in a bit.</p>
      ) : (
        months.map(([m, list]) => (
          <Section key={m} title={`${m} (${list.length})`}>
            <div className="grid mobile:grid-cols-2 vs:grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 2xl:grid-cols-6">
              {list.map((film) => (
                // stretch, not items-center: a centered card shrinks to its text until the poster loads
                <div key={film.id} className="flex flex-col pb-4">
                  <Card
                    onClick={() => router.push(`/${film.mediaType}/${film.id}`)}
                    film={film}
                    imageSrc={tmdbImageSrc(film.posterPath)}
                    title={film.title}
                    genreIds={film.genreIds}
                    views={film.views}
                    mediaType={film.mediaType}
                    releaseDate={film.releaseDate}
                  />
                  <span className="-mt-1 mb-2 self-center text-xs font-medium text-indigo-200/80">{dayOf(film.releaseDate)}</span>
                  <div className="self-center">
                    <RemindButton film={film} />
                  </div>
                </div>
              ))}
            </div>
          </Section>
        ))
      )}
    </div>
  )
}

// useSearchParams needs a Suspense boundary for the static build
export default function ComingSoonPage() {
  return (
    <Suspense>
      <ComingSoon />
    </Suspense>
  )
}
