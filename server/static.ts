import { open, type FileHandle } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { extname, resolve, sep } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { PROTOCOL } from '../src/multiplayer/protocol'
import type { Island, SeaChart } from '../src/multiplayer/protocol'

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.ttf': 'font/ttf',
  '.glb': 'model/gltf-binary',
  '.mp3': 'audio/mpeg',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
}

/** File types the client build also stores compressed. */
const PACKED = new Set(['.js', '.css', '.glb'])

const acceptsGzip = (request: IncomingMessage) => /\bgzip\b(?!\s*;\s*q=0(\.0*)?\s*(,|$))/.test(String(request.headers['accept-encoding'] ?? ''))

/** Open the gzip copy of the client build if the browser takes it and the build wrote one, otherwise the file itself. */
async function openAsset(file: string, gzip: boolean): Promise<{ handle?: FileHandle; packed: boolean }> {
  const packed = gzip ? await open(file + '.gz').catch(() => undefined) : undefined
  return packed ? { handle: packed, packed: true } : { handle: await open(file).catch(() => undefined), packed: false }
}

export async function serve(root: string, request: IncomingMessage, response: ServerResponse,
  islands: (from?: string, vessel?: string) => Island[] | SeaChart | undefined, privateCache = false) {
  response.setHeader('X-Content-Type-Options', 'nosniff')
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end()
    return
  }
  let pathname: string
  let url: URL
  try {
    url = new URL(request.url ?? '/', 'http://localhost')
    pathname = decodeURIComponent(url.pathname)
  } catch {
    response.writeHead(400).end()
    return
  }
  if (pathname === '/healthz') {
    response.writeHead(200, { 'Cache-Control': 'no-store' }).end(request.method === 'HEAD' ? undefined : 'ok')
    return
  }
  if (pathname === '/api/online' || pathname === '/api/islands') {
    const data = pathname === '/api/online' ? { protocol: PROTOCOL } : islands(url.searchParams.get('from') ?? undefined, url.searchParams.get('vessel') ?? undefined)
    response.writeHead(data ? 200 : 404, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      .end(request.method === 'HEAD' ? undefined : JSON.stringify(data ?? { error: 'Insel nicht gefunden.' }))
    return
  }
  const file = resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname))
  if (!file.startsWith(root + sep)) {
    response.writeHead(404).end()
    return
  }
  const compressible = PACKED.has(extname(file))
  const { handle, packed } = await openAsset(file, compressible && acceptsGzip(request))
  if (!handle) {
    response.writeHead(404).end()
    return
  }
  try {
    const metadata = await handle.stat()
    if (response.destroyed) return
    if (!metadata.isFile()) {
      response.writeHead(404).end()
      return
    }
    if (extname(file) === '.html') response.setHeader('Content-Security-Policy', "frame-ancestors 'self'")
    response.writeHead(200, {
      'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream',
      'Content-Length': metadata.size,
      ...(compressible && { Vary: 'Accept-Encoding' }),
      ...(packed && { 'Content-Encoding': 'gzip' }),
      'Cache-Control': pathname.startsWith('/assets/') ? `${privateCache ? 'private' : 'public'}, max-age=31536000, immutable` :
        privateCache ? 'no-store' : 'no-cache',
    })
    if (request.method === 'HEAD') {
      response.end()
      return
    }
    await pipeline(handle.createReadStream(), response)
  } catch (error) {
    if (!response.destroyed) throw error
  } finally {
    await handle.close()
  }
}
