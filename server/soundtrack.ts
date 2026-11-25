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

/** Stream private S3 objects after the game's normal access check. */
export async function serveSoundtrack(store: SoundtrackObjects, pathname: string, request: IncomingMessage, response: ServerResponse) {
  response.setHeader('X-Content-Type-Options', 'nosniff')
  response.setHeader('Cache-Control', 'private, no-store')
  const head = request.method === 'HEAD'
  if (!head && request.method !== 'GET') return response.writeHead(405, { Allow: 'GET, HEAD' }).end()

  const [, , , biome, file, ...extra] = pathname.split('/')
  if (!validIslandBiome(biome) || extra.length || (file !== undefined && (!file.endsWith('.mp3') || !TRACK_ID.test(file.slice(0, -4))))) {
    return response.writeHead(404).end()
  }
  const tracks = store ? await readCatalog(store, biome) : []
  if (!file) {
    return response.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' })
      .end(head ? undefined : JSON.stringify({ tracks }))
  }
  if (!store || !tracks.some(track => file === `${track.id}.mp3`)) return response.writeHead(404).end()

  const location = store.location(biome, file)
  const range = request.headers.range?.trim().toLowerCase()
  try {
    if (head || (range !== undefined && !validRange(range))) await headTrack(store, location, response, !head)
    else await streamTrack(store, location, range, response)
  } catch (error) {
    if (missing(error)) return response.writeHead(404).end()
    throw error
  }
}
