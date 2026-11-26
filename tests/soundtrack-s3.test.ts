import { createServer } from 'node:http'
import { once } from 'node:events'
import { afterEach, expect, test, vi } from 'vitest'
import { serveSoundtrack } from '../server/soundtrack'
import { soundtrackCatalog } from '../server/soundtrack-catalog'
import { soundtrackObjects } from '../server/soundtrack-objects'

const id = '01-0123456789abcdef'
const path = '/music/wuerfelwild/soundtrack/v1/alpen/'
const track = { id, title: 'Aufstieg', duration: 72 }

async function listen(server: ReturnType<typeof createServer>) {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('Missing test server address')
  return `http://127.0.0.1:${address.port}`
}

afterEach(() => vi.unstubAllEnvs())

test('streams allowlisted S3 objects and their byte ranges through the game endpoint', async () => {
  vi.stubEnv('AWS_ACCESS_KEY_ID', 'fixture')
  vi.stubEnv('AWS_SECRET_ACCESS_KEY', 'fixture')
  const upstream = vi.fn()
  const signed = vi.fn()
  const audio = Buffer.from('abcde')
  const s3 = createServer((request, response) => {
    const { pathname } = new URL(request.url!, 'http://localhost')
    upstream(request.method, pathname, request.headers.range)
    signed(request.headers.authorization?.startsWith('AWS4-HMAC-SHA256 '))
    if (pathname === path + 'catalog.json') {
      return response.end(JSON.stringify([{ ...track, songId: 'private', model: 'private' }]))
    }
    if (pathname !== `${path}${id}.mp3`) {
      return response.writeHead(404, { 'Content-Type': 'application/xml' }).end('<Error><Code>NoSuchKey</Code></Error>')
    }
    if (request.method === 'HEAD') return response.writeHead(200, { 'Content-Length': audio.length }).end()
    if (request.headers.range === 'bytes=-2') {
      return response.writeHead(206, { 'Content-Length': 2, 'Content-Range': 'bytes 3-4/5' }).end(audio.subarray(-2))
    }
    if (request.headers.range) {
      return response.writeHead(416, { 'Content-Type': 'application/xml' }).end('<Error><Code>InvalidRange</Code></Error>')
    }
    response.writeHead(200, { 'Content-Length': audio.length }).end(audio)
  })
  const store = soundtrackObjects({ WUERFELWILD_SOUNDTRACK_S3_BUCKET: 'music', WUERFELWILD_SOUNDTRACK_S3_ENDPOINT: await listen(s3) })
  const game = createServer((request, response) => {
    void serveSoundtrack(store, request.url!, request, response).catch(() => response.writeHead(500).end())
  })
  try {
    const biome = await listen(game) + '/api/soundtrack/alpen'
    const catalog = await fetch(biome)
    expect(await catalog.json()).toEqual({ tracks: [track] })

    const file = `${biome}/${id}.mp3`
    const stream = await fetch(file)
    expect(stream.status).toBe(200)
    expect(stream.headers.get('content-type')).toBe('audio/mpeg')
    expect(stream.headers.get('cache-control')).toBe('private, no-store')
    expect(await stream.text()).toBe('abcde')

    const partial = await fetch(file, { headers: { Range: 'bytes=-2' } })
    expect(partial.status).toBe(206)
    expect(partial.headers.get('content-range')).toBe('bytes 3-4/5')
    expect(await partial.text()).toBe('de')
    expect(upstream).toHaveBeenCalledWith('GET', `${path}${id}.mp3`, 'bytes=-2')

    const head = await fetch(file, { method: 'HEAD' })
    expect(head.status).toBe(200)
    expect(head.headers.get('content-length')).toBe('5')
    for (const range of ['bytes=50-', 'bytes=0-1,3-4']) {
      const invalid = await fetch(file, { headers: { Range: range } })
      expect(invalid.status).toBe(416)
      expect(invalid.headers.get('content-range')).toBe('bytes */5')
    }
    const count = upstream.mock.calls.length
    expect((await fetch(`${biome}/02-fedcba9876543210.mp3`)).status).toBe(404)
    expect(upstream.mock.calls.slice(count)).toEqual([['GET', path + 'catalog.json', undefined]])
    expect(await (await fetch(biome.replace('alpen', 'temperate'))).json()).toEqual({ tracks: [] })
    expect(signed.mock.calls.every(([value]) => value === true)).toBe(true)
  } finally {
    store?.client.destroy()
    await Promise.all([game, s3].map(server => new Promise<void>(resolve => server.close(() => resolve()))))
  }
})

test('keeps music out of the save prefix when both use the same bucket', () => {
  expect(() => soundtrackObjects({
    WUERFELWILD_S3_BUCKET: 'game', WUERFELWILD_SOUNDTRACK_S3_PREFIX: 'wuerfelwild/v1/music',
  })).toThrow(/getrennte S3-Präfixe/)
})

test('accepts soundtrack durations through six minutes', () => {
  const atLimit = { ...track, duration: 360 }
  const overLimit = { ...track, id: '02-0123456789abcdef', duration: 360.01 }
  expect(soundtrackCatalog(JSON.stringify([atLimit, overLimit]))).toEqual([atLimit])
})
