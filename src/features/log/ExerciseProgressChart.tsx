'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { formatDate, formatDay, shiftMonths, toTime } from '../../lib/dates'
import { linearScale, niceTicks } from '../../sections/analytics/scale'
import { pointsBetween, type ExerciseProgress, type ProgressPoint } from './history'
import { field, label } from './ui'
import { useSize } from './useSize'

// Data in ink, the best set in plate, grid in faint ink, as on the landing page charts.
// DEFAULT_HEIGHT is the chart's height when stacked. Beside the activity calendar (2xl) it fills whatever the card has left.
const DEFAULT_HEIGHT = 260
const PLOT = { left: 48, right: 16, top: 28, bottom: 32 }
const TEXT = 12
const MAX_DOTS = 40

const num = (v: number) => v.toLocaleString('en-GB')

const PRESETS = [
  { id: '1m', label: '1M', name: 'Last month', months: 1 },
  { id: '3m', label: '3M', name: 'Last 3 months', months: 3 },
  { id: '6m', label: '6M', name: 'Last 6 months', months: 6 },
  { id: '1y', label: '1Y', name: 'Last year', months: 12 },
  { id: 'all', label: 'All', name: 'All time', months: null },
  { id: 'custom', label: 'Custom', name: 'Custom range', months: null },
] as const
type Preset = (typeof PRESETS)[number]['id']

/** The preset buttons, with a pill that glides to the picked one. */
function RangeTabs({ preset, onPick }: { preset: Preset; onPick: (preset: Preset) => void }) {
  const track = useRef<HTMLDivElement>(null)
  const [pill, setPill] = useState<{ left: number; width: number }>()
  useEffect(() => {
    const el = track.current
    if (!el) return
    // Measured again whenever the track changes size, such as on rotating a phone or when the font loads.
    const observer = new ResizeObserver(() => {
      const active = el.querySelector<HTMLElement>('[aria-pressed=true]')
      if (active) setPill({ left: active.offsetLeft, width: active.offsetWidth })
    })
    observer.observe(el)
    for (const button of el.querySelectorAll('button')) observer.observe(button)
    return () => observer.disconnect()
  }, [preset])

  return (
    <div ref={track} className="relative mt-1.5 flex gap-1 rounded-full bg-ink/[0.07] p-1">
      {pill && <span aria-hidden className="absolute inset-y-1 left-0 rounded-full bg-chalk shadow-sm motion-safe:transition-[translate,width] motion-safe:duration-300 motion-safe:ease-[cubic-bezier(0.2,0.7,0.2,1)]" style={{ translate: `${pill.left}px 0`, width: pill.width }} />}
      {PRESETS.map((p) => (
        <button key={p.id} type="button" aria-pressed={preset === p.id} aria-label={p.name.startsWith(p.label) ? p.name : `${p.label}, ${p.name.toLowerCase()}`}
          onClick={() => onPick(p.id)}
          // Until the pill has been measured (and before scripts load), the picked button draws its own background.
          className={`relative flex-1 rounded-full px-1 py-1.5 text-[13px] font-medium text-steel transition-colors duration-200 hover:text-ink aria-pressed:text-ink sm:flex-none sm:px-3 sm:text-sm ${pill ? '' : 'aria-pressed:bg-chalk aria-pressed:shadow-sm'}`}>
          {p.label}
        </button>
      ))}
    </div>
  )
}

