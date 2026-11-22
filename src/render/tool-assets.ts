import { Item } from '../world/blocks'

const toolAssets: Partial<Record<number, string>> = {
  [Item.WoodPick]: 'wood-pick',
  [Item.StonePick]: 'stone-pick',
  [Item.Shovel]: 'shovel',
  [Item.Hoe]: 'hoe',
  [Item.Axe]: 'axe',
  [Item.Firestarter]: 'firestarter',
}

export function toolAsset(id: number, extension: 'glb' | 'png'): string | undefined {
  const name = toolAssets[id]
  return name ? `${import.meta.env.BASE_URL}tools/${name}.${extension}` : undefined
}
