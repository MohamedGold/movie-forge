'use client'
import { matchesFilters, pickCandidates, PickFilters, withSeriesTags } from '@/api/tmdb-api'
import Container from '@/components/Container'
import Loading from '@/components/Loading'
import Filters from '@/components/pick/Filters'
import PickResult from '@/components/pick/PickResult'
import { playerId, savedName, saveName } from '@/components/pick/player'
import Reel from '@/components/pick/Reel'
import YourRooms from '@/components/pick/YourRooms'
import { Film } from '@/interfaces'
import { useMyList } from '@/myList'
import { signIn, useSession } from 'next-auth/react'
import { FcGoogle } from 'react-icons/fc'
import { sourceLabel } from '@/components/pick/summary'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { MdCasino, MdGroups, MdRefresh, MdTune } from 'react-icons/md'

type Step = 'setup' | 'name' | 'signin' | 'loading' | 'spin' | 'result'

const BIG_BTN =
  'flex flex-1 flex-col items-center gap-1.5 rounded-2xl px-6 py-5 ring-1 transition active:scale-[0.98] disabled:opacity-50'

export default function Pick() {
  const router = useRouter()
  const { data: session } = useSession()
  const { status: listStatus, list } = useMyList()
  const [filters, setFilters] = useState<PickFilters>({ mediaType: 'movie', genres: [], recent: false, source: 'discover' })
  const fromLists = filters.source === 'lists'
  // back from Google sign-in: keep the My List choice
  useEffect(() => {
    if (location.search.includes('source=lists')) setFilters((f) => ({ ...f, source: 'lists' }))
  }, [])
  // My List needs an account: guests get the sign-in step first
  const needsSignIn = fromLists && listStatus === 'guest'
  const [step, setStep] = useState<Step>('setup')
  const [reel, setReel] = useState<Film[]>([])
  const [error, setError] = useState('')
  const [name, setName] = useState('')

  useEffect(() => {
    setName(savedName() || session?.user?.name?.split(' ')[0] || '')
  }, [session])

  const spin = async () => {
    setError('')
    if (needsSignIn) return setStep('signin')
    if (fromLists && listStatus === 'loading') return setError('Still loading your list. Try again in a second.')
    if (fromLists) {
      // what I've already watched stays out of the reel
      const mine = (await withSeriesTags(list.filter((f) => !f.watched), filters)).filter((f) => matchesFilters(f, filters))
      if (!mine.length) {
        setError(
          list.length
            ? 'Nothing in your My List matches these filters. Try other genres, or switch to Discover new.'
            : 'Your My List is empty. Tap the heart on titles you want to watch, or switch to Discover new.'
        )
        setStep('setup')
        return
      }
      // the reel repeats short lists by itself
      const shuffled = [...mine].sort(() => Math.random() - 0.5).slice(0, 14)
      setReel(shuffled)
      setStep('spin')
      return
    }
    setStep('loading')
    const films = await pickCandidates(filters, 14)
    if (!films.length) {
      setError('Nothing matches these filters. Try fewer genres or a wider release window.')
      setStep('setup')
      return
    }
    setReel(films)
    setStep('spin')
  }

  const createRoom = async () => {
    const trimmed = name.trim()
    if (!trimmed) return
    saveName(trimmed)
    setError('')
    setStep('loading')
    try {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: playerId(), name: trimmed, filters }),
      })
      if (!res.ok) throw new Error()
      const room = await res.json()
      router.push(`/pick/${room.code}`)
    } catch {
      setError('Could not create the room. Please try again.')
      setStep('name')
    }
  }

  return (
    <Container className="flex min-h-[calc(100vh_-_200px)] flex-col gap-8 py-10 mobile:py-6">
      <div className="text-center">
        <h1 className="text-2xl font-semibold lg:text-3xl">Pick for Me</h1>
        {step === 'spin' || step === 'result' ? (
          <p className="mt-2 font-medium text-indigo-300">{sourceLabel(filters)}</p>
        ) : (
          <p className="mt-2 text-white/60">Can&apos;t decide? Let the reel pick, alone or with your friends.</p>
        )}
      </div>

      {step === 'setup' && (
        <>
          <Filters value={filters} onChange={setFilters} />
          {error && <p className="text-center text-sm text-rose-300">{error}</p>}
          <div className="mx-auto flex w-full max-w-xl gap-4 mobile:flex-col">
            <button
              onClick={spin}
              className={`${BIG_BTN} bg-indigo-700 ring-indigo-400/40 shadow-xl shadow-indigo-950/50 hover:bg-indigo-600`}
            >
              <MdCasino size={30} />
              <span className="font-semibold">Just me</span>
              <span className="text-xs text-white/70">Spin and get one pick</span>
            </button>
            <button
              onClick={() => setStep(needsSignIn ? 'signin' : 'name')}
              className={`${BIG_BTN} bg-white/[0.05] ring-white/15 hover:bg-white/[0.1]`}
            >
              <MdGroups size={30} />
              <span className="font-semibold">With friends</span>
              <span className="text-xs text-white/70">Send a link, vote, see who wins</span>
            </button>
          </div>
          <YourRooms />
        </>
      )}

      {step === 'name' && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            createRoom()
          }}
          className="mx-auto flex w-full max-w-sm flex-col items-center gap-4 text-center"
        >
          <p className="font-semibold">What should your friends see you as?</p>
          <input
            autoFocus
            value={name}
            maxLength={20}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            className="w-full rounded-full bg-white/[0.06] px-5 py-3 text-center outline-none ring-1 ring-white/15 placeholder:text-white/40 focus:ring-indigo-400/60"
          />
          {error && <p className="text-sm text-rose-300">{error}</p>}
          <div className="flex gap-2">
            <button type="button" onClick={() => setStep('setup')} className="rounded-full px-5 py-2.5 text-sm font-medium text-white/70 hover:bg-white/[0.06]">
              Back
            </button>
            <button
              disabled={!name.trim()}
              className="rounded-full bg-indigo-700 px-6 py-2.5 text-sm font-semibold ring-1 ring-indigo-400/40 hover:bg-indigo-600 disabled:opacity-40"
            >
              Create room
            </button>
          </div>
        </form>
      )}

      {step === 'signin' && (
        <div className="mx-auto flex max-w-sm flex-col items-center gap-3 text-center">
          <p className="text-lg font-semibold">Sign in to use My List</p>
          <p className="text-white/60">Your list is saved to your Google account, so we need it to know what&apos;s on it.</p>
          <button
            onClick={() => signIn('google', { callbackUrl: '/pick?source=lists' })}
            className="mt-2 flex items-center gap-2 rounded-full bg-white px-5 py-2.5 font-semibold text-black hover:bg-white/85"
          >
            <FcGoogle size={20} />
            Continue with Google
          </button>
          <button onClick={() => setStep('setup')} className="rounded-full px-5 py-2 text-sm font-medium text-white/70 hover:bg-white/[0.06]">
            Back
          </button>
        </div>
      )}

      {step === 'loading' && (
        <div className="grid flex-1 place-items-center">
          <Loading />
        </div>
      )}

      {step === 'spin' && <Reel films={reel} winnerId={reel[0].id} onDone={() => setStep('result')} />}

      {step === 'result' && (
        <PickResult film={reel[0]}>
          <div className="mt-2 flex flex-wrap gap-2 mobile:justify-center">
            <button onClick={spin} className="flex items-center gap-1.5 rounded-full bg-white/[0.06] px-4 py-2 text-sm font-medium ring-1 ring-white/10 hover:bg-white/[0.12]">
              <MdRefresh size={18} />
              Spin again
            </button>
            <button onClick={() => setStep('setup')} className="flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium text-white/70 hover:bg-white/[0.06]">
              <MdTune size={18} />
              Change filters
            </button>
          </div>
        </PickResult>
      )}
    </Container>
  )
}
