import { mkdir, mkdtemp, open, rm, writeFile } from 'node:fs/promises'
import { createServer, get, IncomingMessage, ServerResponse } from 'node:http'
import { Socket, type AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { expect, test, vi } from 'vitest'
import { serve } from '../server/static'

vi.mock('node:fs/promises', async importOriginal => {
  const fs = await importOriginal<typeof import('node:fs/promises')>()
  return { ...fs, open: vi.fn(fs.open) }
})

test('a client disconnecting while static metadata is read still closes the file', async () => {
  const root = await mkdtemp(join(tmpdir(), 'wuerfelwild-static-'))
  const file = join(root, 'client-release.json')
  await writeFile(file, '{}')
  const handle = await open(file, 'r')
  vi.mocked(open).mockResolvedValueOnce(handle)
  const request = new IncomingMessage(new Socket())
  request.method = 'GET'
  request.url = '/client-release.json'
  const response = new ServerResponse(request)
  const stat = handle.stat.bind(handle)
  vi.spyOn(handle, 'stat').mockImplementationOnce(() => {
    response.destroy()
    return stat()
  })
  const stream = vi.spyOn(handle, 'createReadStream')
  try {
    await serve(root, request, response, () => [])
    expect(handle.fd).toBe(-1)
    expect(stream).not.toHaveBeenCalled()
  } finally {
    stream.mock.results[0]?.value?.destroy()
    await handle.close()
    await rm(root, { recursive: true, force: true })
  }
})

test('browsers that accept gzip receive the prepared copy and others the original file', async () => {
  const root = await mkdtemp(join(tmpdir(), 'wuerfelwild-static-'))
  await mkdir(join(root, 'assets'))
  await writeFile(join(root, 'assets/app.js'), 'original')
  await writeFile(join(root, 'assets/app.js.gz'), gzipSync('packed'))
  await writeFile(join(root, 'assets/bare.js'), 'bare')
  const server = createServer((request, response) => void serve(root, request, response, () => []))
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address() as AddressInfo
  const load = (path: string, encoding?: string) => new Promise<{ headers: IncomingMessage['headers']; body: Buffer }>((resolve, reject) =>
    get({ port, path, headers: encoding ? { 'accept-encoding': encoding } : {} }, async response => {
      resolve({ headers: response.headers, body: Buffer.concat(await response.toArray()) })
    }).on('error', reject))
  try {
    const packed = await load('/assets/app.js', 'gzip, deflate, br')
    expect(packed.headers).toMatchObject({ 'content-encoding': 'gzip', 'content-type': 'text/javascript; charset=utf-8', vary: 'Accept-Encoding' })
    expect(packed.body.equals(gzipSync('packed'))).toBe(true)
    expect(Number(packed.headers['content-length'])).toBe(packed.body.length)
    for (const encoding of [undefined, 'br', 'gzip;q=0, br']) {
      const plain = await load('/assets/app.js', encoding)
      expect(plain.headers['content-encoding']).toBeUndefined()
      expect(plain.body.toString()).toBe('original')
    }
    expect((await load('/assets/bare.js', 'gzip')).body.toString()).toBe('bare')
  } finally {
    server.close()
    await rm(root, { recursive: true, force: true })
  }
})
