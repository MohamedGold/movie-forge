import { CustomComponentProps } from '@/interfaces'
import { mergeClassName } from '@/utilts'
import Notfound from '../imgs/image-not-found-icon.png'
import ImageSrc from 'next/image'
import { useState } from 'react'

interface Props extends CustomComponentProps {
  src: string
  fallbackSrc?: string
  alt?: string
}

export default function Image(props: Props) {
  const [imageError, setImageError] = useState(false)
  const [useFallback, setUseFallback] = useState(false)

  const onFail = () => {
    if (props.fallbackSrc && !useFallback) setUseFallback(true)
    else setImageError(true)
  }

  return (
    <div
      className={mergeClassName(
        'bg-primary h-full w-full rounded-lg overflow-hidden',
        props.className
      )}
    >
      {props.src && !imageError ? (
        <img
          src={useFallback ? props.fallbackSrc : props.src}
          alt={props.alt || ''}
          className="w-full h-full object-cover"
          loading="lazy"
          draggable={false}
          onError={onFail}
          // YouTube answers a missing maxresdefault with a 120x90 placeholder instead of an error
          onLoad={(e) => {
            if (props.fallbackSrc && e.currentTarget.naturalWidth <= 120) onFail()
          }}
        />
      ) : (
        <div className="flex flex-1 w-[100px] mx-auto items-center justify-center h-full">
          <ImageSrc src={Notfound} alt="Image not found" />
        </div>
      )}
    </div>
  )
}
