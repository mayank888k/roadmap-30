import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'

/**
 * The home route renders before its lazy page + JSON chunks would otherwise be
 * discovered (they are requested only after the entry module runs). Preloading
 * them from the HTML lets the browser fetch the whole first screen in parallel
 * with the entry bundle.
 */
const INITIAL_CHUNKS = ['Dashboard', 'month-1', 'month-2', 'month-3', 'month-4', 'month-5', 'month-6', 'dsa-sheet', 'projects', 'subjects']

function preloadInitialRoute(): Plugin {
  return {
    name: 'preload-initial-route',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const bundle = ctx.bundle
        if (!bundle) return html
        const chunks = Object.values(bundle).filter((f) => f.type === 'chunk')
        const pick = (name: string) =>
          chunks.find((c) => c.name === name) ?? chunks.find((c) => c.fileName.replace(/^assets\//, '').startsWith(`${name}-`))
        const wanted = new Set<string>()
        const add = (chunk: (typeof chunks)[number] | undefined, depth: number) => {
          if (!chunk || wanted.has(chunk.fileName)) return
          wanted.add(chunk.fileName)
          if (depth <= 0) return
          for (const imp of chunk.imports) {
            const dep = bundle[imp]
            if (dep && dep.type === 'chunk') add(dep, depth - 1)
          }
        }
        for (const name of INITIAL_CHUNKS) add(pick(name), 2)
        if (!wanted.size) return html
        const links = [...wanted].map((f) => `<link rel="modulepreload" crossorigin href="/${f}">`).join('\n    ')
        return html.replace('</head>', `    ${links}\n  </head>`)
      },
    },
  }
}

export default defineConfig({
  plugins: [react(), preloadInitialRoute()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
      'react-router-dom': path.resolve(import.meta.dirname, './src/lib/router.tsx'),
    },
  },
  build: {
    target: 'es2022',
    cssCodeSplit: true,
  },
})
