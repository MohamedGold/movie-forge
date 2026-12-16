'use client'
import Card from '@/components/Card'
import Section from '@/components/Section'
import { useMyList } from '@/myList'
import { tmdbImageSrc } from '@/utilts'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { MdFavoriteBorder } from 'react-icons/md'

export default function MyList() {
  const { list } = useMyList()
  const router = useRouter()

  return (
    <div className="min-h-[calc(100vh_-_200px)] pt-6">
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
          <div className="grid mobile:grid-cols-2 vs:grid-cols-3 sm:grid-cols-4 lg:grid-cols-5">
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
