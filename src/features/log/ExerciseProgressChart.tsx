'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { formatDate, formatDay, toTime } from '../../lib/dates'
import { linearScale, niceTicks } from '../../sections/analytics/scale'
import type { ExerciseProgress } from './history'
import { field, label } from './ui'

// Data in ink, the best set in plate, grid in faint ink, as on the landing page charts.
const HEIGHT = 260
const PLOT = { left: 48, right: 16, top: 28, bottom: 32 }
const TEXT = 12
const MAX_DOTS = 40

const num = (v: number) => v.toLocaleString('en-GB')

/** Tracks an element's width so the chart can draw at its real size, keeping text a fixed size. */
function useWidth(fallback: number) {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(fallback)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(240, Math.round(entry.contentRect.width))))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return [ref, width] as const
}

export function ExerciseProgressChart({ exercises }: { exercises: ExerciseProgress[] }) {
  const id = useId()
  const [selected, setSelected] = useState(exercises[0]?.name ?? '')
  const [hover, setHover] = useState<number | null>(null)
  const [box, width] = useWidth(640)
  const exercise = exercises.find((e) => e.name === selected) ?? exercises[0]
  if (!exercise) return null

  const points = exercise.points
  const values = points.map((p) => p.topKg)
  const first = points[0]
  const latest = points[points.length - 1]
  const bestIndex = values.lastIndexOf(Math.max(...values))
  const best = points[bestIndex]
  const change = latest.topKg - first.topKg

  const ticks = niceTicks(Math.min(...values), Math.max(...values), 4)
  const x = linearScale([toTime(first.date), toTime(latest.date)], [PLOT.left + 8, width - PLOT.right - 8])
  const y = linearScale([ticks[0], ticks[ticks.length - 1]], [HEIGHT - PLOT.bottom, PLOT.top])
  const at = (i: number) => ({ cx: x(toTime(points[i].date)), cy: y(points[i].topKg) })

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
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <label className={`${label} w-full sm:w-64`}>Exercise
          <select value={exercise.name} onChange={(e) => { setSelected(e.target.value); setHover(null) }} className={field}>
            {exercises.map((e) => <option key={e.name} value={e.name}>{e.name}</option>)}
          </select>
        </label>
        <dl className="grid w-full grid-cols-3 gap-4 sm:w-auto sm:gap-8">
          {stats.map((s) => (
            <div key={s.label}>
              <dt className="text-xs text-steel">{s.label}</dt>
              <dd className="num text-lg font-semibold whitespace-nowrap font-stretch-112% sm:text-2xl">{s.value}</dd>
              <dd className="text-xs text-steel">{s.note}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div ref={box} className="relative mt-6">
        <svg data-chart="exercise" className="num block w-full touch-pan-y text-ink" width={width} height={HEIGHT} viewBox={`0 0 ${width} ${HEIGHT}`}
          role="img" aria-labelledby={`${id}-summary`} onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={PLOT.left} x2={width - PLOT.right} y1={y(tick)} y2={y(tick)} stroke="currentColor" strokeOpacity={0.12} />
              <text x={PLOT.left - 8} y={y(tick) + 4} textAnchor="end" fontSize={TEXT} fill="var(--color-steel)">{num(tick)}</text>
            </g>
          ))}
          <polyline points={points.map((_, i) => `${at(i).cx},${at(i).cy}`).join(' ')} fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          {points.length <= MAX_DOTS && points.map((p, i) => <circle key={p.date} {...at(i)} r={4} fill="currentColor" stroke="var(--color-chalk)" strokeWidth={2} />)}
          <circle {...at(bestIndex)} r={6} fill="var(--color-plate)" stroke="var(--color-chalk)" strokeWidth={2} />
          <text x={at(bestIndex).cx} y={at(bestIndex).cy - 12} textAnchor={at(bestIndex).cx > width - 70 ? 'end' : at(bestIndex).cx < PLOT.left + 70 ? 'start' : 'middle'}
            fontSize={13} fontWeight={700} fill="currentColor">Best {num(best.topKg)} kg</text>
          <text x={PLOT.left + 8} y={HEIGHT - 10} fontSize={TEXT} fill="var(--color-steel)">{formatDate(first.date)}</text>
          {points.length > 1 && <text x={width - PLOT.right - 8} y={HEIGHT - 10} textAnchor="end" fontSize={TEXT} fill="var(--color-steel)">{formatDate(latest.date)}</text>}
          {shown && <>
            <line x1={shown.cx} x2={shown.cx} y1={PLOT.top} y2={HEIGHT - PLOT.bottom} stroke="currentColor" strokeOpacity={0.3} />
            <circle cx={shown.cx} cy={shown.cy} r={6} fill="currentColor" stroke="var(--color-chalk)" strokeWidth={2} />
          </>}
        </svg>
        {shown && (
          <div aria-hidden className="pointer-events-none absolute top-0 rounded-lg bg-ink px-3 py-2 text-xs whitespace-nowrap text-chalk shadow-lg"
            style={{ left: shown.cx, transform: `translateX(${shown.cx > width / 2 ? 'calc(-100% - 12px)' : '12px'})` }}>
            <span className="block text-chalk/75">{formatDay(shown.point.date)}</span>
            <span className="num font-semibold">{num(shown.point.topKg)} kg × {shown.point.reps}</span>
          </div>
        )}
        <p id={`${id}-summary`} className="sr-only">
          {exercise.name}: heaviest weekly set {change >= 0 ? 'rose' : 'fell'} from {num(first.topKg)} kg on {formatDate(first.date)} to {num(latest.topKg)} kg on {formatDate(latest.date)}. Best {num(best.topKg)} kg.
        </p>
      </div>

      {/* Every week's top set for screen readers, who get only the summary from the chart.
          sr-only goes on a wrapper: a table ignores a height smaller than its rows, so on the table itself it would stretch the page. */}
      <div className="sr-only">
        <table>
          <caption>{exercise.name}: heaviest set each week</caption>
          <thead><tr><th scope="col">Date</th><th scope="col">Weight (kg)</th><th scope="col">Reps</th></tr></thead>
          <tbody>{points.map((p) => <tr key={p.date}><th scope="row">{formatDate(p.date)}</th><td>{num(p.topKg)}</td><td>{p.reps}</td></tr>)}</tbody>
        </table>
      </div>
    </div>
  )
}
