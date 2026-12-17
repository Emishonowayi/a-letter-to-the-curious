const fs = require('node:fs')
const esbuild = require('esbuild')
const fallback = require('./materials.cjs')
const demo = process.argv.includes('--demo')
const code = esbuild.buildSync({
  entryPoints: ['letter.js'],
  bundle: true,
  minify: true,
  write: false,
}).outputFiles[0].text
let html = fs
  .readFileSync('template.html', 'utf8')
  .replace('/*BUNDLE*/', () => code.replaceAll('</script', '<\\/script'))
const mime = {
  mp3: 'audio/mpeg',
  png: 'image/png',
  svg: 'image/svg+xml',
  ttf: 'font/ttf',
  woff2: 'font/woff2',
}
for (const file of [...Object.keys(fallback), 'caveat.woff2', 'title.ttf']) {
  const path = 'assets/' + file
  const original = fs.existsSync(path)
  if (!original && file === 'title.ttf') {
    html = html
      .replace('@font-face{font-family:Moon;src:url(assets/title.ttf)}', '')
      .replaceAll('56px Moon', '42px Caveat')
    continue
  }
  const bytes = original ? fs.readFileSync(path) : fallback[file]
  const type = original
    ? mime[file.split('.').pop()]
    : file.endsWith('.mp3')
      ? 'audio/wav'
      : 'image/svg+xml'
  html = html.replaceAll(
    path,
    'data:' + type + ';base64,' + bytes.toString('base64'),
  )
}
if (demo) html = html.replace('<button id="tools"', '<button hidden id="tools"')
fs.mkdirSync('dist', { recursive: true })
fs.writeFileSync('dist/index.html', html)
