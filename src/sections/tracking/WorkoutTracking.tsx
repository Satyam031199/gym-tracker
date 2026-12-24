'use client'

import { useReducer, useRef, useState, type FormEvent, type MouseEvent } from 'react'
import { Section } from '../../components/Section'
import { field, label, primary, quiet } from '../../features/log/ui'
import { initialLog, logReducer, parseDemoSet } from './log'

export function WorkoutTracking() {
  const [sets, dispatch] = useReducer(logReducer, undefined, initialLog)
  const [error, setError] = useState('')
  const weight = useRef<HTMLInputElement>(null)

  /** The pressed button is about to disappear, so move focus on first: next row, else previous, else the weight field. */
  function removeSet(event: MouseEvent<HTMLButtonElement>, id: number) {
    const row = event.currentTarget.closest('li')!
    const neighbour = row.nextElementSibling ?? row.previousElementSibling
    ;(neighbour?.querySelector<HTMLElement>('button[aria-pressed]') ?? weight.current)?.focus()
    dispatch({ type: 'remove', id })
  }

  function addSet(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const set = parseDemoSet(String(data.get('kg')), String(data.get('reps')))
    if ('error' in set) return setError(set.error)
    setError('')
    dispatch({ type: 'add', set })
    form.reset()
  }

  return (
    <Section id="tracking" title="Log a set in seconds" intro="Enter the weight and reps, tick the set off and get back to the bar." sample>
      <div className="max-w-xl rounded-2xl bg-chalk p-5 sm:p-8">
        <h3 className="text-lg font-semibold [font-stretch:112%]">Deadlift</h3>
        <p className="mt-1 text-sm text-steel">Try it. Nothing is saved.</p>

        {sets.length === 0 && <p className="mt-4 text-[15px] text-steel">No sets yet.</p>}
        <ol className="mt-4 divide-y divide-ink/10">
          {sets.map((set, i) => (
            <li key={set.id} className="flex items-center gap-3 py-3">
              <span className="num w-12 text-sm text-steel">Set {i + 1}</span>
              <span className="num flex-1 text-[15px] font-semibold">{set.kg} kg × {set.reps} {set.reps === 1 ? 'rep' : 'reps'}</span>
              <button type="button" aria-pressed={set.done} aria-label={`Mark set ${i + 1} done`} onClick={() => dispatch({ type: 'toggle', id: set.id })}
                className="grid size-10 cursor-pointer place-items-center rounded-full border border-ink/30 transition-colors hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-chalk">
                <span aria-hidden>✓</span>
              </button>
              <button type="button" aria-label={`Remove set ${i + 1}`} onClick={(e) => removeSet(e, set.id)} className={`${quiet} cursor-pointer`}>Remove</button>
            </li>
          ))}
        </ol>

        <form onSubmit={addSet} noValidate className="mt-4 grid grid-cols-2 gap-3 border-t border-ink/10 pt-5 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <label className={label}>Weight (kg)<input ref={weight} name="kg" inputMode="decimal" autoComplete="off" className={field} /></label>
          <label className={label}>Reps<input name="reps" inputMode="numeric" autoComplete="off" className={field} /></label>
          <button type="submit" className={`${primary} col-span-2 cursor-pointer sm:col-span-1`}>Add set</button>
        </form>
        <p role="alert" className="mt-3 border-l-4 border-plate pl-3 text-sm font-medium text-ink empty:mt-0 empty:border-0 empty:p-0">{error}</p>
      </div>
    </Section>
  )
}
