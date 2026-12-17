'use client'
import { useEffect, useState } from 'react'
import { MdClose, MdVideocamOff } from 'react-icons/md'

interface Props {
  src: string | null
  onHide: () => void
}

export default function TrailerModal(props: Props) {
  const [show, setShow] = useState(false)

  const hide = () => {
    setShow(false)
    props.onHide()
  }

  useEffect(() => {
    if (props.src) setShow(true)
  }, [props.src])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') hide()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // the src already carries a query string (?autoplay=0)
  const missing = props.src === 'none'
  const src = props.src && !missing ? `${props.src}${props.src.includes('?') ? '&' : '?'}vq=hd720` : ''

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
              <p className="text-sm font-medium">No trailer available for this title yet</p>
            </div>
          )}
          {show && !missing && (
            <iframe
              src={src}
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
