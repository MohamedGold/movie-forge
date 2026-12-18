'use client'
import { Film } from '@/interfaces'
import { tmdbImageSrc } from '@/utilts'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'

type ReelFilm = Pick<Film, 'id' | 'posterPath' | 'title'>

interface Props {
  films: ReelFilm[] // what scrolls past
  winnerId: number // where it stops
  onDone: () => void
}

const LOOPS = 5 // laps before it lands
const DURATION = 3800

// A strip of posters that races past a centre marker and slows down onto the winner
export default function Reel({ films, winnerId, onDone }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const [offset, setOffset] = useState(0)
  const [cardW, setCardW] = useState(150)
  const [landed, setLanded] = useState(false) // posters stay blurred until it stops, so nobody can call the pick early
  const strip = Array.from({ length: LOOPS + 1 }, () => films).flat()
  const target = LOOPS * films.length + Math.max(0, films.findIndex((f) => f.id === winnerId))
  const GAP = 12

  useLayoutEffect(() => {
    setCardW(window.innerWidth < 500 ? 110 : 150)
  }, [])

  useEffect(() => {
    let raf = 0
    let done: ReturnType<typeof setTimeout>
    let land: ReturnType<typeof setTimeout>
    let cancelled = false
    // load the posters first (2.5s at most) so the reel isn't a row of empty cards
    const loads = films.map(
      (f) =>
        new Promise<void>((resolve) => {
          const img = new window.Image()
          img.onload = img.onerror = () => resolve()
          img.src = tmdbImageSrc(f.posterPath, 'w342')
        })
    )
    Promise.race([Promise.all(loads), new Promise((r) => setTimeout(r, 2500))]).then(() => {
      if (cancelled) return
      const width = box.current?.clientWidth ?? 0
      // next frame, so the browser paints the start position before it animates
      raf = requestAnimationFrame(() => setOffset(target * (cardW + GAP) - (width / 2 - cardW / 2)))
      land = setTimeout(() => setLanded(true), DURATION - 150)
      done = setTimeout(onDone, DURATION + 1000) // a moment to see the winner come into focus
    })
    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
      clearTimeout(done)
      clearTimeout(land)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cardW, target])

  return (
    <div ref={box} className="relative overflow-hidden py-4 [mask-image:linear-gradient(to_right,transparent,black_15%,black_85%,transparent)]">
      {/* centre marker */}
      <div className="pointer-events-none absolute inset-y-0 left-1/2 z-10 w-[3px] -translate-x-1/2 rounded-full bg-indigo-500 shadow-[0_0_16px_rgb(99_102_241/0.9)]" />
      <div
        className="flex"
        style={{
          gap: GAP,
          transform: `translateX(${-offset}px)`,
          transition: offset ? `transform ${DURATION}ms cubic-bezier(0.12, 0.8, 0.18, 1)` : 'none',
        }}
      >
        {strip.map((f, i) => {
          const winner = landed && i === target
          return (
            <div
              key={i}
              className={`aspect-[2/3] shrink-0 overflow-hidden rounded-xl ring-1 transition duration-700 ${
                winner ? 'scale-105 ring-2 ring-indigo-400 shadow-[0_0_32px_rgb(99_102_241/0.6)]' : 'ring-white/10'
              }`}
              style={{ width: cardW }}
            >
              {/* plain img: the posters are preloaded, so no fade-in while racing past */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={tmdbImageSrc(f.posterPath, 'w342')}
                alt={landed ? f.title : ''}
                draggable={false}
                className={`size-full scale-110 bg-white/5 object-cover transition-[filter,transform] duration-700 ${
                  winner ? '!scale-100 blur-0 brightness-100' : landed ? 'blur-md brightness-50' : 'blur-lg brightness-75 saturate-150'
                }`}
              />
            </div>
          )
        })}
      </div>
    </div>
  )
}
