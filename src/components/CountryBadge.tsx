'use client'
import { getDetail } from '@/api/tmdb-api'
import { Film } from '@/interfaces'
import { mergeClassName } from '@/utilts'
import { placeName } from '@/countries'
import Link from 'next/link'
import { useEffect, useState } from 'react'

// TMDB lists give TV shows their country but not movies: those come from the movie's own record, once per page load
const done = new Map<string, string[]>()
const pending = new Map<string, Promise<void>>()

// load false: wait (a card asks only once it is hovered)
export function useCountries(film: Pick<Film, 'id' | 'mediaType' | 'originCountry'>, load = true) {
  const key = `${film.mediaType}/${film.id}`
  const codes = film.originCountry ?? done.get(key)
  const [, rerender] = useState(0)
  useEffect(() => {
    if (codes || !load || (film.mediaType !== 'movie' && film.mediaType !== 'tv')) return
    let live = true
    if (!pending.has(key))
      pending.set(key, getDetail(film.mediaType, film.id).then((d) => void done.set(key, d?.originCountry ?? [])))
    pending.get(key)!.then(() => live && rerender((n) => n + 1))
    return () => {
      live = false
    }
  }, [key, !!codes, load]) // eslint-disable-line react-hooks/exhaustive-deps
  return codes
}

// KR, EG · SA: TMDB's origin country codes; the full names show on hover
// linkTo: each code opens that country's titles in the catalog (not inside a card, which is a link already)
export default function CountryBadge({ codes, className, linkTo }: { codes?: string[]; className?: string; linkTo?: Film['mediaType'] }) {
  if (!codes?.length) return null
  const shown = codes.slice(0, 2)
  const title = codes.map(placeName).join(', ')
  if (linkTo)
    return (
      <span className={mergeClassName('flex items-center gap-1', className)}>
        {shown.map((c) => (
          <Link
            key={c}
            href={`/${linkTo === 'tv' ? 'tv' : 'movies'}?country=${c}`}
            onClick={(e) => e.stopPropagation()} // the home hero opens the title on a click
            title={`More ${linkTo === 'tv' ? 'TV shows' : 'movies'} from ${placeName(c)}`}
            className="rounded-md bg-black/65 px-1.5 py-0.5 font-bold leading-tight tracking-wide text-white ring-1 ring-white/20 backdrop-blur-sm transition hover:bg-indigo-700 hover:ring-indigo-300/50"
          >
            {c}
          </Link>
        ))}
      </span>
    )
  return (
    <span
      title={title}
      className={mergeClassName(
        'rounded-md bg-black/65 px-1.5 py-0.5 text-[11px] font-bold leading-tight tracking-wide text-white ring-1 ring-white/20 backdrop-blur-sm',
        className
      )}
    >
      {shown.join(' · ')}
      {codes.length > 2 && ` +${codes.length - 2}`}
    </span>
  )
}
