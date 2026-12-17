'use client'
import { useEffect, useRef, useState } from 'react'
import { MdClose, MdOpenInNew, MdVideocamOff } from 'react-icons/md'

interface Props {
  src: string | null
  onHide: () => void
  alternates?: string[] // more YouTube keys to try when one can't play here (deleted, blocked, no embedding)
}

export default function TrailerModal(props: Props) {
  const [show, setShow] = useState(false)
  const [tries, setTries] = useState(0) // how many videos failed so far
  const frame = useRef<HTMLIFrameElement>(null)

  const hide = () => {
    setShow(false)
    props.onHide()
  }

  useEffect(() => {
    if (props.src) setShow(true)
    setTries(0)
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

  const urls = props.src && props.src !== 'none'
    ? [props.src, ...(props.alternates ?? []).map((k) => `https://www.youtube.com/embed/${k}?autoplay=0`)]
    : []
  const current = urls[tries]
  const missing = !current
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
          {show && missing && (
            <div className="grid h-full w-full place-items-center content-center gap-2 text-white/50">
              <MdVideocamOff size={40} />
              <p className="text-sm font-medium">
                {tries ? "The trailer's owner only lets it play on YouTube" : 'No trailer available for this title yet'}
              </p>
              {/* embedding blocked by the owner can't be worked around here, but YouTube itself plays it */}
              {!!tries && (
                <a
                  href={urls[0].replace('/embed/', '/watch?v=').replace('?autoplay=0', '')}
                  target="_blank"
                  rel="noopener"
                  className="mt-2 flex items-center gap-2 rounded-full bg-indigo-700 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-950/50 transition hover:bg-indigo-600"
                >
                  Watch on YouTube
                  <MdOpenInNew size={16} />
                </a>
              )}
            </div>
          )}
          {show && !missing && (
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
