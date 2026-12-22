import { defineConfig } from 'vite'
import { clientBuild } from './tools/client-build'
import { precompress } from './tools/precompress'

/** Keep code and shapes that rarely change in files of their own, so an update leaves them in the browser cache. */
const stableChunks = [
  { name: 'three', test: /node_modules\/three\/build\/three\.(core|module)\.js$/ },
  { name: 'figure-meshes', test: /-mesh-data\.ts$/ },
]

export default defineConfig(({ command, isSsrBuild, mode }) => {
  const release = command === 'build' && !isSsrBuild ? clientBuild() : undefined
  const gameServer = { target: `http://127.0.0.1:${process.env.WUERFELWILD_DEV_GAME_PORT ?? '4180'}` }
  const proxy = { '/api': gameServer, '/live': { ...gameServer, ws: true }, '/healthz': gameServer }
  return {
    base: './',
    // Bundle the portable game modules because the island server only installs production dependencies.
    ssr: { noExternal: ['slop3.js'] },
    plugins: release ? [release.plugin, ...(mode === 'desktop' ? [] : [precompress()])] : [],
    server: { proxy },
    preview: { proxy },
    define: {
      ...(release?.define ?? { __CLIENT_VERSION__: '""', __MEDIA_PATH__: '""' }),
      ...(mode === 'desktop' && { 'import.meta.env.VITE_SOUNDTRACK_BASE_URL': '""' }),
    },
    build: {
      emptyOutDir: false,
      target: ['chrome111', 'edge111', 'firefox114', 'safari16.4'],
      ...(release && { rolldownOptions: { output: { codeSplitting: { groups: stableChunks } } } }),
    },
  }
})
