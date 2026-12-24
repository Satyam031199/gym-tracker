import * as THREE from 'three'
import type { Rig } from '../rig'
import { curve, smoother } from './curves'

/** Scroll progress at which each part of the lift begins. */
export const PHASE = { hinge: 0, bend: 0.16, atBar: 0.34, gripped: 0.415, liftOff: 0.42, pastKnee: 0.65, lockout: 0.94 } as const

/** By this point, about one notch of a mouse wheel, he must already be visibly moving. */
const FIRST = 0.036

export const BAR_RADIUS = 0.014
export const BAR_REST_Y = 0.225
const GRIP_X = 0.27
/** Shoulders drawn forward by the load, in degrees. */
const PROTRACTION = 10
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const rad = THREE.MathUtils.degToRad
const X_AXIS = V(1, 0, 0)

const torsoPitch = curve([
  [PHASE.hinge, 0], [FIRST, 10], [PHASE.bend, 34], [PHASE.atBar, 64], [PHASE.liftOff, 61], [0.535, 57.5], [PHASE.pastKnee, 43.5], [0.8, 14.8], [PHASE.lockout, 1],
])
const barLift = curve([[PHASE.liftOff, 0], [0.535, 0.24], [PHASE.pastKnee, 0.56], [0.8, 0.88], [PHASE.lockout, 1]])
const barForward = curve([[PHASE.liftOff, 0.08], [0.535, 0.086], [PHASE.pastKnee, 0.104], [0.8, 0.118], [PHASE.lockout, 0.137]])
/** How far the shoulders sit in front of the wrists. */
const shoulderLead = curve([[PHASE.atBar, 0.02], [PHASE.liftOff, 0.02], [PHASE.pastKnee, 0.0], [PHASE.lockout, -0.162]])

/** Rotation carrying the frame (a, b) on to the frame (a2, b2); a is exact, b is orthogonalised. */
function frameDelta(a: THREE.Vector3, b: THREE.Vector3, a2: THREE.Vector3, b2: THREE.Vector3) {
  const q = (p: THREE.Vector3, s: THREE.Vector3) => {
    const x = p.clone().normalize()
    const z = x.clone().cross(s).normalize()
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, z.clone().cross(x), z))
  }
  return q(a2, b2).multiply(q(a, b).invert())
}

/** Middle joint of a two-segment limb, bent towards `pole`. */
function solveJoint(a: THREE.Vector3, c: THREE.Vector3, l1: number, l2: number, pole: THREE.Vector3) {
  const ac = c.clone().sub(a)
  const d = Math.min(ac.length(), (l1 + l2) * 0.99999)
  const dir = ac.normalize()
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d)
  const bend = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize()
  return a.clone().addScaledVector(dir, x).addScaledVector(bend, Math.sqrt(Math.max(0, l1 * l1 - x * x)))
}

export interface PoseInfo {
  bar: THREE.Vector3
  joints: Record<'hipL' | 'kneeL' | 'ankleL' | 'shoulderL' | 'elbowL' | 'wristL', THREE.Vector3>
  /** Limb reach as a fraction of full length; over 1 would mean a target the limb cannot meet. */
  legReach: number
  armReach: number
}

/** Point in the hand that the centre of the bar passes through, in hand-bone space. */
export const PALM = { along: 0.088, out: 0.03 }

