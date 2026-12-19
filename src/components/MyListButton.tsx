'use client'
import { Film } from '@/interfaces'
import { useMyList } from '@/myList'
import { MdFavorite, MdFavoriteBorder, MdNotificationsActive, MdNotificationsNone } from 'react-icons/md'

interface Props {
  film: Film
  // icon: small round button on a card; full: labeled button on the details page
  variant?: 'icon' | 'full'
  // icon only: top-left and always shown (the pick room's vote check sits top-right)
  corner?: 'left'
}

export default function MyListButton({ film, variant = 'icon', corner }: Props) {
  const { has, toggle } = useMyList()
  const saved = has(film)
  const label = saved ? 'Remove from My List' : 'Add to My List'

  if (variant === 'full') {
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation() // on the home hero a click elsewhere opens the movie
          toggle(film)
        }}
        aria-pressed={saved}
        className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ring-1 backdrop-blur-sm transition ${
          saved
            ? 'bg-rose-500/20 text-rose-100 ring-rose-400/60 hover:bg-rose-500/30'
            : 'bg-white/10 text-white ring-white/30 hover:bg-white/20'
        }`}
      >
        {saved ? <MdFavorite className="text-rose-400" size={18} /> : <MdFavoriteBorder size={18} />}
        {saved ? 'In My List' : 'Add to My List'}
      </button>
    )
  }

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={saved}
      onClick={(e) => {
        e.stopPropagation() // don't open the movie
        toggle(film)
      }}
      className={`absolute ${corner ? 'left-2' : 'right-2'} top-2 z-10 grid size-8 place-items-center rounded-full bg-black/55 ring-1 ring-white/25 backdrop-blur-sm transition hover:scale-110 hover:bg-black/75 ${
        saved || corner
          ? 'opacity-100'
          : // with a mouse it shows on hover; touch screens always show it
            'opacity-0 group-hover:opacity-100 [@media(hover:none)]:opacity-100'
      }`}
    >
      {saved ? <MdFavorite className="text-rose-400" size={17} /> : <MdFavoriteBorder size={17} />}
    </button>
  )
}

// Not out yet: save it with a reminder; the home page says when it comes out
export const isUpcoming = (film: Pick<Film, 'releaseDate'>) => !!film.releaseDate && Date.parse(film.releaseDate) > Date.now()

// withDate: the title page has no date of its own next to the button (Coming Soon does)
// small: the same button sized for a card (My List)
export function RemindButton({ film, withDate = false, small = false }: { film: Film; withDate?: boolean; small?: boolean }) {
  const { get, toggle, mark } = useMyList()
  const saved = get(film)
  const on = !!saved?.remind
  const date = new Date(film.releaseDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        if (!saved) toggle({ ...film, remind: true })
        else mark(film, { remind: !on })
      }}
      aria-pressed={on}
      title={on ? 'Reminder on: tap to turn it off' : `Comes out ${date}`}
      // the bell is amber: the one warm accent on the site, for "comes out soon"; hover warms the whole button
      className={`group/remind flex items-center rounded-full font-semibold ring-1 ${small ? 'gap-1.5 px-2.5 py-1 text-xs' : 'gap-2 px-4 py-2 text-sm'} backdrop-blur-sm transition ${
        on
          ? 'bg-indigo-600/30 text-indigo-100 ring-indigo-400/60 hover:bg-indigo-600/40'
          : 'bg-white/10 text-white ring-white/25 hover:bg-amber-500/15 hover:text-amber-100 hover:ring-amber-400/45'
      }`}
    >
      {on ? (
        <MdNotificationsActive size={small ? 14 : 18} className="text-amber-400" />
      ) : (
        <MdNotificationsNone size={small ? 14 : 18} className="text-amber-400/90 transition group-hover/remind:-rotate-12 group-hover/remind:text-amber-400" />
      )}
      {withDate ? (
        on ? (
          <span className="whitespace-nowrap">Comes out {date}</span>
        ) : (
          <>
            Remind me
            <span className={`whitespace-nowrap border-l border-white/20 ${small ? 'pl-1.5 text-[11px]' : 'pl-2 text-xs'} font-medium text-white/55 transition group-hover/remind:text-amber-100/75`}>
              {date}
            </span>
          </>
        )
      ) : on ? (
        'Reminder on'
      ) : (
        'Remind me'
      )}
    </button>
  )
}
