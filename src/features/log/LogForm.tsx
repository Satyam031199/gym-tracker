'use client'

import { useActionState, useEffect, useId, useRef, useState } from 'react'
import { logSet, type LogState } from '../../app/log/actions'
import { formatDay } from '../../lib/dates'
import { exerciseKey, type LastTime } from './history'
import { field, label, primary } from './ui'

/**
 * `exercises` are suggested as the name is typed, so the same lift is spelled the same way each time.
 * `lastTimes` (from lastTimes in history.ts) shows the set to beat once the name matches one already logged.
 */
export function LogForm({ exercises = [], lastTimes = {}, onSaved }: { exercises?: string[]; lastTimes?: Record<string, LastTime>; onSaved?: () => void }) {
  const [state, action, pending] = useActionState<LogState, FormData>(logSet, {})
  const [exercise, setExercise] = useState('')
  const last = lastTimes[exerciseKey(exercise)]
  const form = useRef<HTMLFormElement>(null)
  const listId = useId()
  // onSaved is left out of the dependencies on purpose: this runs once per result, not when the parent re-renders.
  useEffect(() => {
    if (!state.ok) return
    form.current?.reset()
    setExercise('')
    onSaved?.()
  }, [state])

  return (
    <form ref={form} action={action} className="grid gap-4 sm:grid-cols-[2fr_1fr_1fr]">
      <label className={label}>Exercise<input name="exercise" required maxLength={80} list={listId} autoComplete="off" value={exercise} onChange={(e) => setExercise(e.target.value)} className={field} /></label>
      <datalist id={listId}>{exercises.map((name) => <option key={name} value={name} />)}</datalist>
      <label className={label}>Weight (kg)<input name="weightKg" type="number" required min={0} max={1000} step={0.25} inputMode="decimal" className={field} /></label>
      <label className={label}>Reps<input name="reps" type="number" required min={1} max={1000} step={1} inputMode="numeric" className={field} /></label>
      <p aria-live="polite" className="-mt-2 text-sm text-steel empty:hidden sm:col-span-3">
        {last && <>Last time, {formatDay(last.date)}: <span className="font-medium text-ink">{last.weightKg} kg × {last.reps}</span></>}
      </p>
      <div className="flex items-center gap-4 sm:col-span-3">
        <button type="submit" disabled={pending} className={primary}>{pending ? 'Saving…' : 'Log set'}</button>
        <p aria-live="polite" className="text-sm font-medium text-plate">{pending ? '' : state.error}</p>
      </div>
    </form>
  )
}
