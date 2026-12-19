import { titleMetadata } from '@/lib/titleMeta'
import { ReactNode } from 'react'

export const generateMetadata = ({ params }: { params: { id: string } }) => titleMetadata('tv', params.id)

export default function TitleLayout({ children }: { children: ReactNode }) {
  return children
}
