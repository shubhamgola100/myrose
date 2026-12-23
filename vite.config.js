import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { resolve } from 'node:path'
import { readFileSync } from 'node:fs'

// `npm run build:single` produces one self-contained HTML file (fonts inlined)
export default defineConfig(({ mode }) => {
  const isSingle = mode === 'single'

  return {
    plugins: [
      react(),
      ...(isSingle ? [viteSingleFile()] : []),
      ...(!isSingle
        ? [{
            name: 'copy-standalone-flower',
            generateBundle() {
              for (const fileName of [
                'love-flower-standalone.html',
                'reply.html',
                'dashboard.html',
              ]) {
                this.emitFile({
                  type: 'asset',
                  fileName,
                  source: readFileSync(resolve(import.meta.dirname, fileName)),
                })
              }
            },
          }]
        : []),
    ],
    build: {
      assetsInlineLimit: isSingle ? 100_000_000 : 4096,
      chunkSizeWarningLimit: 2000,
      rollupOptions: isSingle
        ? { input: resolve(import.meta.dirname, 'flower.html') }
        : undefined,
    },
  }
})
