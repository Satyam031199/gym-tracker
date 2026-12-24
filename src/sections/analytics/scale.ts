/** Maps a value in `domain` onto `range`. A domain with no width maps to the middle of the range. */
export function linearScale([d0, d1]: [number, number], [r0, r1]: [number, number]): (v: number) => number {
  if (d0 === d1) return () => (r0 + r1) / 2
  return (v) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0)
}

/** Ticks in steps of 1, 2 or 5 × 10ⁿ that cover min to max, using about `count` of them. */
export function niceTicks(min: number, max: number, count: number): number[] {
  if (min === max) return [min]
  const rough = (max - min) / Math.max(count - 1, 1)
  const power = 10 ** Math.floor(Math.log10(rough))
  const step = power * [1, 2, 5, 10].find((m) => m * power >= rough * (1 - 1e-9))!
  const first = Math.floor(min / step + 1e-9)
  const last = Math.ceil(max / step - 1e-9)
  return Array.from({ length: last - first + 1 }, (_, i) => Number(((first + i) * step).toPrecision(12)))
}
