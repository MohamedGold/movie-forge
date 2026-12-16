// slider.tsx
'use client'
import { ReactNode, useEffect, useState } from 'react'
import './slider.css'
import Slick, { Settings } from 'react-slick'

interface Props extends Omit<Settings, 'children'> {
  sliderKey: string // Unique key for each slider
  isMoviesCard?: boolean
  isSeasonsCard?: boolean
  season?: any[]
  isTrailerCard?: boolean
  trailers?: any[]
  children?: (onSwipe: boolean) => ReactNode
}

export default function Slider(props: Props) {
  let settings: Omit<Settings, 'children'> = {
    ...props,
    speed: 400,
    cssEase: 'ease-in-out',
  }

  // Settings for Movie Card
  if (props.isMoviesCard) {
    settings = {
      ...settings,
      infinite: true,
      slidesToShow: 5,
      slidesToScroll: 5,
      responsive: [
        {
          breakpoint: 600,
          settings: {
            slidesToShow: 3,
            slidesToScroll: 3,
          },
        },
        {
          breakpoint: 480,
          settings: {
            slidesToShow: 2,
            slidesToScroll: 2,
          },
        },
      ],
    }
  }

  // Settings for Trailer card
  if (props.isTrailerCard && props.trailers) {
    const slideCount = props.trailers.length > 1 ? 2 : 1
    const showArrows = props.trailers.length > 1
    const enableSwipe = props.trailers.length > 1

    settings = {
      ...settings,
      infinite: false,
      slidesToShow: slideCount,
      slidesToScroll: slideCount,
      arrows: showArrows,
      swipe: enableSwipe,
      responsive: [
        {
          breakpoint: 600,
          settings: {
            slidesToShow: slideCount,
            slidesToScroll: slideCount,
            arrows: showArrows,
            swipe: enableSwipe,
          },
        },
        {
          breakpoint: 480,
          settings: {
            slidesToShow: slideCount,
            slidesToScroll: slideCount,
            arrows: showArrows,
            swipe: enableSwipe,
          },
        },
      ],
    }
  }

  // Settings for Season Card
  if (props.isSeasonsCard && props.season) {
    const slideCount = props.season.length > 1 ? 2 : 1
    const showArrows = props.season.length > 1
    const enableSwipe = props.season.length > 1

    settings = {
      ...settings,
      infinite: false,
      slidesToShow: slideCount,
      slidesToScroll: slideCount,
      arrows: showArrows,
      swipe: enableSwipe,
      responsive: [
        {
          breakpoint: 600,
          settings: {
            slidesToShow: slideCount,
            slidesToScroll: slideCount,
            arrows: showArrows,
            swipe: enableSwipe,
          },
        },
        {
          breakpoint: 480,
          settings: {
            slidesToShow: slideCount,
            slidesToScroll: slideCount,
            arrows: showArrows,
            swipe: enableSwipe,
          },
        },
      ],
    }
  }

  const [onSwipe, setOnSwipe] = useState(false)
  const [initialSlide, setInitialSlide] = useState<number | null>(null)
  const [isReady, setIsReady] = useState(false)

  const saveSwipeIndex = (index: number) => {
    sessionStorage.setItem(props.sliderKey, `${index}`)
  }

  useEffect(() => {
    const savedIndex = sessionStorage.getItem(props.sliderKey)
    if (savedIndex !== null) {
      setInitialSlide(parseInt(savedIndex, 10))
    } else {
      setInitialSlide(0)
    }

    setIsReady(true)
  }, [props.sliderKey])

  if (!isReady || initialSlide === null) {
    return <div className='h-[100vh]'></div>
  }

  return (
    <Slick
      {...settings}
      autoplaySpeed={5000}
      initialSlide={initialSlide}
      onSwipe={() => setOnSwipe(true)}
      afterChange={(index) => {
        setOnSwipe(false)
        saveSwipeIndex(index)
      }}
    >
      {props.children ? props.children(onSwipe) : ''}
    </Slick>
  )
}





