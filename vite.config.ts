import { defineConfig } from 'vite'
import { clientBuild } from './tools/client-build'

export default defineConfig(({ command, isSsrBuild, mode }) => {
  const release = command === 'build' && !isSsrBuild ? clientBuild() : undefined
  const gameServer = { target: `http://127.0.0.1:${process.env.WUERFELWILD_DEV_GAME_PORT ?? '4180'}` }
  const proxy = { '/api': gameServer, '/live': { ...gameServer, ws: true }, '/healthz': gameServer }
  return {
    base: './',
    // Bundle the portable game modules because the island server only installs production dependencies.
    ssr: { noExternal: ['slop3.js'] },
    plugins: release ? [release.plugin] : [],
    server: { proxy },
    preview: { proxy },
    define: {
      ...(release?.define ?? { __CLIENT_VERSION__: '""', __MEDIA_PATH__: '""' }),
      ...(mode === 'desktop' && { 'import.meta.env.VITE_SOUNDTRACK_BASE_URL': '""' }),
    },
    build: { emptyOutDir: false, target: ['chrome111', 'edge111', 'firefox114', 'safari16.4'] },
  }
})