/** The exercise picker and date range, then the chart for that slice. `today` anchors the preset ranges. */
export function ExerciseProgressChart({ exercises, today }: { exercises: ExerciseProgress[]; today: string }) {
  const [selected, setSelected] = useState(exercises[0]?.name ?? '')
  const [preset, setPreset] = useState<Preset>('1y')
  const [custom, setCustom] = useState({ from: shiftMonths(today, -12), to: today })
  const exercise = exercises.find((e) => e.name === selected) ?? exercises[0]
  if (!exercise) return null

  const earliest = exercise.points[0].date
  const months = PRESETS.find((p) => p.id === preset)?.months
  const [from, to] = preset === 'custom' ? [custom.from, custom.to] : [months ? shiftMonths(today, -months) : undefined, undefined]
  const points = pointsBetween(exercise.points, from, to)
  const rangeName = preset === 'custom' ? `${formatDate(custom.from)} to ${formatDate(custom.to)}` : PRESETS.find((p) => p.id === preset)!.name.toLowerCase()

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
        <label className={`${label} w-full sm:w-64`}>Exercise
          <span className="relative block">
            <select value={exercise.name} onChange={(e) => setSelected(e.target.value)} className={`${field} select pr-10`}>
              {exercises.map((e) => <option key={e.name} value={e.name}>{e.name}</option>)}
            </select>
            {/* The arrow itself ends 12px from the right edge (3px of that is inside the icon), matching the padding on the left. */}
            <svg aria-hidden viewBox="0 0 16 16" className="pointer-events-none absolute top-1/2 right-2.25 size-4 -translate-y-1/2 text-ink" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M3 6l5 5 5-5" /></svg>
          </span>
        </label>
        <fieldset className="w-full sm:w-auto">
          <legend className={label}>Date range</legend>
          <RangeTabs preset={preset} onPick={setPreset} />
        </fieldset>
        {preset === 'custom' && (
          <div className="flex flex-wrap gap-3">
            <label className={label}>From
              <input type="date" value={custom.from} min={earliest} max={custom.to} required
                onChange={(e) => e.target.value && setCustom({ ...custom, from: e.target.value })} className={`${field} num`} />
            </label>
            <label className={label}>To
              <input type="date" value={custom.to} min={custom.from} max={today} required
                onChange={(e) => e.target.value && setCustom({ ...custom, to: e.target.value })} className={`${field} num`} />
            </label>
          </div>
        )}
      </div>

      {points.length === 0
        ? <p className="mt-8 rounded-xl bg-chalk px-4 py-10 text-center text-steel">No {exercise.name} logged in {preset === 'custom' ? `the range ${rangeName}` : `the ${rangeName}`}. Try a longer range.</p>
        : <Chart key={`${exercise.name} ${from} ${to}`} name={exercise.name} points={points} />}
    </div>
  )
}

