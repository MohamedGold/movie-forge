
'use client'
import { Film } from '@/interfaces'
import Image from './Image'
import MyListButton from './MyListButton'
import CountryBadge, { useCountries } from './CountryBadge'
import { useEffect, useRef, useState } from 'react'
import { genreChipClass, tmdbImageSrc } from '@/utilts'
import { useGlobalContext } from '@/app/RootLayout';
import { MdPlayArrow, MdStar } from 'react-icons/md'

interface Props {
  film: Film
  onClick: () => void
  onPlayTrailer?: () => void
  genresIds?: number[]
  priority?: boolean // the first slide: it is the page's biggest picture
}

export default function TrendingsHero(props: Props) {
  const { genres } = useGlobalContext()

  // Map genreIds to genre names
  const heroGenres = (props.genresIds ?? [])
    .map((id) => ({ id, name: genres[props.film.mediaType]?.find((g) => g.id === id)?.name }))
    .filter((g) => g.name)
    .slice(0, 2)

  // a movie's country costs a request: only once its slide is on screen (the slider keeps every slide mounted)
  const ref = useRef<HTMLDivElement>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    if (seen || !ref.current) return
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold: 0.6 })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [seen])
  const countries = useCountries(props.film, seen)

  return (
    <div
      ref={ref}
      className="h-[280px] min-h-[280px] lg:h-[330px] 2xl:h-[390px] rounded-2xl mobile:rounded-xl overflow-hidden relative flex items-end pb-7 lg:pb-10 cursor-pointer"
      // Slider blocks this click when it ends a swipe
      onClick={props.onClick}
    >
      {/*  bg img */}
      <div className="absolute left-0  top-0 right-0 bottom-0">
        <div className="absolute inset-0 bg-gradient-to-r from-body via-transparent  to-body overlay-slick-hero"></div>
        <Image
          src={tmdbImageSrc(props.film.coverPath, 'w1280')}
          priority={props.priority}
          className="rounded-0  rounded-none"
          alt=""
        />
        {/* darker toward the bottom-left so the text reads on bright posters */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent"></div>
        {/* soft dark layer on the text side so the copy reads on bright images */}
        <div className="absolute inset-0 bg-gradient-to-r from-black/65 via-black/30 to-transparent mobile:from-black/55 mobile:via-black/40 vs:via-black/40"></div>
      </div>
      {/* text */}
      <div className="flex flex-col gap-3 mobile:gap-2 items-start relative z-10 ml-[70px] 2xl:ml-[90px] mr-6 max-w-[50%] vs:ml-6 vs:max-w-[85%] mobile:ml-5 mobile:max-w-[90%]">
        {/* "Movie: 2026" as text, the rating as the one highlighted badge */}
        <div className="flex items-center gap-3 [text-shadow:0_1px_3px_rgb(0_0_0/0.9),0_0_14px_rgb(0_0_0/0.7)]">
          <span className="text-base font-semibold text-white">
            {props.film.mediaType === 'tv' ? 'TV' : 'Movie'}:{' '}
            <span className="font-semibold text-white">
              {props.film.releaseDate ? new Date(props.film.releaseDate).getFullYear() : 'N/A'}
            </span>
          </span>
          {/* what the title is first (type, year, country), the rating last */}
          <CountryBadge codes={countries} linkTo={props.film.mediaType} className="text-xs [text-shadow:none]" />
          {!!props.film.rating && (
            <span className="flex items-center gap-1 text-base font-semibold text-white">
              <MdStar size={18} className="text-amber-400" />
              {props.film.rating.toFixed(1)}
            </span>
          )}
        </div>

        {/* genres */}
        {heroGenres.length > 0 && (
          <ul className="flex flex-wrap flex-row gap-1 ">
            {heroGenres.map((g) => (
              <li key={g.id} className={`${genreChipClass(g.id)} text-xs`}>
                {g.name}
              </li>
            ))}
          </ul>
        )}
        {/* title */}
        <p dir="auto" className="text-xl lg:text-2xl 2xl:text-3xl font-semibold line-clamp-1">
          {props.film.title}
        </p>
        <p className="text-sm 2xl:text-base line-clamp-3 mobile:line-clamp-2 text-white/70">
          {props.film.description}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-2.5">
        {props.onPlayTrailer && (
          <button
            className="flex items-center gap-2 rounded-full bg-indigo-800/90 px-5 py-2 text-sm font-semibold backdrop-blur-sm text-white shadow-lg shadow-indigo-950/50 ring-1 ring-indigo-300/20 transition hover:bg-indigo-700"
            onClick={(e) => {
              e.stopPropagation() // play here, don't open the movie page
              props.onPlayTrailer?.()
            }}
          >
            <MdPlayArrow size={20} />
            Play Trailer
          </button>
        )}
          <MyListButton film={props.film} variant="full" />
        </div>
      </div>
    </div>
  )
}
