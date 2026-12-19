import { pickCandidates } from '@/api/tmdb-api'
import { roomSummary } from '@/lib/roomSummary'
import { tmdbImageSrc } from '@/utilts'
import { ImageResponse } from 'next/og'

export const alt = 'Pick a movie together on MovieForge'
// small on purpose: WhatsApp drops link cards whose image is slow or heavy
export const size = { width: 800, height: 420 }
export const contentType = 'image/png'

// The picture in the link card. Names stay in the card's text (it can show any language);
// the image keeps to English so the built-in font can draw it.
export default async function Image({ params }: { params: Promise<{ code: string }> }) {
  const s = await roomSummary((await params).code)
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
          padding: '40px 46px',
          background: '#14122b', // a gradient would double the file size
          color: 'white',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 380 }}>
          <div style={{ display: 'flex', fontSize: 23, fontWeight: 700 }}>
            Movie<span style={{ color: '#6366f1' }}>Forge</span>
          </div>
          <div style={{ display: 'flex', fontSize: 43, fontWeight: 800, lineHeight: 1.1, marginTop: 26 }}>
            {`Pick ${s?.what ?? 'a movie'} together`}
          </div>
          <div style={{ display: 'flex', fontSize: 19, color: 'rgba(255,255,255,0.7)', marginTop: 16 }}>
            {s?.details ?? 'Vote with friends and see what wins'}
          </div>
          <div
            style={{
              display: 'flex',
              marginTop: 30,
              padding: '11px 22px',
              borderRadius: 999,
              background: '#4338ca',
              fontSize: 19,
              fontWeight: 700,
              alignSelf: 'flex-start',
            }}
          >
            Join the room
          </div>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          {posters.slice(0, 3).map((f, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={f.id}
              src={tmdbImageSrc(f.posterPath, 'w342')}
              width={113}
              height={170}
              style={{
                borderRadius: 12,
                objectFit: 'cover',
                transform: `translateY(${i === 1 ? -20 : 14}px) rotate(${(i - 1) * 4}deg)`,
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
