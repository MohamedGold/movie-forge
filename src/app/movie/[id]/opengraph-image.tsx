import { titleImage } from '@/lib/titleMeta'

export const alt = 'On MovieForge'
export const size = { width: 800, height: 420 } // a literal: Next reads it without running the file
export const contentType = 'image/png'

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  return titleImage('movie', (await params).id)
}
