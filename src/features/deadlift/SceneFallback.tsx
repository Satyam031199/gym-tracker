/** Still frame of the real scene, for browsers that cannot run it. */
export function SceneFallback() {
  return (
    <picture data-testid="scene-fallback">
      <source media="(max-aspect-ratio: 1/1)" srcSet="/images/deadlift-mobile.webp" />
      <source media="(max-aspect-ratio: 3/2)" srcSet="/images/deadlift-tablet.webp" />
      <img src="/images/deadlift-desktop.webp" alt="An athlete standing at the top of a 180 kg deadlift" className="absolute inset-0 size-full object-cover" />
    </picture>
  )
}
