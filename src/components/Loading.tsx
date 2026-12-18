import { MdPlayArrow } from 'react-icons/md'

// A glowing ring around a play button, with the logo under it; small: just a ring (search box)
export default function Loading({ small = false }: { small?: boolean }) {
  if (small) {
    return (
      <span
        role="status"
        aria-label="Loading"
        className="block size-6 animate-spin rounded-full [background:conic-gradient(from_0deg,transparent_10%,#6366f1,#a78bfa)] [mask:radial-gradient(farthest-side,transparent_calc(100%-3px),#000_calc(100%-2px))]"
      />
    )
  }
  return (
    <div role="status" aria-label="Loading" className="flex flex-col items-center gap-5">
      <div className="relative grid size-20 place-items-center">
        <span className="absolute inset-0 rounded-full bg-indigo-600/25 blur-xl" />
        <span className="absolute inset-0 animate-spin rounded-full [animation-duration:1.1s] [background:conic-gradient(from_0deg,transparent_15%,#4f46e5,#a78bfa)] [mask:radial-gradient(farthest-side,transparent_calc(100%-4px),#000_calc(100%-3px))]" />
        <span className="grid size-12 animate-pulse place-items-center rounded-full bg-indigo-950/80 ring-1 ring-indigo-400/30">
          <MdPlayArrow size={28} className="translate-x-px text-indigo-200" />
        </span>
      </div>
      <p className="text-lg font-bold tracking-wide">
        Movie<span className="text-indigo-500">Forge</span>
      </p>
    </div>
  )
}
