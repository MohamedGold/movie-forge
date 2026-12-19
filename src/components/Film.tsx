
// film.tsx
'use client'
import { MediaType } from '@/types'
import { useParams, useRouter } from 'next/navigation'
import Image from './Image'
import Section from './Section'
import { useEffect, useState } from 'react'
import { Cast, Film as FilmInterface, Trailer } from '@/interfaces'
import Card from './Card'
import Slider from '../components/slider/slider'
import { MdCheck, MdLiveTv, MdPlayArrow, MdSchedule, MdShare, MdStar, MdTrendingUp } from 'react-icons/md'
import { FaRegCalendarAlt } from 'react-icons/fa'
import {
  getCasts,
  getCollection,
  getDetail,
  getRecommendations,
  getTrailers,
} from '@/api/tmdb-api'
import {
  genreChipClass,
  tmdbImageSrc,
  youtubeThubnail,
  youtubeThubnailFallback,
} from '@/utilts'
import { useGlobalContext } from '@/app/RootLayout'
import Loading from './Loading'
import TrailerModal from './TrailerModal'
import MyListButton, { isUpcoming, RemindButton } from './MyListButton'
import CountryBadge from './CountryBadge'
import { addRecent } from '@/recent'
import Link from 'next/link'

interface Props {
  mediaType: MediaType
  id?: string | number
}


