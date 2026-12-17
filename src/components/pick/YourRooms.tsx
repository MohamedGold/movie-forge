'use client'
import { useGlobalContext } from '@/app/RootLayout'
import type { RoomCard } from '@/lib/rooms'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { MdChevronRight, MdClose, MdWorkspacePremium } from 'react-icons/md'
import { playerId } from './player'
import { filtersSummary } from './summary'

const where = (r: RoomCard) =>
  r.status === 'done'
    ? r.winner
      ? `Picked: ${r.winner}`
      : 'Round finished'
    : r.status === 'voting'
      ? `Voting · ${r.voted} of ${r.players} voted`
      : `Waiting to start · ${r.players} in the room`

// The rooms you made or joined today, so you can get back to one; hidden when there are none
export default function YourRooms() {
  const { genres } = useGlobalContext()
  const [list, setList] = useState<RoomCard[]>([])

  useEffect(() => {
    fetch(`/api/rooms?me=${playerId()}`)
      .then((r) => r.json())
      .then((d) => setList(d.rooms ?? []))
      .catch(() => {})
  }, [])

  const remove = async (code: string) => {
    if (!confirm('Delete this room? It closes for everyone in it.')) return
    const res = await fetch(`/api/rooms/${code}?me=${playerId()}`, { method: 'DELETE' })
    if (res.ok) setList((l) => l.filter((r) => r.code !== code))
    else alert('Could not delete the room. Please try again.')
  }

  if (!list.length) return null

  return (
    <section className="mx-auto flex w-full max-w-xl flex-col gap-3">
      <h2 className="text-sm font-semibold uppercase tracking-widest text-white/50">Your rooms</h2>
      <ul className="flex flex-col gap-2">
        {list.map((r) => (
          <li key={r.code} className="flex items-center rounded-2xl bg-white/[0.04] ring-1 ring-white/10 transition hover:bg-white/[0.07]">
            <Link href={`/pick/${r.code}`} className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 text-sm font-semibold">
                  {r.isHost && <MdWorkspacePremium className="shrink-0 text-amber-400" size={16} title="You're the host" />}
                  <span className="truncate">{filtersSummary(r.filters, genres[r.filters.mediaType])}</span>
                </p>
                <p className="mt-0.5 truncate text-xs text-white/55">
                  {r.isHost ? 'Your room' : `${r.host}'s room`} · {where(r)}
                </p>
              </div>
              <MdChevronRight className="shrink-0 text-white/40" size={22} />
            </Link>
            {r.isHost && (
              <button
                onClick={() => remove(r.code)}
                aria-label="Delete room"
                title="Delete room"
                className="mr-2 grid size-9 shrink-0 place-items-center rounded-full text-white/45 transition hover:bg-white/10 hover:text-white"
              >
                <MdClose size={18} />
              </button>
            )}
          </li>
        ))}
      </ul>
      <p className="text-xs text-white/40">Rooms close on their own a day after they&apos;re made.</p>
    </section>
  )
}
