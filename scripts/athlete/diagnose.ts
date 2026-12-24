import { buildRig } from './rig'
import { createDeadlift } from './deadlift/pose'
const rig = buildRig(), pose = createDeadlift(rig)
console.log('verts', rig.geometry.attributes.position.count, 'root', rig.root.name)
const f = (n: number) => n.toFixed(3).padStart(7)
for (let t = 0; t <= 1.0001; t += 0.05) {
  const p = pose(t), j = p.joints
  const a = j.hipL.clone().sub(j.kneeL).angleTo(j.ankleL.clone().sub(j.kneeL)) * 57.3
  console.log(t.toFixed(2), 'bar', f(p.bar.y), f(p.bar.z), ' hip', f(j.hipL.y), f(j.hipL.z), ' knee', f(j.kneeL.y), f(j.kneeL.z), ' ang', a.toFixed(0).padStart(4), ' sh', f(j.shoulderL.y), f(j.shoulderL.z), ' leg', f(p.legReach), ' arm', f(p.armReach))
}
