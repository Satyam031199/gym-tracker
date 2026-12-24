import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { useTheme } from '../../../theme'

/** Catches shadows only, so the page backdrop runs under the athlete with no horizon line. */
export function Floor() {
  const dark = useTheme() === 'dark'
  const contact = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 256
    const x = c.getContext('2d')!
    const g = x.createRadialGradient(128, 128, 0, 128, 128, 128)
    for (let i = 0; i <= 12; i++) {
      const r = i / 12
      g.addColorStop(r, `rgba(28,34,40,${0.5 * (0.5 + 0.5 * Math.cos(Math.PI * r)) ** 2})`)
    }
    x.fillStyle = g
    x.fillRect(0, 0, 256, 256)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [])
  useEffect(() => () => contact.dispose(), [contact])
  return (
    <group rotation-x={-Math.PI / 2}>
      <mesh receiveShadow>
        <planeGeometry args={[9, 9]} />
        <shadowMaterial color={dark ? '#000000' : '#1c2228'} opacity={dark ? 0.45 : 0.32} />
      </mesh>
      {/* Soft darkening under the feet, which a single hard shadow does not give. */}
      <mesh position={[0, 0.02, 0.002]} renderOrder={1}>
        <planeGeometry args={[1.5, 1.1]} />
        <meshBasicMaterial map={contact} transparent depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  )
}
