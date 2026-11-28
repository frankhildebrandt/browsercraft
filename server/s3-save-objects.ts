import { GetObjectCommand, PutObjectCommand, S3Client, paginateListObjectsV2 } from '@aws-sdk/client-s3'
import type { SaveObjects } from './save-files'

const requestTimeout = 10_000

export function s3SaveObjects(env: NodeJS.ProcessEnv): SaveObjects | undefined {
  const bucket = env.WUERFELWILD_S3_BUCKET?.trim()
  const endpoint = env.WUERFELWILD_S3_ENDPOINT?.trim()
  if (!bucket) {
    if (endpoint || env.WUERFELWILD_S3_PREFIX) throw new Error('S3 benötigt WUERFELWILD_S3_BUCKET.')
    return
  }
  const prefix = (env.WUERFELWILD_S3_PREFIX ?? 'wuerfelwild/v1').trim().replace(/\/+$/, '')
  if (!/^[\w-]+(?:\/[\w-]+)*$/.test(prefix)) throw new Error('Ungültiges S3-Präfix für Browsercraft.')
  const root = prefix + '/'
  const client = new S3Client({
    region: env.AWS_REGION || 'us-east-1',
    endpoint,
    forcePathStyle: Boolean(endpoint),
    maxAttempts: 2,
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
  })

  return {
    async list() {
      const keys: string[] = []
      const options = { abortSignal: AbortSignal.timeout(requestTimeout) }
      for await (const page of paginateListObjectsV2({ client, stopOnSameToken: true }, { Bucket: bucket, Prefix: root }, options)) {
        for (const { Key } of page.Contents ?? []) {
          if (Key?.startsWith(root)) keys.push(Key.slice(root.length))
        }
      }
      return keys
    },
    async read(key) {
      const { Body } = await client.send(new GetObjectCommand({ Bucket: bucket, Key: root + key }),
        { abortSignal: AbortSignal.timeout(requestTimeout) })
      if (!Body) throw new Error('S3 hat einen leeren Spielstand zurückgegeben.')
      return Body.transformToString()
    },
    async write(key, body, signal) {
      const deadline = AbortSignal.timeout(requestTimeout)
      await client.send(new PutObjectCommand({
        Bucket: bucket, Key: root + key, Body: Buffer.from(body), ContentType: 'application/json',
      }), { abortSignal: signal ? AbortSignal.any([signal, deadline]) : deadline })
    },
  }
}
