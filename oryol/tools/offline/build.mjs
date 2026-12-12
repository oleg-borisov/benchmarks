/**
 * Generate an ordinary file://-safe browser edition without a second copy
 * of the texture collection. Run from oryol/ after the normal Vite build.
 */
import { build } from 'esbuild'
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'

if (!process.argv[2]) throw Error('Usage: node tools/offline/build.mjs NEW_OUTPUT_DIRECTORY')
const target = resolve(process.argv[2])
mkdirSync(target)
const read = (file) => readFileSync('dist/' + file)
const save = (file, data) => {
  const output = resolve(target, file)
  mkdirSync(dirname(output), { recursive: true })
  writeFileSync(output, data)
}
const html = (path) => read(path).toString().replaceAll('href="./"', 'href="./index.html"')
const media = {},
  map = {}
const mime = {
  webp: 'image/webp',
  jpg: 'image/jpeg',
  png: 'image/png',
  bin: 'application/octet-stream',
  json: 'application/json',
}
const files = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile())
  .map((e) =>
    resolve(e.parentPath, e.name)
      .slice(resolve('dist').length + 1)
      .replaceAll('\\', '/'),
  )
  .sort()

for (const name of files) {
  const ext = name.split('.').pop()
  const image = ['webp', 'jpg', 'png', 'bin'].includes(ext)
  const evidence = /^(views\/|bank-capture\/check-)/.test(name)
  if ((image && !evidence) || name.endsWith('-capture/control.json')) {
    media[name] = [mime[ext], read(name).toString('base64')]
    if (image) continue
  }
  if (name === 'data/map.json' || name === 'data/coverage.json')
    map[name] = [mime[ext], read(name).toString('base64')]
  if (ext === 'html' || name === 'coverage.js' || (ext === 'js' && name.startsWith('assets/'))) continue
  save(name, read(name))
}
for (const [file, entries] of [
  ['media', media],
  ['survey', map],
])
  save('assets/' + file + '.js', 'globalThis.oryolFiles=' + JSON.stringify(entries) + ';\n')

for (const [name, entry] of [
  ['walk', 'tools/offline/start.js'],
  ['listing', 'dist/coverage.js'],
  ['material', 'tools/offline/material.js'],
]) {
  const { outputFiles } = await build({
    entryPoints: [entry],
    inject: [resolve('tools/offline/files.js')],
    format: 'iife',
    platform: 'browser',
    bundle: true,
    minify: true,
    target: 'es2022',
    write: false,
    legalComments: 'eof',
  })
  if (outputFiles.length !== 1) throw Error('Unexpected split entry: ' + entry)
  save('assets/' + name + '.js', outputFiles[0].contents)
}
const scripts = (data, app) =>
  [data, app].map((name) => '<script defer src="./assets/' + name + '.js"></script>').join('\n')
const home = html('index.html')
  .replace(/<script type="module"[^>]*><\/script>/, scripts('media', 'walk'))
  .replaceAll(' crossorigin', '')
const registry = html('coverage.html').replace(
  '<script type="module" src="./coverage.js"></script>',
  scripts('survey', 'listing'),
)
if (!home.includes('assets/walk.js') || !registry.includes('assets/listing.js'))
  throw Error('Application entry changed, check packaging')
save('index.html', home)
save('coverage.html', registry)
save('compare.html', html('compare.html'))
save(
  'sources.html',
  html('sources.html').replace(/href="\.\/([^"]+)"/g, (original, name) =>
    Object.hasOwn(media, name) && !name.endsWith('.json')
      ? 'href="./material.html?file=' + encodeURIComponent(name) + '"'
      : original,
  ),
)
save(
  'material.html',
  '<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Орёл · Материал</title><style>body{background:#191a18;color:#eee;font:18px/1.6 system-ui;margin:1.5rem}a{color:#f4ce90}img{margin-top:1rem;display:block;max-width:100%;height:auto}</style>' +
    scripts('media', 'material') +
    '</head><body><a href="./sources.html">Источники и лицензии</a> · <a id="save">Нет материала</a><img alt="Материал из модели города"></body></html>',
)
console.log(
  'Portable textures and geometry:',
  Object.keys(media).length,
  '; map datasets:',
  Object.keys(map).length,
)
