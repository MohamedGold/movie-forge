
// catalog.tsx
'use client'
import { MdClose, MdTune } from 'react-icons/md'
import { Film, Genre } from '@/interfaces'
import { MediaType } from '@/types'
import { useEffect, useState, useRef } from 'react'
import Section from './Section'
import { useParams, usePathname, useRouter, useSearchParams } from 'next/navigation'
import Card from './Card'
import { discover, getTopRated, search, getGenres } from '@/api/tmdb-api'
import { genreChipClass, tmdbImageSrc } from '@/utilts'
import { COUNTRIES, isCountryCode, regionName } from '@/countries'
import { AGE_OPTIONS, certLabel, isCert } from '@/ages'
import { isMinRating, MIN_RATINGS, ratingLabel } from '@/ratings'
import ReleaseYears, { ReleaseWindow } from './ReleaseYears'
import { yearsLabel } from './pick/summary'

const useQuery = () => {
  const params = useSearchParams()
  const query = params.get('q') || ''
  return { query }
}

interface Props {
  type: MediaType | 'search' | 'list'
}


const PAGE_BTN = 'h-9 min-w-9 rounded-full px-3.5 text-sm font-medium bg-white/[0.06] text-white/80 ring-1 ring-white/10 transition hover:bg-white/[0.12] hover:text-white disabled:pointer-events-none disabled:opacity-35'

