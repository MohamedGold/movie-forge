'use client'
import { useEffect, useRef, useState } from 'react'
import { MdClose, MdOpenInNew, MdVideocamOff } from 'react-icons/md'

interface Props {
  src: string | null // a YouTube embed URL; 'loading' while trailers are being fetched; 'none' when there are none
  onHide: () => void
  alternates?: string[] // more YouTube keys to try when one can't play here (deleted, blocked, no embedding)
  // the title being shown: once every known trailer fails, YouTube is searched for it
  film?: { id: number; mediaType: string; title: string; releaseDate?: string }
}

const embed = (key: string) => `https://www.youtube.com/embed/${key}?autoplay=0`

export default function TrailerModal(props: Props) {
  const [show, setShow] = useState(false)
  const [tries, setTries] = useState(0) // how many videos failed so far
  const [found, setFound] = useState<string[]>([]) // from the YouTube search
  const [ytQuery, setYtQuery] = useState('') // the search the server used (original name and language)
  const [search, setSearch] = useState<'idle' | 'busy' | 'done'>('idle')
  const frame = useRef<HTMLIFrameElement>(null)

  const hide = () => {
    setShow(false)
    props.onHide()
  }

  useEffect(() => {
    if (props.src) setShow(true)
    setTries(0)
    setFound([])
    setYtQuery('')
    setSearch('idle')
  }, [props.src])

  // YouTube's player reports errors by postMessage once told someone is listening
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow || !/^https:\/\/(www\.)?youtube\.com$/.test(e.origin)) return
      try {
        if (JSON.parse(e.data)?.event === 'onError') setTries((n) => n + 1)
      } catch {}
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') hide()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const loading = props.src === 'loading'
  const known = props.src && props.src !== 'none' && !loading ? [props.src, ...(props.alternates ?? []).map(embed)] : []
  const urls = [...known, ...found.map(embed).filter((u) => !known.some((k) => k.startsWith(u)))]
  const current = urls[tries]

  const film = props.film
  const released = !film?.releaseDate || Date.parse(film.releaseDate) <= Date.now()
  const year = film?.releaseDate ? new Date(film.releaseDate).getFullYear() : ''
  const query = film ? `${film.title} ${year} trailer`.replace(/\s+/g, ' ') : ''

  // nothing left to try: look the trailer up on YouTube, even before release (TMDB often lacks a new teaser)
  useEffect(() => {
    if (!show || loading || current || search !== 'idle' || !query) return
    setSearch('busy')
    // the server looks the title up on TMDB (original name, language) and searches with that
    fetch(`/api/trailer-search?type=${film!.mediaType}&id=${film!.id}`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        setFound(Array.isArray(d.keys) ? d.keys : [])
        if (typeof d.q === 'string') setYtQuery(d.q)
      })
      .catch(() => {})
      .finally(() => setSearch('done'))
  }, [show, loading, current, search, query])

  const searching = loading || (!current && search !== 'done' && !!query)
  // the src already carries a query string (?autoplay=0)
  const src = current ? `${current}&vq=hd720&enablejsapi=1` : ''

  return (
    <div
      onClick={() => hide()}
      className={`fixed inset-0 z-[1100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md transition-opacity duration-300 ${
        show ? 'opacity-100' : 'pointer-events-none opacity-0'
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full max-w-5xl transition-transform duration-300 ease-out ${
          show ? 'scale-100' : 'scale-95'
        }`}
      >
        <button
          onClick={() => hide()}
          aria-label="Close trailer"
          className="absolute -top-12 right-0 grid size-10 place-items-center rounded-full bg-white/10 text-white ring-1 ring-white/15 transition hover:bg-white/20"
        >
          <MdClose size={22} />
        </button>
        <div className="aspect-video w-full overflow-hidden rounded-2xl bg-black shadow-2xl shadow-indigo-950/40 ring-1 ring-white/10">
          {show && !current && (
            <div className="grid h-full w-full place-items-center content-center gap-2 px-6 text-center text-white/50">
              {searching ? (
                <>
                  <span className="size-9 animate-spin rounded-full border-[3px] border-white/15 border-t-indigo-400" />
                  <p className="mt-1 text-sm font-medium">Loading trailer…</p>
                </>
              ) : (
                <>
                  <MdVideocamOff size={40} />
                  <p className="text-sm font-medium">
                    {!released
                      ? `No trailer yet. It comes out ${new Date(film!.releaseDate!).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}.`
                      : "Couldn't find a trailer that plays here"}
                  </p>
                  {/* last resort, in a new tab: YouTube's own results for the title */}
                  {query && (
                    <a
                      href={`https://www.youtube.com/results?search_query=${encodeURIComponent(ytQuery || query)}`}
                      target="_blank"
                      rel="noopener"
                      className="mt-2 flex items-center gap-2 rounded-full bg-indigo-700 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-950/50 transition hover:bg-indigo-600"
                    >
                      Search on YouTube
                      <MdOpenInNew size={16} />
                    </a>
                  )}
                </>
              )}
            </div>
          )}
          {show && current && (
            <iframe
              key={src}
              ref={frame}
              src={src}
              onLoad={() => frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 1 }), '*')}
              title="Trailer"
              className="h-full w-full"
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
            ></iframe>
          )}
        </div>
      </div>
    </div>
  )
}
