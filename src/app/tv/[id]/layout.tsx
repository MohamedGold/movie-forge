import { titleMetadata } from '@/lib/titleMeta'
import { ReactNode } from 'react'

export const generateMetadata = async ({ params }: { params: Promise<{ id: string }> }) =>
  titleMetadata('tv', (await params).id)

export default function TitleLayout({ children }: { children: ReactNode }) {
  return children
}
