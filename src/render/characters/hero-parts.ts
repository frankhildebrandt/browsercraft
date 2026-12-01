import { folk } from '../../characters/catalog'
import type { Appearance } from '../../characters/appearance'

/** Select the bound meshes for the chosen hairstyle and folk-specific facial hair. */
export function heroHairParts({ features }: Appearance) {
  const anatomy = folk[features.folk].anatomy
  if (anatomy === 'gnome' && features.presentation === 1) {
    return [`Haar_${features.hair}`, ...(features.beard >= 2 ? [`Bart_${features.beard}`] : [])]
  }
  const parts = features.hair ? [`Haar_${features.hair}`] : []
  if ((features.presentation === 0 || anatomy === 'human') && features.beard >= 2) parts.push(`Bart_${features.beard}`)
  return parts
}
