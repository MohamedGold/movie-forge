'use client'
import { Film } from '@/interfaces'
import { addSearch } from '@/recentSearches'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { IoIosSearch } from 'react-icons/io'
import { MdArrowForward, MdImageNotSupported, MdPerson, MdStar } from 'react-icons/md'
import Image from './Image'
import Loading from './Loading'
import { search } from '@/api/tmdb-api'
import { tmdbImageSrc } from '@/utilts'
import { useGlobalContext } from '@/app/RootLayout'

interface Props {
  keyword: string
  goToSearchPage: Function
}

const TYPE_LABEL: Record<string, string> = { movie: 'Movie', tv: 'TV', person: 'Person' }

export default function SearchResults(props: Props) {
  const [items, setItems] = useState<Film[]>([])
  const [totalItem, setTotalItem] = useState(0)
  const [loading, setLoading] = useState(false)
  const searchTimeout = useRef<any>(null)

  const globalContext = useGlobalContext()

  // Function to handle the keyword and add space if missing
  const handleKeyword = (keyword: string): string => {
    const trimmedKeyword = keyword.trim()
    // Add space if there is no space at the end
    return trimmedKeyword.length > 0 && keyword[keyword.length - 1] !== ' '
      ? keyword + ' '
      : keyword
  }

  const fetch = async () => {
    clearTimeout(searchTimeout.current)
    setLoading(true)
    searchTimeout.current = setTimeout(async () => {
      const modifiedKeyword = handleKeyword(props.keyword) // Handle the keyword
      if (modifiedKeyword.trim()) {
        const res = await search(modifiedKeyword)
        setTotalItem(res.totalResults)
        setItems(res.films)
      } else {
        setTotalItem(0)
        setItems([])
      }
      setLoading(false)
    }, 300) // Adjust debounce delay
  }

  useEffect(() => {
    fetch()
  }, [props.keyword])

  const highlightText = (text: string, highlight: string) => {
    if (!highlight.trim()) return text
    // escape the keyword: typing '(' or '*' must not throw
    const escaped = highlight.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const regex = new RegExp(`(${escaped})`, 'gi')
    const parts = text.split(regex)
    return parts.map((part, i) =>
      part.toLowerCase() === highlight.trim().toLowerCase() ? (
        <mark key={i} className="rounded bg-indigo-500/30 px-0.5 text-indigo-100">
          {part}
        </mark>
      ) : (
        part
      )
    )
  }

  return (
    <div
      className="absolute left-0 right-0 top-full mt-2 flex xl:left-auto xl:w-[420px] max-h-[min(520px,70dvh)] animate-[menuIn_.15s_ease-out] flex-col overflow-hidden rounded-2xl bg-header/95 shadow-2xl shadow-black/60 ring-1 ring-white/10 backdrop-blur-xl"
      role="listbox"
    >
      <div className="overflow-y-auto overscroll-contain p-1.5">
        {loading ? (
          <div className="flex justify-center py-6">
            <Loading small />
          </div>
        ) : items.length > 0 ? (
          items.map((film) => {
            const year = film.releaseDate ? new Date(film.releaseDate).getFullYear() || '' : ''
            const genreNames = film.genreIds
              .map((id) => globalContext.genres[film.mediaType]?.find((g) => g.id === id)?.name)
              .filter(Boolean)
              .slice(0, 3)
            return (
              <Link
                key={`${film.mediaType}-${film.id}`}
                href={`/${film.mediaType}/${film.id}`}
                onClick={() => addSearch(props.keyword)}
                role="option"
                aria-selected="false"
                draggable={false}
                className="group flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-white/[0.06] focus-visible:bg-white/[0.06] focus-visible:outline-none"
              >
                <div className="grid aspect-[2/3] w-12 shrink-0 place-items-center overflow-hidden rounded-md bg-white/[0.04] text-white/30 ring-1 ring-white/10">
                  {/* the shared Image's 'No image available' text doesn't fit a thumbnail this small */}
                  {film.posterPath ? (
                    <Image alt="" src={tmdbImageSrc(film.posterPath, 'w92')} className="rounded-md" />
                  ) : (film.mediaType as string) === 'person' ? (
                    <MdPerson size={24} />
                  ) : (
                    <MdImageNotSupported size={20} />
                  )}
                </div>
                {/* dir=auto: an Arabic title lines the whole block up on the right */}
                <div dir="auto" className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-white/95 transition-colors group-hover:text-indigo-200">
                    {highlightText(film.title, props.keyword)}
                  </p>
                  {/* Movie · 2024 · ★ 7.8 */}
                  <div className="mt-0.5 flex items-center gap-1.5 text-xs text-white/60">
                    <span className="rounded-md bg-white/[0.07] px-1.5 py-0.5 font-medium text-white/75 ring-1 ring-white/10">
                      {TYPE_LABEL[film.mediaType] ?? film.mediaType}
                    </span>
                    {year && <span>{year}</span>}
                    {!!film.rating && (
                      <span className="flex items-center gap-0.5">
                        <MdStar className="text-amber-400" size={13} />
                        {film.rating.toFixed(1)}
                      </span>
                    )}
                  </div>
                  {genreNames.length > 0 && (
                    <p className="mt-0.5 truncate text-xs text-white/45">{genreNames.join(' · ')}</p>
                  )}
                </div>
              </Link>
            )
          })
        ) : (
          <div className="flex flex-col items-center gap-1.5 px-4 py-6 text-center text-sm text-white/55">
            <IoIosSearch size={22} className="opacity-60" />
            <p dir="auto">
              No results for <span className="font-semibold text-white/80">“{props.keyword.trim()}”</span>
            </p>
          </div>
        )}
      </div>

      {!loading && totalItem > 5 && (
        <button
          onClick={() => props.goToSearchPage()}
          className="flex shrink-0 items-center justify-center gap-1.5 border-t border-white/[0.06] px-4 py-2.5 text-sm font-semibold text-indigo-300 transition-colors hover:bg-white/[0.04] hover:text-indigo-200"
        >
          {/* TMDB stops counting at 10,000 */}
          See all {totalItem.toLocaleString('en-US')}{totalItem >= 10000 ? '+' : ''} results
          <MdArrowForward size={16} />
        </button>
      )}
    </div>
  )
}
