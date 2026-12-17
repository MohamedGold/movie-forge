import { CustomComponentProps } from '@/interfaces'
import { mergeClassName } from '@/utilts'
import { MdImageNotSupported } from 'react-icons/md'
import { useState } from 'react'

interface Props extends CustomComponentProps {
  src: string
  fallbackSrc?: string
  alt?: string
}

export default function Image(props: Props) {
  const [imageError, setImageError] = useState(false)
  const [useFallback, setUseFallback] = useState(false)
  const [loaded, setLoaded] = useState(false)

  // a reused card (next page) gets a new src: start over instead of showing the old poster
  const [prevSrc, setPrevSrc] = useState(props.src)
  if (prevSrc !== props.src) {
    setPrevSrc(props.src)
    setImageError(false)
    setUseFallback(false)
    setLoaded(false)
  }

  const onFail = () => {
    setLoaded(false)
    if (props.fallbackSrc && !useFallback) setUseFallback(true)
    else setImageError(true)
  }

  return (
    <div
      className={mergeClassName(
        'relative bg-primary h-full w-full rounded-lg overflow-hidden',
        props.className
      )}
    >
      {props.src && !imageError ? (
        <>
        {!loaded && <div className="skeleton absolute inset-0" aria-hidden />}
        <img
          key={useFallback ? props.fallbackSrc : props.src}
          src={useFallback ? props.fallbackSrc : props.src}
          alt={props.alt || ''}
          className={`w-full h-full object-cover transition-opacity duration-500 ${loaded ? 'opacity-100' : 'opacity-0'}`}
          loading="lazy"
          draggable={false}
          onError={onFail}
          // YouTube answers a missing maxresdefault with a 120x90 placeholder instead of an error
          onLoad={(e) => {
            if (props.fallbackSrc && e.currentTarget.naturalWidth <= 120) onFail()
            else setLoaded(true)
          }}
        />
        </>
      ) : (
        // absolute: the box's height comes from its parent, so h-full alone can collapse to the top
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-white/[0.05] to-white/[0.02] px-2 text-center text-white/30">
          <MdImageNotSupported size={34} className="shrink-0" />
          <span className="text-xs font-medium leading-tight tracking-wide">No image available</span>
        </div>
      )}
    </div>
  )
}
