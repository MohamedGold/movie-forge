
'use client'
import { Film } from '@/interfaces'
import Image from './Image'
import { genreChipClass, tmdbImageSrc } from '@/utilts'
import { useGlobalContext } from '@/app/RootLayout';
import { MdPlayArrow, MdStar } from 'react-icons/md'

interface Props {
  film: Film
  onClick: () => void
  onPlayTrailer?: () => void
  genresIds?: number[]
}

export default function TrendingsHero(props: Props) {
  const { genres } = useGlobalContext()

  // Map genreIds to genre names
  const heroGenres = (props.genresIds ?? [])
    .map((id) => ({ id, name: genres[props.film.mediaType]?.find((g) => g.id === id)?.name }))
    .filter((g) => g.name)
    .slice(0, 2)

  return (
    <div
      className="h-[280px] min-h-[280px] lg:h-[330px] 2xl:h-[390px] rounded-2xl mobile:rounded-xl overflow-hidden relative flex items-end pb-7 lg:pb-10 cursor-pointer"
      // Slider blocks this click when it ends a swipe
      onClick={props.onClick}
    >
      {/*  bg img */}
      <div className="absolute left-0  top-0 right-0 bottom-0">
        <div className="absolute inset-0 bg-gradient-to-r from-body via-transparent  to-body overlay-slick-hero"></div>
        <Image
          src={tmdbImageSrc(props.film.coverPath, 'w1280')}
          className="rounded-0  rounded-none"
          alt=""
        />
        {/* darker toward the bottom-left so the text reads on bright posters */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent"></div>
      </div>
      {/* text */}
      <div className="flex flex-col gap-3 mobile:gap-2 items-start relative z-10 ml-[70px] 2xl:ml-[90px] mr-6 max-w-[50%] vs:ml-6 vs:max-w-[85%] mobile:ml-5 mobile:max-w-[90%]">
        {/* one line: type tag · year · rating */}
        <div className="flex items-center gap-2 text-sm font-medium text-white">
          <span className="rounded-md bg-black/45 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider ring-1 ring-white/10 backdrop-blur-md">
            {props.film.mediaType === 'tv' ? 'TV Show' : 'Movie'}
          </span>
          {props.film.releaseDate && (
            <span className="rounded-md bg-black/45 px-2 py-0.5 ring-1 ring-white/10 backdrop-blur-md">
              {new Date(props.film.releaseDate).getFullYear()}
            </span>
          )}
          {!!props.film.rating && (
            <span className="flex items-center gap-1 rounded-md bg-black/45 px-2 py-0.5 font-semibold ring-1 ring-white/10 backdrop-blur-md">
              <MdStar size={15} className="text-amber-400" />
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
        <p className="text-xl lg:text-2xl 2xl:text-3xl font-semibold line-clamp-1">
          {props.film.title}
        </p>
        <p className="text-sm 2xl:text-base line-clamp-3 mobile:line-clamp-2 text-white/70">
          {props.film.description}
        </p>
        {props.onPlayTrailer && (
          <button
            className="mt-2 flex items-center gap-2 rounded-full bg-indigo-700/90 px-5 py-2 text-sm font-semibold backdrop-blur-sm text-white shadow-lg shadow-indigo-950/50 ring-1 ring-indigo-300/20 transition hover:bg-indigo-600"
            onClick={(e) => {
              e.stopPropagation() // play here, don't open the movie page
              props.onPlayTrailer?.()
            }}
          >
            <MdPlayArrow size={20} />
            Play Trailer
          </button>
        )}
      </div>
    </div>
  )
}
