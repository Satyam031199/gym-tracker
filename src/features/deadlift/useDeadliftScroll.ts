import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { RefObject } from 'react'
import type { Progress } from './progress'

gsap.registerPlugin(ScrollTrigger, useGSAP)
ScrollTrigger.config({ ignoreMobileResize: true })

if (typeof window !== 'undefined' && process.env.NODE_ENV !== 'production') (window as unknown as { __triggers: () => number }).__triggers = () => ScrollTrigger.getAll().length

/** When each message is on screen, as fractions of the lift. The last one stays. */
const STAGES: { name: string; from: number; to?: number }[] = [
  { name: 'approach', from: 0.13, to: 0.42 },
  { name: 'pull', from: 0.43, to: 0.8 },
  { name: 'lockout', from: 0.84 },
]

/** Pins the hero and turns scroll into lift progress. The page's only owner of this trigger. */
export function useDeadliftScroll(section: RefObject<HTMLElement | null>, progress: Progress, enabled: boolean) {
  useGSAP(() => {
    if (!enabled || !section.current) return
    const lift = { p: 0 }
    const q = gsap.utils.selector(section)
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: section.current, start: 'top top', end: '+=340%', pin: true, scrub: 0.5, anticipatePin: 1, invalidateOnRefresh: true },
    })
    tl.to(lift, { p: 1, duration: 1, onUpdate: () => progress.set(lift.p) }, 0)
    tl.to(q('[data-hero-copy]'), { autoAlpha: 0, y: -32, duration: 0.05 }, 0.07)
    // Each message swaps in the gap left by the last, so two are never readable at once.
    STAGES.forEach(({ name, from, to }) => {
      const el = q(`[data-stage="${name}"]`)
      tl.fromTo(el, { autoAlpha: 0, y: 32 }, { autoAlpha: 1, y: 0, duration: 0.05 }, from)
      if (to) tl.to(el, { autoAlpha: 0, y: -32, duration: 0.04 }, to - 0.04)
    })
    tl.to(q('[data-cue]'), { autoAlpha: 0, duration: 0.03 }, 0.005)
    tl.fromTo(q('[data-bar-fill]'), { scaleX: 0 }, { scaleX: 1, duration: 1 }, 0)
  }, { scope: section, dependencies: [enabled], revertOnUpdate: true })
}
