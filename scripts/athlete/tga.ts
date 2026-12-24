import { readFileSync } from 'node:fs'
import { TGALoader } from 'three/examples/jsm/loaders/TGALoader.js'

export interface RawImage { data: Uint8Array; width: number; height: number }

/** Decode a TGA to top-left-origin RGBA. */
export function readTga(path: string): RawImage {
  const buf = readFileSync(path)
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer
  const t = new TGALoader().parse(ab) as unknown as RawImage
  return { data: new Uint8Array(t.data), width: t.width, height: t.height }
}
