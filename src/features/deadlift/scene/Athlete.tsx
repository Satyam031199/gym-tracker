import { useFrame, useLoader, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { Progress } from '../progress'

export const MODEL_URL = '/models/deadlift.glb'
/** Used for the loading bar when the server does not send a length. */
const APPROX_BYTES = 2_050_000

interface Props { progress: Progress; onReady: () => void; onLoad: (fraction: number) => void }

export function Athlete({ progress, onReady, onLoad }: Props) {
  const gltf = useLoader(GLTFLoader, MODEL_URL, (l) => l.setMeshoptDecoder(MeshoptDecoder), (e) => onLoad(Math.min(1, e.loaded / (e.total || APPROX_BYTES))))
  const { gl, invalidate } = useThree()

  const { mixer, action, end } = useMemo(() => {
    const clip = THREE.AnimationClip.findByName(gltf.animations, 'Deadlift')
    if (!clip) throw new Error('deadlift.glb has no "Deadlift" clip')
    const mixer = new THREE.AnimationMixer(gltf.scene)
    const action = mixer.clipAction(clip)
    action.setLoop(THREE.LoopOnce, 1).clampWhenFinished = true
    return { mixer, action, end: clip.duration - 1e-4 }
  }, [gltf])

  useEffect(() => {
    const maxAniso = Math.min(8, gl.capabilities.getMaxAnisotropy())
    gltf.scene.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      m.castShadow = m.receiveShadow = true
      m.frustumCulled = false
      const mat = m.material as THREE.MeshStandardMaterial
      for (const t of [mat.map, mat.normalMap]) if (t) t.anisotropy = maxAniso
    })
    invalidate()
    const id = requestAnimationFrame(onReady)
    return () => { cancelAnimationFrame(id) }
  }, [gltf, gl, invalidate, onReady])
  useEffect(() => {
    action.reset().play()
    invalidate()
    return () => { mixer.stopAllAction() }
  }, [mixer, action, invalidate])

  useFrame(({ camera }) => {
    action.paused = true
    action.time = THREE.MathUtils.clamp(progress.value, 0, 1) * end
    mixer.update(0)
    if (process.env.NODE_ENV !== 'production') expose(gltf.scene, camera, progress.value)
  })

  return <primitive object={gltf.scene} />
}

/** Lets browser tests read the rendered pose. Stripped from production builds. */
function expose(scene: THREE.Object3D, camera: THREE.Camera, p: number) {
  const at = (n: string) => scene.getObjectByName(n)!.getWorldPosition(new THREE.Vector3()).toArray()
  scene.updateMatrixWorld(true)
  const w = window as unknown as { __lift: unknown; __frames?: number }
  w.__frames = (w.__frames ?? 0) + 1
  ;(window as unknown as { __scene: unknown }).__scene = scene
  ;(window as unknown as { __camera: unknown }).__camera = camera
  w.__lift = { p, bar: at('Barbell'), hand: at('Bip01_L_Hand'), foot: at('Bip01_L_Foot'), head: at('Bip01_Head') }
}
