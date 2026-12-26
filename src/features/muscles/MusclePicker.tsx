'use client'

import { useState } from 'react'
import { MUSCLE_LABELS, MUSCLES, type Muscle } from './catalogue'

const chip = 'cursor-pointer rounded-full border border-ink/20 px-3 py-1.5 text-[13px] font-medium text-steel transition-colors select-none hover:border-ink has-checked:border-ink has-checked:bg-ink has-checked:text-chalk has-disabled:cursor-not-allowed has-disabled:opacity-40 has-disabled:hover:border-ink/20 has-focus-visible:outline-2 has-focus-visible:outline-offset-2'

/**
 * Two rows of checkbox chips, posted as repeated `primary` and `secondary` fields (read by parseTag).
 * A muscle picked as main can't also be picked as supporting.
 */
export function MusclePicker() {
  const [primary, setPrimary] = useState<Muscle[]>([])
  const toggle = (m: Muscle, on: boolean) => setPrimary((p) => (on ? [...p, m] : p.filter((x) => x !== m)))

  const row = (name: 'primary' | 'secondary', legend: string, hint: string) => (
    <fieldset>
      <legend className="text-sm font-medium text-ink">{legend} <span className="font-normal text-steel">{hint}</span></legend>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {MUSCLES.map((m) => (
          <label key={m} className={chip}>
            <input type="checkbox" name={name} value={m} className="sr-only"
              disabled={name === 'secondary' && primary.includes(m)}
              onChange={name === 'primary' ? (e) => toggle(m, e.target.checked) : undefined} />
            {MUSCLE_LABELS[m]}
          </label>
        ))}
      </div>
    </fieldset>
  )

  return (
    <div className="grid gap-4">
      {row('primary', 'Main muscles', '(count as a full set)')}
      {row('secondary', 'Supporting muscles', '(count as half a set)')}
    </div>
  )
}
