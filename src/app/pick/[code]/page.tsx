'use client'
import { getTrailers, matchesFilters, PickFilters } from '@/api/tmdb-api'
import Container from '@/components/Container'
import Filters from '@/components/pick/Filters'
import Image from '@/components/Image'
import Loading from '@/components/Loading'
import PickResult from '@/components/pick/PickResult'
import { playerId, savedName, saveName } from '@/components/pick/player'
import Reel from '@/components/pick/Reel'
import { filtersSummary, sourceLabel } from '@/components/pick/summary'
import TrailerModal from '@/components/TrailerModal'
import MyListButton from '@/components/MyListButton'
import CountryBadge, { useCountries } from '@/components/CountryBadge'
import { useGlobalContext } from '@/app/RootLayout'
import type { RoomFilm, RoomView } from '@/lib/rooms'
import { tmdbImageSrc } from '@/utilts'
import { useMyList } from '@/myList'
import { signIn, useSession } from 'next-auth/react'
import { FcGoogle } from 'react-icons/fc'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { MdCheck, MdCheckCircle, MdClose, MdContentCopy, MdLogout, MdOpenInNew, MdPlayArrow, MdShare, MdRefresh, MdStar, MdTune, MdWorkspacePremium } from 'react-icons/md'

const POLL_MS = 2000
type Reveal = 'idle' | 'countdown' | 'reel' | 'shown'

const BTN = 'rounded-full bg-indigo-700 px-6 py-2.5 text-sm font-semibold ring-1 ring-indigo-400/40 shadow-lg shadow-indigo-950/50 transition hover:bg-indigo-600 disabled:opacity-40'
const GHOST = 'rounded-full bg-white/[0.06] px-5 py-2.5 text-sm font-medium ring-1 ring-white/10 transition hover:bg-white/[0.12]'

const asFilm = (f: RoomFilm) => ({ ...f, seasons: [] })

