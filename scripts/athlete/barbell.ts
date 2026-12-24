import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { BAR_RADIUS } from './deadlift/pose'

type Pt = [x: number, r: number]
/** Lathe a profile (distance along the bar, radius) around the bar's axis. */
const turned = (pts: Pt[], segments = 72, uv: [number, number] = [1, 1]) => {
  const g = new THREE.LatheGeometry(pts.map(([x, r]) => new THREE.Vector2(r, x)), segments).toNonIndexed()
  g.computeVertexNormals()
  smoothAround(g)
  const t = g.attributes.uv
  for (let i = 0; i < t.count; i++) t.setXY(i, t.getX(i) * uv[0], t.getY(i) * uv[1])
  return g.rotateZ(-Math.PI / 2)
}
/** Round around the axis, crisp along the profile. */
function smoothAround(g: THREE.BufferGeometry) {
  const p = g.attributes.position, n = g.attributes.normal
  for (let f = 0; f < p.count; f += 3) {
    let rad = 0, ax = 0
    for (let k = 0; k < 3; k++) {
      const i = f + k, r = Math.hypot(p.getX(i), p.getZ(i)) || 1
      rad += (n.getX(i) * p.getX(i) + n.getZ(i) * p.getZ(i)) / r; ax += n.getY(i)
    }
    const l = Math.hypot(rad, ax) || 1
    for (let k = 0; k < 3; k++) {
      const i = f + k, r = Math.hypot(p.getX(i), p.getZ(i)) || 1
      n.setXYZ(i, (p.getX(i) / r) * rad / l, ax / l, (p.getZ(i) / r) * rad / l)
    }
  }
}
const mirror = (g: THREE.BufferGeometry) => [g, g.clone().rotateY(Math.PI)]

const plate = (x: number, w: number, R: number): Pt[] => {
  const b = 0.004, a = x, z = x + w
  return [[a, 0.026], [a, 0.07], [a + 0.006, 0.076], [a + 0.006, R - 0.045], [a, R - 0.038], [a, R - b], [a + b, R], [z - b, R], [z, R - b], [z, R - 0.038], [z - 0.006, R - 0.045], [z - 0.006, 0.076], [z, 0.07], [z, 0.026]]
}

export interface BarbellPart { name: string; geometry: THREE.BufferGeometry; color: [number, number, number]; metalness: number; roughness: number; knurl?: boolean }

/** 20 kg men's bar with 3 × 25 kg and 1 × 5 kg per side: 180 kg. Centred on the origin, along X. */
export function buildBarbell(): BarbellPart[] {
  const r = BAR_RADIUS, sleeve = 0.025, inner = 0.655
  const steel: THREE.BufferGeometry[] = [], knurl: THREE.BufferGeometry[] = [], black: THREE.BufferGeometry[] = [], red: THREE.BufferGeometry[] = [], pale: THREE.BufferGeometry[] = []
  steel.push(turned([[-0.12, r], [0.12, r]], 32))
  knurl.push(...mirror(turned([[0.12, r], [0.56, r]], 32, [5, 22])))
  steel.push(...mirror(turned([[0.56, r], [inner, r]], 32)))
  steel.push(...mirror(turned([[inner - 0.03, r], [inner - 0.03, 0.036], [inner - 0.027, 0.039], [inner - 0.003, 0.039], [inner, 0.036], [inner, sleeve], [1.097, sleeve], [1.1, sleeve - 0.003], [1.1, 0]], 40)))
  let x = inner
  for (let i = 0; i < 3; i++) {
    const w = 0.063
    black.push(...mirror(turned(plate(x, w, 0.225), 96)))
    // A thin red band in the recessed face of each 25 kg plate.
    for (const [face, d] of [[x + 0.0055, -1], [x + w - 0.0055, 1]] as const) {
      const ring: Pt[] = d > 0 ? [[face, 0.172], [face, 0.15]] : [[face, 0.15], [face, 0.172]]
      red.push(...mirror(turned(ring, 96)))
    }
    steel.push(...mirror(turned([[x - 0.0005, 0.026], [x - 0.0005, 0.05], [x + w + 0.0005, 0.05], [x + w + 0.0005, 0.026]], 48)))
    x += w + 0.0015
  }
  pale.push(...mirror(turned(plate(x, 0.026, 0.115), 72)))
  x += 0.028
  steel.push(...mirror(turned([[x, sleeve], [x, 0.043], [x + 0.003, 0.046], [x + 0.042, 0.046], [x + 0.045, 0.043], [x + 0.045, sleeve]], 48)))
  return [
    { name: 'Steel', geometry: mergeGeometries(steel), color: [0.62, 0.63, 0.65], metalness: 1, roughness: 0.28 },
    { name: 'Knurl', geometry: mergeGeometries(knurl), color: [0.55, 0.56, 0.58], metalness: 1, roughness: 0.42, knurl: true },
    { name: 'Rubber', geometry: mergeGeometries(black), color: [0.018, 0.018, 0.02], metalness: 0, roughness: 0.62 },
    { name: 'PlateRed', geometry: mergeGeometries(red), color: [0.62, 0.02, 0.025], metalness: 0, roughness: 0.5 },
    { name: 'Plate5', geometry: mergeGeometries(pale), color: [0.5, 0.5, 0.5], metalness: 0, roughness: 0.5 },
  ]
}
