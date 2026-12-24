import sharp from 'sharp'
import { readTga, type RawImage } from './tga'

const lum = (d: Uint8Array, i: number) => (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255
const webp = (img: RawImage, size: number, quality: number) =>
  sharp(img.data, { raw: { width: img.width, height: img.height, channels: 4 } }).removeAlpha().resize(size, size, { kernel: 'lanczos3' }).webp({ quality, smartSubsample: true }).toBuffer()

/** Recolour the kit to charcoal in place and record which texels are cloth. */
function restyle(img: RawImage): Uint8Array {
  const { data: d, width: W, height: H } = img
  const cloth = new Uint8Array(W * H)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const p = y * W + x, i = p * 4, u = x / W, v = y / H
    const l = lum(d, i)
    const side = u < 0.31 || u > 0.69
    const shirt = d[i + 2] > d[i] * 1.18 && d[i + 2] > 24 && !side
    const shorts = side && v < 0.1905
    const socks = side && v > 0.428 && v < 0.5 && Math.abs(d[i] - d[i + 2]) < 22
    const shoes = v > 0.86 && u > 0.2 && u < 0.8 && Math.abs(d[i] - d[i + 2]) < 40
    if (shirt) {
      const c = 20 + 175 * l
      d[i] = c; d[i + 1] = c * 1.01; d[i + 2] = c * 1.05; cloth[p] = 255
    } else if (shorts) {
      const c = 10 + 34 * l ** 2.2
      d[i] = c; d[i + 1] = c; d[i + 2] = c * 1.05; cloth[p] = 255
    } else if (socks) {
      const c = 10 + 30 * l
      d[i] = c; d[i + 1] = c; d[i + 2] = c; cloth[p] = 255
    } else if (shoes) {
      d[i] *= 0.62; d[i + 1] *= 0.62; d[i + 2] *= 0.63; cloth[p] = 128
    }
  }
  return cloth
}

/** glTF packs roughness in green and metalness in blue. */
function roughness(spec: RawImage, cloth?: Uint8Array): RawImage {
  const data = new Uint8Array(spec.data.length)
  for (let p = 0; p < spec.width * spec.height; p++) {
    const s = lum(spec.data, p * 4)
    const skin = Math.min(0.78, Math.max(0.4, 0.72 - s * 1.9))
    const r = cloth?.[p] === 255 ? 0.9 : cloth?.[p] === 128 ? 0.55 : skin
    data.set([255, r * 255, 0, 255], p * 4)
  }
  return { data, width: spec.width, height: spec.height }
}

export async function buildTextures(dir = 'assets-src') {
  const [bc, bn, bs, hc, hn, hs] = ['body_color', 'body_normal', 'body_specular', 'head_color', 'head_normal', 'head_specular'].map((n) => readTga(`${dir}/m026_${n}.tga`))
  const cloth = restyle(bc)
  const [bodyColor, bodyNormal, bodyRough, headColor, headNormal, headRough, knurl] = await Promise.all([
    webp(bc, 2048, 86), webp(bn, 2048, 88), webp(roughness(bs, cloth), 1024, 80),
    webp(hc, 2048, 86), webp(hn, 1024, 88), webp(roughness(hs), 1024, 80), knurling(),
  ])
  return { bodyColor, bodyNormal, bodyRough, headColor, headNormal, headRough, knurl }
}

/** Tiling diamond knurl as a normal map. */
function knurling() {
  const n = 128, data = new Uint8Array(n * n * 4)
  const h = (x: number, y: number) => Math.abs(((x + y) / 32) % 1 - 0.5) + Math.abs((((x - y) / 32) % 1 + 1) % 1 - 0.5)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = (h(x + 1, y) - h(x + n - 1, y)) * 5, dy = (h(x, y + 1) - h(x, y + n - 1)) * 5
    const l = Math.hypot(dx, dy, 1)
    data.set([(-dx / l * 0.5 + 0.5) * 255, (dy / l * 0.5 + 0.5) * 255, (1 / l * 0.5 + 0.5) * 255, 255], (y * n + x) * 4)
  }
  return sharp(data, { raw: { width: n, height: n, channels: 4 } }).removeAlpha().webp({ quality: 90 }).toBuffer()
}
