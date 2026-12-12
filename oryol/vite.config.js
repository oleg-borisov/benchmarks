import { defineConfig } from 'vite'
import { readFileSync, readdirSync } from 'node:fs'
import { marked } from 'marked'

// Only maintained, local Markdown is compiled. No runtime CMS or network.
// Publish the source database intact alongside the derived 3D rendering.
const sourceTree = 'https://github.com/oleg-borisov/benchmarks/blob/feat/oryol-walkable-center/oryol/'
const slugs = [
  'photographic-coverage',
  'route-validation',
  'bank-capture',
  'rail-capture',
  'lenina-capture',
  'cinema-capture',
  'cinema-validation',
  'square-capture',
  'cathedral-capture',
  'yubileyny-capture',
  'gostinaya-capture',
  'garden-capture',
  'quarter-capture',
  'map',
  'heritage',
  'manor',
  'traffic',
  'bridge',
  'suspension',
  'cathedral',
  'places',
  'trees',
  'materials',
  'performance',
  'comparison',
]
function sourcePage() {
  const local = readdirSync('docs')
  const sections = slugs
    .filter((key) => local.includes(key + '.md'))
    .map((key) => {
      const md = readFileSync('docs/' + key + '.md', 'utf8')
      const name = md.split('\n')[0].replace(/^#\s*/, '')
      const body = marked
        .parse(md)
        .replace(/href="(?:\.\/)?([\w-]+)\.md"/g, 'href="#$1"')
        .replaceAll('href="../data/', 'href="./data/')
        .replace(
          /href="\.\.\/public\/([\w-]+-capture)"/g,
          'href="' + sourceTree.replace('/blob/', '/tree/') + 'public/$1"',
        )
        .replaceAll('href="../public/', 'href="./')
        .replaceAll('src="../public/', 'src="./')
        .replaceAll('href="../', 'href="' + sourceTree)
      return { name, key, body }
    })
  return `<!doctype html><html lang="ru"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Орёл · Как собран город</title>
<style>
:root{color-scheme:dark;font:16px/1.65 system-ui,sans-serif;color:#e3e1da;background:#191a18}
body{max-width:56rem;margin:auto;padding:2rem clamp(1.2rem,4vw,4rem) 4rem}nav{display:grid;gap:.45rem}
a{color:#f4ce90;text-underline-offset:.2em}h1,h2,h3{font:400 2.45em/1.16 Georgia,serif;color:#fff4e3}
h2{font-size:1.75em;margin-top:1.7em}h3{font-size:1.4em}
section{border-top:1px solid #67675d;margin:3rem 0 2rem;overflow-wrap:anywhere;scroll-margin:1rem}
pre,code{font-size:90%;background:#272722;border-radius:.28em;color:#e8c690}
pre{overflow:auto;padding:1rem}table{border-collapse:collapse;display:block;overflow:auto}
th,td{font-size:90%;min-width:8rem;border-bottom:1px solid #56564b;text-align:left;vertical-align:top;padding:.65rem}
img{width:100%;height:auto;border-radius:.5rem}blockquote{margin:1rem 0;padding-left:1rem;border-left:3px solid #ac9256}
</style></head>
<body><a id="top" href="./">← К прогулке</a><h1>Орёл · Как собран город</h1>
<p><a href="./coverage.html">Карта покрытия</a> · <a href="./data/coverage.csv">Реестр CSV</a></p><nav>${sections.map((s) => '<a href="#' + s.key + '">' + s.name + '</a>').join('')}</nav>
${sections.map((s) => '<section id="' + s.key + '">' + s.body + '<a href="#top">К содержанию ↑</a></section>').join('')}
</body></html>`
}
export default defineConfig({
  base: './',
  server: { host: '127.0.0.1' },
  plugins: [
    {
      name: 'oryol-attribution',
      configureServer(server) {
        server.middlewares.use('/sources.html', (_req, res) => {
          res.setHeader('Content-Type', 'text/html; charset=utf-8')
          res.end(sourcePage())
        })
      },
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'sources.html', source: sourcePage() })
        for (const fileName of [
          'data/map.json',
          'data/dem.json',
          'data/coverage.json',
          'data/coverage.csv',
          'data/bank-check.json',
          'data/capture-bench.json',
          'data/route-check.json',
        ])
          this.emitFile({ type: 'asset', fileName, source: readFileSync(fileName) })
      },
    },
  ],
})
