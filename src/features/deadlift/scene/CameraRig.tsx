import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { Progress } from '../progress'

const BAR = 2.2, TOP = 1.98
const { lerp, degToRad, smoothstep } = THREE.MathUtils

/** Frames the whole athlete and bar at any aspect ratio, drifting slowly round as the lift progresses. */
export function CameraRig({ progress }: { progress: Progress }) {
  const size = useThree((s) => s.size)
  useFrame(({ camera }) => {
    const cam = camera as THREE.PerspectiveCamera
    const aspect = size.width / size.height, wide = aspect >= 1
    const t = smoothstep(progress.value, 0, 1)
    const az = degToRad(wide ? lerp(40, 24, t) : lerp(58, 46, t))
    const span = BAR * Math.cos(az) + 0.6 * Math.sin(az)
    const tan = Math.tan(degToRad(cam.fov / 2))
    // On wide screens the athlete sits right of centre, leaving the left for the headline.
    const usable = wide ? 0.54 : 0.94
    const dist = Math.max((TOP + 0.2) / 2 / tan / (wide ? 0.94 : 0.6), span / 2 / (tan * aspect * usable)) + (wide ? 0.25 : 0.6)
    const shiftX = wide ? 0.19 : 0, shiftY = wide ? 0.0 : 0.185
    const target = new THREE.Vector3(0, 0.93, -0.05)
    cam.position.set(Math.sin(az) * dist, lerp(1.12, 1.0, t), Math.cos(az) * dist).add(new THREE.Vector3(0, 0, target.z))
    cam.lookAt(target)
    cam.setViewOffset(size.width, size.height, -size.width * shiftX, size.height * shiftY, size.width, size.height)
  }, -1)
  return null
}
