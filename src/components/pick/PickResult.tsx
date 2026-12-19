'use client'
import { getDetail, getTrailers } from '@/api/tmdb-api'
import { Film } from '@/interfaces'
import { genreChipClass, tmdbImageSrc } from '@/utilts'
import { useGlobalContext } from '@/app/RootLayout'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { MdPlayArrow, MdStar } from 'react-icons/md'
import Image from '../Image'
import MyListButton from '../MyListButton'
import CountryBadge from '../CountryBadge'
import TrailerModal from '../TrailerModal'

// The chosen title, big: poster, facts and what to do next
export default function PickResult({ film, children }: { film: Film; children?: React.ReactNode }) {
  const [trailer, setTrailer] = useState('')
  const [moreTrailers, setMoreTrailers] = useState<string[]>([])
  const year = film.releaseDate ? new Date(film.releaseDate).getFullYear() : ''
  const { genres } = useGlobalContext()
  // the full record carries TMDB's Arabic summary: Arabic titles show it, others can switch to it
  const [detail, setDetail] = useState<Film | null>(null)
  const [arabic, setArabic] = useState(false)
  useEffect(() => {
    setDetail(null)
    setArabic(false)
    getDetail(film.mediaType, film.id).then(setDetail)
  }, [film.id, film.mediaType])
  const description = arabic && detail?.descriptionAr ? detail.descriptionAr : detail?.description || film.description

  const playTrailer = async () => {
    setMoreTrailers([])
    setTrailer('loading') // open the window now, with a spinner
    const [first, ...rest] = await getTrailers(film.mediaType, film.id)
    setMoreTrailers(rest.map((t) => t.key))
    setTrailer((s) => (s === 'loading' ? (first ? `https://www.youtube.com/embed/${first.key}?autoplay=0` : 'none') : s))
  }

  return (
    <div className="mx-auto flex max-w-3xl animate-[menuIn_.4s_ease-out] gap-6 rounded-2xl bg-white/[0.04] p-5 ring-1 lg:max-w-4xl lg:gap-8 lg:p-7 ring-white/10 mobile:flex-col mobile:items-center mobile:p-4 mobile:text-center">
      <TrailerModal src={trailer} alternates={moreTrailers} film={film} onHide={() => setTrailer('')} />
      <Link
        href={`/${film.mediaType}/${film.id}`}
        className="relative aspect-[2/3] w-40 shrink-0 self-start lg:w-56 overflow-hidden rounded-xl shadow-2xl shadow-indigo-950/60 ring-1 ring-white/10 mobile:w-36 mobile:self-center"
      >
        <Image src={tmdbImageSrc(film.posterPath, 'w342')} alt={film.title} />
        {/* the full record (loaded above) has the country even for movies */}
        <CountryBadge codes={film.originCountry ?? detail?.originCountry} className="absolute bottom-2 left-2" />
      </Link>
      <div className="flex min-w-0 flex-col gap-3 mobile:items-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-indigo-300">Tonight you&apos;re watching</p>
        <Link href={`/${film.mediaType}/${film.id}`} dir="auto" className="self-start text-2xl font-bold hover:underline lg:text-3xl mobile:self-center">
          {film.title}
        </Link>
        <div className="flex items-center gap-3 text-sm font-medium text-white/85 lg:text-base">
          <span>
            {film.mediaType === 'tv' ? 'TV' : 'Movie'}
            {year ? `: ${year}` : ''}
          </span>
          {!!film.rating && (
            <span className="flex items-center gap-1 font-semibold text-white">
              <MdStar className="text-amber-400" size={17} />
              {film.rating.toFixed(1)}
            </span>
          )}
        </div>
        {/* what kind of title it is, without opening it */}
        {!!(detail?.genreIds ?? film.genreIds)?.length && (
          <ul className="-mt-1 flex flex-wrap gap-2 mobile:justify-center">
            {(detail?.genreIds ?? film.genreIds).map((id) => {
              const name = genres[film.mediaType]?.find((g) => g.id === id)?.name
              return name && <li key={id} className={`${genreChipClass(id)} text-xs`}>{name}</li>
            })}
          </ul>
        )}
        {description && (
          <p dir="auto" className="line-clamp-4 text-sm text-white/70 lg:text-base lg:font-medium lg:leading-relaxed lg:text-white/80">
            {description}
          </p>
        )}
        {detail?.descriptionAr && detail.descriptionAr !== detail.description && (
          <button
            onClick={() => setArabic((on) => !on)}
            className="-mt-1 self-start text-sm font-medium text-indigo-300 transition hover:text-indigo-200 mobile:self-center"
          >
            {arabic ? 'Read in English' : 'اقرأ بالعربي'}
          </button>
        )}
        <div className="mt-1 flex flex-wrap items-center gap-2 mobile:justify-center">
          <button
            onClick={playTrailer}
            className="flex items-center gap-2 rounded-full bg-indigo-800/90 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-950/50 ring-1 ring-indigo-300/20 transition hover:bg-indigo-700"
          >
            <MdPlayArrow size={20} />
            Play Trailer
          </button>
          <MyListButton film={film} variant="full" />
        </div>
        {children}
      </div>
    </div>
  )
}