export default function Room() {
  const { code } = useParams<{ code: string }>()
  const router = useRouter()
  const { data: session, status: authStatus } = useSession()
  const { status: listStatus, list } = useMyList()
  const { genres } = useGlobalContext()
  // make the link card's image now, so WhatsApp gets it at once when the link is pasted
  useEffect(() => {
    const image = document.querySelector<HTMLMetaElement>('meta[property="og:image"]')?.content
    if (image) fetch(image).catch(() => {})
  }, [])
  const [room, setRoom] = useState<RoomView | null>(null)
  const [missing, setMissing] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [draft, setDraft] = useState<PickFilters | null>(null) // the host is changing the filters
  const [name, setName] = useState('')
  const [copied, setCopied] = useState(false)
  const [canShare, setCanShare] = useState(false)
  const [trailer, setTrailer] = useState('')
  const [moreTrailers, setMoreTrailers] = useState<string[]>([])
  const [trailerFilm, setTrailerFilm] = useState<RoomFilm>()
  const [reveal, setReveal] = useState<Reveal>('idle')
  const [count, setCount] = useState(3)
  const shownRound = useRef(0)
  const me = useRef('')

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/rooms/${code}?me=${me.current}`, { cache: 'no-store' })
      if (res.status === 404) return setMissing(true)
      if (res.ok) setRoom(await res.json())
    } catch {
      // a missed poll is fine; the next one catches up
    }
  }, [code])

  useEffect(() => {
    me.current = playerId()
    setCanShare(!!navigator.share && window.innerWidth < 1024) // phones get the share sheet
    shownRound.current = Number(sessionStorage.getItem(`pick-shown-${code}`) || 0)
    setName(savedName() || session?.user?.name?.split(' ')[0] || '')
    load()
    const t = setInterval(load, POLL_MS)
    return () => clearInterval(t)
  }, [code, load, session])

  const act = async (action: string, extra: object = {}) => {
    setBusy(true)
    setError('')
    try {
      const res = await fetch(`/api/rooms/${code}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, playerId: me.current, ...extra }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setRoom(data)
      return true
    } catch (e: any) {
      setError(e?.message || 'Something went wrong. Please try again.')
      return false
    } finally {
      setBusy(false)
    }
  }

  // a finished round plays its countdown and reel once per phone
  useEffect(() => {
    if (!room) return
    if (room.status !== 'done') {
      setReveal('idle')
      return
    }
    if (reveal !== 'idle') return
    if (shownRound.current >= room.round) return setReveal('shown')
    setReveal('countdown')
    setCount(3)
  }, [room, reveal])

  useEffect(() => {
    if (reveal !== 'countdown') return
    if (count === 0) return setReveal('reel')
    const t = setTimeout(() => setCount((c) => c - 1), 900)
    return () => clearTimeout(t)
  }, [reveal, count])

  const finishReveal = () => {
    if (!room) return
    shownRound.current = room.round
    sessionStorage.setItem(`pick-shown-${code}`, String(room.round))
    setReveal('shown')
  }

  const share = async () => {
    const url = window.location.href
    if (canShare) {
      try {
        await navigator.share({ title: 'Pick a movie with me', url })
        return
      } catch {
        // closed the share sheet: fall back to copying
      }
    }
    await navigator.clipboard?.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const playTrailer = async (f: RoomFilm) => {
    setTrailerFilm(f)
    setMoreTrailers([])
    setTrailer('loading') // open the window now, with a spinner
    const [first, ...rest] = await getTrailers(f.mediaType, f.id)
    setMoreTrailers(rest.map((t) => t.key))
    setTrailer((s) => (s === 'loading' ? (first ? `https://www.youtube.com/embed/${first.key}?autoplay=0` : 'none') : s))
  }

  if (missing) {
    return (
      <Container className="flex min-h-[calc(100vh_-_200px)] flex-col items-center justify-center gap-3 text-center">
        <p className="text-lg font-semibold">This room doesn&apos;t exist anymore</p>
        <p className="text-white/60">Rooms close a day after they&apos;re made.</p>
        <Link href="/pick" className={`${BTN} mt-2`}>
          Start a new one
        </Link>
      </Container>
    )
  }

  if (!room) {
    return (
      <div className="grid min-h-[calc(100vh_-_200px)] place-items-center">
        <Loading />
      </div>
    )
  }

  const host = room.players.find((p) => p.isHost)?.name ?? 'Your friend'
  // the source has its own line under the title
  const summary = filtersSummary({ ...room.filters, source: 'discover' }, genres[room.filters.mediaType])
  const votedCount = room.players.filter((p) => p.voted).length
  const winner = room.candidates.find((c) => c.id === room.winnerId)
  const listsRoom = room.filters.source === 'lists'
  // nothing of mine fits this room: say so, I can still vote
  // in the lobby the server's count is the truth; before joining, this page's copy of my list
  const myTitles = room.players.find((p) => p.isMe)?.titles
  const myListEmpty =
    listsRoom &&
    (myTitles !== undefined
      ? myTitles === 0
      : listStatus === 'ready' && !list.some((f) => matchesFilters(f, room.filters)))
  const noun = room.filters.mediaType === 'tv' ? 'shows' : 'movies'
  // opens in a new tab so the room stays open
  const addLink = (label: string) => (
    <Link href="/" target="_blank" className="font-semibold underline">
      {label} {noun}
    </Link>
  )
  const emptyNote = myListEmpty && (
    <p className="max-w-md rounded-xl bg-white/[0.05] px-4 py-3 text-center text-sm text-white/75 ring-1 ring-white/10">
      {room.status === 'lobby'
        ? `Your My List has no ${noun} that fit this room yet. Anything you add before the round starts still counts. `
        : `None of your ${noun} are in this round, but you can still vote. `}
      {room.status === 'lobby' && addLink('Add some')}
    </p>
  )

  const players = (
    <div className="flex flex-wrap justify-center gap-2">
      {room.players.map((p, i) => (
        <span
          key={i}
          className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm ring-1 ${
            p.isMe ? 'bg-indigo-700/30 ring-indigo-400/40' : 'bg-white/[0.05] ring-white/10'
          }`}
        >
          {/* lit: has the room open now; dim: away */}
          <span
            title={p.here ? 'In the room now' : 'Away'}
            className={`size-2 shrink-0 rounded-full ${p.here ? 'bg-indigo-400 shadow-[0_0_8px_rgb(129_140_248/0.9)]' : 'bg-white/20'}`}
          />
          {p.isHost && <MdWorkspacePremium className="text-amber-400" size={16} title="Host" />}
          {p.name}
          {p.isMe && <span className="text-white/50">(you)</span>}
          {p.titles !== undefined && (
            <span className={p.titles ? 'text-indigo-300' : 'text-white/40'}>
              · {p.titles} {p.titles === 1 ? noun.slice(0, -1) : noun}
            </span>
          )}
          {room.status === 'voting' && p.voted && <MdCheckCircle className="text-emerald-400" size={16} title="Voted" />}
          {room.isHost && !p.isHost && (
            <button
              disabled={busy}
              onClick={() => confirm(`Remove ${p.name} from the room?`) && act('kick', { index: i })}
              aria-label={`Remove ${p.name}`}
              title="Remove from the room"
              className="-mr-1 grid size-5 place-items-center rounded-full text-white/40 transition hover:bg-white/10 hover:text-white"
            >
              <MdClose size={14} />
            </button>
          )}
        </span>
      ))}
    </div>
  )

  return (
    <Container className="flex min-h-[calc(100vh_-_200px)] flex-col gap-7 py-10 mobile:py-6">
      <TrailerModal src={trailer} alternates={moreTrailers} film={trailerFilm} onHide={() => setTrailer('')} />

      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-indigo-300">Room {room.code}</p>
        <h1 className="mt-1 text-2xl font-semibold lg:text-3xl">Pick with friends</h1>
        <p className="mt-2 font-medium text-indigo-300">{sourceLabel(room.filters, true)}</p>
        <p className="mt-2 text-sm text-white/60">{summary}</p>
        {room.isHost && !draft && (
          <button
            onClick={() => setDraft(room.filters)}
            className="mx-auto mt-3 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium text-indigo-300 transition hover:bg-white/[0.06]"
          >
            <MdTune size={17} />
            Change filters
          </button>
        )}
      </div>

      {draft ? (
        <div className="flex flex-col items-center gap-6">
          <Filters value={draft} onChange={setDraft} />
          {room.status !== 'lobby' && (
            <p className="text-sm text-white/60">This ends the current round. Everyone stays in the room.</p>
          )}
          <div className="flex gap-3">
            <button onClick={() => setDraft(null)} className={GHOST}>
              Cancel
            </button>
            <button
              disabled={busy}
              onClick={async () => {
                if (await act('filters', { filters: draft })) {
                  setDraft(null)
                  scrollTo({ top: 0, behavior: 'smooth' })
                }
              }}
              className={BTN}
            >
              Save filters
            </button>
          </div>
        </div>
      ) : !room.joined && listsRoom && authStatus !== 'authenticated' ? (
        <div className="mx-auto flex max-w-sm flex-col items-center gap-3 text-center">
          <p className="font-semibold">{host} invited you to pick something to watch</p>
          <p className="text-white/60">
            This room picks from everyone&apos;s My List, so sign in with Google to bring yours.
          </p>
          <button
            disabled={authStatus === 'loading'}
            onClick={() => signIn('google')}
            className="mt-2 flex items-center gap-2 rounded-full bg-white px-5 py-2.5 font-semibold text-black hover:bg-white/85 disabled:opacity-50"
          >
            <FcGoogle size={20} />
            Sign in to join
          </button>
          {players}
        </div>
      ) : !room.joined ? (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!name.trim()) return
            saveName(name.trim())
            act('join', { name: name.trim() })
          }}
          className="mx-auto flex w-full max-w-sm flex-col items-center gap-4 text-center"
        >
          <p className="font-semibold">{host} invited you to pick something to watch</p>
          <input
            autoFocus
            value={name}
            maxLength={20}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            className="w-full rounded-full bg-white/[0.06] px-5 py-3 text-center outline-none ring-1 ring-white/15 placeholder:text-white/40 focus:ring-indigo-400/60"
          />
          {myListEmpty && (
            <p className="text-sm text-white/60">
              Your My List has no {noun} that fit this room. You can join and vote on your friends&apos; picks, or{' '}
              {addLink('add some')} first.
            </p>
          )}
          <button disabled={busy || !name.trim()} className={BTN}>
            {myListEmpty ? 'Join anyway' : 'Join'}
          </button>
          {players}
        </form>
      ) : room.status === 'lobby' ? (
        <div className="flex flex-col items-center gap-6 text-center">
          <div className="flex flex-col items-center gap-3">
            <p className="text-white/70">Send this link to your friends</p>
            <button onClick={share} className={`${GHOST} flex items-center gap-2`}>
              {copied ? <MdCheck size={18} /> : canShare ? <MdShare size={18} /> : <MdContentCopy size={18} />}
              {copied ? 'Link copied' : 'Share link'}
            </button>
          </div>
          <div className="flex flex-col items-center gap-3">
            <p className="text-sm text-white/60">In the room ({room.players.length})</p>
            {players}
          </div>
          {emptyNote}
          {room.isHost ? (
            <div className="flex flex-col items-center gap-2">
              {/* alone there's nothing to vote on: Just me is for that */}
              <button disabled={busy || room.players.length < 2} onClick={() => act('start')} className={BTN}>
                {busy ? 'Finding titles…' : 'Start'}
              </button>
              {room.players.length < 2 ? (
                <p className="animate-pulse text-sm text-white/60">Waiting for at least one friend to join…</p>
              ) : (
                room.players.every((p) => p.titles === 0) && (
                  <p className="max-w-xs text-sm text-white/60">
                    Nobody&apos;s list has {noun} that fit this room, so you&apos;ll get suggestions.
                  </p>
                )
              )}
            </div>
          ) : (
            <p className="animate-pulse text-white/60">Waiting for {host} to start…</p>
          )}
        </div>
      ) : room.status === 'voting' ? (
        <div className="flex flex-col items-center gap-6">
          <p className="text-center text-white/80">
            {room.myVote ? 'Vote in! Tap another to change it, or the same one to cancel.' : 'Tap the one you want to watch'}
          </p>
          {/* wrapping row, not a grid: a short round stays centred; widths = 2 / 3 / 5 per row with gap-4 */}
          <div className="flex w-full max-w-4xl flex-wrap justify-center gap-4 lg:max-w-6xl lg:gap-5">
            {room.candidates.map((f) => {
              const mine = room.myVote === f.id
              return (
                <div
                  key={f.id}
                  className="flex w-[calc(50%-8px)] flex-col gap-2 vs:w-[calc(33.333%-10.67px)] md:w-[calc(20%-12.8px)] lg:w-[calc(20%-16px)]"
                >
                  {/* wrapper, so My List sits on the poster without nesting buttons */}
                  <div className="relative">
                  <button
                    disabled={busy}
                    onClick={() => act('vote', { filmId: f.id })}
                    className={`relative block aspect-[2/3] w-full overflow-hidden rounded-xl ring-2 transition ${
                      mine ? 'scale-[1.03] ring-indigo-400 shadow-xl shadow-indigo-950/70' : 'ring-white/5 hover:ring-white/30'
                    }`}
                  >
                    <Image src={tmdbImageSrc(f.posterPath, 'w342')} alt={f.title} />
                    {mine && (
                      <span className="absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-indigo-600 ring-2 ring-white/80">
                        <MdCheck size={20} />
                      </span>
                    )}
                  </button>
                  <MyListButton film={asFilm(f)} corner="left" />
                  <RoomCountry film={f} />
                  </div>
                  {/* one line keeps the row even; the whole title shows on hover */}
                  <div className="group relative">
                    <p dir="auto" className="truncate text-center text-sm font-semibold lg:text-base">{f.title}</p>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-1 w-max max-w-[16rem] -translate-x-1/2 rounded-lg bg-header px-2.5 py-1.5 text-center text-xs font-medium text-white opacity-0 shadow-xl shadow-black/50 ring-1 ring-white/15 transition group-hover:opacity-100"
                    >
                      {f.title}
                    </span>
                  </div>
                  {listsRoom && (
                    <p className={`line-clamp-1 text-center text-xs ${f.owners?.length ? 'text-indigo-300' : 'text-white/40'}`}>
                      {f.owners?.length ? `In ${f.owners.join(' & ')}'s list` : 'Suggested'}
                    </p>
                  )}
                  <div className="flex items-center justify-center gap-2 text-xs text-white/70">
                    {!!f.rating && (
                      <span className="flex items-center gap-0.5">
                        <MdStar className="text-amber-400" size={14} />
                        {f.rating.toFixed(1)}
                      </span>
                    )}
                    {f.releaseDate && <span>{new Date(f.releaseDate).getFullYear()}</span>}
                  </div>
                  <div className="flex items-center justify-center gap-1.5 text-xs text-white/70">
                    <button onClick={() => playTrailer(f)} className="flex items-center gap-0.5 rounded-full px-2 py-0.5 ring-1 ring-white/15 hover:bg-white/10">
                      <MdPlayArrow size={14} />
                      Trailer
                    </button>
                    {/* new tab, so the room keeps running here */}
                    <a
                      href={`/${f.mediaType}/${f.id}`}
                      target="_blank"
                      rel="noopener"
                      className="flex items-center gap-1 rounded-full px-2 py-0.5 ring-1 ring-white/15 hover:bg-white/10"
                    >
                      Details
                      <MdOpenInNew size={12} />
                    </a>
                  </div>
                  {/* a quick feeling before voting; everyone sees the counts */}
                  <div className="flex items-center justify-center gap-1">
                    {(['😍', '🔥', '😴'] as const) /* REACTIONS in lib/rooms */.map((emoji) => {
                      const count = room.reactions?.[f.id]?.[emoji] ?? 0
                      const on = room.myReactions?.[f.id] === emoji
                      return (
                        <button
                          key={emoji}
                          onClick={() => act('react', { filmId: f.id, emoji })}
                          aria-pressed={on}
                          aria-label={`${emoji} ${count}`}
                          className={`flex h-7 min-w-9 items-center justify-center gap-0.5 rounded-full px-1.5 text-sm ring-1 transition ${
                            on ? 'bg-indigo-700/60 ring-indigo-400/60' : 'bg-white/[0.04] ring-white/10 hover:bg-white/10'
                          }`}
                        >
                          <span aria-hidden="true">{emoji}</span>
                          {count > 0 && <span className="text-xs font-semibold text-white/85">{count}</span>}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
          {room.candidates.length < 5 /* CANDIDATES in lib/rooms */ && (
            <p className="text-sm text-white/60">
              Only {room.candidates.length} titles match these filters, so that&apos;s all of them.
            </p>
          )}
          <p className="text-sm text-white/60">
            {votedCount} of {room.players.length} voted
          </p>
          {emptyNote}
          {players}
          {room.isHost && (
            <div className="flex flex-wrap justify-center gap-3">
              <button
                disabled={busy}
                onClick={() => {
                  if (votedCount && !confirm('Show 5 other titles? The votes so far are cleared.')) return
                  act('again')
                }}
                className={`${GHOST} flex items-center gap-2`}
              >
                <MdRefresh size={18} />
                {busy ? 'Finding titles…' : 'Show other titles'}
              </button>
              {votedCount > 0 && votedCount < room.players.length && (
                <button disabled={busy} onClick={() => act('reveal')} className={GHOST}>
                  Reveal now
                </button>
              )}
            </div>
          )}
        </div>
      ) : reveal === 'countdown' ? (
        <div className="grid flex-1 place-items-center">
          <span key={count} className="animate-[menuIn_.5s_ease-out] text-8xl font-bold text-indigo-400 drop-shadow-[0_0_30px_rgb(99_102_241/0.6)]">
            {count || '🎬'}
          </span>
        </div>
      ) : reveal === 'reel' && winner ? (
        <div className="flex flex-col gap-3">
          {room.tiedIds.length > 0 && <p className="text-center text-white/70">It&apos;s a tie! Spinning to break it…</p>}
          <Reel
            films={room.tiedIds.length ? room.candidates.filter((c) => room.tiedIds.includes(c.id)) : room.candidates}
            winnerId={winner.id}
            onDone={finishReveal}
          />
        </div>
      ) : winner ? (
        <div className="flex flex-col gap-6">
          <PickResult film={asFilm(winner)}>
            <div className="mt-2 flex flex-col gap-2 text-sm mobile:items-center">
              {room.candidates
                .filter((c) => room.votersByFilm?.[c.id])
                .sort((a, b) => room.votersByFilm![b.id].length - room.votersByFilm![a.id].length)
                .map((c) => (
                  <div key={c.id} className="flex flex-wrap items-center gap-1.5 mobile:justify-center">
                    <span className={`mr-1 ${c.id === winner.id ? 'font-semibold text-white' : 'text-white/60'}`}>{c.title}</span>
                    {room.votersByFilm![c.id].map((name, i) => (
                      <span
                        key={i}
                        className={`rounded-full px-2.5 py-0.5 text-xs ring-1 ${
                          name === 'You' ? 'bg-indigo-700/30 text-indigo-100 ring-indigo-400/40' : 'bg-white/[0.06] text-white/75 ring-white/10'
                        }`}
                      >
                        {name}
                      </span>
                    ))}
                  </div>
                ))}
            </div>
          </PickResult>
          <div className="flex justify-center">
            {room.isHost ? (
              <button disabled={busy} onClick={() => act('again')} className={BTN}>
                {busy ? 'Finding titles…' : 'New round'}
              </button>
            ) : (
              <p className="text-white/60">Waiting for {host} to start another round…</p>
            )}
          </div>
        </div>
      ) : null}

      {error && <p className="text-center text-sm text-rose-300">{error}</p>}

      {room.joined && !room.isHost && !draft && (
        <button
          disabled={busy}
          onClick={async () => {
            if (confirm('Leave this room?') && (await act('leave'))) router.push('/pick')
          }}
          className="mx-auto mt-auto flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-white/50 transition hover:bg-white/[0.06] hover:text-white/80"
        >
          <MdLogout size={16} />
          Leave room
        </button>
      )}
    </Container>
  )
}

// bottom-left of a round's poster (My List and the vote check hold the top corners)
function RoomCountry({ film }: { film: RoomFilm }) {
  return <CountryBadge codes={useCountries(film)} className="pointer-events-none absolute bottom-2 left-2" />
}
