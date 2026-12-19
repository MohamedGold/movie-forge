'use client'
import { getPerson } from '@/api/tmdb-api'
import Card from '@/components/Card'
import Image from '@/components/Image'
import Loading from '@/components/Loading'
import Section from '@/components/Section'
import { Person } from '@/interfaces'
import { formateDate, tmdbImageSrc } from '@/utilts'
import { useParams, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { FaBirthdayCake, FaMapMarkerAlt } from 'react-icons/fa'

type Order = 'newest' | 'oldest' | 'popular' | 'rating'
const ORDERS: [Order, string][] = [
  ['newest', 'Newest'],
  ['oldest', 'Oldest'],
  ['popular', 'Popular'],
  ['rating', 'Top rated'],
]
// credits come most popular first; titles with no date yet go last either way
const time = (date: string, missing: number) => (date ? Date.parse(date) || missing : missing)
// a handful of votes can give anything a 9 or 10: those go after the titles many people rated
const score = (f: { rating?: number; votes?: number }) => (f.rating ?? 0) - ((f.votes ?? 0) < 20 ? 10 : 0)
const sortBy = <T extends { releaseDate: string; rating?: number; votes?: number }>(films: T[], order: Order) =>
  order === 'popular'
    ? films
    : order === 'rating'
    ? [...films].sort((a, b) => score(b) - score(a))
    : [...films].sort((a, b) =>
        order === 'newest'
          ? time(b.releaseDate, -Infinity) - time(a.releaseDate, -Infinity)
          : time(a.releaseDate, Infinity) - time(b.releaseDate, Infinity)
      )

const ageOn = (birthday: string, until?: string | null) => {
  const from = new Date(birthday)
  const to = until ? new Date(until) : new Date()
  let age = to.getFullYear() - from.getFullYear()
  if (
    to.getMonth() < from.getMonth() ||
    (to.getMonth() === from.getMonth() && to.getDate() < from.getDate())
  )
    age--
  return age
}

export default function PersonDetails() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  // undefined = loading, null = failed
  const [person, setPerson] = useState<Person | null | undefined>(undefined)
  const [showFullBio, setShowFullBio] = useState(false)
  // Each person's page stays as it was left (sort, scroll) until the tab closes: back, refresh or a new visit.
  // sessionStorage belongs to the tab, so a new tab starts at the top again.
  const key = `person-v2-${id}` // v2: titles carry vote counts
  const [order, setOrder] = useState<Record<'movie' | 'tv', Order>>({ movie: 'newest', tv: 'newest' })

  const load = async () => {
    setPerson(undefined)
    const found = await getPerson(parseInt(id))
    if (found) sessionStorage.setItem(key, JSON.stringify(found))
    setPerson(found)
  }

  useEffect(() => {
    setOrder(JSON.parse(sessionStorage.getItem(`${key}-order`) ?? 'null') ?? { movie: 'newest', tv: 'newest' })
    const saved = sessionStorage.getItem(key)
    if (saved) setPerson(JSON.parse(saved)) // no refetch, no spinner: the scroll can go straight back
    else load()
  }, [id])

  // go back to where the page was once the titles are on screen, and keep track of it
  useEffect(() => {
    if (!person) return
    window.scrollTo(0, Number(sessionStorage.getItem(`${key}-scroll`)) || 0)
    const save = () => sessionStorage.setItem(`${key}-scroll`, String(window.scrollY))
    window.addEventListener('scroll', save, { passive: true })
    return () => window.removeEventListener('scroll', save)
  }, [person])

  if (person === undefined) {
    return (
      <div className="flex h-[100vh] items-center justify-center">
        <Loading />
      </div>
    )
  }

  if (person === null) {
    return (
      <div className="flex h-[100vh] flex-col items-center justify-center gap-3 p-6 text-center">
        <p>Couldn&apos;t load this person.</p>
        <button className="rounded-lg bg-primary px-3 py-1.5" onClick={load}>
          Try again
        </button>
      </div>
    )
  }

  return (
    <div className="min-h-[100vh]">
      <Section className="flex items-start gap-6 pt-10 mobile:block">
        <Image
          src={tmdbImageSrc(person.profilePath, 'w500')}
          alt={person.name}
          className="h-[300px] min-h-[300px] w-[200px] min-w-[200px] max-w-[200px] mobile:mx-auto"
        />
        <div className="flex flex-col items-start gap-3 mobile:mt-6 mobile:items-center mobile:text-center">
          <h1 dir="auto" className="text-3xl font-semibold tracking-wide">{person.name}</h1>
          {person.englishName && <p className="-mt-1 text-white/60">{person.englishName}</p>}
          {person.knownFor && (
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-sm font-semibold ring-1 ring-white/25">
              {person.knownFor}
            </span>
          )}
          {person.birthday && (
            <p className="flex items-center gap-2 opacity-90">
              <FaBirthdayCake />
              {formateDate(person.birthday)}
              {person.deathday
                ? ` – ${formateDate(person.deathday)} (${ageOn(person.birthday, person.deathday)})`
                : ` (${ageOn(person.birthday)} years)`}
            </p>
          )}
          {person.placeOfBirth && (
            <p className="flex items-center gap-2 opacity-90">
              <FaMapMarkerAlt />
              {person.placeOfBirth}
            </p>
          )}
          {person.biography && (
            <div>
              <p
                className={`whitespace-pre-line opacity-90 ${
                  showFullBio ? '' : 'line-clamp-4'
                }`}
              >
                {person.biography}
              </p>
              <button
                className="mt-1 text-sm font-semibold text-white/80 underline-offset-2 hover:text-white hover:underline"
                onClick={() => setShowFullBio(!showFullBio)}
              >
                {showFullBio ? 'Show less' : 'Read more'}
              </button>
            </div>
          )}
        </div>
      </Section>

      {(['movie', 'tv'] as const).map((type) => {
        const films = sortBy(
          person.credits.filter((f) => f.mediaType === type),
          order[type]
        )
        return (
          <Section
            key={type}
            title={`${type === 'movie' ? 'Movies' : 'TV Shows'} (${films.length})`}
            hidden={films.length === 0}
            titleExtra={
              <div className="flex gap-1 rounded-full bg-white/[0.05] p-1 ring-1 ring-white/10">
                {ORDERS.map(([value, label]) => (
                  <button
                    key={value}
                    onClick={() => {
                      const next = { ...order, [type]: value }
                      setOrder(next)
                      sessionStorage.setItem(`${key}-order`, JSON.stringify(next))
                    }}
                    className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium transition mobile:px-2 mobile:text-[11px] ${
                      order[type] === value ? 'bg-indigo-700 text-white' : 'text-white/65 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            }
          >
            <div className="grid mobile:grid-cols-2 vs:grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 2xl:grid-cols-6">
              {films.map((film) => (
                <Card
                  key={film.id}
                  onClick={() => router.push(`/${film.mediaType}/${film.id}`)}
                  film={film}
                  imageSrc={tmdbImageSrc(film.posterPath)}
                  title={film.title}
                  rating={film.rating}
                  genreIds={film.genreIds}
                  views={film.views}
                  mediaType={film.mediaType}
                  releaseDate={film.releaseDate}
                />
              ))}
            </div>
          </Section>
        )
      })}
    </div>
  )
}