function Chart({ name, points }: { name: string; points: ProgressPoint[] }) {
  const id = useId()
  const [hover, setHover] = useState<number | null>(null)
  const [box, { width, height }] = useSize({ width: 640, height: DEFAULT_HEIGHT })
  const values = points.map((p) => p.topKg)
  const first = points[0]
  const latest = points[points.length - 1]
  const bestIndex = values.lastIndexOf(Math.max(...values))
  const best = points[bestIndex]
  const change = latest.topKg - first.topKg

  const ticks = niceTicks(Math.min(...values), Math.max(...values), 4)
  const x = linearScale([toTime(first.date), toTime(latest.date)], [PLOT.left + 8, width - PLOT.right - 8])
  const y = linearScale([ticks[0], ticks[ticks.length - 1]], [height - PLOT.bottom, PLOT.top])
  const at = (i: number) => ({ cx: x(toTime(points[i].date)), cy: y(points[i].topKg) })
  const along = (i: number) => (points.length > 1 ? (at(i).cx - at(0).cx) / (at(points.length - 1).cx - at(0).cx) : 1)

  function onMove(e: React.PointerEvent<SVGSVGElement>) {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left
    let nearest = 0
    points.forEach((_, i) => { if (Math.abs(at(i).cx - px) < Math.abs(at(nearest).cx - px)) nearest = i })
    setHover(nearest)
  }

  const stats = [
    { label: 'Best', value: `${num(best.topKg)} kg`, note: formatDate(best.date) },
    { label: 'Latest', value: `${num(latest.topKg)} kg`, note: formatDate(latest.date) },
    { label: 'Change', value: `${change > 0 ? '+' : ''}${num(change)} kg`, note: `since ${formatDate(first.date)}` },
  ]
  const shown = hover === null ? null : { point: points[hover], ...at(hover) }

  return (
    <div className="flex flex-1 flex-col">
      <dl style={{ '--i': 0 } as React.CSSProperties} className="fade-in mt-8 grid grid-cols-3 gap-4 sm:max-w-xl sm:gap-8">
        {stats.map((s) => (
          <div key={s.label}>
            <dt className="text-xs text-steel">{s.label}</dt>
            <dd className="num text-lg font-semibold whitespace-nowrap font-stretch-112% sm:text-2xl">{s.value}</dd>
            <dd className="text-xs text-steel">{s.note}</dd>
          </div>
        ))}
      </dl>

      {/* The SVG is absolute so it never sets the box's height: the box takes it from the layout and the SVG follows. */}
      <div ref={box} className="relative mt-6 h-[260px] 2xl:h-auto 2xl:min-h-36 2xl:flex-1">
        <svg data-chart="exercise" className="num absolute inset-0 block w-full touch-pan-y text-ink" width={width} height={height} viewBox={`0 0 ${width} ${height}`}
          role="img" aria-labelledby={`${id}-summary`} onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={PLOT.left} x2={width - PLOT.right} y1={y(tick)} y2={y(tick)} stroke="currentColor" strokeOpacity={0.12} />
              <text x={PLOT.left - 8} y={y(tick) + 4} textAnchor="end" fontSize={TEXT} fill="var(--color-steel)">{num(tick)}</text>
            </g>
          ))}
          {/* pathLength={1} lets the CSS draw the line in with a dash of length 1, whatever its real length.
              Each dot appears as the line reaches it: --d is its share of the way across. */}
          <polyline className="draw" pathLength={1} points={points.map((_, i) => `${at(i).cx},${at(i).cy}`).join(' ')} fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          {points.length <= MAX_DOTS && points.map((p, i) => <circle key={p.date} {...at(i)} className="dot-in" style={{ '--d': along(i) } as React.CSSProperties} r={4} fill="currentColor" stroke="var(--color-chalk)" strokeWidth={2} />)}
          <circle {...at(bestIndex)} className="pop-in" style={{ '--d': along(bestIndex) } as React.CSSProperties} r={6} fill="var(--color-plate)" stroke="var(--color-chalk)" strokeWidth={2} />
          <text x={at(bestIndex).cx} y={at(bestIndex).cy - 12} textAnchor={at(bestIndex).cx > width - 70 ? 'end' : at(bestIndex).cx < PLOT.left + 70 ? 'start' : 'middle'}
            className="pop-in" style={{ '--d': along(bestIndex) } as React.CSSProperties} fontSize={13} fontWeight={700} fill="currentColor">Best {num(best.topKg)} kg</text>
          <text x={PLOT.left + 8} y={height - 10} fontSize={TEXT} fill="var(--color-steel)">{formatDate(first.date)}</text>
          {points.length > 1 && <text x={width - PLOT.right - 8} y={height - 10} textAnchor="end" fontSize={TEXT} fill="var(--color-steel)">{formatDate(latest.date)}</text>}
          {shown && <>
            <line x1={shown.cx} x2={shown.cx} y1={PLOT.top} y2={height - PLOT.bottom} stroke="currentColor" strokeOpacity={0.3} />
            <circle cx={shown.cx} cy={shown.cy} r={6} fill="currentColor" stroke="var(--color-chalk)" strokeWidth={2} />
          </>}
        </svg>
        {shown && (
          <div aria-hidden className="pointer-events-none absolute top-0 rounded-lg transition-[left] duration-100 ease-out bg-ink px-3 py-2 text-xs whitespace-nowrap text-chalk shadow-lg"
            style={{ left: shown.cx, transform: `translateX(${shown.cx > width / 2 ? 'calc(-100% - 12px)' : '12px'})` }}>
            <span className="block text-chalk/75">{formatDay(shown.point.date)}</span>
            <span className="num font-semibold">{num(shown.point.topKg)} kg × {shown.point.reps}</span>
          </div>
        )}
        <p id={`${id}-summary`} className="sr-only">
          {name}: heaviest weekly set {change >= 0 ? 'rose' : 'fell'} from {num(first.topKg)} kg on {formatDate(first.date)} to {num(latest.topKg)} kg on {formatDate(latest.date)}. Best {num(best.topKg)} kg.
        </p>
      </div>

      {/* Every week's top set for screen readers, who get only the summary from the chart.
          sr-only goes on a wrapper: a table ignores a height smaller than its rows, so on the table itself it would stretch the page. */}
      <div className="sr-only">
        <table>
          <caption>{name}: heaviest set each week</caption>
          <thead><tr><th scope="col">Date</th><th scope="col">Weight (kg)</th><th scope="col">Reps</th></tr></thead>
          <tbody>{points.map((p) => <tr key={p.date}><th scope="row">{formatDate(p.date)}</th><td>{num(p.topKg)}</td><td>{p.reps}</td></tr>)}</tbody>
        </table>
      </div>
    </div>
  )
}
