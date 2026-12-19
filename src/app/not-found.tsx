import Link from 'next/link'
import { MdHome, MdSearch } from 'react-icons/md'

export const metadata = { title: 'Page not found · MovieForge' }

// A wrong or old link: say so in the site's own look, with a way on
export default function NotFound() {
  return (
    <div className="flex min-h-[calc(100vh_-_200px)] flex-col items-center justify-center gap-5 px-4 py-16 text-center">
      <p className="bg-gradient-to-b from-indigo-300 to-indigo-700 bg-clip-text text-8xl font-black text-transparent mobile:text-7xl">404</p>
      <h1 className="text-2xl font-bold">This page isn&apos;t showing</h1>
      <p className="max-w-md text-white/65">The link may be wrong, or the page was moved. Search for what you were looking for, or head back home.</p>
      {/* a plain form: works before any script loads */}
      <form action="/search" className="flex w-full max-w-md items-center gap-2 rounded-full bg-white/[0.06] py-1.5 pl-4 pr-1.5 ring-1 ring-white/10 focus-within:ring-indigo-400">
        <MdSearch size={20} className="shrink-0 text-white/50" />
        <input name="q" required placeholder="Search movies, TV, people..." className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-white/40" />
        <button className="rounded-full bg-indigo-700 px-4 py-1.5 text-sm font-semibold transition hover:bg-indigo-600">Search</button>
      </form>
      <Link href="/" className="flex items-center gap-2 rounded-full bg-white/10 px-5 py-2 text-sm font-semibold ring-1 ring-white/20 transition hover:bg-white/20">
        <MdHome size={18} />
        Back to home
      </Link>
    </div>
  )
}
