'use client'
import Link from 'next/link'
import Container from './Container'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { mergeClassName } from '@/utilts'
import { IoIosSearch } from 'react-icons/io'
import { useEffect, useRef, useState, useCallback } from 'react'
import SearchResults from './SearchResults'
import { useMyList } from '@/myList'
import { MdCasino, MdClose, MdFavorite, MdHistory, MdKeyboardArrowDown } from 'react-icons/md'
import { addSearch, clearSearches, readSearches, removeSearch } from '@/recentSearches'
import AccountMenu from './AccountMenu'

const MENU_CLASS = `
flex items-center gap-1
py-1.5
px-3.5
rounded-full
text-[15px]
font-medium
text-white/65
transition
hover:text-white
hover:bg-white/[0.06]
mobile:px-4
`

const MENU_CLASS_ACTIVE = `
text-white
bg-indigo-600/20
ring-1
ring-indigo-400/30
hover:bg-indigo-600/25
`

const DROP_ITEM = 'block rounded-lg px-3 py-2 text-sm text-white/75 transition hover:bg-white/10 hover:text-white'

export default function Header() {
  const pathname = usePathname()
  const params = useSearchParams()
  const router = useRouter()
  const defaultKeyword = useRef('')
  const pathnameRef = useRef('')
  const [keyword, setKeyword] = useState('')

  const [isSearchFocus, setSearchFocus] = useState(false)
  const [isMobileSearchOpen, setMobileSearchOpen] = useState(false)
  const [isMoviesHovered, setIsMoviesHovered] = useState(false)
  const [isTVHovered, setIsTVHovered] = useState(false)

  const searchRef = useRef<HTMLInputElement>(null)
  const { list: myList } = useMyList()

  const [recents, setRecents] = useState<string[]>([])
  useEffect(() => {
    if (isSearchFocus) setRecents(readSearches()) // fresh each time the box opens
  }, [isSearchFocus])

  const goToSearchPage = (query = keyword) => {
    if (query.trim()) {
      addSearch(query)
      defaultKeyword.current = query
      router.push(`/search?q=${encodeURIComponent(query)}`)
      setSearchFocus(false)
      searchRef.current?.blur()
    }
  }

  const initKeyword = useCallback(() => {
    if (pathnameRef.current === '/search') {
      setKeyword(defaultKeyword.current)
    } else {
      setKeyword('')
    }
  }, [params])

  useEffect(() => {
    if (isMobileSearchOpen) searchRef.current?.focus()
  }, [isMobileSearchOpen])

  const onWindowClick = useCallback(() => {
    setSearchFocus(false)
    setMobileSearchOpen(false)
    initKeyword()
  }, [initKeyword])

const getMenuClass = (path: string) => {
  // Check if the current pathname matches the path or its top-rated variant
  const isActive =
    pathname === path ||
    pathname.startsWith(path + '/') ||
    (path === '/movies' && pathname === '/list/top-rated-movies') ||
    (path === '/tv' && pathname === '/list/top-rated-tv')

  return isActive ? mergeClassName(MENU_CLASS, MENU_CLASS_ACTIVE) : MENU_CLASS
}

  useEffect(() => {
    pathnameRef.current = pathname
    defaultKeyword.current = params.get('q') || ''
    setMobileSearchOpen(false)
    // leaving the page closes the search box, or the cleared keyword would show the recent searches
    setSearchFocus(false)
    searchRef.current?.blur()

    initKeyword()
  }, [pathname, initKeyword])

  useEffect(() => {
    window.addEventListener('click', onWindowClick)
    return () => {
      window.removeEventListener('click', onWindowClick)
    }
  }, [onWindowClick])

  return (
    <div className="sticky top-0 left-0 right-0 z-[99] border-b border-white/[0.06] bg-header/80 backdrop-blur-xl mobile:bg-header mobile:backdrop-blur-none vs:bg-header vs:backdrop-blur-none">
      <Container className="relative flex items-center justify-between gap-3 mobile:gap-2">
        {/* brand & menu */}
        <div className="flex items-center gap-6">
          {/* brand */}
          <h1 className="shrink-0 text-2xl mobile:text-lg font-bold tracking-tight">
            <Link href={'/'}>Movie<span className="text-indigo-600">Forge</span></Link>
          </h1>
          {/* menu */}
          <div className="relative flex items-center gap-1 mobile:fixed mobile:bottom-0 mobile:left-0 mobile:right-0 mobile:justify-center mobile:gap-1 mobile:border-t mobile:border-white/[0.06] mobile:bg-header/90 mobile:py-2.5 mobile:backdrop-blur-xl vs:fixed vs:bottom-0 vs:left-0 vs:right-0 vs:justify-center vs:gap-8 vs:border-t vs:border-white/[0.06] vs:bg-header/90 vs:py-2.5 vs:backdrop-blur-xl">
            <div
              className="relative"
              onMouseEnter={() => setIsMoviesHovered(true)}
              onMouseLeave={() => setIsMoviesHovered(false)}
            >
              <button className={getMenuClass('/movies')} >
                Movies
                <MdKeyboardArrowDown size={16} className={`opacity-60 transition ${isMoviesHovered ? 'rotate-180' : ''}`} />
              </button>
              {/* Dropdown for Movies */}
              {isMoviesHovered && (
                <div className="absolute left-0 top-full z-10 pt-2 mobile:bottom-full mobile:top-auto mobile:pb-2 mobile:pt-0 vs:bottom-full vs:top-auto vs:pb-2 vs:pt-0">
                <div className="w-44 animate-[menuIn_.15s_ease-out] rounded-xl bg-header/95 p-1.5 shadow-2xl shadow-black/50 ring-1 ring-white/10 backdrop-blur-md">
                  <Link
                    href={'/movies'}
                    className={DROP_ITEM}
                  >
                    Popular
                  </Link>
                  <Link
                    href={'/list/top-rated-movies'}
                    className={DROP_ITEM}
                  >
                    Top Rated
                  </Link>
                  <Link href={'/coming-soon'} className={DROP_ITEM}>
                    Coming Soon
                  </Link>
                </div>
                </div>
              )}
            </div>

            <div
              className="relative"
              onMouseEnter={() => setIsTVHovered(true)}
              onMouseLeave={() => setIsTVHovered(false)}
            >
              <button className={getMenuClass('/tv')} >
                TV
                <MdKeyboardArrowDown size={16} className={`opacity-60 transition ${isTVHovered ? 'rotate-180' : ''}`} />
              </button>
              {/* Dropdown for TV */}
              {isTVHovered && (
                <div className="absolute left-0 top-full z-10 pt-2 mobile:bottom-full mobile:top-auto mobile:pb-2 mobile:pt-0 vs:bottom-full vs:top-auto vs:pb-2 vs:pt-0">
                <div className="w-44 animate-[menuIn_.15s_ease-out] rounded-xl bg-header/95 p-1.5 shadow-2xl shadow-black/50 ring-1 ring-white/10 backdrop-blur-md">
                  <Link
                    href={'/tv'}
                    className={DROP_ITEM}
                  >
                    Popular
                  </Link>
                  <Link
                    href={'/list/top-rated-tv'}
                    className={DROP_ITEM}
                  >
                    Top Rated
                  </Link>
                  <Link href={'/coming-soon?type=tv'} className={DROP_ITEM}>
                    Coming Soon
                  </Link>
                </div>
                </div>
              )}
            </div>

            <Link href="/pick" className={`${getMenuClass('/pick')} gap-1.5 whitespace-nowrap`}>
              <MdCasino size={17} className="opacity-70" />
              <span className="mobile:hidden">Pick for Me</span>
              <span className="hidden mobile:inline">Pick</span>
            </Link>

            <Link
              href="/my-list"
              className={`${getMenuClass('/my-list')} gap-2 whitespace-nowrap`}
            >
              <span className="relative">
                <MdFavorite className={myList.length ? 'text-rose-400' : 'opacity-60'} size={18} />
                {myList.length > 0 && (
                  <span className="absolute -right-2.5 -top-2.5 grid h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold leading-none text-white">
                    {myList.length}
                  </span>
                )}
              </span>
              My List
            </Link>
          </div>
        </div>

        {/* search: a pill on wide screens; on phones and tablets an icon that opens it across the header */}
        <button
          type="button"
          aria-label="Open search"
          onClick={(e) => {
            e.stopPropagation()
            setMobileSearchOpen(true)
            setSearchFocus(true)
          }}
          className="ml-auto hidden size-9 shrink-0 place-items-center rounded-full bg-white/[0.07] ring-1 ring-white/10 transition hover:bg-white/15 tab:grid"
        >
          <IoIosSearch size={18} />
        </button>

        <div
          onClick={(e) => e.stopPropagation()}
          className={`flex min-w-0 flex-[0.5] items-center gap-3 ${
            isMobileSearchOpen
              ? 'tab:absolute tab:inset-0 tab:z-30 tab:bg-header tab:px-6 mobile:px-3'
              : 'tab:hidden'
          }`}
        >
        <div className="relative flex h-10 min-w-0 flex-1 items-center gap-2 rounded-full bg-white/[0.07] px-4 ring-1 ring-white/10 transition focus-within:bg-white/[0.12] focus-within:ring-white/30">
          <IoIosSearch size={18} className="shrink-0 opacity-60" />
          <input
            ref={searchRef}
            onClick={(e) => {
              e.stopPropagation()
              setSearchFocus(true)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') goToSearchPage()
              if (e.key === 'Escape') {
                setSearchFocus(false)
                setMobileSearchOpen(false)
                searchRef.current?.blur()
              }
            }}
            onInput={(e) => setKeyword(e.currentTarget.value)}
            value={keyword}
            type="search"
            aria-label="Search movies, TV shows and people"
            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-white/40 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
            placeholder="Search movies, TV, people..."
          />
          {keyword && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={(e) => {
                e.stopPropagation()
                setKeyword('')
                searchRef.current?.focus()
              }}
              className="grid size-6 shrink-0 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white"
            >
              <MdClose size={16} />
            </button>
          )}
          {/* tmp results */}
          {isSearchFocus && keyword ? (
            <SearchResults
              keyword={keyword}
              goToSearchPage={goToSearchPage}
            ></SearchResults>
          ) : isSearchFocus && recents.length > 0 ? (
            // empty box: the last searches, one tap to run again
            <div className="absolute left-0 right-0 top-full mt-2 animate-[menuIn_.15s_ease-out] overflow-hidden rounded-2xl bg-header/95 p-1.5 shadow-2xl shadow-black/60 ring-1 ring-white/10 backdrop-blur-xl xl:left-auto xl:w-[420px]">
              <div className="flex items-center justify-between px-2.5 pb-1 pt-1.5">
                <span className="text-xs font-semibold uppercase tracking-widest text-white/45">Recent searches</span>
                <button
                  type="button"
                  onClick={() => {
                    clearSearches()
                    setRecents([])
                  }}
                  className="rounded-full px-2 py-0.5 text-xs font-medium text-white/55 hover:bg-white/10 hover:text-white"
                >
                  Clear
                </button>
              </div>
              {recents.map((q) => (
                <div key={q} className="group flex items-center rounded-xl transition hover:bg-white/[0.06]">
                  <button
                    type="button"
                    onClick={() => {
                      setKeyword(q)
                      goToSearchPage(q)
                    }}
                    className="flex min-w-0 flex-1 items-center gap-3 px-2.5 py-2 text-left text-sm"
                  >
                    <MdHistory size={18} className="shrink-0 text-white/40" />
                    <span dir="auto" className="truncate">{q}</span>
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${q}`}
                    onClick={() => {
                      removeSearch(q)
                      setRecents(readSearches())
                    }}
                    className="mr-1.5 grid size-7 shrink-0 place-items-center rounded-full text-white/40 hover:bg-white/10 hover:text-white"
                  >
                    <MdClose size={15} />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            ''
          )}
        </div>
          {isMobileSearchOpen && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setMobileSearchOpen(false)
                setSearchFocus(false)
              }}
              className="hidden shrink-0 text-sm font-medium text-white/70 hover:text-white tab:block"
            >
              Cancel
            </button>
          )}
        </div>

        <AccountMenu />
      </Container>
    </div>
  )
}
