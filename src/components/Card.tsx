
'use client'
import { CustomComponentProps, Film } from '@/interfaces'
import MyListButton from './MyListButton'
import CountryBadge, { useCountries } from './CountryBadge'
import Image from './Image'
import { MdPlayArrow, MdStar, MdTrendingUp } from 'react-icons/md' // أيقونة النجمة
import { useGlobalContext } from '@/app/RootLayout'
import { MediaType } from '@/types'
import { genreChipClass, mergeClassName } from '@/utilts'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'

interface Props extends CustomComponentProps {
  imageSrc: string
  film?: Film // when given, the card gets a My List heart
  fallbackSrc?: string
  title?: string
  rating?: number // إضافة التقييم
  genreIds?: number[] // IDs للتصنيفات
  views?: number // إضافة عدد المشاهدات
  onClick?: () => void
  withPlay?: boolean
  mediaType: MediaType // نوع الوسائط (فيلم/مسلسل)
  releaseDate: string
  cardType?: 'default' | 'cast' | 'season' | 'trailer' // Add a cardType prop
}

export default function Card(props: Props) {
  const withPlay = props.withPlay ?? true

  // الحصول على التصنيفات من الـ globalContext
  const { genres } = useGlobalContext()

  /// الحصول على أسماء التصنيفات بناءً على genreIds (عرض حد أقصى لتصنيفين)
  const cardGenres = (props.genreIds ?? [])
    .map((id) => ({ id, name: genres[props.mediaType]?.find((g) => g.id === id)?.name }))
    .filter((g) => g.name)
    .slice(0, 2)

  // cast, trailer and season cards show only the image
  const hasInfo = !props.cardType || props.cardType === 'default'
  const year = props.releaseDate ? new Date(props.releaseDate).getFullYear() || '' : ''

  // phones have no hover: a long press shows what hover shows, a tap still opens
  const [peek, setPeek] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const start = useRef({ x: 0, y: 0 })
  const swallowClick = useRef(false)

  useEffect(() => {
    if (!peek) return
    const close = () => setPeek(false)
    // the next touch anywhere (or a scroll) hides it again
    const t = setTimeout(() => document.addEventListener('touchstart', close, { once: true }))
    window.addEventListener('scroll', close, { once: true, passive: true })
    return () => {
      clearTimeout(t)
      document.removeEventListener('touchstart', close)
      window.removeEventListener('scroll', close)
    }
  }, [peek])

  const cancelPress = () => clearTimeout(timer.current)

  // a movie's country costs a request: only once the card is hovered or long-pressed
  const [seen, setSeen] = useState(false)
  const countries = useCountries(props.film ?? { id: 0, mediaType: 'movie', originCountry: [] }, seen || peek)

  return (
    <div
      onMouseEnter={() => setSeen(true)}
      onTouchStart={(e) => {
        start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
        timer.current = setTimeout(() => {
          setPeek(true)
          swallowClick.current = true
        }, 450)
      }}
      onTouchMove={(e) => {
        const dx = e.touches[0].clientX - start.current.x
        const dy = e.touches[0].clientY - start.current.y
        if (dx * dx + dy * dy > 100) cancelPress()
      }}
      onTouchEnd={cancelPress}
      onTouchCancel={cancelPress}
      // stops the browser's own long-press menu and text search sheet
      onContextMenu={(e) => peek || swallowClick.current ? e.preventDefault() : undefined}
      // Slider blocks this click when it ends a swipe
      onClick={() => {
        if (swallowClick.current) {
          swallowClick.current = false
          return
        }
        props.onClick?.()
      }}
      className={mergeClassName(
        'mx-3 my-1.5 cursor-pointer select-none [-webkit-touch-callout:none]',
        props.className
      )}
    >
      <div className={`group ${peek ? 'peek' : ''} ${props.cardType === 'trailer' ? 'aspect-video' : 'mobile:min-h-[200px] vs:min-h-[200px] sm:min-h-[200px] lg:min-h-[333.60px] h-[200px]'} relative rounded-lg overflow-hidden ring-1 ring-white/5 transition-shadow duration-300 group-hover:shadow-xl group-hover:shadow-black/60 group-hover:ring-white/15 group-[.peek]:shadow-xl group-[.peek]:shadow-black/60 group-[.peek]:ring-white/15`}>
        <div className="h-full w-full motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-out motion-safe:group-hover:scale-105 motion-safe:group-[.peek]:scale-105">
          <Image alt="" src={props.imageSrc} fallbackSrc={props.fallbackSrc} />
        </div>

        {props.film && <MyListButton film={props.film} />}
        {hasInfo && (
          <CountryBadge
            codes={countries}
            className="pointer-events-none absolute left-2 top-2 z-10 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-[.peek]:opacity-100"
          />
        )}

        {withPlay && (
          // bottom-up gradient keeps the poster visible instead of blacking it out
          <div className={`absolute inset-0 grid place-items-center ${hasInfo ? 'pb-10' : ''} bg-gradient-to-t from-black/90 via-black/30 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-[.peek]:opacity-100`}>
            <span
              aria-hidden="true"
              className="relative grid size-14 mobile:size-11 place-items-center rounded-full bg-indigo-700 text-white ring-1 ring-indigo-300/40 shadow-lg shadow-indigo-950/70 transition-all duration-300 ease-out scale-75 opacity-0 group-hover:scale-100 group-hover:opacity-100 group-[.peek]:scale-100 group-[.peek]:opacity-100 group-hover:delay-75"
            >
              {/* soft ring pulsing out while hovered */}
              <span className="absolute inset-0 rounded-full bg-indigo-600/50 group-hover:animate-[playPulse_1.6s_ease-out_infinite] group-[.peek]:animate-[playPulse_1.6s_ease-out_infinite] motion-reduce:!animate-none" />
              <MdPlayArrow className="relative size-8 mobile:size-6 translate-x-px" />
            </span>
          </div>
        )}

        {/* التصنيفات والتقييم: شريط تحت الصورة فوق التدرج، فالـ play في النص يفضل لوحده */}
        {hasInfo && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col gap-1.5 p-2.5 opacity-0 translate-y-2 transition-all duration-300 ease-out group-hover:opacity-100 group-hover:translate-y-0 group-[.peek]:opacity-100 group-[.peek]:translate-y-0">
              {cardGenres.length > 0 && (
                <ul className="flex flex-wrap gap-1">
                  {cardGenres.map((g) => (
                    <li
                      key={g.id}
                      className={`${genreChipClass(g.id)} max-w-full truncate text-[11px] leading-tight`}
                    >
                      {g.name}
                    </li>
                  ))}
                </ul>
              )}

              {/* ★ 7.5 · Movie: 2026 · ↗ 72, plain text like the hero */}
              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs font-medium text-white/90 [text-shadow:0_1px_3px_rgb(0_0_0/0.9)]">
                {[
                  !!props.rating && (
                    <span key="r" className="flex items-center gap-0.5 font-semibold text-white">
                      <MdStar className="text-amber-400" size={14} />
                      {props.rating.toFixed(1)}
                    </span>
                  ),
                  props.mediaType && (
                    <span key="t">
                      {props.mediaType === 'tv' ? 'TV' : 'Movie'}
                      {year ? <>: <span className="font-semibold text-white">{year}</span></> : ''}
                    </span>
                  ),
                  !!props.views && (
                    <span key="v" className="flex items-center gap-0.5" title="Popularity">
                      <MdTrendingUp size={14} />
                      {Math.round(props.views).toLocaleString('en-US')}
                    </span>
                  ),
                ]
                  .filter(Boolean)
                  .flatMap((el, i) => (i ? [<span key={`d${i}`} aria-hidden="true" className="text-white/40">·</span>, el] : [el]))}
              </div>
            </div>
          )}
      </div>

      {/* اسم الفيلم تحت الصورة */}
      <div className="py-1.5 text-center">
        {props.film ? (
          // a real link: right-click / middle-click opens it in a new tab
          <Link
            href={`/${props.film.mediaType}/${props.film.id}`}
            dir="auto"
            draggable={false}
            onClick={(e) => {
              // ctrl/cmd/shift-click: the browser opens a new tab, the card must not navigate too
              if (e.ctrlKey || e.metaKey || e.shiftKey) e.stopPropagation()
              // a plain click goes through the card's own handler (it saves the scroll spot)
              else e.preventDefault()
            }}
            className="line-clamp-1 font-semibold transition-colors duration-200 hover:text-indigo-300"
          >
            {props.title}
          </Link>
        ) : (
          <p dir="auto" className="line-clamp-1 font-semibold">{props.title}</p>
        )}
      </div>
    </div>
  )
}
