import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  json: { stringify: true },
  build: { chunkSizeWarningLimit: 2900 },
  // Keep the machine-readable ODbL data available from the credits page
  // even when dist/ is served without access to the code repository.
  plugins: [{
    name: 'open-geodata',
    generateBundle() {
      for (const name of ['areas', 'buildings', 'props', 'roads', 'building-inventory', 'building-sources']) {
        const fileName = 'data/' + name + '.json'
        this.emitFile({ type: 'asset', fileName, source: readFileSync(new URL(fileName, import.meta.url)) })
      }
    },
  }],
})
