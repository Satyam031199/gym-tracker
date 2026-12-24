import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { loadFbx } from './load-fbx'

const CM = 0.01

/** Bones whose Rocketbox parent would transfer the wrong motion, and the parent they should have. */
const REPARENT: Record<string, string> = {
  Bip01_L_Thigh: 'Bip01_Pelvis',
  Bip01_R_Thigh: 'Bip01_Pelvis',
  Bip01_L_Clavicle: 'Bip01_Spine2',
  Bip01_R_Clavicle: 'Bip01_Spine2',
}

export interface BindBone { position: THREE.Vector3; quaternion: THREE.Quaternion }

export interface Rig {
  root: THREE.Bone
  bones: THREE.Bone[]
  byName: Map<string, THREE.Bone>
  /** World-space bind transform of every bone, in metres. */
  bind: Map<string, BindBone>
  inverses: THREE.Matrix4[]
  /** Indexed, in metres, bind pose, soles at y = 0. Group 0 = body, 1 = head. */
  geometry: THREE.BufferGeometry
}

/** Rebuild the FBX character as a clean, metre-scaled skeleton and mesh. */
export function buildRig(path = 'assets-src/Sports_Male_04.fbx'): Rig {
  const group = loadFbx(path)
  let mesh!: THREE.SkinnedMesh
  group.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) mesh = o as THREE.SkinnedMesh })

  let src = mesh.geometry.clone().applyMatrix4(mesh.bindMatrix)
  src.scale(CM, CM, CM)
  src.computeBoundingBox()
  const floor = src.boundingBox!.min.y
  src.translate(0, -floor, 0)

  const bind = new Map<string, BindBone>()
  const bones: THREE.Bone[] = []
  const byName = new Map<string, THREE.Bone>()
  mesh.skeleton.bones.forEach((b, i) => {
    const m = mesh.skeleton.boneInverses[i].clone().invert()
    const position = new THREE.Vector3(), quaternion = new THREE.Quaternion()
    m.decompose(position, quaternion, new THREE.Vector3())
    position.multiplyScalar(CM)
    position.y -= floor
    bind.set(b.name, { position, quaternion: quaternion.normalize() })
    const nb = new THREE.Bone()
    nb.name = b.name
    bones.push(nb)
    byName.set(b.name, nb)
  })

  let root!: THREE.Bone
  mesh.skeleton.bones.forEach((b) => {
    const nb = byName.get(b.name)!
    let parentName = REPARENT[b.name]
    if (!parentName) {
      let p = b.parent
      while (p && !byName.has(p.name)) p = p.parent
      parentName = p?.name ?? ''
    }
    const parent = byName.get(parentName)
    if (parent) parent.add(nb)
    else root = nb
  })
  for (const b of bones) {
    const w = bind.get(b.name)!
    const p = b.parent && bind.get(b.parent.name)
    if (!p) { b.position.copy(w.position); b.quaternion.copy(w.quaternion); continue }
    const inv = p.quaternion.clone().invert()
    b.position.copy(w.position).sub(p.position).applyQuaternion(inv)
    b.quaternion.copy(inv).multiply(w.quaternion)
  }
  root.updateMatrixWorld(true)
  const inverses = bones.map((b) => b.matrixWorld.clone().invert())

  // Material index per vertex survives the merge as an attribute, so UV islands never mix.
  const mat = new Float32Array(src.attributes.position.count)
  for (const g of src.groups) mat.fill(g.materialIndex ?? 0, g.start, g.start + g.count)
  src.setAttribute('mat', new THREE.BufferAttribute(mat, 1))
  src.clearGroups()
  for (const k of Object.keys(src.attributes)) {
    if (!['position', 'normal', 'uv', 'skinIndex', 'skinWeight', 'mat'].includes(k)) src.deleteAttribute(k)
  }
  src = mergeVertices(src, 1e-6)
  return { root, bones, byName, bind, inverses, geometry: src }
}
