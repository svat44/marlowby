import { mkdirSync, writeFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * Development only: lets the box studio page (/__box-studio) save the frames it draws into
 * assets-src/box-frames/, where scripts/process-box-frames.mjs turns them into the site's box pictures.
 */
function boxFrames(): Plugin {
  return {
    name: 'marlowby-box-frames',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__box-frame', (req, res) => {
        const name = new URL(req.url ?? '', 'http://x').searchParams.get('name') ?? ''
        if (req.method !== 'POST' || !/^[a-z0-9-]+$/.test(name)) {
          res.statusCode = 400
          return res.end()
        }
        const chunks: Buffer[] = []
        req.on('data', (c: Buffer) => chunks.push(c))
        req.on('end', () => {
          mkdirSync('assets-src/box-frames', { recursive: true })
          writeFileSync(`assets-src/box-frames/${name}.png`, Buffer.concat(chunks))
          res.end('ok')
        })
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), boxFrames()],
  // the homepage's live 3D room runs in a background thread (src/components/journey/room.worker.ts), which loads
  // the room's code in pieces; that needs the thread built as a module
  worker: { format: 'es' },
})
