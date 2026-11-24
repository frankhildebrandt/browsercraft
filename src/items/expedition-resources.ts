import { Item } from '../world/block-ids'

export const expeditionResources: ReadonlyMap<number, { name: string; color: string }> = new Map([
  [Item.Sunprism, { name: 'Sonnenprisma', color: '#ffc574' }],
  [Item.BrinePearl, { name: 'Salzperle', color: '#a9e8d4' }],
  [Item.StormRivet, { name: 'Sturmniete', color: '#82b3d6' }],
  [Item.WindgrainFlour, { name: 'Windkornmehl', color: '#eee2ae' }],
])
