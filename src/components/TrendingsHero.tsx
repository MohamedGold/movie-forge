
'use client'
import { Film } from '@/interfaces'
import Image from './Image'
import { genreChipClass, tmdbImageSrc } from '@/utilts'
import { useGlobalContext } from '@/app/RootLayout';
import {MdStar} from 'react-icons/md'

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
      className="h-[300px] min-h-[300px] rounded-lg relative flex items-center cursor-pointer"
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
        <div className="overlay-film-cover"></div>
      </div>
      {/* text */}
      <div className="flex flex-col gap-3 pl-3 items-start relative z-10 mx-[55px] max-w-[50%] mobile:max-w-[100%]">
        <div className=" flex  justify-center items-center">
          <div className="inline-flex  items-center justify-center">
            {/* media type */}
            <span className="capitalize font-normal  text-pretty   rounded-lg px-2 text-lg">
              {props.film.mediaType}:
            </span>
            {/* release data */}
            <span className="mr-2 font-semibold">
              {props.film.releaseDate
                ? new Date(props.film.releaseDate).getFullYear()
                : 'N/A'}
            </span>
            {/* rating */}
            <div className="flex items-center bg-body/60 px-1 rounded-lg justify-center ">
              <MdStar size={20} className="text-yellow-500  " />
              <span className=" ml- font-semibold fon  ">
                {props.film.rating?.toFixed(1)}
              </span>
            </div>
          </div>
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
        <p className="text-xl font-semibold  line-clamp-1">
          {props.film.title}
        </p>
        <p className="text-sm line-clamp-3 mb-14 text-white/70 ">
          {props.film.description}
        </p>
      </div>
    </div>
  )
}