export default function Catalog(props: Props) {
  let title = ''
  let request: (page: number) => Promise<{
    totalPages: number
    films: Film[]
  }>

  const [films, setFilms] = useState<Film[]>([])
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(2)
  const [onLoading, setOnLoading] = useState(false)
  const [isInitialized, setIsInitialized] = useState(false)
  const [genres, setGenres] = useState<Genre[]>([])
  const [selectedGenres, setSelectedGenres] = useState<string[]>([])
  const [temporarySelectedGenres, setTemporarySelectedGenres] = useState<
    string[]
  >([])
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const [country, setCountry] = useState('') // TMDB origin country code, '' = any
  const [tempCountry, setTempCountry] = useState('')
  const [cert, setCert] = useState('') // age rating, "US:PG-13", '' = any
  const [tempCert, setTempCert] = useState('')
  const [rating, setRating] = useState(0) // ★ minimum, 0 = any; Movies and TV only (Top Rated is sorted by it already)
  const [tempRating, setTempRating] = useState(0)
  const [anime, setAnime] = useState(false) // anime only: Animation + anime keyword
  const [tempAnime, setTempAnime] = useState(false)
  const [release, setRelease] = useState<ReleaseWindow>({}) // when titles came out
  const [tempRelease, setTempRelease] = useState<ReleaseWindow>({})
  const router = useRouter()
  const { listTitle } = useParams<any>()
  const { query } = useQuery()
  const searchParams = useSearchParams()
  const pathname = usePathname()

  const scrollKey = `${props.type}-${query || listTitle || 'catalog'}`
  const ageKind = props.type === 'tv' || listTitle === 'top-rated-tv' ? 'tv' : 'movie'

  const modalRef = useRef<HTMLDivElement>(null)

  // Fetch genres based on media type
  useEffect(() => {
    const fetchGenres = async () => {
      const mediaType =
        props.type === 'tv' || listTitle === 'top-rated-tv' ? 'tv' : 'movie'
      const fetchedGenres = await getGenres(mediaType as MediaType)
      setGenres(fetchedGenres)
    }

    fetchGenres()
  }, [props.type, listTitle])

  switch (props.type) {
    case 'movie':
      title = 'Popular Movies'
      request = (page: number) =>
        discover('movie', page, selectedGenres.join(','), country, anime, release, cert, rating)
      break

    case 'tv':
      title = 'Popular TV'
      request = (page: number) => discover('tv', page, selectedGenres.join(','), country, anime, release, cert, rating)
      break

    case 'search':
      title = `Search results for ${query}`
      request = (page: number) => search(query, page)
      break

    case 'list':
      if (listTitle === 'top-rated-tv') {
        title = 'Top Rated TV'
        request = (page: number) =>
          getTopRated('tv', page, selectedGenres.join(','), country, anime, release, cert)
      } else if (listTitle === 'top-rated-movies') {
        title = 'Top Rated Movies'
        request = (page: number) =>
          getTopRated('movie', page, selectedGenres.join(','), country, anime, release, cert)
      } else {
        title = listTitle as string // في حالة عدم وجود قيم محددة
      }
      break

    default:
      break
  }

  const fetch = async (reset = false) => {
    if (!request || !isInitialized) return

    setOnLoading(true)
    const { films: newFilms, totalPages } = await request(currentPage)

    setOnLoading(false)
    setTotalPages(totalPages)
    if (reset) {
      setFilms(newFilms)
    } else {
      setFilms((arrs) => [...arrs, ...newFilms])
    }

    sessionStorage.setItem(`${scrollKey}-films`, JSON.stringify(newFilms))
    sessionStorage.setItem(`${scrollKey}-currentPage`, String(currentPage))
    sessionStorage.setItem(
      `${scrollKey}-selectedGenres`,
      JSON.stringify(selectedGenres)
    )
    sessionStorage.setItem(
      `${scrollKey}-temporarySelectedGenres`,
      JSON.stringify(temporarySelectedGenres)
    )
    sessionStorage.setItem(`${scrollKey}-country`, country)
    sessionStorage.setItem(`${scrollKey}-anime`, anime ? '1' : '')
    sessionStorage.setItem(`${scrollKey}-release`, JSON.stringify(release))
  }

  const handlePageChange = (pageNumber: number) => {
    if (pageNumber < 1 || pageNumber > totalPages) return

    sessionStorage.setItem(
      `${scrollKey}-scrollPosition-${currentPage}`,
      `${window.scrollY}`
    )

    setCurrentPage(pageNumber)

    setTimeout(() => {
      window.scrollTo(0, 0)
    }, 0)
  }

  const handleGenreSelect = (genreId: number) => {
    const genreIdStr = String(genreId)
    if (temporarySelectedGenres.includes(genreIdStr)) {
      setTemporarySelectedGenres(
        temporarySelectedGenres.filter((id) => id !== genreIdStr)
      )
    } else {
      setTemporarySelectedGenres([...temporarySelectedGenres, genreIdStr])
    }

    sessionStorage.setItem(
      `${scrollKey}-temporarySelectedGenres`,
      JSON.stringify([...temporarySelectedGenres])
    )
  }

  const applyGenres = (ids: string[], nextCountry = country, nextAnime = anime, nextRelease = release, nextCert = cert, nextRating = rating) => {
    setRating(nextRating)
    setTempRating(nextRating)
    sessionStorage.setItem(`${scrollKey}-rating`, nextRating ? String(nextRating) : '')
    setCert(nextCert)
    setTempCert(nextCert)
    sessionStorage.setItem(`${scrollKey}-cert`, nextCert)
    setRelease(nextRelease)
    setTempRelease(nextRelease)
    sessionStorage.setItem(`${scrollKey}-release`, JSON.stringify(nextRelease))
    setSelectedGenres(ids)
    setTemporarySelectedGenres(ids)
    setCountry(nextCountry)
    setTempCountry(nextCountry)
    setAnime(nextAnime)
    setTempAnime(nextAnime)
    sessionStorage.setItem(`${scrollKey}-country`, nextCountry)
    sessionStorage.setItem(`${scrollKey}-anime`, nextAnime ? '1' : '')
    setCurrentPage(1)
    setIsFilterOpen(false)
    sessionStorage.setItem(`${scrollKey}-selectedGenres`, JSON.stringify(ids))
    sessionStorage.setItem(`${scrollKey}-temporarySelectedGenres`, JSON.stringify(ids))
    // مسح جميع الـ scroll position من sessionStorage
    Object.keys(sessionStorage).forEach((key) => {
      if (key.startsWith(`${scrollKey}-scrollPosition-`)) {
        sessionStorage.removeItem(key)
      }
    })
  }

  const handleOutsideClick = (event: MouseEvent) => {
    if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
      setIsFilterOpen(false)
    }
  }

  useEffect(() => {
    if (isFilterOpen) {
      document.addEventListener('mousedown', handleOutsideClick)
    } else {
      document.removeEventListener('mousedown', handleOutsideClick)
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
    }
  }, [isFilterOpen])

  // while the filter box is open the page behind it stays put
  useEffect(() => {
    if (!isFilterOpen) return
    const html = document.documentElement
    const gap = window.innerWidth - html.clientWidth // keep the layout from shifting when the scrollbar goes
    html.style.overflow = 'hidden'
    html.style.paddingRight = `${gap}px`
    return () => {
      html.style.overflow = ''
      html.style.paddingRight = ''
    }
  }, [isFilterOpen])

  useEffect(() => {
    if (isInitialized) {
      fetch(true)
      sessionStorage.setItem(`${scrollKey}-currentPage`, String(currentPage))

      const savedScrollPosition = sessionStorage.getItem(
        `${scrollKey}-scrollPosition-${currentPage}`
      )
      if (savedScrollPosition) {
        setTimeout(() => {
          window.scrollTo(0, parseFloat(savedScrollPosition))
        }, 100)
      }
    }
  }, [query, props.type, currentPage, isInitialized, selectedGenres, country, anime, release, cert, rating])

  useEffect(() => {
    setCurrentPage(1)
  }, [query])

  useEffect(() => {
    const savedPage = sessionStorage.getItem(`${scrollKey}-currentPage`)
    const savedFilms = sessionStorage.getItem(`${scrollKey}-films`)
    const savedSelectedGenres = sessionStorage.getItem(
      `${scrollKey}-selectedGenres`
    )
    const savedTemporarySelectedGenres = sessionStorage.getItem(
      `${scrollKey}-temporarySelectedGenres`
    )
    const savedScrollPosition = sessionStorage.getItem(
      `${scrollKey}-scrollPosition-${currentPage}`
    )

    if (savedPage) {
      setCurrentPage(parseInt(savedPage, 10))
    }

    if (savedFilms) {
      setFilms(JSON.parse(savedFilms))
    }

    if (savedSelectedGenres) {
      setSelectedGenres(JSON.parse(savedSelectedGenres))
    }

    if (savedTemporarySelectedGenres) {
      setTemporarySelectedGenres(JSON.parse(savedTemporarySelectedGenres))
    }

    const savedCountry = sessionStorage.getItem(`${scrollKey}-country`)
    const savedCert = sessionStorage.getItem(`${scrollKey}-cert`)
    const savedRating = sessionStorage.getItem(`${scrollKey}-rating`)
    if (isMinRating(savedRating)) {
      setRating(Number(savedRating))
      setTempRating(Number(savedRating))
    }
    if (isCert(savedCert)) {
      setCert(savedCert)
      setTempCert(savedCert)
    }
    if (isCountryCode(savedCountry)) {
      setCountry(savedCountry)
      setTempCountry(savedCountry)
    }
    try {
      const saved = JSON.parse(sessionStorage.getItem(`${scrollKey}-release`) ?? '{}')
      setRelease(saved)
      setTempRelease(saved)
    } catch {}
    if (sessionStorage.getItem(`${scrollKey}-anime`)) {
      setAnime(true)
      setTempAnime(true)
    }

    // a country badge (KR) links here as ?country=KR: start fresh with just that filter
    // an age rating (+13) links here as ?cert=US:PG-13 the same way
    const linkedCountry = searchParams.get('country')
    const linkedCert = searchParams.get('cert')
    if (isCountryCode(linkedCountry) || isCert(linkedCert)) {
      setFilms([])
      applyGenres([], isCountryCode(linkedCountry) ? linkedCountry : '', false, {}, isCert(linkedCert) ? linkedCert : '', 0)
      router.replace(pathname, { scroll: false }) // back to the plain URL, the filter lives on in the session
    } else if (savedScrollPosition) {
      setTimeout(() => {
        window.scrollTo(0, parseFloat(savedScrollPosition))
      }, 200)
    }

    setIsInitialized(true)

    const handleScroll = () => {
      sessionStorage.setItem(
        `${scrollKey}-scrollPosition-${currentPage}`,
        `${window.scrollY}`
      )
    }

    window.addEventListener('scroll', handleScroll)
    return () => {
      window.removeEventListener('scroll', handleScroll)
    }
  }, [])

  const releaseLabel = release.recent ? 'Last 2 years' : yearsLabel(release.yearFrom, release.yearTo)
  const activeFilters = selectedGenres.length + (cert ? 1 : 0) + (rating ? 1 : 0) + (country ? 1 : 0) + (anime ? 1 : 0) + (releaseLabel ? 1 : 0)

  const renderPageNumbers = () => {
    const pages = []
    const startPage = Math.max(1, currentPage - 1)
    const endPage = Math.min(totalPages, currentPage + 1)

    for (let i = startPage; i <= endPage; i++) {
      pages.push(
        <button
          key={i}
          aria-current={currentPage === i ? 'page' : undefined}
          className={
            currentPage === i
              ? `${PAGE_BTN} !bg-indigo-700 !text-white !ring-indigo-400/40 shadow-lg shadow-indigo-950/50`
              : PAGE_BTN
          }
          onClick={() => handlePageChange(i)}
        >
          {i}
        </button>
      )
    }
    return pages
  }


  return (
    <div className="min-h-[calc(100vh_-_300px)]">
      <Section className="pt-8 mobile:pt-5">
        <h1 className="text-center text-2xl font-semibold lg:text-3xl">{title}</h1>
      </Section>

      {/* Filter and Clear All Filters Button */}
      {['movie', 'tv', 'list'].includes(props.type) && (
        <div className="mt-2 flex justify-center gap-2">
          <button
            className="flex h-10 items-center gap-2 rounded-full bg-white/[0.06] px-5 text-sm font-medium ring-1 ring-white/10 transition hover:bg-white/[0.12]"
            onClick={() => {
              setTempCountry(country)
              setTempCert(cert)
              setTempRating(rating)
              setTempAnime(anime)
              setTempRelease(release)
              setIsFilterOpen(true)
            }}
          >
            <MdTune size={18} className="opacity-70" />
            Filter{activeFilters > 0 && ` (${activeFilters})`}
          </button>
          <button
            hidden={activeFilters === 0}
            className="h-10 rounded-full px-5 text-sm font-medium text-white/60 ring-1 ring-white/10 transition hover:bg-white/[0.06] hover:text-white"
            onClick={() => applyGenres([], '', false, {}, '', 0)}
          >
            Clear All Filters
          </button>
        </div>
      )}

      {/* the active filter has to be visible, or a filtered list looks like a broken one */}
      {activeFilters > 0 && (
        <div className="mt-4 mb-2 flex flex-wrap items-center justify-center gap-2 px-3 text-sm">
          <span className="opacity-70">Filtered by:</span>
          {releaseLabel && (
            <button
              onClick={() => applyGenres(selectedGenres, country, anime, {})}
              className="flex items-center gap-1 rounded-full bg-indigo-700/30 px-2.5 py-0.5 text-xs font-medium text-indigo-100 ring-1 ring-indigo-400/40 hover:opacity-80"
              aria-label="Remove release years filter"
            >
              {releaseLabel}
              <span aria-hidden="true">×</span>
            </button>
          )}
          {anime && (
            <button
              onClick={() => applyGenres(selectedGenres, country, false)}
              className="flex items-center gap-1 rounded-full bg-indigo-700/30 px-2.5 py-0.5 text-xs font-medium text-indigo-100 ring-1 ring-indigo-400/40 hover:opacity-80"
              aria-label="Remove Anime filter"
            >
              Anime
              <span aria-hidden="true">×</span>
            </button>
          )}
          {!!rating && (
            <button
              onClick={() => applyGenres(selectedGenres, country, anime, release, cert, 0)}
              className="flex items-center gap-1 rounded-full bg-indigo-700/30 px-2.5 py-0.5 text-xs font-medium text-indigo-100 ring-1 ring-indigo-400/40 hover:opacity-80"
              aria-label="Remove rating filter"
            >
              {ratingLabel(rating)}
              <span aria-hidden="true">×</span>
            </button>
          )}
          {cert && (
            <button
              onClick={() => applyGenres(selectedGenres, country, anime, release, '')}
              className="flex items-center gap-1 rounded-full bg-indigo-700/30 px-2.5 py-0.5 text-xs font-medium text-indigo-100 ring-1 ring-indigo-400/40 hover:opacity-80"
              aria-label="Remove age rating filter"
            >
              Age {certLabel(cert)}
              <span aria-hidden="true">×</span>
            </button>
          )}
          {country && (
            <button
              onClick={() => applyGenres(selectedGenres, '')}
              className="flex items-center gap-1 rounded-full bg-indigo-700/30 px-2.5 py-0.5 text-xs font-medium text-indigo-100 ring-1 ring-indigo-400/40 hover:opacity-80"
              aria-label={`Remove ${regionName(country)} filter`}
            >
              {regionName(country)}
              <span aria-hidden="true">×</span>
            </button>
          )}
          {selectedGenres.map((id) => (
            <button
              key={id}
              onClick={() => applyGenres(selectedGenres.filter((g) => g !== id))}
              className={`${genreChipClass(Number(id))} flex items-center gap-1 hover:opacity-80`}
              aria-label={`Remove ${genres.find((g) => String(g.id) === id)?.name} filter`}
            >
              {genres.find((g) => String(g.id) === id)?.name ?? id}
              <span aria-hidden="true">×</span>
            </button>
          ))}
        </div>
      )}

      {/* Filter Modal Popup */}
      {isFilterOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overscroll-contain bg-black/60 backdrop-blur-sm"
          // the wheel anywhere outside the box scrolls the box
          onWheel={(e) => {
            if (!modalRef.current?.contains(e.target as Node)) modalRef.current?.scrollBy({ top: e.deltaY })
          }}
        >
          <div
            ref={modalRef}
            className="max-h-[85dvh] w-[90%] max-w-lg animate-[menuIn_.15s_ease-out] overflow-y-auto overscroll-contain rounded-2xl bg-header p-6 shadow-2xl shadow-black/60 ring-1 ring-white/10"
          >
            {/* stays at the top corner while the box scrolls */}
            <button
              type="button"
              aria-label="Close filters"
              onClick={() => setIsFilterOpen(false)}
              className="sticky top-0 z-10 float-right -mr-2 -mt-2 grid size-9 place-items-center rounded-full bg-white/10 text-white/80 ring-1 ring-white/10 backdrop-blur-md transition-colors hover:bg-white/20 hover:text-white"
            >
              <MdClose size={20} />
            </button>
            <h2 className="mb-3 text-lg font-bold">Type</h2>
            <div className="mb-6 flex flex-wrap gap-2">
              {[false, true].map((on) => (
                <button
                  key={String(on)}
                  onClick={() => {
                    setTempAnime(on)
                    // anime is already animation: the Animation genre would only get in the way
                    if (on) setTemporarySelectedGenres(temporarySelectedGenres.filter((id) => id !== '16'))
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-sm transition ${
                    tempAnime === on
                      ? 'bg-indigo-700/40 text-white ring-1 ring-indigo-400/60'
                      : 'bg-white/[0.05] ring-1 ring-white/10 hover:bg-white/10'
                  }`}
                >
                  {on ? 'Anime' : 'All'}
                </button>
              ))}
            </div>
            <h2 className="text-lg font-bold mb-4">Select Genres</h2>
            {/* p-1: room for the chosen genre's ring, which the scroll box would clip */}
            <div className="grid grid-cols-3 mobile:grid-cols-2 mobile:max-h-64 overflow-y-auto gap-3 mt-1 mb-4 p-1">
              {genres.filter((g) => !g.seriesOnly && !(tempAnime && g.id === 16)).map((genre) => (
                <button
                  key={String(genre.id)}
                  onClick={() => handleGenreSelect(genre.id)}
                  className={`px-3 py-2.5 rounded-lg transition ${
                    temporarySelectedGenres.includes(String(genre.id))
                      ? 'bg-indigo-700/40 text-white ring-1 ring-indigo-400/60'
                      : 'bg-white/[0.05] ring-1 ring-white/10 hover:bg-white/10'
                  }`}
                >
                  {genre.name}
                </button>
              ))}
            </div>
            <h2 className="mt-6 mb-3 text-lg font-bold">Released</h2>
            <ReleaseYears value={tempRelease} onChange={setTempRelease} center={false} />
            {props.type !== 'list' && (
              <>
                <h2 className="mt-6 mb-3 text-lg font-bold">Rating</h2>
                <div className="flex flex-wrap gap-2">
                  {[0, ...MIN_RATINGS].map((min) => (
                    <button
                      key={min}
                      onClick={() => setTempRating(min)}
                      className={`rounded-full px-3.5 py-1.5 text-sm transition ${
                        tempRating === min
                          ? 'bg-indigo-700/40 text-white ring-1 ring-indigo-400/60'
                          : 'bg-white/[0.05] ring-1 ring-white/10 hover:bg-white/10'
                      }`}
                    >
                      {min ? ratingLabel(min) : 'Any'}
                    </button>
                  ))}
                </div>
              </>
            )}
            <h2 className="mt-6 mb-3 text-lg font-bold">Age rating</h2>
            <div className="mb-2 flex flex-wrap gap-2">
              {[{ value: '', label: 'Any' }, ...AGE_OPTIONS[ageKind]].map((o) => (
                <button
                  key={o.value || 'any'}
                  onClick={() => setTempCert(o.value)}
                  className={`rounded-full px-3.5 py-1.5 text-sm transition ${
                    tempCert === o.value
                      ? 'bg-indigo-700/40 text-white ring-1 ring-indigo-400/60'
                      : 'bg-white/[0.05] ring-1 ring-white/10 hover:bg-white/10'
                  }`}
                >
                  {o.label}
                </button>
              ))}
              {/* a linked rating from another country (KR 15) shows as its own choice */}
              {tempCert && !AGE_OPTIONS[ageKind].some((o) => o.value === tempCert) && (
                <button className="rounded-full bg-indigo-700/40 px-3.5 py-1.5 text-sm text-white ring-1 ring-indigo-400/60">{certLabel(tempCert)}</button>
              )}
            </div>
            <h2 className="mt-6 mb-3 text-lg font-bold">Country</h2>
            <div className="mb-6 flex flex-wrap gap-2">
              {[['', 'Any'], ...COUNTRIES].map(([code, name]) => (
                <button
                  key={code || 'any'}
                  onClick={() => setTempCountry(code)}
                  className={`rounded-full px-3.5 py-1.5 text-sm transition ${
                    tempCountry === code
                      ? 'bg-indigo-700/40 text-white ring-1 ring-indigo-400/60'
                      : 'bg-white/[0.05] ring-1 ring-white/10 hover:bg-white/10'
                  }`}
                >
                  {name}
                </button>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button
                className="mr-auto h-10 rounded-full px-4 text-sm font-medium text-white/60 transition hover:bg-white/[0.06] hover:text-white"
                onClick={() => {
                  setTemporarySelectedGenres([])
                  setTempCountry('')
                  setTempCert('')
                  setTempRating(0)
                  setTempAnime(false)
                  setTempRelease({})
                  sessionStorage.setItem(
                    `${scrollKey}-temporarySelectedGenres`,
                    JSON.stringify([])
                  )
                }}
              >
                Reset
              </button>
              <button
                className="h-10 rounded-full px-5 text-sm font-medium ring-1 ring-white/10 transition hover:bg-white/[0.08]"
                onClick={() => setIsFilterOpen(false)}
              >
                Cancel
              </button>
              <button
                className="h-10 rounded-full bg-indigo-700 px-6 text-sm font-semibold shadow-lg shadow-indigo-950/50 transition hover:bg-indigo-600"
                onClick={() => applyGenres(temporarySelectedGenres, tempCountry, tempAnime, tempRelease, tempCert, tempRating)}
              >
                Find
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="mb-3 mt-6 flex flex-wrap justify-center gap-2 px-3">
        <button
          hidden={currentPage === 1}
          disabled={currentPage === 1}
          onClick={() => handlePageChange(1)}
          className={PAGE_BTN}
        >
          First
        </button>
        <button
          disabled={currentPage === 1}
          onClick={() => handlePageChange(currentPage - 1)}
          className={PAGE_BTN}
        >
          Prev
        </button>
        {renderPageNumbers()}
        <button
          disabled={currentPage === totalPages}
          onClick={() => handlePageChange(currentPage + 1)}
          className={PAGE_BTN}
        >
          Next
        </button>
      </div>

      <div className="min-h-[calc(100vh_-_200px)]">
        <Section>
          <div className="grid mobile:grid-cols-2 vs:grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 2xl:grid-cols-6">
            {films.length > 0
              ? films.map((film, i) => (
                  <div key={i}>
                    <Card
                      onClick={() => {
                        router.push(`/${film.mediaType}/${film.id}`)
                      }}
                      film={film}
                      imageSrc={tmdbImageSrc(film.posterPath)}
                      title={film.title}
                      rating={film.rating}
                      genreIds={film.genreIds}
                      views={film.views}
                      mediaType={film.mediaType}
                      releaseDate={film.releaseDate}
                    />
                  </div>
                ))
              : <div className='min-h-[calc(100vh_-_300px)]'></div>}
          </div>
        </Section>
        <div className="mt-10 flex flex-wrap justify-center gap-2 px-3">
          <button
            hidden={currentPage === 1}
            disabled={currentPage === 1}
            onClick={() => handlePageChange(1)}
            className={PAGE_BTN}
          >
            First
          </button>
          <button
            disabled={currentPage === 1}
            onClick={() => handlePageChange(currentPage - 1)}
            className={PAGE_BTN}
          >
            Prev
          </button>
          {renderPageNumbers()}
          <button
            disabled={currentPage === totalPages}
            onClick={() => handlePageChange(currentPage + 1)}
            className={PAGE_BTN}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  )
}
