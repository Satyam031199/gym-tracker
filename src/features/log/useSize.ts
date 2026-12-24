'use client'

import { useEffect, useRef, useState } from 'react'

/** Tracks an element's size so a chart can draw at its real size, keeping text a fixed size. */
export function useSize(fallback: { width: number; height: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState(fallback)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => setSize({
      width: Math.max(240, Math.round(entry.contentRect.width)),
      height: Math.max(120, Math.round(entry.contentRect.height)),
    }))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return [ref, size] as const
}
