'use client'
import Card from '@/components/Card'
import Loading from '@/components/Loading'
import Section from '@/components/Section'
import { useMyList } from '@/myList'
import { tmdbImageSrc } from '@/utilts'
import { signIn } from 'next-auth/react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { FcGoogle } from 'react-icons/fc'
import { MdDeleteSweep, MdFavoriteBorder } from 'react-icons/md'

export default function MyList() {
  const { status, list, clearAll } = useMyList()
  const router = useRouter()

  if (status === 'loading') {
    return (
      <div className="grid min-h-[calc(100vh_-_200px)] place-items-center">
        <Loading />
      </div>
    )
  }

  if (status === 'guest') {
    return (
      <div className="flex min-h-[calc(100vh_-_200px)] flex-col items-center justify-center gap-3 px-4 text-center">
        <MdFavoriteBorder size={48} className="opacity-40" />
        <p className="text-lg font-semibold">Sign in to see My List</p>
        <p className="max-w-sm opacity-70">
          Your list is saved to your Google account, so it&apos;s there on every device.
        </p>
        <button
          onClick={() => signIn('google')}
          className="mt-2 flex items-center gap-2 rounded-full bg-white px-5 py-2.5 font-semibold text-black hover:bg-white/85"
        >
          <FcGoogle size={20} />
          Continue with Google
        </button>
      </div>
    )
  }

  return (
    <div className="min-h-[calc(100vh_-_200px)] pt-6">
      {list.length > 0 && (
        <div className="flex justify-center px-3">
          <button
            onClick={() => {
              if (confirm(`Remove all ${list.length} titles from My List? This can't be undone.`)) {
                clearAll()
              }
            }}
            className="flex items-center gap-2 rounded-full bg-red-600/15 px-4 py-2 text-sm font-semibold text-red-200 ring-1 ring-red-500/40 transition hover:bg-red-600/30"
          >
            <MdDeleteSweep size={20} />
            Clear all
          </button>
        </div>
      )}

      <Section title={`My List${list.length ? ` (${list.length})` : ''}`}>
        {list.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-20 text-center">
            <MdFavoriteBorder size={48} className="opacity-40" />
            <p className="text-lg font-semibold">Your list is empty</p>
            <p className="max-w-sm opacity-70">
              Tap the heart on any movie or show to save it here.
            </p>
            <Link
              href="/"
              className="mt-2 rounded-full bg-white/10 px-4 py-2 font-semibold ring-1 ring-white/30 hover:bg-white/20"
            >
              Browse movies
            </Link>
          </div>
        ) : (
          <div className="grid mobile:grid-cols-2 vs:grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 2xl:grid-cols-6 wide:grid-cols-7 ultra:grid-cols-8">
            {list.map((film) => (
              <Card
                key={`${film.mediaType}-${film.id}`}
                film={film}
                onClick={() => router.push(`/${film.mediaType}/${film.id}`)}
                imageSrc={tmdbImageSrc(film.posterPath)}
                title={film.title}
                rating={film.rating}
                genreIds={film.genreIds}
                views={film.views}
                mediaType={film.mediaType}
                releaseDate={film.releaseDate}
              />
            ))}
          </div>
        )}
      </Section>
    </div>
  )
}
