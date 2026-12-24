export type Key = readonly [t: number, value: number]

/** Monotone cubic (Fritsch–Carlson) interpolation: smooth, never overshoots, flat at both ends. */
export function curve(keys: readonly Key[]): (t: number) => number {
  const n = keys.length
  const h: number[] = [], d: number[] = []
  for (let i = 0; i < n - 1; i++) {
    h.push(keys[i + 1][0] - keys[i][0])
    d.push((keys[i + 1][1] - keys[i][1]) / h[i])
  }
  const m = new Array<number>(n).fill(0)
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) continue
    const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1]
    m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i])
  }
  return (t) => {
    if (t <= keys[0][0]) return keys[0][1]
    if (t >= keys[n - 1][0]) return keys[n - 1][1]
    let i = 0
    while (t > keys[i + 1][0]) i++
    const s = (t - keys[i][0]) / h[i], s2 = s * s, s3 = s2 * s
    return (2 * s3 - 3 * s2 + 1) * keys[i][1] + (s3 - 2 * s2 + s) * h[i] * m[i]
      + (-2 * s3 + 3 * s2) * keys[i + 1][1] + (s3 - s2) * h[i] * m[i + 1]
  }
}

export const smoother = (a: number, b: number, t: number) => {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)))
  return x * x * x * (x * (x * 6 - 15) + 10)
}
