
'use client'
import Section from '@/components/Section'
import TrendingsHero from '@/components/TrendingsHero'
import { Film } from '@/interfaces'
import { useEffect, useState } from 'react'
import Slider from '../components/slider/slider'
import Card from '@/components/Card'
import { clearRecent, readRecent } from '@/recent'
import { useMyList } from '@/myList'
import { isUpcoming } from '@/components/MyListButton'
import { useRouter } from 'next/navigation'
import {
  getInTheaters,
  getPopular,
  getTopRated,
  getTrailers,
  getTrendings,
  getRecommendations,
  discover,
} from '@/api/tmdb-api'
import { isFilm, mergeFilms, tmdbImageSrc } from '@/utilts'
import TrailerModal from '@/components/TrailerModal'
import { useGlobalContext } from './RootLayout'

export default function Home() {
  const router = useRouter()

  const [trendings, setTrendings] = useState<Film[]>([])
  const [inTheaters, setInTheaters] = useState<Film[]>([])
  const [popular, setPopular] = useState<Film[]>([])
  const [egypt, setEgypt] = useState<Film[]>([])
  const [topRatedTv, setTopRatedTv] = useState<Film[]>([])
  const [recent, setRecent] = useState<Film[]>([])
  const { list: myList, mark } = useMyList()
  // titles I asked to be reminded of that have come out since
  const outNow = myList.filter((f) => f.remind && !isUpcoming(f))

  // titles like the newest one in My List (the list is newest first), minus what's saved already
  const seed = myList[0]
  const [becauseSaved, setBecauseSaved] = useState<Film[]>([])
  useEffect(() => {
    if (!seed) return setBecauseSaved([])
    const key = `because-${seed.mediaType}-${seed.id}`
    const cached = sessionStorage.getItem(key)
    if (cached) return setBecauseSaved(JSON.parse(cached))
    let live = true
    getRecommendations(seed.mediaType, seed.id).then((films) => {
      if (!live) return
      setBecauseSaved(films)
      sessionStorage.setItem(key, JSON.stringify(films))
    })
    return () => {
      live = false
    }
  }, [seed?.mediaType, seed?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const saved = new Set(myList.map((f) => `${f.mediaType}-${f.id}`))
  const suggestions = becauseSaved.filter((f) => f.posterPath && !saved.has(`${f.mediaType}-${f.id}`))
  useEffect(() => setRecent(readRecent()), []) // localStorage: only after the page is in the browser
  const [topRatedMovie, setTopRatedMovie] = useState<Film[]>([])

  const [trailerModelSrc, setTrailerModelSrc] = useState('')
  const [moreTrailers, setMoreTrailers] = useState<string[]>([])
  const [trailerFilm, setTrailerFilm] = useState<Film>()
  const [autoplay, setAutoplay] = useState(true) // Control autoplay

  const globalContext = useGlobalContext()

  const playTrailer = async (film: Film) => {
    setTrailerFilm(film)
    setMoreTrailers([])
    setTrailerModelSrc('loading') // open the window now, with a spinner
    setAutoplay(false) // Disable autoplay when trailer is played
    const [first, ...rest] = await getTrailers(film.mediaType, film.id)
    setMoreTrailers(rest.map((t) => t.key))
    // 'none' makes the modal say there is no trailer instead of failing silently
    setTrailerModelSrc((s) => (s === 'loading' ? (first ? `https://www.youtube.com/embed/${first.key}?autoplay=0` : 'none') : s))
  }

    const handleModalClose = () => {
      setTrailerModelSrc('')
      setAutoplay(true) // Enable autoplay when modal is closed
    }

  // حفظ البيانات في sessionStorage
  const saveDataToSession = (key: string, data: any) => {
    sessionStorage.setItem(key, JSON.stringify(data))
  }

  // استرجاع البيانات من sessionStorage
  const getDataFromSession = (key: string) => {
    const data = sessionStorage.getItem(key)
    return data ? JSON.parse(data) : null
  }

  const fetchTopRatedMovie = async () => {
    const cachedMovies = getDataFromSession('topRatedMovies')
    if (cachedMovies) {
      setTopRatedMovie(cachedMovies)
    } else {
      const movies = (await getTopRated('movie')).films
      setTopRatedMovie(movies)
      saveDataToSession('topRatedMovies', movies)
    }
  }

  const fetchTopRatedTv = async () => {
    const cachedTvs = getDataFromSession('topRatedTv')
    if (cachedTvs) {
      setTopRatedTv(cachedTvs)
    } else {
      const tvs = (await getTopRated('tv')).films
      setTopRatedTv(tvs)
      saveDataToSession('topRatedTv', tvs)
    }
  }

  const fetchPopular = async () => {
    const cachedPopular = getDataFromSession('popular')
    if (cachedPopular) {
      setPopular(cachedPopular)
    } else {
      const movies = await getPopular('movie')
      const tvs = await getPopular('tv')
      const mergedFilms = mergeFilms(movies, tvs, 25)
      setPopular(mergedFilms)
      saveDataToSession('popular', mergedFilms)
    }
  }

  // TMDB has no per-country trending: the most popular Egyptian titles of the last two years, out already
  const fetchEgypt = async () => {
    const cached = getDataFromSession('egypt')
    if (cached) return setEgypt(cached)
    const [movies, tvs] = await Promise.all([
      discover('movie', 1, undefined, 'EG', false, { recent: true }),
      discover('tv', 1, undefined, 'EG', false, { recent: true }),
    ])
    const out = (f: Film) => !!f.posterPath && !!f.releaseDate && new Date(f.releaseDate) <= new Date()
    const films = mergeFilms(movies.films.filter(out), tvs.films.filter(out), 25)
    setEgypt(films)
    saveDataToSession('egypt', films)
  }

  const fetchInTheaters = async () => {
    const cachedInTheaters = getDataFromSession('inTheaters')
    if (cachedInTheaters) {
      setInTheaters(cachedInTheaters)
    } else {
      const theaters = await getInTheaters()
      setInTheaters(theaters)
      saveDataToSession('inTheaters', theaters)
    }
  }

  const fetchTrending = async () => {
    const cachedTrending = getDataFromSession('trendings')
    if (cachedTrending) {
      setTrendings(cachedTrending)
    } else {
      const movies = await getTrendings('movie')
      const tvs = await getTrendings('tv')
      const mergedFilms = mergeFilms(movies, tvs)
      setTrendings(mergedFilms)
      saveDataToSession('trendings', mergedFilms)
    }
  }


  useEffect(() => {
    const fetchData = async () => {
      try {
        // انتظر حتى ينتهي fetchTrending أولاً
        await fetchTrending()

        // بعد انتهاء fetchTrending، نفذ باقي الفيتشات
        fetchInTheaters()
        fetchPopular()
        fetchEgypt()
        fetchTopRatedMovie()
        fetchTopRatedTv()
      } catch (error) {
        console.error('Error fetching data:', error)
      }
    }

    fetchData()

    // تأخير استعادة موقع التمرير للتأكد من اكتمال تحميل الصفحة
    const savedScrollPosition = sessionStorage.getItem('home-scroll-position')
    if (savedScrollPosition) {
      setTimeout(() => {
        window.scrollTo(0, parseFloat(savedScrollPosition))
      }, 200) // تأخير لمدة نصف ثانية
    }

    // حفظ موقع التمرير عند مغادرة الصفحة
    const saveScrollPosition = () => {
      sessionStorage.setItem('home-scroll-position', `${window.scrollY}`)
    }

    window.addEventListener('scroll', saveScrollPosition) // استخدم scroll بدلاً من beforeunload
    return () => {
      window.removeEventListener('scroll', saveScrollPosition)
    }
  }, [])

  const goToDetailPage = (film: Film) => {
    sessionStorage.setItem('home-scroll-position', `${window.scrollY}`)
    router.push(`/${film.mediaType}/${film.id}`)
  }

  return (
    <div className="min-h-[calc(100vh_-_200px)]">
      {/* Trailer Modal */}
      <TrailerModal
        onHide={handleModalClose}
        src={trailerModelSrc}
        alternates={moreTrailers}
        film={trailerFilm}
      ></TrailerModal>

      {/* trendings */}
      <Section className="!pt-0 pb-0" hidden={trendings.length === 0}>
        <Slider
          key={autoplay ? 'slider-autoplay-true' : 'slider-autoplay-false'} // Force re-render when autoplay changes
          sliderKey="trendings-slider"
          className="slick-hero mobile:mb-6 vs:mb-6"
          autoplay={autoplay}
          dots={true}
        >
          {
            trendings.map((film, i) => (
              <div key={i} className="relative">
                {/* Card for film details */}
                <TrendingsHero
                  film={film}
                  genresIds={film.genreIds}
                  priority={i === 0}
                  onClick={() => goToDetailPage(film)}
                  onPlayTrailer={() => playTrailer(film)}
                />

              </div>
            ))
          }
        </Slider>
      </Section>

      <Section title="Out now from your reminders" hidden={outNow.length === 0}>
        <Slider sliderKey="reminders-slider" isMoviesCard={true}>
          {outNow.map((film) => (
            <div key={`${film.mediaType}-${film.id}`} className="flex flex-col">
              <Card
                onClick={() => goToDetailPage(film)}
                title={film.title}
                film={film}
                imageSrc={tmdbImageSrc(film.posterPath)}
                rating={film.rating}
                genreIds={film.genreIds}
                views={film.views}
                mediaType={film.mediaType}
                releaseDate={film.releaseDate}
              ></Card>
              {/* it stays in My List; only the reminder goes */}
              <button
                onClick={() => mark(film, { remind: false })}
                className="-mt-1 self-center rounded-full px-3 py-0.5 text-xs font-medium text-white/60 ring-1 ring-white/15 transition hover:bg-white/10 hover:text-white"
              >
                Got it
              </button>
            </div>
          ))}
        </Slider>
      </Section>

      <Section title={seed ? `Because you saved ${seed.title}` : ''} hidden={suggestions.length === 0}>
        <Slider sliderKey="because-saved-slider" isMoviesCard={true}>
          {suggestions.map((film) => (
            <Card
              key={`${film.mediaType}-${film.id}`}
              onClick={() => goToDetailPage(film)}
              title={film.title}
              film={film}
              imageSrc={tmdbImageSrc(film.posterPath)}
              rating={film.rating}
              genreIds={film.genreIds}
              views={film.views}
              mediaType={film.mediaType}
              releaseDate={film.releaseDate}
            ></Card>
          ))}
        </Slider>
      </Section>

      {/* titles opened on this device, newest first */}
      <Section
        title="Recently Viewed"
        hidden={recent.length === 0}
        titleExtra={
          <button
            onClick={() => {
              clearRecent()
              setRecent([])
            }}
            className="rounded-full px-3 py-1 text-sm font-medium text-white/60 ring-1 ring-white/10 transition hover:bg-white/10 hover:text-white"
          >
            Clear
          </button>
        }
      >
        <Slider sliderKey="recent-slider" isMoviesCard={true}>
          {recent.map((film) => (
            <Card
              key={`${film.mediaType}-${film.id}`}
              onClick={() => goToDetailPage(film)}
              title={film.title}
              film={film}
              imageSrc={tmdbImageSrc(film.posterPath)}
              rating={film.rating}
              genreIds={film.genreIds}
              views={film.views}
              mediaType={film.mediaType}
              releaseDate={film.releaseDate}
            ></Card>
          ))}
        </Slider>
      </Section>

      {/* in theaters */}
      <Section title="In Theaters" hidden={inTheaters.length === 0}>
        <Slider sliderKey="inTheaters-slider" isMoviesCard={true}>
          {
            inTheaters.map((film, i) => (
              <Card
                key={i}
                onClick={() => goToDetailPage(film)}
                title={film.title}
                film={film}
                imageSrc={tmdbImageSrc(film.posterPath)}
                rating={film.rating} // التقييم
                genreIds={film.genreIds} // تمرير الـ genreIds
                views={film.views} // عدد المشاهدات
                mediaType={film.mediaType} // تمرير نوع الوسائط (فيلم/مسلسل)
                releaseDate={film.releaseDate}
              ></Card>
            ))
          }
        </Slider>
      </Section>

      {/* popular */}
      <Section title="What's Popular" hidden={popular.length === 0}>
        <Slider sliderKey="popular-slider" isMoviesCard={true}>
          {
            popular.map((film, i) => (
              <Card
                key={i}
                onClick={() => goToDetailPage(film)}
                title={film.title}
                film={film}
                imageSrc={tmdbImageSrc(film.posterPath)}
                rating={film.rating} // التقييم
                genreIds={film.genreIds} // تمرير الـ genreIds
                views={film.views} // عدد المشاهدات
                mediaType={film.mediaType} // تمرير نوع الوسائط (فيلم/مسلسل)
                releaseDate={film.releaseDate}
              ></Card>
            ))
          }
        </Slider>
      </Section>

      {/* trending in Egypt */}
      <Section title="Trending in Egypt" hidden={egypt.length === 0}>
        <Slider sliderKey="egypt-slider" isMoviesCard={true}>
          {egypt.map((film, i) => (
            <Card
              key={i}
              onClick={() => goToDetailPage(film)}
              title={film.title}
              film={film}
              imageSrc={tmdbImageSrc(film.posterPath)}
              rating={film.rating}
              genreIds={film.genreIds}
              views={film.views}
              mediaType={film.mediaType}
              releaseDate={film.releaseDate}
            ></Card>
          ))}
        </Slider>
      </Section>

      {/* top rated tv */}
      <Section
        title="Top Rated TV"
        hidden={topRatedTv.length === 0}
        onTitleClick={() => router.push(`/list/top-rated-tv`)}
        viewMoreButton={true}
        onViewMoreClick={() => router.push(`/list/top-rated-tv`)}
      >
        <Slider sliderKey="topRatedTv-slider" isMoviesCard={true}>
          {
            topRatedTv.map((film, i) => (
              <Card
                key={i}
                onClick={() => goToDetailPage(film)}
                title={film.title}
                film={film}
                imageSrc={tmdbImageSrc(film.posterPath)}
                rating={film.rating} // التقييم
                genreIds={film.genreIds} // تمرير الـ genreIds
                views={film.views} // عدد المشاهدات
                mediaType={film.mediaType} // تمرير نوع الوسائط (فيلم/مسلسل)
                releaseDate={film.releaseDate}
              ></Card>
            ))
          }
        </Slider>
      </Section>

      {/* top rated movies */}
      <Section
        title="Top Rated Movies"
        hidden={topRatedMovie.length === 0}
        onTitleClick={() => router.push(`/list/top-rated-movies`)}
        viewMoreButton={true}
        onViewMoreClick={() => router.push(`/list/top-rated-movies`)}
      >
        <Slider sliderKey="topRatedMovie-slider" isMoviesCard={true}>
          {
            topRatedMovie.map((film, i) => (
              <Card
                key={i}
                onClick={() => goToDetailPage(film)}
                title={film.title}
                film={film}
                imageSrc={tmdbImageSrc(film.posterPath)}
                rating={film.rating} // التقييم
                genreIds={film.genreIds} // تمرير الـ genreIds
                views={film.views} // عدد المشاهدات
                mediaType={film.mediaType} // تمرير نوع الوسائط (فيلم/مسلسل)
                releaseDate={film.releaseDate}
              ></Card>
            ))
          }
        </Slider>
      </Section>
    </div>
  )
}