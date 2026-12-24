import * as THREE from 'three'
import type { Rig } from './rig'

/** Muscle added per bone, in metres, shaped by position along the bone (0 = joint, 1 = next joint). */
const BULK: Record<string, { to: string; gain: number; peak: number }> = {
  UpperArm: { to: 'Forearm', gain: 0.013, peak: 0.42 },
  Forearm: { to: 'Hand', gain: 0.008, peak: 0.25 },
  Thigh: { to: 'Calf', gain: 0.012, peak: 0.45 },
  Calf: { to: 'Foot', gain: 0.009, peak: 0.28 },
}
const TORSO: Record<string, number> = { Bip01_Spine1: 0.004, Bip01_Spine2: 0.013, Bip01_L_Clavicle: 0.012, Bip01_R_Clavicle: 0.012, Bip01_Neck: 0.007 }

/** Broaden the athlete by pushing vertices along their normals, leaving every joint where it is. */
export function addMuscle(rig: Rig) {
  const g = rig.geometry
  const pos = g.attributes.position, nor = g.attributes.normal, si = g.attributes.skinIndex, sw = g.attributes.skinWeight
  const p = new THREE.Vector3(), n = new THREE.Vector3(), d = new THREE.Vector3()
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i); n.fromBufferAttribute(nor, i)
    let push = 0
    for (let k = 0; k < 4; k++) {
      const w = sw.getComponent(i, k)
      if (!w) continue
      const name = rig.bones[si.getComponent(i, k)].name
      push += w * (TORSO[name] ?? 0)
      const m = /^Bip01_([LR])_(\w+)$/.exec(name)
      const b = m && BULK[m[2]]
      if (!b) continue
      const a = rig.bind.get(name)!.position
      d.copy(rig.bind.get(`Bip01_${m[1]}_${b.to}`)!.position).sub(a)
      const u = THREE.MathUtils.clamp(p.clone().sub(a).dot(d) / d.lengthSq(), 0, 1)
      const x = u < b.peak ? 0.5 * (u / b.peak) + 0.0 : 0.5 + 0.5 * ((u - b.peak) / (1 - b.peak))
      push += w * b.gain * Math.max(Math.sin(Math.PI * x), m[2] === 'UpperArm' && u < b.peak ? 0.85 : 0)
    }
    // Take in the front of the baggy shorts, where the bar finishes.
    const hem = Math.exp(-(((p.y - 0.8) / 0.075) ** 2))
    const tuck = 0.024 * hem * THREE.MathUtils.smoothstep(p.z, 0.06, 0.13)
    pos.setXYZ(i, p.x + n.x * push, p.y + n.y * push, p.z + n.z * push - tuck)
  }
  pos.needsUpdate = true
}

/** One level of curved PN-triangle subdivision: rounds the low-poly silhouette, keeps UVs and skinning. */
export function smoothSubdivide(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const idx = Array.from(g.index!.array)
  const A = g.attributes
  const pos = Array.from(A.position.array), nor = Array.from(A.normal.array), uv = Array.from(A.uv.array), mat = Array.from(A.mat.array)
  const si = Array.from(A.skinIndex.array), sw = Array.from(A.skinWeight.array)
  const mids = new Map<string, number>()
  const P = (i: number) => new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2])
  const N = (i: number) => new THREE.Vector3(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]).normalize()
  const mid = (a: number, b: number) => {
    const key = a < b ? `${a}_${b}` : `${b}_${a}`
    const hit = mids.get(key)
    if (hit !== undefined) return hit
    const pa = P(a), pb = P(b), na = N(a), nb = N(b), e = pb.clone().sub(pa)
    // Midpoint of the cubic edge whose control points lie in each end's tangent plane.
    const c1 = pa.clone().addScaledVector(e, 1 / 3).addScaledVector(na, -e.dot(na) / 3)
    const c2 = pb.clone().addScaledVector(e, -1 / 3).addScaledVector(nb, e.dot(nb) / 3)
    const m = pa.clone().add(pb).addScaledVector(c1.add(c2), 3).multiplyScalar(1 / 8)
    const i = pos.length / 3
    pos.push(m.x, m.y, m.z)
    const n = na.add(nb).normalize()
    nor.push(n.x, n.y, n.z)
    uv.push((uv[a * 2] + uv[b * 2]) / 2, (uv[a * 2 + 1] + uv[b * 2 + 1]) / 2)
    mat.push(mat[a])
    const w = new Map<number, number>()
    for (const v of [a, b]) for (let k = 0; k < 4; k++) if (sw[v * 4 + k]) w.set(si[v * 4 + k], (w.get(si[v * 4 + k]) ?? 0) + sw[v * 4 + k])
    const top = [...w].sort((x, y) => y[1] - x[1]).slice(0, 4)
    const sum = top.reduce((s, x) => s + x[1], 0)
    for (let k = 0; k < 4; k++) { si.push(top[k]?.[0] ?? 0); sw.push((top[k]?.[1] ?? 0) / sum) }
    mids.set(key, i)
    return i
  }
  const out: number[] = []
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [idx[i], idx[i + 1], idx[i + 2]]
    const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a)
    out.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca)
  }
  const r = new THREE.BufferGeometry()
  r.setIndex(out)
  const set = (n: string, v: number[], s: number) => r.setAttribute(n, new THREE.BufferAttribute(new Float32Array(v), s))
  set('position', pos, 3); set('normal', nor, 3); set('uv', uv, 2); set('mat', mat, 1); set('skinWeight', sw, 4)
  r.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(si), 4))
  return r
}

/** Skin every vertex on the CPU for the rig's current pose. */
export function skinned(rig: Rig, g = rig.geometry): Float32Array {
  const mats = rig.bones.map((b, i) => b.matrixWorld.clone().multiply(rig.inverses[i]))
  const pos = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight
  const out = new Float32Array(pos.count * 3)
  const p = new THREE.Vector3(), q = new THREE.Vector3(), acc = new THREE.Vector3()
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i); acc.set(0, 0, 0)
    let total = 0
    for (let k = 0; k < 4; k++) {
      const w = sw.getComponent(i, k)
      if (!w) continue
      total += w
      acc.addScaledVector(q.copy(p).applyMatrix4(mats[si.getComponent(i, k)]), w)
    }
    acc.divideScalar(total || 1).toArray(out, i * 3)
  }
  return out
}

/** The finished body: muscle, tailoring and smoothing applied to the rig in place. */
export function finishBody(rig: Rig) {
  addMuscle(rig)
  rig.geometry = smoothSubdivide(rig.geometry)
}
