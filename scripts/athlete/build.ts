import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { Accessor, Document, NodeIO, type Material, type Node, type Primitive } from '@gltf-transform/core'
import { EXTMeshoptCompression, EXTTextureWebP, KHRMeshQuantization } from '@gltf-transform/extensions'
import { meshopt, prune, resample, weld } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
import * as THREE from 'three'
import { bakeClip } from './bake'
import { buildBarbell } from './barbell'
import { finishBody } from './geometry'
import { buildRig } from './rig'
import { buildTextures } from './textures'

const OUT = 'public/models/deadlift.glb'
const t0 = Date.now()
const texturesReady = buildTextures()
const rig = buildRig()
finishBody(rig)
const clip = bakeClip(rig)
clip.apply(0)

const doc = new Document()
doc.getRoot().getAsset().copyright = 'Character: Microsoft Rocketbox Avatar Library, (c) 2020 Microsoft, MIT License. Modified.'
const buffer = doc.createBuffer()
const scene = doc.createScene('Deadlift')
const acc = (array: Float32Array | Uint16Array | Uint32Array, type: Parameters<Accessor['setType']>[0]) => doc.createAccessor().setArray(array as Float32Array<ArrayBuffer>).setType(type).setBuffer(buffer)

const tex = await texturesReady
const image = (name: string, data: Buffer) => doc.createTexture(name).setImage(new Uint8Array(data)).setMimeType('image/webp')
const skin = (name: string, color: Buffer, normal: Buffer, rough: Buffer) => doc.createMaterial(name)
  .setBaseColorTexture(image(`${name}Color`, color)).setNormalTexture(image(`${name}Normal`, normal))
  .setMetallicRoughnessTexture(image(`${name}Rough`, rough)).setMetallicFactor(0).setRoughnessFactor(1)
const materials = [skin('Body', tex.bodyColor, tex.bodyNormal, tex.bodyRough), skin('Head', tex.headColor, tex.headNormal, tex.headRough).setNormalScale(0.5)]

const prim = (g: THREE.BufferGeometry, material: Material): Primitive => {
  const p = doc.createPrimitive().setMaterial(material)
  p.setAttribute('POSITION', acc(new Float32Array(g.attributes.position.array), 'VEC3'))
  p.setAttribute('NORMAL', acc(new Float32Array(g.attributes.normal.array), 'VEC3'))
  const uv = new Float32Array(g.attributes.uv.array)
  for (let i = 1; i < uv.length; i += 2) uv[i] = 1 - uv[i] // glTF puts the UV origin at the top left.
  p.setAttribute('TEXCOORD_0', acc(uv, 'VEC2'))
  return p
}

const nodes = new Map<string, Node>()
const makeNode = (b: THREE.Bone): Node => {
  const n = doc.createNode(b.name).setTranslation(b.position.toArray()).setRotation(b.quaternion.toArray() as [number, number, number, number])
  nodes.set(b.name, n)
  for (const c of b.children) n.addChild(makeNode(c as THREE.Bone))
  return n
}
scene.addChild(makeNode(rig.root))

const g = rig.geometry, index = g.index!.array
const body = doc.createMesh('Athlete')
materials.forEach((m, k) => {
  const p = prim(g, m)
  p.setAttribute('JOINTS_0', acc(new Uint16Array(g.attributes.skinIndex.array), 'VEC4'))
  p.setAttribute('WEIGHTS_0', acc(new Float32Array(g.attributes.skinWeight.array), 'VEC4'))
  const tris: number[] = []
  for (let i = 0; i < index.length; i += 3) if (Math.round(g.attributes.mat.getX(index[i])) === k) tris.push(index[i], index[i + 1], index[i + 2])
  p.setIndices(acc(new Uint32Array(tris), 'SCALAR'))
  body.addPrimitive(p)
})
const ibm = new Float32Array(rig.inverses.length * 16)
rig.inverses.forEach((m, i) => m.toArray(ibm, i * 16))
const glSkin = doc.createSkin('Athlete').setInverseBindMatrices(acc(ibm, 'MAT4')).setSkeleton(nodes.get(rig.root.name)!)
rig.bones.forEach((b) => glSkin.addJoint(nodes.get(b.name)!))
scene.addChild(doc.createNode('Athlete').setMesh(body).setSkin(glSkin))

const bar = doc.createNode('Barbell').setTranslation(clip.apply(0).toArray())
const barMesh = doc.createMesh('Barbell')
const knurl = image('Knurl', tex.knurl)
for (const part of buildBarbell()) {
  const m = doc.createMaterial(part.name).setBaseColorFactor([...part.color, 1]).setMetallicFactor(part.metalness).setRoughnessFactor(part.roughness)
  if (part.knurl) m.setNormalTexture(knurl)
  barMesh.addPrimitive(prim(part.geometry, m))
}
bar.setMesh(barMesh)
scene.addChild(bar)

const anim = doc.createAnimation('Deadlift')
const times = acc(clip.times, 'SCALAR')
const track = (node: Node, path: 'rotation' | 'translation', values: Float32Array) => {
  const s = doc.createAnimationSampler().setInput(times).setOutput(acc(values, path === 'rotation' ? 'VEC4' : 'VEC3')).setInterpolation('LINEAR')
  anim.addSampler(s).addChannel(doc.createAnimationChannel().setTargetNode(node).setTargetPath(path).setSampler(s))
}
for (const [name, q] of clip.rotations) {
  const still = !q.some((v, i) => Math.abs(v - q[i % 4]) > 1e-6)
  if (!still) track(nodes.get(name)!, 'rotation', q)
}
track(nodes.get(rig.root.name)!, 'translation', clip.rootPosition)
track(bar, 'translation', clip.barPosition)

doc.createExtension(EXTTextureWebP).setRequired(true)
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready])
await doc.transform(weld(), resample({ tolerance: 1e-5 }), prune({ keepLeaves: true, keepAttributes: false }), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 16, quantizeNormal: 12, quantizeTexcoord: 14 }))
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, EXTTextureWebP, KHRMeshQuantization]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder })
mkdirSync('public/models', { recursive: true })
await io.write(OUT, doc)
writeFileSync('public/models/LICENSE-rocketbox.txt', `The athlete in deadlift.glb is adapted from "Sports_Male_04" in the Microsoft Rocketbox Avatar Library\nhttps://github.com/microsoft/Microsoft-Rocketbox\nChanges: new rig hierarchy, body shape, kit colours, smoothing, deadlift animation and barbell.\n\n${readFileSync('assets-src/LICENSE.md', 'utf8')}`)
console.log(`${OUT}  ${(statSync(OUT).size / 1024 / 1024).toFixed(2)} MB  ${index.length / 3} body triangles  ${((Date.now() - t0) / 1000).toFixed(1)}s`)
