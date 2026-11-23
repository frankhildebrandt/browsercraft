import { Item } from '../world/block-ids'
import { metalToolById } from '../world/metalworking'
import { mediaUrl } from '../update/version'
import { woodBase } from '../world/wood-species'

const toolAssets: Partial<Record<number, string>> = {
  [Item.WoodPick]: 'wood-pick',
  [Item.StonePick]: 'stone-pick',
  [Item.Shovel]: 'shovel',
  [Item.Hoe]: 'hoe',
  [Item.Axe]: 'axe',
  [Item.Firestarter]: 'firestarter',
}

export function toolAsset(id: number, extension: 'glb' | 'png'): string | undefined {
  const base = woodBase(id)
  if (extension === 'png' && base !== id) return
  const metal = metalToolById.get(base)
  const name = toolAssets[base] ?? (metal && extension === 'glb' ? (metal.kind === 'pick' ? 'stone-pick' : metal.kind) : undefined)
  return name ? mediaUrl(`tools/${name}.${extension}`) : undefined
}
