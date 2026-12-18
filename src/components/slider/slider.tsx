'use client'
import { Children, ReactNode, useRef, useState } from 'react'
import type { Swiper as SwiperType } from 'swiper'
import { MdReplay } from 'react-icons/md'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Autoplay, Navigation, Pagination } from 'swiper/modules'
import type { SwiperOptions } from 'swiper/types'
import 'swiper/css'
import 'swiper/css/navigation'
import 'swiper/css/pagination'
import './slider.css'

interface Props {
  sliderKey: string // Unique key for each slider, used to remember its position
  isMoviesCard?: boolean
  isSeasonsCard?: boolean
  season?: any[]
  isTrailerCard?: boolean
  trailers?: any[]
  className?: string
  autoplay?: boolean
  dots?: boolean
  // stop at the last slide and offer a jump back to the first, instead of looping
  backToStart?: boolean
  children?: ReactNode
}

// Swiper listens to pointer events, so dragging works with touch, mouse and device emulators alike
export default function Slider(props: Props) {
  const slides = Children.toArray(props.children)
  const pressStart = useRef({ x: 0, y: 0 })
  const swiperRef = useRef<SwiperType | null>(null)
  const [atEnd, setAtEnd] = useState(false)

  let options: SwiperOptions = { slidesPerView: 1, loop: slides.length > 2 }

  if (props.isMoviesCard || props.isSeasonsCard) {
    options = {
      slidesPerView: 2,
      slidesPerGroup: 2,
      // Swiper needs at least slidesPerView + slidesPerGroup slides to loop
      loop: slides.length >= 10,
      // no empty slides when the count isn't a multiple of the row (20 titles, 6 a row): the loop just wraps
      loopAddBlankSlides: false,
      breakpoints: {
        481: { slidesPerView: 3, slidesPerGroup: 3 },
        768: { slidesPerView: 4, slidesPerGroup: 4 },
        1024: { slidesPerView: 5, slidesPerGroup: 5 },
        1536: { slidesPerView: 6, slidesPerGroup: 6 }, // the most per row: pages stop widening at 1600px
      },
    }
  }

  // Trailers: 16:9 cards, more per row as the screen widens; a lone one sits centered with no arrows
  if (props.isTrailerCard) {
    const many = slides.length > 1
    options = {
      slidesPerView: 1,
      slidesPerGroup: 1,
      allowTouchMove: many,
      breakpoints: many
        ? {
            641: { slidesPerView: 2, slidesPerGroup: 2 },
            1024: { slidesPerView: 3, slidesPerGroup: 3 },
            1536: { slidesPerView: 4, slidesPerGroup: 4 },
          }
        : undefined,
    }
  }

  if (props.backToStart) options.loop = false

  const showArrows = options.allowTouchMove !== false && slides.length > 1

  // Only rendered on the client (RootLayout waits for genres), so sessionStorage is available
  const savedIndex =
    typeof window !== 'undefined' ? sessionStorage.getItem(props.sliderKey) : null

  return (
    // A click that ends a drag is a swipe, not a selection: stop it before it reaches the card
    <div
      className={`relative ${atEnd ? 'slider-at-end' : ''}`}
      onPointerDownCapture={(e) => {
        pressStart.current = { x: e.clientX, y: e.clientY }
      }}
      onClickCapture={(e) => {
        const { x, y } = pressStart.current
        if (Math.hypot(e.clientX - x, e.clientY - y) > 10) {
          e.stopPropagation()
          e.preventDefault()
        }
      }}
    >
      <Swiper
        {...options}
        key={props.sliderKey}
        className={props.className}
        modules={[Navigation, Pagination, Autoplay]}
        speed={400}
        navigation={showArrows}
        pagination={props.dots ? { clickable: true } : false}
        autoplay={
          props.autoplay ? { delay: 5000, disableOnInteraction: false } : false
        }
        initialSlide={savedIndex ? parseInt(savedIndex, 10) : 0}
        onSwiper={(swiper) => {
          swiperRef.current = swiper
          setAtEnd(swiper.isEnd && !swiper.isBeginning)
        }}
        onSlideChange={(swiper) =>
          sessionStorage.setItem(props.sliderKey, `${swiper.realIndex}`)
        }
        onProgress={(swiper) => setAtEnd(swiper.isEnd && !swiper.isBeginning)}
      >
        {slides.map((slide, i) => (
          <SwiperSlide key={i}>{slide}</SwiperSlide>
        ))}
      </Swiper>

      {props.backToStart && atEnd && (
        <button
          type="button"
          onClick={() => swiperRef.current?.slideTo(0)}
          className="absolute right-2 top-1/2 z-20 -translate-y-1/2 flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-2 text-sm font-semibold text-black shadow-lg shadow-black/50 backdrop-blur transition hover:bg-white animate-[fadeIn_.25s_ease-out]"
        >
          <MdReplay size={18} />
          Back to first
        </button>
      )}
    </div>
  )
}
