import { useFrame, useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import * as THREE from 'three'
import type { Band } from '../band'
import type { Progress } from '../progress'

const BAR = 2.2, TOP = 1.98
/**
 * Portrait only. The athlete's frame may take at most MAX_FILL of the screen's height and BAND_FILL of the band;
 * the visible athlete is about 80% of that frame. LIFT raises the frame, as the athlete sits below its centre.
 */
const MAX_FILL = 0.557, BAND_FILL = 1.05, LIFT = 0.07
const { lerp, degToRad, smoothstep } = THREE.MathUtils

/**
 * Frames the whole athlete and bar at any aspect ratio, drifting slowly round as the lift progresses.
 * On portrait screens the athlete fits the band between the header and the text, so a short screen
 * (such as Safari with its toolbars showing) shrinks the athlete rather than running it into the text.
 */
export function CameraRig({ progress, band }: { progress: Progress; band: Band }) {
  const size = useThree((s) => s.size)
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => band.subscribe(() => invalidate()), [band, invalidate])
  useFrame(({ camera }) => {
    const cam = camera as THREE.PerspectiveCamera
    const aspect = size.width / size.height, wide = aspect >= 1
    const t = smoothstep(progress.value, 0, 1)
    const az = degToRad(wide ? lerp(40, 24, t) : lerp(58, 46, t))
    const span = BAR * Math.cos(az) + 0.6 * Math.sin(az)
    const tan = Math.tan(degToRad(cam.fov / 2))
    // On wide screens the athlete sits right of centre, leaving the left for the headline.
    const usable = wide ? 0.54 : 0.94
    const across = span / 2 / (tan * aspect * usable)
    const fill = Math.min(MAX_FILL, (band.bottom - band.top) * BAND_FILL)
    const dist = wide ? Math.max((TOP + 0.2) / 2 / tan / 0.94, across) + 0.25 : Math.max((TOP + 0.2) / 2 / tan / fill, across + 0.6)
    const shiftX = wide ? 0.19 : 0, shiftY = wide ? 0.0 : 0.5 - (band.top + band.bottom) / 2 + LIFT * fill
    const target = new THREE.Vector3(0, 0.93, -0.05)
    cam.position.set(Math.sin(az) * dist, lerp(1.12, 1.0, t), Math.cos(az) * dist).add(new THREE.Vector3(0, 0, target.z))
    cam.lookAt(target)
    cam.setViewOffset(size.width, size.height, -size.width * shiftX, size.height * shiftY, size.width, size.height)
  }, -1)
  return null
}
