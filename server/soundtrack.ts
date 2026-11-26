import { open, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { GetObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { validIslandBiome } from '../src/world/biomes'
import { soundtrackCatalog, TRACK_ID } from './soundtrack-catalog'
import type { SoundtrackObjects } from './soundtrack-objects'

const requestTimeout = 10_000
const missing = (error: unknown) => error instanceof Error && ['NoSuchKey', 'NotFound'].includes(error.name)
const rejectedRange = (error: unknown) => error instanceof Error && error.name === 'InvalidRange'

export const isSoundtrackPath = (pathname: string) => pathname.startsWith('/api/soundtrack/')

async function readCatalog(store: NonNullable<SoundtrackObjects>, biome: string) {
  try {
    const { Body } = await store.client.send(new GetObjectCommand(store.location(biome, 'catalog.json')),
      { abortSignal: AbortSignal.timeout(requestTimeout) })
    if (!Body) throw new Error('S3 returned an empty soundtrack catalog')
    return soundtrackCatalog(await Body.transformToString())
  } catch (error) {
    if (missing(error)) return []
    throw error
  }
}

function validRange(range: string) {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(range)
  if (!match || (!match[1] && !match[2])) return false
  const [, start, end] = match
  if (!start) return Number.isSafeInteger(Number(end)) && Number(end) > 0
  return Number.isSafeInteger(Number(start)) && (!end || (Number.isSafeInteger(Number(end)) && Number(start) <= Number(end)))
}

function audioHeaders(length: number) {
  return { 'Content-Type': 'audio/mpeg', 'Accept-Ranges': 'bytes', 'Content-Length': length }
}

async function headTrack(store: NonNullable<SoundtrackObjects>, location: { Bucket: string; Key: string },
  response: ServerResponse, invalidRange = false) {
  const { ContentLength } = await store.client.send(new HeadObjectCommand(location),
    { abortSignal: AbortSignal.timeout(requestTimeout) })
  if (!ContentLength) return response.writeHead(404).end()
  if (invalidRange) return response.writeHead(416, { 'Accept-Ranges': 'bytes', 'Content-Range': `bytes */${ContentLength}` }).end()
  response.writeHead(200, audioHeaders(ContentLength)).end()
}

async function streamTrack(store: NonNullable<SoundtrackObjects>, location: { Bucket: string; Key: string },
  range: string | undefined, response: ServerResponse) {
  const controller = new AbortController()
  const abort = () => controller.abort()
  const deadline = setTimeout(abort, requestTimeout)
  response.once('close', abort)
  try {
    if (response.destroyed) return
    const { Body, ContentLength, ContentRange } = await store.client.send(new GetObjectCommand({
      ...location, Range: range,
    }), { abortSignal: controller.signal })
    clearTimeout(deadline)
    if (!(Body instanceof Readable)) throw new Error('S3 returned an invalid soundtrack stream')
    if (!ContentLength) {
      Body.destroy()
      return response.writeHead(404).end()
    }
    if (response.destroyed) {
      Body.destroy()
      return
    }
    response.writeHead(ContentRange ? 206 : 200, {
      ...audioHeaders(ContentLength), ...(ContentRange && { 'Content-Range': ContentRange }),
    })
    await pipeline(Body, response)
  } catch (error) {
    if (response.destroyed) return
    if (range && rejectedRange(error)) return headTrack(store, location, response, true)
    throw error
  } finally {
    clearTimeout(deadline)
    response.off('close', abort)
  }
}

async function localCatalog(folder: string) {
  try {
    return soundtrackCatalog(await readFile(join(folder, 'catalog.json'), 'utf8'))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
    throw error
  }
}

async function streamLocal(path: string, range: string | undefined, head: boolean, response: ServerResponse) {
  const handle = await open(path).catch(error => {
    if (error.code !== 'ENOENT') throw error
  })
  if (!handle) return response.writeHead(404).end()
  try {
    const { size } = await handle.stat()
    if (!size) return response.writeHead(404).end()
    if (!range) {
      response.writeHead(200, audioHeaders(size))
      if (head) return response.end()
      return await pipeline(handle.createReadStream(), response)
    }
    const [first, last] = range.slice(6).split('-')
    const start = first ? Number(first) : Math.max(0, size - Number(last))
    const end = first && last ? Math.min(size - 1, Number(last)) : size - 1
    if (!validRange(range) || start > end) {
      return response.writeHead(416, { 'Content-Range': `bytes */${size}`, 'Accept-Ranges': 'bytes' }).end()
    }
    response.writeHead(206, { ...audioHeaders(end - start + 1), 'Content-Range': `bytes ${start}-${end}/${size}` })
    await pipeline(handle.createReadStream({ start, end }), response)
  } catch (error) {
    if (!response.destroyed) throw error
  } finally {
    await handle.close()
  }
}

/** Stream private S3 objects after the game's normal access check. */
export async function serveSoundtrack(store: SoundtrackObjects, pathname: string, request: IncomingMessage, response: ServerResponse, localRoot?: string) {
  response.setHeader('X-Content-Type-Options', 'nosniff')
  response.setHeader('Cache-Control', 'private, no-store')
  const head = request.method === 'HEAD'
  if (!head && request.method !== 'GET') return response.writeHead(405, { Allow: 'GET, HEAD' }).end()

  const [, , , biome, file, ...extra] = pathname.split('/')
  if (!validIslandBiome(biome) || extra.length || (file !== undefined && (!file.endsWith('.mp3') || !TRACK_ID.test(file.slice(0, -4))))) {
    return response.writeHead(404).end()
  }
  const folder = localRoot && join(localRoot, biome)
  const tracks = folder ? await localCatalog(folder) : store ? await readCatalog(store, biome) : []
  if (!file) {
    return response.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' })
      .end(head ? undefined : JSON.stringify({ tracks }))
  }
  if (!tracks.some(track => file === `${track.id}.mp3`)) return response.writeHead(404).end()

  const range = request.headers.range?.trim().toLowerCase()
  if (folder) return streamLocal(join(folder, file), head ? undefined : range, head, response)
  if (!store) return response.writeHead(404).end()
  const location = store.location(biome, file)
  try {
    if (head || (range !== undefined && !validRange(range))) await headTrack(store, location, response, !head)
    else await streamTrack(store, location, range, response)
  } catch (error) {
    if (missing(error)) return response.writeHead(404).end()
    throw error
  }
}
