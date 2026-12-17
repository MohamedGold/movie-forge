
import './globals.css'
import { ReactNode } from 'react'
import RootLayout from './RootLayout' // تأكد من المسار الصحيح
import { Metadata } from 'next';

const SITE = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : 'http://localhost:3000'

export const metadata: Metadata = {
  metadataBase: new URL(SITE), // shared links need full image URLs
  title: 'MovieForge',
  description: 'Find movies and TV shows, keep a watch list, and pick what to watch with friends.',
  icons: '/popcorn.png',
  openGraph: { siteName: 'MovieForge', type: 'website' },
}

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <RootLayout>{children}</RootLayout>
      </body>
    </html>
  )
}
