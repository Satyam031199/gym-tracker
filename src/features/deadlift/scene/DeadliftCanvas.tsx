import { Canvas, useThree } from '@react-three/fiber'
import { Suspense, useEffect } from 'react'
import type { Band } from '../band'
import type { Progress } from '../progress'
import { Athlete } from './Athlete'
import { CameraRig } from './CameraRig'
import { Floor } from './Floor'
import { StudioLighting } from './StudioLighting'

interface Props { progress: Progress; band: Band; onReady: () => void; onError: () => void; onLoad: (fraction: number) => void }

/** Render only when the lift moves, and hand over to the fallback if the GPU drops the context. */
function RenderControl({ progress, onError }: Pick<Props, 'progress' | 'onError'>) {
  const advance = useThree((s) => s.advance)
  const canvas = useThree((s) => s.gl.domElement)
  // Draw inside the scroll update itself. Queuing a frame instead lands one tick late and halves the frame rate.
  useEffect(() => progress.subscribe(() => advance(performance.now())), [progress, advance])
  useEffect(() => {
    let live = true
    const lost = () => { if (live) onError() }
    canvas.addEventListener('webglcontextlost', lost)
    return () => { live = false; canvas.removeEventListener('webglcontextlost', lost) }
  }, [canvas, onError])
  return null
}

export default function DeadliftCanvas({ progress, band, onReady, onError, onLoad }: Props) {
  const small = matchMedia('(max-width: 767px)').matches
  return (
    <Canvas frameloop="demand" shadows="percentage" dpr={[1, small ? 1.75 : 2]} camera={{ fov: 26, near: 0.5, far: 40 }} gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }} role="img" aria-label="A 3D athlete performing a deadlift as you scroll">
      <RenderControl progress={progress} onError={onError} />
      <CameraRig progress={progress} band={band} />
      <StudioLighting shadowSize={small ? 1024 : 2048} />
      <Suspense fallback={null}><Athlete progress={progress} onReady={onReady} onLoad={onLoad} /></Suspense>
      <Floor />
    </Canvas>
  )
}
