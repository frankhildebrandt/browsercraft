import { S3Client } from '@aws-sdk/client-s3'

export function soundtrackObjects(env: NodeJS.ProcessEnv) {
  const bucket = env.WUERFELWILD_SOUNDTRACK_S3_BUCKET?.trim() || env.WUERFELWILD_S3_BUCKET?.trim()
  if (!bucket) return

  const prefix = (env.WUERFELWILD_SOUNDTRACK_S3_PREFIX ?? 'wuerfelwild/soundtrack/v1').trim().replace(/\/+$/, '')
  if (!/^[\w-]+(?:\/[\w-]+)*$/.test(prefix)) throw new Error('Ungültiges S3-Präfix für Biommusik.')
  const savesEndpoint = env.WUERFELWILD_S3_ENDPOINT?.trim()
  const endpoint = env.WUERFELWILD_SOUNDTRACK_S3_ENDPOINT?.trim() || savesEndpoint
  const savesPrefix = (env.WUERFELWILD_S3_PREFIX ?? 'wuerfelwild/v1').trim().replace(/\/+$/, '')
  if (bucket === env.WUERFELWILD_S3_BUCKET?.trim() && endpoint === savesEndpoint &&
    (prefix === savesPrefix || prefix.startsWith(`${savesPrefix}/`) || savesPrefix.startsWith(`${prefix}/`))) {
    throw new Error('Biommusik und Spielstände benötigen getrennte S3-Präfixe.')
  }

  return {
    client: new S3Client({
      region: env.AWS_REGION || 'us-east-1', endpoint, forcePathStyle: Boolean(endpoint), maxAttempts: 2,
      requestChecksumCalculation: 'WHEN_REQUIRED', responseChecksumValidation: 'WHEN_REQUIRED',
    }),
    location: (biome: string, file: string) => ({ Bucket: bucket, Key: `${prefix}/${biome}/${file}` }),
  }
}

export type SoundtrackObjects = ReturnType<typeof soundtrackObjects>