export function createDeadlift(rig: Rig) {
  const { bind, byName } = rig
  const at = (n: string) => bind.get(`Bip01_${n}`)!.position
  const len = (a: string, b: string) => at(a).distanceTo(at(b))
  const thigh = len('L_Thigh', 'L_Calf'), shin = len('L_Calf', 'L_Foot')
  const upper = len('L_UpperArm', 'L_Forearm'), fore = len('L_Forearm', 'L_Hand')
  const hipBind = at('Pelvis')

  const spineDeltas = (deg: number) => {
    const s = Math.max(0, deg) / 60
    const r = (d: number) => new THREE.Quaternion().setFromAxisAngle(X_AXIS, rad(d))
    return { pelvis: r(deg + 2 * s), spine: r(deg), spine1: r(deg + 2 * s), spine2: r(deg + 5 * s), neck: r(deg * 0.8), head: r(deg * 0.58) }
  }
  type Spine = ReturnType<typeof spineDeltas>
  const chain = (q: Spine) => {
    const p = V()
    const step = (a: string, b: string, d: THREE.Quaternion) => p.add(at(b).clone().sub(at(a)).applyQuaternion(d))
    step('Pelvis', 'Spine', q.pelvis); step('Spine', 'Spine1', q.spine); step('Spine1', 'Spine2', q.spine1)
    return p
  }
  /** Shoulder joint relative to the hips for a given torso shape. */
  const clavicle = (q: Spine, side: 'L' | 'R', load: number) =>
    q.spine2.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), rad((side === 'L' ? -1 : 1) * PROTRACTION * load)))
  const shoulderFromHip = (q: Spine, side: 'L' | 'R') => chain(q)
    .add(at(`${side}_Clavicle`).clone().sub(at('Spine2')).applyQuaternion(q.spine2))
    .add(at(`${side}_UpperArm`).clone().sub(at(`${side}_Clavicle`)).applyQuaternion(clavicle(q, side, 1)))

  const wristFromBar = V(0, PALM.along, PALM.out)
  const armLen = (upper + fore) * 0.998
  const hipForBar = (bar: THREE.Vector3, q: Spine, lead: number) => {
    const s = shoulderFromHip(q, 'L')
    const dx = GRIP_X - s.x
    const wrist = bar.clone().add(wristFromBar)
    const y = wrist.y + Math.sqrt(armLen * armLen - dx * dx - lead * lead)
    return V(0, y - s.y, wrist.z + lead - s.z)
  }

  const stand = V(0, hipBind.y - 0.004, hipBind.z)
  const topHip = hipForBar(V(0, 0, barForward(1)), spineDeltas(torsoPitch(1)), shoulderLead(1))
  const ankleY = at('L_Foot').y
  const straight = (thigh + shin) * 0.9985
  const spread = at('L_Foot').x - at('L_Thigh').x
  const topHipY = ankleY + Math.sqrt(straight ** 2 - spread ** 2 - (topHip.z - at('L_Foot').z) ** 2)
  const barTop = topHipY - topHip.y
  const barAt = (t: number) => V(0, BAR_REST_Y + (barTop - BAR_REST_Y) * barLift(t), barForward(t))

  const setupHip = hipForBar(barAt(0), spineDeltas(torsoPitch(PHASE.atBar)), shoulderLead(0))
  const hipY = curve([[PHASE.hinge, stand.y], [FIRST, stand.y - 0.012], [PHASE.bend, stand.y - 0.055], [PHASE.atBar, setupHip.y]])
  const hipZ = curve([[PHASE.hinge, stand.z], [FIRST, stand.z - 0.055], [PHASE.bend, stand.z - 0.19], [PHASE.atBar, setupHip.z]])

  const setWorld = (name: string, delta: THREE.Quaternion) => {
    const b = byName.get(`Bip01_${name}`)!
    const world = delta.clone().multiply(bind.get(b.name)!.quaternion)
    const parentWorld = b.parent ? b.parent.getWorldQuaternion(new THREE.Quaternion()) : new THREE.Quaternion()
    b.quaternion.copy(parentWorld.invert().multiply(world)).normalize()
    b.updateMatrixWorld(true)
  }

  const fingers = (side: 'L' | 'R', hand: THREE.Quaternion, relaxed: number, closed: number) => {
    // Positive curl folds fingers towards the palm normal (bone +Y) for both hands.
    const axis = V(0, 0, 1).applyQuaternion(bind.get(`Bip01_${side}_Hand`)!.quaternion).applyQuaternion(hand)
    for (const f of [1, 2, 3, 4]) {
      const base = 12 * relaxed + 62 * closed, mid = 16 * relaxed + 88 * closed, tip = 10 * relaxed + 52 * closed
      let sum = 0
      ;[['', base], ['1', mid], ['2', tip]].forEach(([s, a]) => {
        sum += a as number
        setWorld(`${side}_Finger${f}${s}`, new THREE.Quaternion().setFromAxisAngle(axis, rad(sum)).multiply(hand))
      })
    }
    // The thumb wraps the palm side of the bar to lock over the fingers.
    // Directions are (towards fingertips, out of the palm, towards the thumb side).
    const handBind = bind.get(`Bip01_${side}_Hand`)!.quaternion
    const s = side === 'R' ? 1 : -1
    const wrap: [string, number, number, number][] = [['', 0.72, 0.55, 0.42], ['1', 0.72, 0.68, -0.1], ['2', 0.85, 0.35, -0.4]]
    for (const [n, x, y, z] of wrap) {
      const target = V(x, y, z * s).normalize().applyQuaternion(handBind).applyQuaternion(hand)
      const current = V(1, 0, 0).applyQuaternion(bind.get(`Bip01_${side}_Finger0${n}`)!.quaternion).applyQuaternion(hand)
      const wrapped = new THREE.Quaternion().setFromUnitVectors(current, target).multiply(hand)
      setWorld(`${side}_Finger0${n}`, hand.clone().slerp(wrapped, closed))
    }
  }

  return function pose(t: number): PoseInfo {
    const q = spineDeltas(torsoPitch(t))
    const bar = barAt(t)
    const hip = t < PHASE.atBar ? V(0, hipY(t), hipZ(t)) : hipForBar(bar, q, shoulderLead(t))
    rig.root.position.copy(hip).sub(hipBind).add(bind.get(rig.root.name)!.position)
    setWorld('Pelvis', q.pelvis) // Root stays upright; everything hangs off the pelvis.
    setWorld('Spine', q.spine); setWorld('Spine1', q.spine1); setWorld('Spine2', q.spine2)
    setWorld('Neck', q.neck); setWorld('Head', q.head)

    const info = { bar, joints: {} } as unknown as PoseInfo
    for (const side of ['L', 'R'] as const) {
      const sx = side === 'L' ? 1 : -1
      // Legs: solved down to an ankle that never moves.
      const hipJ = byName.get(`Bip01_${side}_Thigh`)!.getWorldPosition(V())
      const ankle = at(`${side}_Foot`)
      const toe = at(`${side}_Toe0`).clone().sub(ankle).setY(0).normalize()
      const knee = solveJoint(hipJ, ankle, thigh, shin, toe)
      const bindT = at(`${side}_Calf`).clone().sub(at(`${side}_Thigh`)), bindS = ankle.clone().sub(at(`${side}_Calf`))
      setWorld(`${side}_Thigh`, frameDelta(bindT, toe, knee.clone().sub(hipJ), toe))
      setWorld(`${side}_Calf`, frameDelta(bindS, toe, ankle.clone().sub(knee), toe))
      setWorld(`${side}_Foot`, new THREE.Quaternion())
      setWorld(`${side}_Toe0`, new THREE.Quaternion())

      // Arms: hang with gravity, then reach; from the grip on, the bar decides where the hands are.
      const w = smoother(0.1, PHASE.atBar, t)
      setWorld(`${side}_Clavicle`, clavicle(q, side, w))
      const sh = byName.get(`Bip01_${side}_UpperArm`)!.getWorldPosition(V())
      // Blend direction and length rather than position, so the arm never has to over-reach.
      const hang = V(sx * 0.075, -(upper + fore) * 0.972, 0.035)
      const grip = V(sx * GRIP_X, 0, 0).add(bar).add(wristFromBar).sub(sh)
      const length = THREE.MathUtils.lerp(hang.length(), Math.min(grip.length(), armLen), w)
      const wrist = hang.normalize().lerp(grip.normalize(), w)
      wrist.z += 0.06 * Math.sin(Math.PI * w) ** 2
      wrist.normalize().multiplyScalar(length).add(sh)
      const reach = sh.distanceTo(wrist) / (upper + fore)
      const elbow = solveJoint(sh, wrist, upper, fore, V(sx * 0.45, 0, -1))

      const handBind = bind.get(`Bip01_${side}_Hand`)!.quaternion
      const fingersB = V(1, 0, 0).applyQuaternion(handBind), palmB = V(0, 1, 0).applyQuaternion(handBind)
      const hangQ = frameDelta(fingersB, palmB, V(sx * 0.04, -1, 0.12), V(-sx, 0, -0.35))
      const gripQ = frameDelta(fingersB, palmB, V(0, -1, 0), V(0, 0, -1))
      const hand = hangQ.slerp(gripQ, w)

      const upB = at(`${side}_Forearm`).clone().sub(at(`${side}_UpperArm`)).normalize()
      const foB = at(`${side}_Hand`).clone().sub(at(`${side}_Forearm`)).normalize()
      const upD = elbow.clone().sub(sh).normalize(), foD = wrist.clone().sub(elbow).normalize()
      const swingU = new THREE.Quaternion().setFromUnitVectors(upB, upD)
      const swingF = new THREE.Quaternion().setFromUnitVectors(foB, foD)
      // Spread the hand's rotation along the arm so the wrist skin does not wring.
      const flat = (v: THREE.Vector3) => v.addScaledVector(foD, -v.dot(foD)).normalize()
      const from = flat(palmB.clone().applyQuaternion(swingF)), to = flat(palmB.clone().applyQuaternion(hand))
      const twist = Math.atan2(from.clone().cross(to).dot(foD), from.dot(to))
      setWorld(`${side}_UpperArm`, new THREE.Quaternion().setFromAxisAngle(upD, twist * 0.35).multiply(swingU))
      setWorld(`${side}_Forearm`, new THREE.Quaternion().setFromAxisAngle(foD, twist * 0.7).multiply(swingF))
      setWorld(`${side}_Hand`, hand)
      const closed = smoother(PHASE.atBar, PHASE.gripped, t)
      fingers(side, hand, (1 - closed) * (1 - 0.6 * w), closed)

      if (side === 'L') {
        info.joints = { hipL: hipJ, kneeL: knee, ankleL: ankle.clone(), shoulderL: sh, elbowL: elbow, wristL: wrist }
        info.legReach = hipJ.distanceTo(ankle) / (thigh + shin)
        info.armReach = reach
      }
    }
    return info
  }
}
