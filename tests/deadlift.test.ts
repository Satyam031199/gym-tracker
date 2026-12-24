import * as THREE from 'three'
import { beforeAll, describe, expect, it } from 'vitest'
import { bakeClip, type Baked } from '../scripts/athlete/bake'
import { BAR_RADIUS, BAR_REST_Y, PALM, PHASE } from '../scripts/athlete/deadlift/pose'
import { finishBody, skinned } from '../scripts/athlete/geometry'
import { buildRig, type Rig } from '../scripts/athlete/rig'

let rig: Rig, baked: Baked
const V = () => new THREE.Vector3()
const world = (n: string) => rig.byName.get(`Bip01_${n}`)!.getWorldPosition(V())
/** Off-grid sample points, so in-between frames are tested as the browser will interpolate them. */
const samples = Array.from({ length: 151 }, (_, i) => Math.min(1, i / 150 + 0.0013))

beforeAll(() => {
  rig = buildRig()
  finishBody(rig)
  baked = bakeClip(rig)
})

describe('baked deadlift', () => {
  it('keeps both feet planted within 2 mm', () => {
    for (const n of ['L_Foot', 'R_Foot', 'L_Toe0', 'R_Toe0']) {
      const home = rig.bind.get(`Bip01_${n}`)!.position
      for (const t of samples) { baked.apply(t); expect(world(n).distanceTo(home), `${n} @${t}`).toBeLessThan(0.002) }
    }
  })

  it('locks each palm to its point on the bar within 5 mm after the grip', () => {
    for (const [side, x] of [['L', 0.27], ['R', -0.27]] as const) {
      for (const t of samples.filter((s) => s >= PHASE.atBar)) {
        const bar = baked.apply(t)
        const hand = rig.byName.get(`Bip01_${side}_Hand`)!
        const palm = V().set(PALM.along, PALM.out, 0).applyMatrix4(hand.matrixWorld)
        expect(palm.distanceTo(V().set(x, bar.y, bar.z)), `${side} @${t}`).toBeLessThan(0.005)
      }
    }
  })

  it('rests the bar on the floor until lift-off, then only raises it', () => {
    let last = 0
    for (const t of samples) {
      const y = baked.apply(t).y
      if (t < PHASE.liftOff) expect(y).toBeCloseTo(BAR_REST_Y, 4)
      expect(y).toBeGreaterThanOrEqual(Math.max(BAR_REST_Y, last) - 1e-5)
      last = y
    }
    expect(last).toBeGreaterThan(0.7)
  })

  it('drags the bar close to the legs without passing through them', () => {
    const si = rig.geometry.attributes.skinIndex, sw = rig.geometry.attributes.skinWeight
    const legs: number[] = []
    for (let i = 0; i < si.count; i++) {
      let w = 0
      for (let k = 0; k < 4; k++) if (/Thigh|Calf|Foot|Pelvis/.test(rig.bones[si.getComponent(i, k)].name)) w += sw.getComponent(i, k)
      if (w > 0.5) legs.push(i)
    }
    let worst = { gap: 1, t: 0, y: 0 }, widest = { gap: 0, t: 0 }
    for (const t of samples) {
      const bar = baked.apply(t), p = skinned(rig)
      let nearest = 1
      for (const i of legs) {
        // Signed: a leg vertex at bar height must be behind the bar's near surface.
        if (Math.abs(p[i * 3 + 1] - bar.y) > BAR_RADIUS) continue
        const gap = bar.z - BAR_RADIUS - p[i * 3 + 2]
        nearest = Math.min(nearest, gap)
        if (gap < worst.gap) worst = { gap, t, y: bar.y }
      }
      if (t > PHASE.liftOff && nearest < 1 && nearest > widest.gap) widest = { gap: nearest, t }
    }
    expect(worst.gap, JSON.stringify(worst)).toBeGreaterThan(-0.004)
    expect(widest.gap, JSON.stringify(widest)).toBeLessThan(0.075)
  })

  it('keeps knees and elbows inside human range', () => {
    const angle = (a: string, b: string, c: string) => world(a).sub(world(b)).angleTo(world(c).sub(world(b))) * THREE.MathUtils.RAD2DEG
    for (const t of samples) {
      baked.apply(t)
      for (const s of ['L', 'R']) {
        const knee = angle(`${s}_Thigh`, `${s}_Calf`, `${s}_Foot`)
        expect(knee).toBeGreaterThan(80); expect(knee).toBeLessThan(180)
        expect(angle(`${s}_UpperArm`, `${s}_Forearm`, `${s}_Hand`)).toBeGreaterThan(140)
      }
    }
  })

  it('starts moving at once and is pulling before halfway', () => {
    baked.apply(0)
    const start = world('Head')
    baked.apply(0.036)
    expect(world('Head').distanceTo(start)).toBeGreaterThan(0.03)
    expect(PHASE.liftOff).toBeLessThan(0.45)
  })

  it('has no sudden joint jumps', () => {
    const steps = 600
    let prev: THREE.Quaternion[] | undefined
    let worst = { deg: 0, bone: '', t: 0 }
    for (let i = 0; i <= steps; i++) {
      baked.apply(i / steps)
      const now = rig.bones.map((b) => b.quaternion.clone())
      prev?.forEach((q, k) => { const deg = q.angleTo(now[k]) * THREE.MathUtils.RAD2DEG; if (deg > worst.deg) worst = { deg, bone: rig.bones[k].name, t: i / steps } })
      prev = now
    }
    expect(worst.deg, JSON.stringify(worst)).toBeLessThan(4)
  })
})
