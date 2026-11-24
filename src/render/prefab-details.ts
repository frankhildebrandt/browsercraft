import { blocks } from '../blocks/catalog'
import type { LandmarkView } from '../world/prefabs/island/landmark-view'

export function prefabDetails(prefab: LandmarkView): string[] {
  const { design, configuration, bearing, minX, maxX, minZ, maxZ, topY, y, palette } = prefab
  const size = `${maxX - minX + 1} × ${maxZ - minZ + 1} × ${topY - y + 1}`
  const variant = ['Fassade', 'Dach', 'Innenausbau'].flatMap(key => {
    const value = configuration.get(key)
    return value === undefined ? [] : [value]
  })
  const lines = [`Prefab ${design.name} · ${size} · ${bearing}`]
  if (variant.length) lines.push(variant.join(' · '))
  const details = [...configuration].filter(([key]) => key !== 'Fassade' && key !== 'Dach' && key !== 'Innenausbau')
  if (!configuration.has('Wandblock')) details.push(['Material', blocks[palette.stone].name])
  for (let i = 0; i < details.length; i += 2) {
    lines.push(details.slice(i, i + 2).map(([key, value]) => `${key} ${value}`).join(' · '))
  }
  return lines
}
