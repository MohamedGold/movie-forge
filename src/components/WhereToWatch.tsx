'use client'
import { useEffect, useState } from 'react'
import { MdLiveTv, MdOutlineTvOff } from 'react-icons/md'
import { getWatchProviders, WatchProvider, WatchProviders } from '@/api/tmdb-api'
import { MediaType } from '@/types'
import { tmdbImageSrc } from '@/utilts'

interface Props {
  mediaType: MediaType
  id: number
}

const BOX =
  'flex w-fit max-w-full flex-col rounded-2xl bg-black/35 px-4 py-3 ring-1 ring-white/10 backdrop-blur-md mobile:mx-auto mobile:items-center'

// legal services the title is on in Egypt: subscription, free, rent or buy
export default function WhereToWatch({ mediaType, id }: Props) {
  // undefined while loading, null when it streams nowhere in Egypt
  const [providers, setProviders] = useState<WatchProviders | null | undefined>(undefined)

  useEffect(() => {
    setProviders(undefined)
    let stale = false
    getWatchProviders(mediaType, id).then((p) => !stale && setProviders(p))
    return () => {
      stale = true
    }
  }, [mediaType, id])

  if (providers === undefined) return null

  const heading = (
    <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-white/60">
      <MdLiveTv size={15} className="text-indigo-300" />
      Where to watch in Egypt
    </p>
  )

  if (!providers) {
    return (
      <div className={`${BOX} gap-1.5`}>
        {heading}
        <p className="flex items-center gap-1.5 text-sm text-white/55">
          <MdOutlineTvOff size={16} />
          Not on any streaming service in Egypt yet
        </p>
      </div>
    )
  }

  const rows: [string, WatchProvider[]][] = [
    ['Stream', providers.stream],
    ['Free', providers.free],
    ['Rent or buy', providers.rentOrBuy],
  ]

  return (
    <div className={`${BOX} gap-2.5`}>
      {heading}
      <div className="flex flex-wrap items-start gap-x-5 gap-y-2.5 mobile:justify-center">
        {rows
          .filter(([, list]) => list.length)
          .map(([label, list]) => (
            <div key={label} className="flex flex-col gap-1.5 mobile:items-center">
              <span className="text-[11px] font-medium text-white/60">{label}</span>
              <ul className="flex flex-wrap gap-2 mobile:justify-center">
                {list.map((p) => (
                  <li key={p.id}>
                    {/* TMDB's watch page holds the link into each service */}
                    <a
                      href={providers.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={`${p.name} (${label.toLowerCase()})`}
                      aria-label={`${p.name}, ${label.toLowerCase()}`}
                      className="block size-11 overflow-hidden rounded-xl shadow-lg shadow-black/40 ring-1 ring-white/15 transition hover:-translate-y-0.5 hover:ring-indigo-300/60 mobile:size-10"
                    >
                      <img src={tmdbImageSrc(p.logoPath, 'w92')} alt="" className="size-full object-cover" loading="lazy" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
      </div>
      {/* TMDB asks for this credit when its watch data is shown */}
      <p className="text-[10px] text-white/35">
        Availability by{' '}
        <a href="https://www.justwatch.com" target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:text-white/60 hover:underline">
          JustWatch
        </a>
      </p>
    </div>
  )
}
