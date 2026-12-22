import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { gzip } from 'node:zlib'
import type { Plugin } from 'vite'

const compress = promisify(gzip)

/** Write a gzip copy next to every text and mesh file, so the server never compresses while someone is loading. */
export function precompress(): Plugin {
  return {
    name: 'wuerfelwild-precompress',
    apply: 'build',
    async writeBundle({ dir }, bundle) {
      await Promise.all(Object.values(bundle).filter(({ fileName }) => /\.(js|css|glb)$/.test(fileName)).map(async file =>
        writeFile(join(dir!, file.fileName + '.gz'), await compress(file.type === 'chunk' ? file.code : file.source, { level: 9 }))))
    },
  }
}
