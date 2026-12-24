import * as THREE from 'three'
import { loadFbx } from './load-fbx'
const g = loadFbx('assets-src/Sports_Male_04.fbx')
const f = (v: THREE.Vector3) => v.toArray().map((n) => n.toFixed(2)).join(', ')
console.log('root scale', f(g.scale), 'anims', g.animations.length)
g.traverse((o: any) => {
  if (o.isMesh) {
    const p = o.geometry.attributes.position
    const box = new THREE.Box3().setFromObject(o)
    console.log('MESH', o.name, 'skinned', !!o.isSkinnedMesh, 'verts', p.count, 'idx', !!o.geometry.index, 'groups', JSON.stringify(o.geometry.groups), 'mats', [].concat(o.material).map((m: any) => m.name), 'bones', o.skeleton?.bones.length, 'box', f(box.min), '|', f(box.max))
  }
})
const seen: Record<string, number> = {}
g.traverse((o: any) => {
  if (!o.isBone) return
  seen[o.name] = (seen[o.name] ?? 0) + 1
  if (/Finger[2-4]|Mouth|Eye|Lip|lip|Cheek|Mass|Canin|Tongue|Nose/.test(o.name)) return
  const p = o.getWorldPosition(new THREE.Vector3())
  const x = new THREE.Vector3(1, 0, 0).transformDirection(o.matrixWorld), y = new THREE.Vector3(0, 1, 0).transformDirection(o.matrixWorld), z = new THREE.Vector3(0, 0, 1).transformDirection(o.matrixWorld)
  console.log(o.name.padEnd(20), 'parent', (o.parent?.name ?? '').padEnd(18), 'pos', f(p), ' X', f(x), ' Y', f(y), ' Z', f(z))
})
console.log('dupes', Object.entries(seen).filter(([, n]) => n > 1).length)
