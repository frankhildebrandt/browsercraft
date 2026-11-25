import { PutObjectCommand } from '@aws-sdk/client-s3'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { soundtrackCatalog } from '../../server/soundtrack-catalog.ts'
import { soundtrackObjects } from '../../server/soundtrack-objects.ts'

const { values } = parseArgs({ options: { biome: { type: 'string' }, input: { type: 'string', default: '.soundtrack' } } })
const palettes = JSON.parse(await readFile(new URL('./biomes.json', import.meta.url), 'utf8'))
const biomes = Object.keys(palettes)
if (values.biome && !Object.hasOwn(palettes, values.biome)) throw new Error(`Unbekanntes Biom: ${values.biome}`)
const store = soundtrackObjects(process.env)
if (!store) throw new Error('Setze WUERFELWILD_SOUNDTRACK_S3_BUCKET oder WUERFELWILD_S3_BUCKET.')

async function upload(biome, file, body, contentType, immutable = false) {
  try {
    await store.client.send(new PutObjectCommand({
      ...store.location(biome, file), Body: body, ContentType: contentType, CacheControl: 'private, no-store',
      ...(immutable && { IfNoneMatch: '*' }),
    }), { abortSignal: AbortSignal.timeout(60_000) })
  } catch (error) {
    if (!immutable || error.name !== 'PreconditionFailed') throw error
  }
}

try {
  for (const biome of values.biome ? [values.biome] : biomes) {
    const folder = resolve(values.input, biome)
    const tracks = soundtrackCatalog(await readFile(resolve(folder, 'catalog.json'), 'utf8'))
    if (tracks.length !== 6 || !tracks.every((track, index) => track.id.startsWith(`0${index + 1}-`))) {
      throw new Error(`${biome}: Der Katalog muss sechs gültige Slots enthalten.`)
    }
    for (const { id } of tracks) {
      const file = `${id}.mp3`
      const audio = await readFile(resolve(folder, file))
      const hash = createHash('sha256').update(audio).digest('hex').slice(0, 16)
      if (!id.endsWith(hash)) throw new Error(`${biome}/${file}: Die Prüfsumme stimmt nicht.`)
      await upload(biome, file, audio, 'audio/mpeg', true)
    }
    await upload(biome, 'catalog.json', Buffer.from(JSON.stringify(tracks)), 'application/json; charset=utf-8')
    console.log(`${biome}: ${tracks.length} Titel in S3`)
  }
} finally {
  store.client.destroy()
}
