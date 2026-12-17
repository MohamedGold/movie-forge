import { Metadata } from 'next'
import { ReactNode } from 'react'

export const metadata: Metadata = {
  title: 'Pick for Me · MovieForge',
  description: "Can't decide what to watch? Spin for a pick, or vote on it with friends.",
}

export default function PickLayout({ children }: { children: ReactNode }) {
  return children
}
