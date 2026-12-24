import { readFileSync } from 'node:fs'
import * as THREE from 'three'
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js'

/** Parse the FBX in Node. Textures are handled separately, so image loading is stubbed. */
export function loadFbx(path: string): THREE.Group {
  const g = globalThis as Record<string, unknown>
  g.window ??= globalThis
  g.document ??= {
    createElementNS: () => ({ addEventListener() {}, removeEventListener() {}, set src(_: string) {} }),
  }
  const buf = readFileSync(path)
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer
  const group = new FBXLoader().parse(ab, '')
  group.updateMatrixWorld(true)
  return group
}
