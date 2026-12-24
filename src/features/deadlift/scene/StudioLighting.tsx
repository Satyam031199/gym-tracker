import { Environment, Lightformer } from '@react-three/drei'
import { useTheme } from '../../../theme'

/** Bright studio: one key that casts the shadow, a soft fill, two gentle rims, and white walls for reflections. */
export function StudioLighting({ shadowSize }: { shadowSize: number }) {
  // Dark mode needs stronger rims to lift the charcoal kit off the backdrop.
  const dark = useTheme() === 'dark'
  return (
    <>
      <directionalLight
        position={[-1.5, 5, 4.4]} intensity={2.8} color="#fff6ec" castShadow
        shadow-mapSize={[shadowSize, shadowSize]} shadow-bias={-0.0003} shadow-normalBias={0.012} shadow-radius={6}
        shadow-camera-left={-2} shadow-camera-right={2} shadow-camera-top={2.2} shadow-camera-bottom={-1.6} shadow-camera-near={2} shadow-camera-far={12}
      />
      <directionalLight position={[3.4, 1.9, 5]} intensity={1} color="#fff3ea" />
      <directionalLight position={[4.4, 3, -3]} intensity={dark ? 5 : 2} color="#e8efff" />
      <directionalLight position={[-4, 2.8, -3.4]} intensity={dark ? 4 : 1.6} color="#ffffff" />
      <Environment resolution={256} frames={1} environmentIntensity={0.85}>
        <color attach="background" args={['#8d9499']} />
        <Lightformer form="rect" intensity={3} position={[-4, 4, 3]} scale={[3, 4, 1]} target={[0, 1, 0]} />
        <Lightformer form="rect" intensity={2.2} position={[5, 2.5, -1]} scale={[1.2, 5, 1]} target={[0, 1, 0]} />
        <Lightformer form="rect" intensity={1.6} position={[0, 6, 0]} scale={[6, 2, 1]} target={[0, 0, 0]} />
      </Environment>
    </>
  )
}
