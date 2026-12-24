'use client'

import { useActionState, useEffect, useRef } from 'react'
import { logSet, type LogState } from '../../app/log/actions'
import { field, label, primary } from './ui'

export function LogForm() {
  const [state, action, pending] = useActionState<LogState, FormData>(logSet, {})
  const form = useRef<HTMLFormElement>(null)
  useEffect(() => { if (state.ok) form.current?.reset() }, [state])

  return (
    <form ref={form} action={action} className="grid gap-4 sm:grid-cols-[2fr_1fr_1fr]">
      <label className={label}>Exercise<input name="exercise" required maxLength={80} className={field} /></label>
      <label className={label}>Weight (kg)<input name="weightKg" type="number" required min={0} max={1000} step={0.25} inputMode="decimal" className={field} /></label>
      <label className={label}>Reps<input name="reps" type="number" required min={1} max={1000} step={1} inputMode="numeric" className={field} /></label>
      <label className={`${label} sm:col-span-3`}>Photo (optional, JPEG, PNG or WebP, up to 4 MB)
        <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" className={`${field} file:mr-3 file:rounded-full file:border-0 file:bg-ink/10 file:px-3 file:py-1`} />
      </label>
      <div className="flex items-center gap-4 sm:col-span-3">
        <button type="submit" disabled={pending} className={primary}>{pending ? 'Saving…' : 'Log set'}</button>
        <p aria-live="polite" className={`text-sm font-medium ${state.error ? 'text-plate' : 'text-steel'}`}>{state.error ?? (state.ok && !pending ? 'Set logged.' : '')}</p>
      </div>
    </form>
  )
}
