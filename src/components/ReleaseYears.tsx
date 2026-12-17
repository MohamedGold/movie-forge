'use client'

// When a title came out: any time, the last 2 years, or a span of years (one year = same From and To)
export type ReleaseWindow = { recent?: boolean; yearFrom?: number; yearTo?: number }

const THIS_YEAR = new Date().getFullYear()
const YEARS = Array.from({ length: THIS_YEAR + 1 - 1950 + 1 }, (_, i) => THIS_YEAR + 1 - i) // next year down to 1950

const chip = (on: boolean) =>
  `rounded-full px-3.5 py-1.5 text-sm font-medium ring-1 transition ${
    on
      ? 'bg-indigo-700 text-white ring-indigo-400/50 shadow-lg shadow-indigo-950/50'
      : 'bg-white/[0.05] text-white/75 ring-white/10 hover:bg-white/[0.1] hover:text-white'
  }`
const SELECT =
  'h-9 rounded-full bg-white/[0.06] px-3 text-sm text-white ring-1 ring-white/15 outline-none transition hover:bg-white/[0.1] focus:ring-indigo-400/60 [&>option]:bg-[#1a1830]'

export default function ReleaseYears({
  value,
  onChange,
  center = true,
}: {
  value: ReleaseWindow
  onChange: (w: ReleaseWindow) => void
  center?: boolean
}) {
  const custom = !value.recent && (!!value.yearFrom || !!value.yearTo)
  const [from, to] = [value.yearFrom, value.yearTo]
  const set = (f?: number, t?: number) =>
    // keep From ≤ To whichever one moved
    onChange({ recent: false, yearFrom: f && t && f > t ? t : f, yearTo: f && t && t < f ? f : t })

  const year = (label: string, v: number | undefined, pick: (y?: number) => void) => (
    <label className="flex items-center gap-2 text-sm text-white/60">
      {label}
      <select className={SELECT} value={v ?? ''} onChange={(e) => pick(e.target.value ? Number(e.target.value) : undefined)}>
        <option value="">Any</option>
        {YEARS.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </select>
    </label>
  )

  return (
    <div className={`flex flex-col gap-3 ${center ? 'items-center' : ''}`}>
      <div className={`flex flex-wrap gap-2 ${center ? 'justify-center' : ''}`}>
        <button className={chip(!value.recent && !custom)} onClick={() => onChange({})}>
          Any time
        </button>
        <button className={chip(!!value.recent)} onClick={() => onChange({ recent: true })}>
          Last 2 years
        </button>
        <button className={chip(custom)} onClick={() => !custom && onChange({ yearFrom: THIS_YEAR - 5, yearTo: THIS_YEAR })}>
          Pick years
        </button>
      </div>
      {custom && (
        <div className={`flex flex-wrap items-center gap-3 ${center ? 'justify-center' : ''}`}>
          {year('From', from, (y) => set(y, to))}
          {year('To', to, (y) => set(from, y))}
        </div>
      )}
    </div>
  )
}
