import sharp from 'sharp'
import { readTga } from './tga'
await Promise.all(['body_color', 'head_color', 'body_specular', 'body_normal'].map(async (n) => {
  const t = readTga(`assets-src/m026_${n}.tga`)
  await sharp(t.data, { raw: { width: t.width, height: t.height, channels: 4 } }).removeAlpha().resize(1024).jpeg().toFile(`.review/tex_${n}.jpg`)
}))
console.log('textures ok')
