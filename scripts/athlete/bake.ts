import * as THREE from 'three'
import { createDeadlift } from './deadlift/pose'
import type { Rig } from './rig'

export const FRAMES = 161
/** Clip length in seconds. Scroll sets the time, so this only fixes the units. */
export const DURATION = 4

export interface Baked {
  times: Float32Array
  rotations: Map<string, Float32Array>
  rootPosition: Float32Array
  barPosition: Float32Array
  /** Pose the rig as a glTF player would, interpolating between frames. Returns the bar position. */
  apply(t: number): THREE.Vector3
}

export function bakeClip(rig: Rig): Baked {
  const pose = createDeadlift(rig)
  const times = new Float32Array(FRAMES), rootPosition = new Float32Array(FRAMES * 3), barPosition = new Float32Array(FRAMES * 3)
  const rotations = new Map(rig.bones.map((b) => [b.name, new Float32Array(FRAMES * 4)]))
  for (let f = 0; f < FRAMES; f++) {
    const t = f / (FRAMES - 1)
    const { bar } = pose(t)
    times[f] = t * DURATION
    rig.root.position.toArray(rootPosition, f * 3)
    bar.toArray(barPosition, f * 3)
    for (const b of rig.bones) {
      const out = rotations.get(b.name)!, q = b.quaternion
      const flip = f > 0 && out[f * 4 - 4] * q.x + out[f * 4 - 3] * q.y + out[f * 4 - 2] * q.z + out[f * 4 - 1] * q.w < 0 ? -1 : 1
      out.set([q.x * flip, q.y * flip, q.z * flip, q.w * flip], f * 4)
    }
  }
  const lerp3 = (a: Float32Array, f: number, s: number) => new THREE.Vector3().fromArray(a, f * 3).lerp(new THREE.Vector3().fromArray(a, f * 3 + 3), s)
  const next = new THREE.Quaternion()
  return {
    times, rotations, rootPosition, barPosition,
    apply(t) {
      const x = Math.min(Math.max(t, 0), 1) * (FRAMES - 1), f = Math.min(Math.floor(x), FRAMES - 2), s = x - f
      for (const b of rig.bones) {
        const r = rotations.get(b.name)!
        b.quaternion.fromArray(r, f * 4).slerp(next.fromArray(r, f * 4 + 4), s)
      }
      rig.root.position.copy(lerp3(rootPosition, f, s))
      rig.root.updateMatrixWorld(true)
      return lerp3(barPosition, f, s)
    },
  }
}
