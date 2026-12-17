import { pickCandidates } from '@/api/tmdb-api'
import { roomSummary } from '@/lib/roomSummary'
import { tmdbImageSrc } from '@/utilts'
import { ImageResponse } from 'next/og'

export const alt = 'Pick a movie together on MovieForge'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

// The picture in the link card. Names stay in the card's text (it can show any language);
// the image keeps to English so the built-in font can draw it.
export default async function Image({ params }: { params: { code: string } }) {
  const s = await roomSummary(params.code)
  const posters = s ? await pickCandidates(s.room.filters, 4) : []

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '60px 70px',
          background: 'linear-gradient(135deg, #0C0B10 0%, #1a1540 55%, #312e81 100%)',
          color: 'white',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 560 }}>
          <div style={{ display: 'flex', fontSize: 34, fontWeight: 700 }}>
            Movie<span style={{ color: '#6366f1' }}>Forge</span>
          </div>
          <div style={{ display: 'flex', fontSize: 64, fontWeight: 800, lineHeight: 1.1, marginTop: 40 }}>
            {`Pick ${s?.what ?? 'a movie'} together`}
          </div>
          <div style={{ display: 'flex', fontSize: 28, color: 'rgba(255,255,255,0.7)', marginTop: 24 }}>
            {s?.details ?? 'Vote with friends and see what wins'}
          </div>
          <div
            style={{
              display: 'flex',
              marginTop: 44,
              padding: '16px 34px',
              borderRadius: 999,
              background: '#4338ca',
              fontSize: 28,
              fontWeight: 700,
              alignSelf: 'flex-start',
            }}
          >
            Join the room
          </div>
        </div>
        <div style={{ display: 'flex', gap: 18 }}>
          {posters.slice(0, 3).map((f, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={f.id}
              src={tmdbImageSrc(f.posterPath, 'w342')}
              width={170}
              height={255}
              style={{
                borderRadius: 18,
                objectFit: 'cover',
                transform: `translateY(${i === 1 ? -30 : 20}px) rotate(${(i - 1) * 4}deg)`,
                boxShadow: '0 20px 40px rgba(0,0,0,0.5)',
              }}
              alt=""
            />
          ))}
        </div>
      </div>
    ),
    size
  )
}
