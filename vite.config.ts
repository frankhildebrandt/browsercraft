import { defineConfig } from 'vite'
import { clientBuild } from './tools/client-build'
import { soundtrackDev } from './tools/soundtrack-dev'

export default defineConfig(({ command, isSsrBuild }) => {
  const release = command === 'build' && !isSsrBuild ? clientBuild() : undefined
  return {
    base: './',
    plugins: release ? [release.plugin] : command === 'serve' ? [soundtrackDev()] : [],
    define: release?.define ?? { __CLIENT_VERSION__: '""', __MEDIA_PATH__: '""' },
    build: { emptyOutDir: false, target: ['chrome111', 'edge111', 'firefox114', 'safari16.4'] },
  }
})
