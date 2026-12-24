import type { Equipment, Exercise, Muscle } from '../../data/sample'

export type LibraryFilter = { query: string; muscle: Muscle | null; equipment: Equipment | null } // null means "All"

/** Exercises matching the name search and both chips, in their original order. */
export function filterExercises(list: Exercise[], f: LibraryFilter): Exercise[] {
  const query = f.query.trim().toLowerCase()
  return list.filter((e) =>
    e.name.toLowerCase().includes(query)
    && (f.muscle === null || e.muscle === f.muscle)
    && (f.equipment === null || e.equipment === f.equipment))
}

/** The selected exercise while it is still in the results, otherwise the first result. */
export function pickSelected(results: Exercise[], selectedId: string | null): Exercise | null {
  return results.find((e) => e.id === selectedId) ?? results[0] ?? null
}
