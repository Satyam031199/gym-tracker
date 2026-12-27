'use client'

import dynamic from 'next/dynamic'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ThemeToggle } from '../../components/ThemeToggle'
import { site } from '../../config/site'
import { createBand, measureBand } from './band'
import { createProgress } from './progress'
import { SceneBoundary } from './SceneBoundary'
import { SceneFallback } from './SceneFallback'
import { useMedia, useWebGL } from './support'
import { useDeadliftScroll } from './useDeadliftScroll'

const DeadliftCanvas = dynamic(() => import('./scene/DeadliftCanvas'), { ssr: false })

function countRender() {
  if (typeof window === 'undefined') return
  const w = window as unknown as { __renders?: number }
  w.__renders = (w.__renders ?? 0) + 1
}

const COPY = 'absolute inset-x-6 bottom-[max(4.5rem,9svh)] z-10 wide:right-auto wide:left-12 wide:w-[34vw] short:bottom-10'
const HEADLINE = 'display text-[clamp(2.2rem,9.6vw,4.5rem)] wide:text-[clamp(2rem,5.6vw,6.5rem)]'
const BODY = 'mt-5 text-balance max-w-[25rem] text-[15px] leading-relaxed text-steel lg:text-lg short:mt-3 short:text-sm'
const BUTTON = 'press mt-7 inline-flex rounded-full bg-cta px-6 py-3.5 text-[15px] font-semibold text-white transition hover:brightness-90 short:mt-4 short:py-2.5 short:text-sm'

export function DeadliftHero() {
  const section = useRef<HTMLElement>(null)
  const loadBar = useRef<HTMLSpanElement>(null)
  const reduced = useMedia('(prefers-reduced-motion: reduce)')
  const webgl = useWebGL()
  const [scene, setScene] = useState<'loading' | 'ready' | 'failed'>('loading')
  const status = webgl ? scene : 'failed'
  const progress = useMemo(() => createProgress(), [])
  const band = useMemo(() => createBand(), [])
  if (process.env.NODE_ENV !== 'production') countRender()
  const still = reduced || status === 'failed'

  useEffect(() => { progress.set(reduced ? 1 : 0) }, [reduced, progress])
  useDeadliftScroll(section, progress, !still)

  // Re-measure whenever the hero or any message changes size, including when the web font arrives.
  useEffect(() => {
    const el = section.current
    if (!el || still) return
    const measure = () => measureBand(el, band)
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    el.querySelectorAll('header,[data-hero-copy],[data-stage]').forEach((e) => ro.observe(e))
    measure()
    return () => ro.disconnect()
  }, [band, still])

  const onReady = useCallback(() => setScene((s) => (s === 'loading' ? 'ready' : s)), [])
  const onError = useCallback(() => setScene('failed'), [])
  const onLoad = useCallback((f: number) => { if (loadBar.current) loadBar.current.style.transform = `scaleX(${f})` }, [])

  return (
    <section ref={section} data-status={status} className="relative studio h-svh min-h-80 overflow-hidden">
      {status === 'failed' ? <SceneFallback /> : (
        <div className={`absolute inset-0 transition-opacity duration-1000 ${status === 'ready' ? 'opacity-100' : 'opacity-0'}`}>
          <SceneBoundary onError={onError}>
            <DeadliftCanvas progress={progress} band={band} onReady={onReady} onError={onError} onLoad={onLoad} />
          </SceneBoundary>
        </div>
      )}

      <header className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-6 py-5 wide:px-12 lg:py-7 short:py-3">
        <a href="#" className="text-[15px] font-semibold tracking-tight font-stretch-112%">{site.name}</a>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <a href={site.ctaHref} className="press rounded-full bg-cta px-4 py-2 text-sm font-semibold text-white transition hover:brightness-90">Start tracking</a>
        </div>
      </header>

      <div data-hero-copy className={COPY}>
        <h1 className={`${HEADLINE} short:text-[3.5vw]`}>
          Train <br className="hidden wide:inline short:hidden" />Smarter. <br />
          Track <br className="hidden wide:inline short:hidden" />Everything.
        </h1>
        <p className={BODY}>Log every set, watch your strength build and know the moment you hit a personal record.</p>
        <a href={site.ctaHref} className={BUTTON}>Start tracking</a>
      </div>

      {!still && <>
        <div data-stage="approach" className={`${COPY} invisible`}>
          <h2 className={HEADLINE}>Know your numbers.</h2>
          <p className={BODY}>See what you lifted last time before you start.</p>
        </div>
        <div data-stage="pull" className={`${COPY} invisible`}>
          <h2 className={HEADLINE}>Make every rep count.</h2>
          <p className={BODY}>Log weight, reps and sets as you train.</p>
        </div>
        <div data-stage="lockout" className={`${COPY} invisible`}>
          <h2 className={`${HEADLINE} num`}>180 kg. <br />One rep. <br />Logged.</h2>
          <a href={site.ctaHref} className={BUTTON}>Start tracking</a>
        </div>
        <p data-cue className="absolute inset-x-6 bottom-8 z-10 text-sm text-steel wide:left-12 short:bottom-3">Scroll to lift</p>
        <span data-bar-fill aria-hidden className="absolute inset-x-0 bottom-0 z-10 h-1 origin-left scale-x-0 bg-plate" />
      </>}

      {status === 'loading' && (
        <div role="status" className="absolute top-1/2 left-1/2 z-10 w-40 -translate-x-1/2 wide:left-[69%]">
          <span className="sr-only">Loading the 3D athlete</span>
          <span className="block h-px w-full overflow-hidden bg-ink/15"><span ref={loadBar} className="block h-full origin-left scale-x-0 bg-ink transition-transform" /></span>
        </div>
      )}
    </section>
  )
}
