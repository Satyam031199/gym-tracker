import { bakeClip } from './bake'
import { finishBody, skinned } from './geometry'
import { buildRig } from './rig'
const rig = buildRig(); finishBody(rig)
const b = bakeClip(rig)
const si = rig.geometry.attributes.skinIndex, sw = rig.geometry.attributes.skinWeight
const legs: number[] = []
for (let i = 0; i < si.count; i++) { let w = 0; for (let k = 0; k < 4; k++) if (/Thigh|Calf|Foot|Pelvis|Spine/.test(rig.bones[si.getComponent(i, k)].name)) w += sw.getComponent(i, k); if (w > 0.5) legs.push(i) }
for (let t = 0; t <= 1.001; t += 0.04) {
  const bar = b.apply(t), p = skinned(rig)
  let front = -9, x = 0
  for (const i of legs) if (Math.abs(p[i * 3 + 1] - bar.y) < 0.02 && p[i * 3 + 2] > front) { front = p[i * 3 + 2]; x = p[i * 3] }
  console.log(t.toFixed(2), 'barY', bar.y.toFixed(3), 'barZ', bar.z.toFixed(3), 'legFront', front.toFixed(3), 'at x', x.toFixed(2), 'gap', (bar.z - 0.014 - front).toFixed(3))
}
