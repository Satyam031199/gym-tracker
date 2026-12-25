/**
 * The strip of the hero the athlete may fill on a portrait screen: below the header, above the text.
 * Both edges are fractions of the hero's height, measured from its top.
 */
export interface Band {
  readonly top: number
  readonly bottom: number
  set(top: number, bottom: number): void
  subscribe(listener: () => void): () => void
}

export function createBand(): Band {
  // Roughly what a full-height phone screen measures, used until the first measurement.
  let top = 0.07, bottom = 0.65
  const listeners = new Set<() => void>()
  return {
    get top() { return top },
    get bottom() { return bottom },
    set(t, b) {
      if (t === top && b === bottom) return
      top = t
      bottom = b
      listeners.forEach((l) => l())
    },
    subscribe(l) {
      listeners.add(l)
      return () => { listeners.delete(l) }
    },
  }
}

/** Measures the band from the header and every message, ignoring the animation's transforms. */
export function measureBand(section: HTMLElement, band: Band) {
  const h = section.clientHeight
  const header = section.querySelector('header')
  const copy = [...section.querySelectorAll<HTMLElement>('[data-hero-copy],[data-stage]')]
  if (!h || !header || !copy.length) return
  band.set((header.offsetTop + header.offsetHeight) / h, Math.min(...copy.map((e) => e.offsetTop)) / h)
}
