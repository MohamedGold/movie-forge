import { CustomComponentProps } from '@/interfaces'
import Container from './Container'
import { mergeClassName } from '@/utilts'

interface Props extends CustomComponentProps {
  title?: string
  onTitleClick?: () => void
  hidden?: boolean
  viewMoreButton?: boolean
  onViewMoreClick?: () => void
  titleExtra?: React.ReactNode // sits at the far end of the title row
}

export default function Section(props: Props) {
  if (props.hidden) return <></>
  return (
    <Container className={props.className}>
      {(props.title || props.viewMoreButton) && (
      <div className="flex flex-wrap justify-start gap-y-1 mb-2 lg:mb-2  items-center">
        {props.title ? (
          <h1
            onClick={props.onTitleClick}
            className={mergeClassName(
              `text-xl lg:text-2xl font-semibold px-3 py-2 ${props.titleExtra ? 'whitespace-nowrap mobile:text-lg' : ''}`,
              props.onTitleClick
                ? 'cursor-pointer hover:text-[#423F71] transition-all duration-700'
                : ''
            )}
          >
            {/* plain text: the search title contains the URL query, so HTML here would be an XSS hole */}
            {props.title}
          </h1>
        ) : (
          ''
        )}

        {props.viewMoreButton && (
          <button
            onClick={props.onViewMoreClick}
            className="text-white z-10 bg-primary rounded-lg font-semibold hover:bg-primary/50    px-3 "
          >
            View More
          </button>
        )}
        {props.titleExtra && <div className="ml-auto pl-2">{props.titleExtra}</div>}
      </div>
      )}

      {props.children}
    </Container>
  )
}
