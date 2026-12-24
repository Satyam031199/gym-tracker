/** State and input checks for the logger demo. Nothing here is saved. */
import { demoSets, type DemoSet } from '../../data/sample'
import { parseSetInput } from '../../features/log/validate'

export type LoggedSet = DemoSet & { id: number; done: boolean }
export type LogAction = { type: 'add'; set: DemoSet } | { type: 'toggle'; id: number } | { type: 'remove'; id: number }

export function initialLog(): LoggedSet[] {
  return demoSets.map((set, i) => ({ ...set, id: i + 1, done: false }))
}

export function logReducer(state: LoggedSet[], action: LogAction): LoggedSet[] {
  if (action.type === 'add') return [...state, { ...action.set, id: Math.max(0, ...state.map((s) => s.id)) + 1, done: false }]
  if (!state.some((s) => s.id === action.id)) return state
  if (action.type === 'remove') return state.filter((s) => s.id !== action.id)
  return state.map((s) => (s.id === action.id ? { ...s, done: !s.done } : s))
}

/** Same rules as the real /log, except that blank fields are rejected: Number('') would pass as 0 kg. */
export function parseDemoSet(kg: string, reps: string): DemoSet | { error: string } {
  if (!kg.trim() || !reps.trim()) return { error: 'Enter both a weight and a number of reps.' }
  const form = new FormData()
  form.set('exercise', 'Deadlift')
  form.set('weightKg', kg.trim())
  form.set('reps', reps.trim())
  const parsed = parseSetInput(form)
  return 'error' in parsed ? parsed : { kg: parsed.weightKg, reps: parsed.reps }
}
