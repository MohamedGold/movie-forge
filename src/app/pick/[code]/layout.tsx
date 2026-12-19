import { roomSummary } from '@/lib/roomSummary'
import { Metadata } from 'next'
import { ReactNode } from 'react'

// The card Discord, WhatsApp and others show when the room link is pasted
export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const s = await roomSummary((await params).code)
  if (!s) return { title: 'Pick for Me · MovieForge' }
  const title = `${s.host} wants to pick ${s.what} with you`
  const description = `${s.details}. Join the room, watch the trailers, vote, and see what wins.`
  return {
    title,
    description,
    openGraph: { title, description, siteName: 'MovieForge', type: 'website' },
    twitter: { card: 'summary_large_image', title, description },
  }
}

export default function RoomLayout({ children }: { children: ReactNode }) {
  return children
}
