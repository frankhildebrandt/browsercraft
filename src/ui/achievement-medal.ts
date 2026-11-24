import type { Achievement } from '../game/achievements/catalog'
import { medalArt } from './achievement-art'
import { el } from './elements'

const sprites = new Map<string, string>()

function sprite(entry: Achievement, art: ReturnType<typeof medalArt>) {
  const existing = sprites.get(entry.id)
  if (existing) return existing
  const canvas = el('canvas', 'achievement-sprite')
  canvas.width = canvas.height = 15
  const ctx = canvas.getContext('2d')
  if (!ctx) return undefined
  const { hue, salt } = art
  const colors = ['transparent', '#0d1b21', `hsl(${hue}, 61%, 65%)`, `hsl(${hue + 25}, 83%, 88%)`, '#c29161']
  art.pixels.split('/').forEach((row, y) => [...row].forEach((pixel, x) => {
    if (pixel === '.') return
    ctx.fillStyle = colors[Number(pixel)]
    ctx.fillRect(x + 2, y + 1, 1, 1)
  }))
  ctx.fillStyle = colors[3]
  for (let i = 0; i < entry.tier; i++) ctx.fillRect(7 + i * 2 - entry.tier + 1, 13, 1, 1)
  if (entry.biome) {
    for (let i = 0; i < 5; i++) if ((salt >>> i) & 1) {
      ctx.fillRect(1, 3 + i * 2, 1, 1)
      ctx.fillRect(13, 3 + i * 2, 1, 1)
    }
  }
  const image = canvas.toDataURL()
  sprites.set(entry.id, image)
  return image
}

export function medal(entry: Achievement) {
  const art = medalArt(entry)
  const node = el('span', `achievement-medal medal-${art.frame} tier-${entry.tier}`)
  node.setAttribute('aria-hidden', 'true')
  node.dataset.motif = art.motif
  node.style.setProperty('--badge-hue', String(art.hue))
  const source = sprite(entry, art)
  if (source) {
    const image = el('img', 'achievement-sprite')
    image.src = source
    image.alt = ''
    node.append(image)
  }
  return node
}
