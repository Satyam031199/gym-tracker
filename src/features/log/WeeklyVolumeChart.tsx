'use client'

import { useId, useState } from 'react'
import { formatDate, formatDay } from '../../lib/dates'
import { linearScale, niceTicks } from '../../sections/analytics/scale'
import type { VolumeWeek } from './history'
import { useSize } from './useSize'

// Bars in ink, as on the landing page's volume chart; this week is lighter because it is not over yet.
// The average is a dashed reference line in steel, so a deload week reads as a bar well under it.
const HEIGHT = 240
const PLOT = { left: 52, right: 12, top: 24, bottom: 28 }
const TEXT = 12
const RADIUS = 4

const num = (v: number) => v.toLocaleString('en-GB')
/** Rounded at the top, square on the baseline. Too short to round is drawn as a plain rectangle. */
function barPath(cx: number, width: number, top: number, base: number) {
  const left = cx - width / 2
  const r = Math.min(RADIUS, base - top, width / 2)
  return `M${left},${base}V${top + r}q0,${-r} ${r},${-r}h${width - 2 * r}q${r},0 ${r},${r}V${base}Z`
}

/** `weeks` from weeklyVolume: oldest first, ending with this week, which may be partway through. */
export function WeeklyVolumeChart({ weeks }: { weeks: VolumeWeek[] }) {
  const id = useId()
  const [hover, setHover] = useState<number | null>(null)
  const [box, { width, height }] = useSize({ width: 480, height: HEIGHT })
  if (weeks.length === 0) return <p className="mt-3 text-steel">No sets yet. Log some to see your weekly volume.</p>

  const current = weeks[weeks.length - 1]
  // The average leaves out this week, which is not over, and counts rest weeks as zero.
  const done = weeks.slice(0, -1)
  const average = done.length ? Math.round(done.reduce((sum, w) => sum + w.volumeKg, 0) / done.length) : null
  const best = weeks.reduce((top, w) => (w.volumeKg > top.volumeKg ? w : top), weeks[0])

  const ticks = niceTicks(0, Math.max(best.volumeKg, average ?? 0, 1), 4)
  const y = linearScale([0, ticks[ticks.length - 1]], [height - PLOT.bottom, PLOT.top])
  const slot = (width - PLOT.left - PLOT.right) / weeks.length
  const bar = Math.max(4, Math.min(slot - 6, 24))
  const centre = (i: number) => PLOT.left + slot * (i + 0.5)
  const base = height - PLOT.bottom

  const stats = [
    { label: 'This week', value: `${num(current.volumeKg)} kg`, note: 'so far' },
    { label: 'Weekly average', value: average === null ? 'None yet' : `${num(average)} kg`, note: done.length ? `over ${done.length} ${done.length === 1 ? 'week' : 'weeks'} before this one` : 'after your first full week' },
    { label: 'Best week', value: `${num(best.volumeKg)} kg`, note: `week of ${formatDay(best.week)}` },
  ]
  const shown = hover === null ? null : weeks[hover]

  return (
    <div className="flex flex-col">
      <dl style={{ '--i': 0 } as React.CSSProperties} className="fade-in grid grid-cols-3 gap-4">
        {stats.map((s) => (
          <div key={s.label}>
            <dt className="text-xs text-steel">{s.label}</dt>
            <dd className="num text-lg font-semibold whitespace-nowrap font-stretch-112% sm:text-2xl">{s.value}</dd>
            <dd className="text-xs text-steel">{s.note}</dd>
          </div>
        ))}
      </dl>

      <div ref={box} className="relative mt-6 h-[240px]">
        <svg data-chart="weekly-volume" className="num absolute inset-0 block w-full touch-pan-y text-ink" width={width} height={height} viewBox={`0 0 ${width} ${height}`}
          role="img" aria-labelledby={`${id}-summary`} onPointerLeave={() => setHover(null)}>
          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={PLOT.left} x2={width - PLOT.right} y1={y(tick)} y2={y(tick)} stroke="currentColor" strokeOpacity={0.12} />
              <text x={PLOT.left - 8} y={y(tick) + 4} textAnchor="end" fontSize={TEXT} fill="var(--color-steel)">{num(tick)}</text>
            </g>
          ))}
          {weeks.map((w, i) => w.volumeKg > 0 && (
            <path key={w.week} className="grow-in" style={{ '--d': i / weeks.length } as React.CSSProperties}
              d={barPath(centre(i), bar, y(w.volumeKg), base)} fill="currentColor"
              fillOpacity={i === weeks.length - 1 ? 0.4 : hover === null || hover === i ? 1 : 0.55} />
          ))}
          {average !== null && average > 0 && <>
            <line x1={PLOT.left} x2={width - PLOT.right} y1={y(average)} y2={y(average)} stroke="var(--color-steel)" strokeWidth={1.5} strokeDasharray="6 4" />
            <text x={width - PLOT.right} y={y(average) - 6} textAnchor="end" fontSize={TEXT} fontWeight={600} fill="var(--color-steel)"
              stroke="var(--color-chalk)" strokeWidth={3} paintOrder="stroke">Avg {num(average)} kg</text>
          </>}
          <text x={centre(0) - bar / 2} y={height - 8} fontSize={TEXT} fill="var(--color-steel)">{formatDay(weeks[0].week)}</text>
          {weeks.length > 1 && <text x={centre(weeks.length - 1) + bar / 2} y={height - 8} textAnchor="end" fontSize={TEXT} fill="var(--color-steel)">This week</text>}
          {/* Each week's whole column is its hover target, so short and empty weeks can be hovered too. */}
          {weeks.map((w, i) => (
            <rect key={w.week} x={PLOT.left + slot * i} y={PLOT.top} width={slot} height={base - PLOT.top} fill="transparent" onPointerEnter={() => setHover(i)} />
          ))}
        </svg>
        {shown && hover !== null && (
          <div aria-hidden className="pointer-events-none absolute rounded-lg bg-ink px-3 py-2 text-xs whitespace-nowrap text-chalk shadow-lg transition-[left,top] duration-100 ease-out"
            style={{ left: centre(hover), top: Math.max(0, y(shown.volumeKg) - 8), transform: `translate(${centre(hover) > width / 2 ? 'calc(-100% - 12px)' : '12px'}, -50%)` }}>
            <span className="block text-chalk/75">Week of {formatDay(shown.week)}{hover === weeks.length - 1 ? ' (so far)' : ''}</span>
            <span className="num font-semibold">{num(shown.volumeKg)} kg</span>
            <span className="num text-chalk/75"> · {shown.sets} {shown.sets === 1 ? 'set' : 'sets'}</span>
          </div>
        )}
        <p id={`${id}-summary`} className="sr-only">
          Weekly volume over {weeks.length} {weeks.length === 1 ? 'week' : 'weeks'}: {num(current.volumeKg)} kg this week so far
          {average !== null ? `, against an average of ${num(average)} kg` : ''}. Best week {num(best.volumeKg)} kg, week of {formatDate(best.week)}.
        </p>
      </div>

      <div className="sr-only">
        <table>
          <caption>Volume each week, weight times reps</caption>
          <thead><tr><th scope="col">Week of</th><th scope="col">Volume (kg)</th><th scope="col">Sets</th></tr></thead>
          <tbody>{weeks.map((w) => <tr key={w.week}><th scope="row">{formatDate(w.week)}</th><td>{num(w.volumeKg)}</td><td>{w.sets}</td></tr>)}</tbody>
        </table>
      </div>
    </div>
  )
}
