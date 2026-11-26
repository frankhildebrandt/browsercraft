import { mkdtemp, open, rm, writeFile } from 'node:fs/promises'
import { IncomingMessage, ServerResponse } from 'node:http'
import { Socket } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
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
