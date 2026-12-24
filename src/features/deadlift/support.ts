import { useSyncExternalStore } from 'react'

let webgl: boolean | undefined
function hasWebGL(): boolean {
  if (webgl !== undefined) return webgl
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    webgl = !!gl
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
  } catch { webgl = false }
  return webgl
}

const never = () => () => {}
/** Assumed available on the server, then checked for real as the page hydrates. */
export const useWebGL = () => useSyncExternalStore(never, hasWebGL, () => true)

export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (cb) => { const m = matchMedia(query); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb) },
    () => matchMedia(query).matches,
    () => false,
  )
}
