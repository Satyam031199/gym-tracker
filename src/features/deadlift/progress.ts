/** Scroll progress shared between GSAP and the 3D scene without touching React state. */
export interface Progress {
  readonly value: number
  set(value: number): void
  subscribe(listener: (value: number) => void): () => void
}

export function createProgress(initial = 0): Progress {
  let value = initial
  const listeners = new Set<(v: number) => void>()
  return {
    get value() { return value },
    set(next) {
      if (next === value) return
      value = next
      listeners.forEach((l) => l(value))
    },
    subscribe(l) {
      listeners.add(l)
      return () => { listeners.delete(l) }
    },
  }
}
