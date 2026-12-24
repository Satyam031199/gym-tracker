'use client'

import { useLayoutEffect, useState } from 'react'

const DURATION = 900

/**
 * A number that counts up from zero when the page loads. The server renders the final value,
 * so without JavaScript, or with reduced motion, it is simply there.
 */
export function CountUp({ value, delay = 0 }: { value: number; delay?: number }) {
  const [shown, setShown] = useState(value)
  // Layout effect: drop to zero before the first paint, so the final value never flashes first.
  useLayoutEffect(() => {
    if (value === 0 || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    setShown(0)
    let frame = 0
    const start = performance.now() + delay
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / DURATION))
      setShown(Math.round(value * (1 - (1 - t) ** 3)))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value, delay])
  // Screen readers get the real value, not the moving one.
  return <><span aria-hidden>{shown.toLocaleString('en-GB')}</span><span className="sr-only">{value.toLocaleString('en-GB')}</span></>
}