// "Today", "Fri 25 Dec", or "Fri 8 Jan 2027" once it's next year; TMDB dates are plain days, read as UTC
const episodeDay = (date: string) => {
  const d = new Date(date)
  const today = new Date()
  if (date === today.toLocaleDateString('en-CA')) return 'Today'
  const sameYear = d.getUTCFullYear() === today.getFullYear()
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', ...(!sameYear && { year: 'numeric' }), timeZone: 'UTC' })
}
export default function Film(props: Props) {
  const [trailerModelSrc, setTrailerModelSrc] = useState('')
  const playTrailer = async (key: string) => {
    setTrailerModelSrc(`https://www.youtube.com/embed/${key}?autoplay=0`)
  }

  const { id } = useParams<any>()
  const router = useRouter()
  const [film, setFilm] = useState<FilmInterface | null | undefined>(undefined)
  const [casts, setCasts] = useState<Cast[]>([])
  const [trailers, setTrailers] = useState<Trailer[]>([])
  const [recommendations, setRecommendations] = useState<FilmInterface[]>([])
  const [arabicSummary, setArabicSummary] = useState(false)
  const [collection, setCollection] = useState<FilmInterface[]>([])
  const [shared, setShared] = useState(false)
  const globalContext = useGlobalContext()

  // opened here: it goes to the top of Recently Viewed on the home page
  useEffect(() => {
    if (film) addRecent(film)
  }, [film])

  // a movie in a series (Dune 1, 2, 3): the whole series, oldest first
  const collectionId = film?.collection?.id
  useEffect(() => {
    setCollection([])
    if (collectionId) getCollection(collectionId).then(setCollection)
  }, [collectionId])

  const share = async () => {
    const url = window.location.href
    // phones get their own share sheet (WhatsApp and the rest); computers copy the link
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
      try {
        await navigator.share({ title: film?.title, url })
      } catch {} // closed the sheet
      return
    }
    try {
      await navigator.clipboard.writeText(url)
      setShared(true)
      setTimeout(() => setShared(false), 2000)
    } catch {
      prompt('Copy this link:', url)
    }
  }

  const saveDataToSession = (key: string, data: any) => {
    sessionStorage.setItem(key, JSON.stringify(data))
  }

  const getDataFromSession = (key: string) => {
    const data = sessionStorage.getItem(key)
    return data ? JSON.parse(data) : null
  }

  // movie and tv ids overlap, so the cache key needs the media type
  // v2: the record now carries runtime, age rating and series
  // v5: shows carry their next episode and whether they ended
  const cacheKey = `film-data-v5-${props.mediaType}-${id}`

  const fetchFilmDetails = async () => {
    setFilm(undefined)
    setArabicSummary(false)
    const cached = getDataFromSession(cacheKey)
    if (cached) {
      setFilm(cached.film)
      setCasts(cached.casts)
      setTrailers(cached.trailers)
      setRecommendations(cached.recommendations)
      return
    }

    const filmDetail = await getDetail(props.mediaType, parseInt(id as string))
    if (!filmDetail) {
      setFilm(null)
      return
    }

    const [filmCasts, filmTrailers, filmRecommendations] = await Promise.all([
      getCasts(filmDetail.mediaType, filmDetail.id, filmDetail.originalLanguage === 'ar'),
      getTrailers(filmDetail.mediaType, filmDetail.id),
      getRecommendations(filmDetail.mediaType, filmDetail.id),
    ])

    setFilm(filmDetail)
    setCasts(filmCasts)
    setTrailers(filmTrailers)
    setRecommendations(filmRecommendations)

    saveDataToSession(cacheKey, {
      film: filmDetail,
      casts: filmCasts,
      trailers: filmTrailers,
      recommendations: filmRecommendations,
    })
  }

  useEffect(() => {
    fetchFilmDetails()

    const savedScrollPosition = sessionStorage.getItem(
      `film-${id}-scroll-position`
    )
    if (savedScrollPosition) {
      setTimeout(() => {
        window.scrollTo(0, parseFloat(savedScrollPosition))
      }, 200)
    }

    const saveScrollPosition = () => {
      sessionStorage.setItem(`film-${id}-scroll-position`, `${window.scrollY}`)
    }

    window.addEventListener('scroll', saveScrollPosition)

    const intervalId = setInterval(saveScrollPosition, 1000)

    return () => {
      window.removeEventListener('scroll', saveScrollPosition)
      clearInterval(intervalId)
    }
  }, [id])

  if (film === null) {
    return (
      <div className="text-center p-6 items-center justify-center h-[100vh] flex flex-col gap-3">
        <p>Couldn&apos;t load this {props.mediaType === 'tv' ? 'show' : 'movie'}.</p>
        <button
          className="px-3 py-1.5 bg-primary rounded-lg"
          onClick={() => fetchFilmDetails()}
        >
          Try again
        </button>
      </div>
    )
  } else if (film === undefined) {
    return (
      <div className="text-center p-6 items-center justify-center h-[100vh] flex">
        <Loading />
      </div>
    )
  }

  return (
    <div className="min-h-[100vh]  ">
      <TrailerModal
        onHide={() => setTrailerModelSrc('')}
        src={trailerModelSrc}
        film={film ?? undefined}
        alternates={trailers.map((t) => t.key).filter((k) => !trailerModelSrc.includes(k))}
      />

      <div className="h-[300px] left-0 right-0 top-0 relative [mask-image:linear-gradient(to_bottom,black_45%,transparent)]">
        <Image src={tmdbImageSrc(film.coverPath, 'w1280')} alt="" className="rounded-none" priority />
        {/* the mask fades it into the page; these darken it so the title reads on bright backdrops */}
        <div className="absolute inset-0 bg-black/35"></div>
        <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/25 to-transparent mobile:hidden"></div>
      </div>
      {/* poster and text  */}
      {/* text pinned a little under the poster top: centering it made the title jump up when "where to watch" loaded below */}
      <Section className="-mt-[150px] flex items-start relative z-10 mobile:block">
        <Image
          src={tmdbImageSrc(film.posterPath, 'w500')}
          priority
          alt=""
          // taller from tablets up, so the poster spans the title-to-"where to watch" column beside it
          className="w-[200px] max-w-[200px] min-w-[200px] min-h-[300px] h-[300px] md:w-[240px] md:max-w-[240px] md:min-w-[240px] md:min-h-[360px] md:h-[360px] lg:w-[280px] lg:max-w-[280px] lg:min-w-[280px] lg:min-h-[420px] lg:h-[420px] rounded-xl shadow-2xl shadow-black/60 ring-1 ring-white/10 mobile:mx-auto"
        />
        <div className="px-3 md:pl-6 md:pt-4 lg:pt-8 flex flex-col items-start gap-3">
          <p dir="auto" className="text-2xl lg:text-3xl font-bold tracking-wide line-clamp-1 mobile:line-clamp-2 mobile:text-center [text-shadow:0_2px_12px_rgb(0_0_0/0.7)] mobile:mt-6 mobile:items-center mobile:mx-auto">
            {film.title}
          </p>

          <ul className="flex items-center mobile:mx-auto mobile:flex-wrap mobile:justify-evenly gap-3">
            {film.genreIds.map((id, i) => (
              <li key={id} className={`${genreChipClass(id)} px-3 py-1 text-sm`}>
                {
                  globalContext.genres[film.mediaType]?.find((g) => g.id === id)
                    ?.name
                }
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-1 mobile:mx-auto">
            <span className="mr-2">{film.mediaType === 'tv' ? 'TV' : 'Movie'}</span>
            <CountryBadge codes={film.originCountry} linkTo={film.mediaType} className="mr-2 text-xs" />
            {/* not rated yet (upcoming): no 0.0 */}
            {!!film.rating && (
              <>
                <MdStar className="text-yellow-300" />
                <span>{film.rating.toFixed(1)}</span>
              </>
            )}

          </div>
          <div className="flex items-center gap-1 mobile:mx-auto">
            {/* full date once it's out; not out yet the Remind button already says the day, so just the year; no date: nothing */}
            {film.releaseDate && (
              <>
                <FaRegCalendarAlt />
                <span title={film.mediaType === 'tv' ? 'First aired' : 'Released'} className="mr-3">
                  {isUpcoming(film)
                    ? new Date(film.releaseDate).getFullYear()
                    : new Date(film.releaseDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                </span>
              </>
            )}
            <div className="flex items-center gap-1 flex-1">
              <MdTrendingUp title="Popularity" />
              <span>{Math.round(film.views).toLocaleString('en-US')}</span>
            </div>
          </div>
          {/* how long: 2h 10m for a movie, seasons and episodes for a show */}
          {((film.mediaType === 'tv' ? !!film.seasonCount : !!film.runtime) || film.ageRating) && (
            <div className="flex flex-wrap items-center gap-1 mobile:mx-auto mobile:justify-center">
              {(film.mediaType === 'tv' ? !!film.seasonCount : !!film.runtime) && <>
              <MdSchedule />
              <span>
                {film.mediaType === 'tv'
                  ? `${film.seasonCount} Season${film.seasonCount === 1 ? '' : 's'}${film.episodeCount ? ` · ${film.episodeCount} Episodes` : ''}${film.showStatus ? ` · ${film.showStatus}` : ''}`
                  : `${Math.floor(film.runtime! / 60) ? `${Math.floor(film.runtime! / 60)}h ` : ''}${film.runtime! % 60}m`}
              </span>
              </>}
              {film.ageRating && (
                <span className="ml-3 flex items-center gap-1.5">
                  Age rating:
                  {/* opens more titles with this rating */}
                  <Link
                    href={`/${film.mediaType === 'tv' ? 'tv' : 'movies'}?cert=${encodeURIComponent(film.ageCert ?? '')}`}
                    title={`More ${film.mediaType === 'tv' ? 'TV shows' : 'movies'} rated ${film.ageRating}`}
                    className="rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-sm font-semibold text-indigo-200 ring-1 ring-indigo-400/30 transition hover:bg-indigo-600/40"
                  >
                    {film.ageRating}
                  </Link>
                </span>
              )}
            </div>
          )}
          {film.nextEpisode && (
            <div className="flex items-center gap-1 mobile:mx-auto">
              <MdLiveTv />
              <span>
                Next episode: S{film.nextEpisode.season} E{film.nextEpisode.episode} · {episodeDay(film.nextEpisode.date)}
              </span>
            </div>
          )}
          {/* Arabic films already show their Arabic summary; others can switch to it when TMDB has one */}
          {/* the site's own background color, so the box reads as part of the page */}
          {(film.description || film.descriptionAr) && (
          <div className="flex max-w-3xl flex-col gap-2 rounded-xl bg-body/80 px-4 py-3 ring-1 ring-white/[0.06] mobile:mx-auto mobile:items-center">
            <p dir="auto" className="line-clamp-4 leading-relaxed text-white/90 [text-shadow:0_1px_8px_rgb(0_0_0/0.5)] mobile:text-center">
              {arabicSummary && film.descriptionAr ? film.descriptionAr : film.description}
            </p>
            {film.descriptionAr && film.descriptionAr !== film.description && (
              <button
                onClick={() => setArabicSummary((on) => !on)}
                className="self-start text-sm font-medium text-indigo-300 transition hover:text-indigo-200 mobile:self-center"
              >
                {arabicSummary ? 'Read in English' : 'اقرأ بالعربي'}
              </button>
            )}
          </div>
          )}
          <div className="flex flex-wrap items-center gap-2 mobile:mx-auto mobile:justify-center">
            {/* always offered: with no TMDB trailer the modal searches YouTube, or says it isn't out yet */}
            {(
              <button
                type="button"
                onClick={() => (trailers[0] ? playTrailer(trailers[0].key) : setTrailerModelSrc('none'))}
                className="flex items-center gap-2 rounded-full bg-indigo-800/90 px-5 py-2 text-sm font-semibold backdrop-blur-sm shadow-lg shadow-indigo-950/50 ring-1 ring-indigo-300/20 transition hover:bg-indigo-700"
              >
                <MdPlayArrow size={20} />
                Play Trailer
              </button>
            )}
            <MyListButton film={film} variant="full" />
            {isUpcoming(film) && <RemindButton film={film} withDate />}
            <button
              type="button"
              onClick={share}
              className="flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold ring-1 ring-white/30 backdrop-blur-sm transition hover:bg-white/20"
            >
              {shared ? <MdCheck size={18} className="text-emerald-400" /> : <MdShare size={18} />}
              {shared ? 'Link copied' : 'Share'}
            </button>
          </div>
        </div>
      </Section>

      {/* Casts  */}
      <Section
        className="mobile:text-center "
        title="Casts"
        hidden={casts.length === 0}
      >
        <Slider
          sliderKey={`cast-slider-${props.mediaType}-${id}`}
          isMoviesCard={true}
          backToStart={true}
        >
          {casts.map((cast, i) => (
            <div key={i} className="mb-6">
              <Card
                withPlay={false}
                onClick={() => router.push(`/person/${cast.id}`)}
                imageSrc={tmdbImageSrc(cast.profilePath, 'h632')}
                cardType="cast"
                mediaType={film.mediaType}
                releaseDate={film.releaseDate}
              ></Card>
              <p className="opacity-[0.9] text-sm text-center line-clamp-1 px-3">
                {cast.characterName?.split(' / ')[0]}
              </p>
              <p dir="auto" className="font-semibold text-center line-clamp-1 px-3">{cast.name}</p>
            </div>
          ))}
        </Slider>
      </Section>

      {/* Trailers  */}
      <Section
        className="mobile:text-center"
        title="Trailers"
        hidden={trailers.length < 2} // a single trailer is already behind Play Trailer
      >
        <Slider
          sliderKey={`trailer-slider-${id}`}
          isTrailerCard={true}
          trailers={trailers}
        >
          {
            trailers.map((trailer, i) => (
              <div key={i}>
                <Card
                  onClick={() => playTrailer(trailer.key)}
                  key={i}
                  imageSrc={youtubeThubnail(trailer.key)}
                  fallbackSrc={youtubeThubnailFallback(trailer.key)}
                  className="mb-4"
                  cardType="trailer"
                  mediaType={film.mediaType}
                  releaseDate={film.releaseDate}
                ></Card>
              </div>
            ))
          }
        </Slider>
      </Section>

      {/* Seasons  */}
      <Section
        className="mobile:text-center  "
        title="Seasons"
        hidden={film.seasons.length === 0}
      >
        <Slider
          sliderKey={`season-slider-${id}`}
          isSeasonsCard={true}
          season={film.seasons}
        >
          {
            film.seasons.map((season, i) => (
              <div key={i}>
                <Card
                  onClick={() =>
                    router.push(`/tv/${film.id}/season/${season.seasonNumber}`)
                  }
                  title={season.name}
                  imageSrc={tmdbImageSrc(season.posterPath)}
                  key={i}
                  cardType="season"
                  mediaType={film.mediaType}
                  releaseDate={film.releaseDate}
                ></Card>
              </div>
            ))
          }
        </Slider>
      </Section>
      {/* the series this movie belongs to */}
      <Section className="mobile:text-center" title={film.collection?.name} hidden={collection.length < 2}>
        <Slider sliderKey={`collection-slider-${id}`} isMoviesCard={true}>
          {collection.map((part) => (
            <Card
              key={part.id}
              onClick={() => router.push(`/movie/${part.id}`)}
              film={part}
              title={part.id === film.id ? `${part.title} (this one)` : part.title}
              imageSrc={tmdbImageSrc(part.posterPath)}
              rating={part.rating}
              genreIds={part.genreIds}
              views={part.views}
              mediaType="movie"
              releaseDate={part.releaseDate}
            ></Card>
          ))}
        </Slider>
      </Section>

      {/* Related titles */}
      <Section
        className="mobile:text-center  "
        title="Related"
        hidden={recommendations.length === 0}
      >
        <Slider sliderKey={`recommendations-slider-${id}`} isMoviesCard={true}>
          {
            recommendations.map((film, i) => (
              <Card
                onClick={() => router.push(`/${props.mediaType}/${film.id}`)}
                film={film}
                title={film.title}
                imageSrc={tmdbImageSrc(film.posterPath)}
                key={i}
                rating={film.rating}
                genreIds={film.genreIds}
                views={film.views}
                mediaType={film.mediaType}
                releaseDate={film.releaseDate}
              ></Card>
            ))
          }
        </Slider>
      </Section>
    </div>
  )
}
