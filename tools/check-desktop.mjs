import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

assert.ok(process.versions.electron, 'Run this check with the packaged Electron executable.')
const resources = process.platform === 'darwin' ? '../Resources' : 'resources'
const root = join(dirname(process.execPath), resources, 'app')
const requireApp = createRequire(join(root, 'package.json'))
const server = requireApp('./local-server.cjs')
const data = await mkdtemp(join(tmpdir(), 'browsercraft-check-'))
process.env.PATH = ''
try {
  const url = await server.start(data, false)
  const response = await fetch(new URL('api/online', url))
  assert.equal(response.status, 200)
  assert.equal(typeof (await response.json()).protocol, 'number')
  assert.match(await (await fetch(url)).text(), /<title>Browsercraft<\/title>/)
  const catalog = new URL('api/soundtrack/alpen', url)
  const { tracks } = await (await fetch(catalog)).json()
  assert.equal(tracks.length, 6, 'The package must include the Alpine soundtrack.')
  const track = new URL(catalog.href + '/' + tracks[0].id + '.mp3')
  const audio = await fetch(track, { headers: { Range: 'bytes=0-63' } })
  assert.equal(audio.status, 206)
  assert.equal(audio.headers.get('content-type'), 'audio/mpeg')
  assert.equal((await audio.arrayBuffer()).byteLength, 64)
} finally {
  await server.stop()
  await rm(data, { recursive: true, force: true })
}
