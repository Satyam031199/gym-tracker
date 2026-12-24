'use client'

import { useState } from 'react'
import { Section } from '../../components/Section'
import { EQUIPMENT, exercises, MUSCLES, type Equipment, type Muscle } from '../../data/sample'
import { field, label } from '../../features/log/ui'
import { filterExercises, pickSelected } from './filter'

const chip = 'cursor-pointer rounded-full border border-ink/30 px-4 py-2 text-sm font-medium transition-colors hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-chalk'

function Chips<T extends string>({ name, options, value, onChange }: { name: string; options: readonly T[]; value: T | null; onChange: (next: T | null) => void }) {
  return (
    <div role="group" aria-label={name} className="flex flex-wrap items-center gap-2">
      <span aria-hidden className="w-full text-sm font-medium text-steel sm:w-24">{name}</span>
      {[null, ...options].map((option) => (
        <button key={option ?? 'All'} type="button" aria-pressed={value === option} onClick={() => onChange(option)} className={chip}>
          {option ?? 'All'}
        </button>
      ))}
    </div>
  )
}

export function ExerciseLibrary() {
  const [query, setQuery] = useState('')
  const [muscle, setMuscle] = useState<Muscle | null>(null)
  const [equipment, setEquipment] = useState<Equipment | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const results = filterExercises(exercises, { query, muscle, equipment })
  const selected = pickSelected(results, selectedId)

  return (
    <Section id="library" title="Every lift, explained" intro="Search by name, or filter by muscle and equipment, then pick a lift for its key cue." sample>
      <label className={`${label} max-w-md`}>Search exercises<input type="search" value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" className={field} /></label>
      <div className="mt-5 space-y-3">
        <Chips name="Muscle" options={MUSCLES} value={muscle} onChange={setMuscle} />
        <Chips name="Equipment" options={EQUIPMENT} value={equipment} onChange={setEquipment} />
      </div>

      <p role="status" className="num mt-6 text-sm text-steel">
        {results.length === 0 ? 'No exercises match. Try a different search.' : `${results.length} ${results.length === 1 ? 'exercise' : 'exercises'}`}
      </p>

      {selected && (
        <div className="mt-3 grid items-start gap-4 md:grid-cols-2">
          {/* The padding leaves room for focus outlines, which the scroll box would otherwise clip. */}
          <ul className="max-h-96 space-y-1 overflow-y-auto rounded-2xl bg-chalk p-2 short:max-h-64">
            {results.map((e) => (
              <li key={e.id}>
                <button type="button" aria-current={e.id === selected.id ? 'true' : undefined} onClick={() => setSelectedId(e.id)}
                  className="w-full cursor-pointer rounded-lg px-3 py-2.5 text-left text-[15px] font-medium transition-colors hover:bg-ink/10 aria-[current=true]:bg-ink aria-[current=true]:text-chalk">
                  {e.name}
                </button>
              </li>
            ))}
          </ul>
          <div className="rounded-2xl bg-chalk p-5 sm:p-8">
            <h3 className="text-lg font-semibold [font-stretch:112%]">{selected.name}</h3>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-[15px]">
              <div><dt className="text-sm text-steel">Muscle</dt><dd className="font-semibold">{selected.muscle}</dd></div>
              <div><dt className="text-sm text-steel">Equipment</dt><dd className="font-semibold">{selected.equipment}</dd></div>
            </dl>
            <p className="mt-4 border-t border-ink/10 pt-4 text-[15px] leading-relaxed">{selected.cue}</p>
          </div>
        </div>
      )}
    </Section>
  )
}
