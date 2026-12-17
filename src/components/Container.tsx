import { CustomComponentProps } from '@/interfaces'
import { mergeClassName } from '../utilts'

export default function Container(props: CustomComponentProps) {
  return (
    <div
      className={mergeClassName(
        'px-6 py-3 max-w-screen-xl 2xl:max-w-[1800px] 2xl:px-12 ultra:max-w-[2400px] mx-auto mobile:px-3 mobile:max-w-full',
        props.className
      )}
    >
      {props.children}
    </div>
  )
}
