import { createHash, randomUUID } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Plugin } from 'vite'
import { PROTOCOL } from '../src/multiplayer/version'

export function clientBuild() {
  const version = randomUUID()
  const media = ['characters', 'tools', 'audio'].flatMap(directory =>
    readdirSync(join('public', directory)).filter(name => /\.(glb|png|mp3)$/.test(name)).sort().map(name => {
      const path = directory + '/' + name
      return { path, source: readFileSync(join('public', path)) }
    }))
  const hash = createHash('sha256')
  for (const asset of media) hash.update(asset.path).update(asset.source)
  const mediaPath = 'assets/media-' + hash.digest('hex').slice(0, 16) + '/'
  const plugin: Plugin = {
    name: 'wuerfelwild-client-release',
    apply: 'build',
    generateBundle(_, bundle) {
      const files = Object.keys(bundle).filter(name => name.startsWith('assets/'))
      for (const { path, source } of media) {
        const fileName = mediaPath + path
        this.emitFile({ type: 'asset', fileName, source })
        files.push(fileName)
      }
      this.emitFile({ type: 'asset', fileName: 'client-release.json', source: JSON.stringify({ version, protocol: PROTOCOL, files }) })
    },
  }
  return { plugin, define: { __CLIENT_VERSION__: JSON.stringify(version), __MEDIA_PATH__: JSON.stringify(mediaPath) } }
}
