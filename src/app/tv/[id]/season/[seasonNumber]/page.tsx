'use client'
import { getSeason } from '@/api/tmdb-api'
import Image from '@/components/Image'
import Section from '@/components/Section'
import { Film, Season as SeasonInterface } from '@/interfaces'
import { formateDate, tmdbImageSrc } from '@/utilts'
import { useParams } from 'next/navigation'
import { useEffect, useState } from 'react'

export default function Season() {
  const [season, setSeason] = useState<SeasonInterface | null>(null)

  const params = useParams<any>()

  const fetch = async () => {
    setSeason(
      await getSeason(
        parseInt(params.id as string),
        parseInt(params.seasonNumber as string)
      )
    )
  }

  useEffect(() => {
    fetch()
  }, [])

  if (!season) {
    return <div className='min-h-[100vh]'></div>
  }

  return (
    <div className='min-h-[100vh]'>
      {/* background */}
      <div className="h-[150px] left-0 right-0 top-0 relative [mask-image:linear-gradient(to_bottom,black_40%,transparent)]">
        <Image
          className="rounded-none"
          src={tmdbImageSrc(season.posterPath, 'w780')}
          alt=""
        ></Image>
        <div className="absolute inset-0 bg-black/40"></div>
      </div>
      {/* poster and text */}
      <Section className="-mt-[75px] flex items-center relative z-10 mobile:block ">
        <Image
          src={tmdbImageSrc(season.posterPath, 'w500')}
          alt=""
          className="w-[150px] max-w-[150px] min-w-[200px] min-h-[200px] h-[250px] mobile:mx-auto  "
        ></Image>
        <div className="px-3 flex flex-col items-start gap-3 py-3  ">
          <p className="text-2xl font-semibold line-clamp-1 mobile:mx-auto mobile:mt-3 ">{season.filmName}</p>
          <div className="flex items-center  mobile:mx-auto">
            <p className=" tex-sm opacity-[0.9]   ">
              {season.name} ({new Date(season.airDate).getFullYear()})
            </p>
            <p className="text-sm opacity-[0.9] ml-3">
              &#8226; {season.episodes?.length} episodes
            </p>
          </div>
        </div>
      </Section>
      {/* episodes */}
      <Section title="Episodes">
        <div className="flex flex-col gap-4">
          {season.episodes?.map((episode, i) => (
            <div
              key={i}
              className="flex gap-5 rounded-2xl bg-white/[0.03] p-3 ring-1 ring-white/[0.06] transition hover:bg-white/[0.06] hover:ring-white/10 mobile:flex-col vs:flex-col"
            >
              {/* width on a wrapper: Image's own w-full beats w-[320px] below lg, which squeezed the text off screen on tablets */}
              <div className="w-[320px] shrink-0 self-start lg:w-[360px] mobile:w-full vs:w-full">
                <Image alt="" src={tmdbImageSrc(episode.stillPath, 'w780')} className="aspect-video h-auto rounded-xl"></Image>
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-2 py-1">
                <div className="flex items-start gap-3">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-indigo-600/20 text-sm font-semibold text-indigo-200 ring-1 ring-indigo-400/30">
                    {episode.episodeNumber}
                  </span>
                  <p className="pt-1 text-lg font-semibold leading-snug">{episode.title}</p>
                </div>
                {episode.overview && (
                  <p className="line-clamp-4 text-sm leading-relaxed text-white/70">{episode.overview}</p>
                )}
                {episode.airDate && (
                  <p className="mt-auto pt-2 text-xs font-medium text-white/45">
                    Aired {formateDate(episode.airDate)}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </Section>
    </div>
  )
}
