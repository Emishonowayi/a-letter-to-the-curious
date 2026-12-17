// Standalone substitutes for artwork, type and audio from the hosted demo.
const svg = (w, h, body) =>
  Buffer.from(
    `<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`,
  )
const paper = svg(
  444,
  612,
  `
<defs><linearGradient id="fold" x2="0" y2="1">
 <stop stop-color="#fff"/><stop offset=".48" stop-color="#d6bc83"/>
 <stop offset=".55" stop-color="#9a784d"/><stop offset=".68" stop-color="#fff"/>
</linearGradient></defs>
<rect width="444" height="612" fill="#f7f1df"/>
<path d="M0 216h444v15H0zM0 437h444v15H0z" fill="url(#fold)"/>`,
)

const wax = svg(
  320,
  320,
  `
<defs>
 <radialGradient id="disc" cx=".39" cy=".63" r=".64">
 <stop stop-color="#d24931"/><stop offset=".56" stop-color="#a01813"/>
 <stop offset=".61" stop-color="#6a090a"/><stop offset=".65" stop-color="#ffad71"/>
 <stop offset=".7" stop-color="#a1170d"/><stop offset=".83" stop-color="#d2381e"/>
 <stop offset="1" stop-color="#630608"/></radialGradient>
</defs>
<path fill="url(#disc)" stroke="#781311" stroke-width="3" d="M158 28C223 18 288 72 291 140Q302 178 278 207C256 263 215 285 161 289Q114 308 84 269C30 241 18 183 30 137Q16 82 75 61Q108 22 158 28Z"/>
<circle cx="160" cy="160" r="103" fill="none" stroke="#690d09" stroke-width="7"/>
<circle cx="159" cy="158" r="105" fill="none" stroke="#ff9569" stroke-width="3"/>
<circle cx="160" cy="160" r="88" fill="none" stroke="#8a160d" stroke-width="2"/>
<path d="M50 115Q68 65 122 49M207 273Q243 257 260 221" fill="none" stroke="#ffba80" stroke-width="5" stroke-linecap="round"/>`,
)
const initial = svg(
  70,
  90,
  `<g fill="none" stroke-linecap="round" stroke-width="6">
<path id="e" d="M56 24C58 2 12 17 27 37L39 43C13 43 4 81 36 78Q53 77 60 62" stroke="#ed8355"/>
<use href="#e" y="-3" stroke="#710c0a"/></g>`,
)

function blossom(x, y, size) {
  const petals = Array.from(
    { length: 8 },
    (_, i) =>
      `<ellipse ry="9" rx="3.4" cy="-7" fill="${i % 2 ? '#cc974a' : '#e0b168'}" transform="rotate(${45 * i})"/>`,
  ).join('')
  return `<g transform="translate(${x} ${y}) scale(${size})">${petals}<circle r="4" fill="#77522d"/></g>`
}
const flowers = svg(
  180,
  180,
  `
<path d="M87 158Q83 60 116 36M90 155Q82 86 53 59M86 125Q103 77 132 73" stroke="#615537" stroke-width="2" fill="none"/>
<path fill="#807b50" d="M85 119Q56 113 54 88Q77 93 85 119M93 93Q113 80 112 60Q92 71 93 93M91 131Q114 105 126 111Q118 130 91 131"/>
${blossom(116, 36, 1)}${blossom(53, 59, 0.85)}${blossom(132, 73, 0.6)}
<path d="M59 127l57 -4 1 16 -56 4Z" fill="#bc9d76" opacity=".72"/>`,
)

// Generate a repeatable mono PCM track, with two rustles timed to the flaps.
function rustle() {
  const rate = 22050,
    frames = Math.round(rate * 1.93)
  const wav = Buffer.alloc(44 + frames * 2)
  wav.write('RIFF')
  wav.writeUInt32LE(wav.length - 8, 4)
  wav.write('WAVEfmt ', 8)
  wav.writeUInt32LE(16, 16)
  wav.writeUInt16LE(1, 20)
  wav.writeUInt16LE(1, 22)
  wav.writeUInt32LE(rate, 24)
  wav.writeUInt32LE(rate * 2, 28)
  wav.writeUInt16LE(2, 32)
  wav.writeUInt16LE(16, 34)
  wav.write('data', 36)
  wav.writeUInt32LE(frames * 2, 40)
  let seed = 17,
    previous = 0
  for (let i = 0; i < frames; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const t = i / rate
    const pulse = (center, width) => Math.exp(-(((t - center) / width) ** 2))
    const envelope =
      0.19 * pulse(0.64, 0.13) +
      0.48 * pulse(0.96, 0.1) +
      0.36 * pulse(1.14, 0.07) +
      0.14 * pulse(1.43, 0.12)
    previous = previous * 0.61 + (seed / 4294967296 - 0.5) * 0.39
    wav.writeInt16LE(
      Math.round(26000 * previous * envelope * (0.8 + 0.2 * Math.sin(t * 96))),
      44 + i * 2,
    )
  }
  return wav
}
module.exports = {
  'paper.png': paper,
  'wax.png': wax,
  'E.svg': initial,
  'flower.png': flowers,
  'rustle.mp3': rustle(),
}
