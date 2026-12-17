'use client'
import { signIn, signOut, useSession } from 'next-auth/react'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { FcGoogle } from 'react-icons/fc'
import { MdFavorite, MdKeyboardArrowDown, MdLogout } from 'react-icons/md'

export default function AccountMenu() {
  const { data: session, status } = useSession()
  const [open, setOpen] = useState(false)
  const [imageFailed, setImageFailed] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', close)
    }
  }, [open])

  if (status !== 'authenticated') {
    return (
      <button
        onClick={() => signIn('google')}
        disabled={status === 'loading'}
        aria-label="Sign in with Google"
        className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-black transition hover:bg-white/85 disabled:opacity-50 mobile:px-2"
      >
        <FcGoogle size={18} />
        <span className="mobile:hidden">Sign in</span>
      </button>
    )
  }

  const { name, email, image } = session.user ?? {}
  // Google's display name, first word only so a long name never pushes the header around
  const firstName = name?.trim().split(/\s+/)[0] || email?.split('@')[0] || 'Account'
  const initial = firstName[0]?.toUpperCase()

  const avatar = (size: string) =>
    image && !imageFailed ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={image}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setImageFailed(true)}
        className={`${size} shrink-0 rounded-full object-cover ring-1 ring-white/30`}
      />
    ) : (
      <span className={`${size} grid shrink-0 place-items-center rounded-full bg-white/15 font-semibold ring-1 ring-white/30`}>
        {initial}
      </span>
    )

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account menu for ${name ?? email}`}
        className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 transition hover:bg-white/10 mobile:pr-1"
      >
        {avatar('size-8')}
        <span className="max-w-[110px] truncate text-sm font-medium mobile:hidden">{firstName}</span>
        <MdKeyboardArrowDown
          size={18}
          className={`opacity-70 transition-transform mobile:hidden ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-xl bg-header/95 shadow-2xl shadow-black/60 ring-1 ring-white/15 backdrop-blur-md animate-[menuIn_.15s_ease-out]"
        >
          <div className="flex items-center gap-3 border-b border-white/10 p-3">
            {avatar('size-10')}
            <div className="min-w-0">
              <p className="truncate font-semibold">{name}</p>
              <p className="truncate text-xs opacity-60">{email}</p>
            </div>
          </div>
          <Link
            href="/my-list"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-white/10"
          >
            <MdFavorite className="text-rose-400" size={18} />
            My List
          </Link>
          <button
            role="menuitem"
            onClick={() => signOut()}
            className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-white/10"
          >
            <MdLogout size={18} className="opacity-70" />
            Sign out
          </button>
        </div>
      )}
    </div>
  )
}
