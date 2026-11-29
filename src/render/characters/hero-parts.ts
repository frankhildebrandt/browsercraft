import type { Appearance } from '../../characters/appearance'

/** Names of the hairstyle and beard meshes the appearance shows; the man's model alone carries beards. */
export function heroHairParts({ features }: Appearance) {
  const parts = features.hair ? [`Haar_${features.hair}`] : []
  if (features.presentation === 0 && features.beard >= 2) parts.push(`Bart_${features.beard}`)
  return parts
}
