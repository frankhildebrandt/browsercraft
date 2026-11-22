export const Block = {
  Air: 0, Meadow: 1, Earth: 2, Stone: 3, Sand: 4, Log: 5, Leaves: 6,
  Boards: 7, Slabs: 8, Bench: 9, Ore: 10, Glow: 11, Water: 12, Base: 13, TilledEarth: 14, Campfire: 15, Dock: 16,
} as const

export const Item = { Rod: 32, Crystal: 33, WoodPick: 34, StonePick: 35, Shovel: 36, Hoe: 37, Axe: 38, Firestarter: 39 } as const
export type ToolTier = 0 | 1 | 2
type Tool = { kind: 'pick'; tier: 1 | 2 } | { kind: 'shovel' | 'hoe' | 'axe' | 'firestarter' }
type RenderKind = 'empty' | 'opaque' | 'foliage' | 'water' | 'campfire'

export interface Material {
  name: string
  solid: boolean
  target: boolean
  render: RenderKind
  occludes: boolean
  hardness: number
  tier: ToolTier
  preferredTool?: 'shovel' | 'axe'
  burnTicks?: number
  drop: number
  color: string
  build: boolean
}

function material(name: string, color: string, hardness: number, drop: number,
  options: Partial<Material> = {}): Material {
  return { name, color, hardness, drop, solid: true, target: true, render: 'opaque',
    occludes: true, tier: 0, build: true, ...options }
}

export const blocks: readonly Material[] = [
  material('Luft', '#000000', Infinity, 0, { solid: false, target: false, render: 'empty', occludes: false, build: false }),
  material('Wiesenboden', '#8cb44d', .38, Block.Earth, { preferredTool: 'shovel' }),
  material('Erde', '#a46b46', .38, Block.Earth, { preferredTool: 'shovel' }),
  material('Naturstein', '#829098', 1.1, Block.Stone, { tier: 1 }),
  material('Sand', '#e4be79', .32, Block.Sand, { preferredTool: 'shovel' }),
  material('Holzstamm', '#9e623b', .65, Block.Log, { preferredTool: 'axe', burnTicks: 26 }),
  material('Laub', '#4c954b', .24, Block.Leaves, { render: 'foliage', occludes: false, burnTicks: 12 }),
  material('Bretter', '#cb9354', .45, Block.Boards, { preferredTool: 'axe', burnTicks: 20 }),
  material('Steinplattenblock', '#a2acb0', .9, Block.Slabs, { tier: 1 }),
  material('Werkbank', '#9e5f40', .5, Block.Bench, { preferredTool: 'axe', burnTicks: 26 }),
  material('Leuchterz', '#68aa9f', 1.25, Item.Crystal, { tier: 2 }),
  material('Leuchtblock', '#f3ce73', .45, Block.Glow),
  material('Wasser', '#55adc3', Infinity, 0, { solid: false, target: false, render: 'water', occludes: false, build: false }),
  material('Grundgestein', '#4e505a', Infinity, 0, { build: false }),
  material('Ackerboden', '#74503c', .38, Block.Earth, { build: false, preferredTool: 'shovel' }),
  material('Lagerfeuer', '#b27343', .38, Block.Campfire, { solid: false, render: 'campfire', occludes: false, burnTicks: 0 }),
  material('Bootssteg', '#b4845e', Infinity, 0, { build: false }),
]

export const isCreativeMaterial = (id: number) => id === Block.Water || Boolean(blocks[id]?.build)
export const catalog = blocks.flatMap((_, id) => isCreativeMaterial(id) ? [id] : [])

interface ItemInfo {
  name: string
  color: string
  block?: number
  tool?: Tool
}

const items: Record<number, ItemInfo> = {
  [Item.Rod]: { name: 'Holzstab', color: '#d8ad72' },
  [Item.Crystal]: { name: 'Leuchtkristall', color: '#8ff8d8' },
  [Item.WoodPick]: { name: 'Holzspitzhacke', color: '#d8ad72', tool: { kind: 'pick', tier: 1 } },
  [Item.StonePick]: { name: 'Steinspitzhacke', color: '#aec2c9', tool: { kind: 'pick', tier: 2 } },
  [Item.Shovel]: { name: 'Steinschaufel', color: '#96a9ae', tool: { kind: 'shovel' } },
  [Item.Hoe]: { name: 'Gartenhacke', color: '#96a9ae', tool: { kind: 'hoe' } },
  [Item.Axe]: { name: 'Holzfälleraxt', color: '#8eacb1', tool: { kind: 'axe' } },
  [Item.Firestarter]: { name: 'Feueranzünder', color: '#d08045', tool: { kind: 'firestarter' } },
}

export const toolCatalog = Object.keys(items).map(Number).filter(id => Boolean(items[id].tool))
export const isCreativeItem = (id: number) => isCreativeMaterial(id) || Boolean(items[id]?.tool)

export function itemInfo(id: number): ItemInfo | undefined {
  if (id === Block.Water) return { name: 'Wasser', color: blocks[id].color, block: id }
  const block = blocks[id]
  return block?.build ? { name: block.name, color: block.color, block: id } : items[id]
}

export function pickTier(id: number): ToolTier {
  const tool = itemInfo(id)?.tool
  return tool?.kind === 'pick' ? tool.tier : 0
}

export function isSolid(id: number): boolean {
  return blocks[id]?.solid ?? true
}
