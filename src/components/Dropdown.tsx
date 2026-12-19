'use client'
import { useEffect, useRef, useState } from 'react'
import { MdCheck, MdKeyboardArrowDown } from 'react-icons/md'

// A select in the site's own look (the native list is the browser's, square and grey)
export default function Dropdown<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T
  options: readonly (readonly [T, string])[]
  onChange: (v: T) => void
  label: string
}) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  // a tap anywhere else or Esc closes it
  useEffect(() => {
    if (!open) return
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false)
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('keydown', esc)
    }
  }, [open])

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen(!open)}
        className={`flex items-center gap-1.5 rounded-full bg-white/[0.06] py-1 pl-3.5 pr-2.5 text-sm font-medium text-white ring-1 transition hover:bg-white/[0.12] ${
          open ? 'ring-indigo-400/60' : 'ring-white/10'
        }`}
      >
        {options.find(([k]) => k === value)?.[1]}
        <MdKeyboardArrowDown size={18} className={`opacity-60 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <ul
          role="listbox"
          aria-label={label}
          className="absolute right-0 top-full z-20 mt-2 min-w-[11rem] animate-[menuIn_.15s_ease-out] rounded-xl bg-header/95 p-1.5 shadow-2xl shadow-black/50 ring-1 ring-white/10 backdrop-blur-md"
        >
          {options.map(([k, text]) => (
            <li key={k}>
              <button
                type="button"
                role="option"
                aria-selected={k === value}
                onClick={() => {
                  onChange(k)
                  setOpen(false)
                }}
                className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm transition ${
                  k === value ? 'bg-indigo-600/20 text-white' : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`}
              >
                {text}
                {k === value && <MdCheck size={16} className="text-indigo-300" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
