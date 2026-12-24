import sharp from 'sharp'
/** Combine review screenshots: tsx scripts/sheet.ts <prefix> <columns> <cell width> <cell height> <stops…> */
const [prefix, cols, w, h, ...stops] = process.argv.slice(2)
const C = +cols, W = +w, H = +h
const cells = await Promise.all(stops.map((s) => sharp(`.review/${prefix}-${s.padStart(3, '0')}.png`).resize(W, H).toBuffer()))
await sharp({ create: { width: C * W, height: Math.ceil(stops.length / C) * H, channels: 3, background: '#000' } })
  .composite(cells.map((input, i) => ({ input, left: (i % C) * W, top: Math.floor(i / C) * H }))).png().toFile(`.review/sheet-${prefix}.png`)
