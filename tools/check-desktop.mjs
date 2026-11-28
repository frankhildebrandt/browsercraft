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
} finally {
  await server.stop()
  await rm(data, { recursive: true, force: true })
}
