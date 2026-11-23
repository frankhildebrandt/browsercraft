import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import type { IslandPrefab } from '../../island-prefab'
import { lancet } from '../../parts/lancet'

function stairway(p: IslandPrefab, landing: number, deck: number) {
  const stairs = Block.CryptStairs + (p.rotation + 2) % 4
  const width = 2
  for (let step = 0; step <= deck + 9; step++) {
    const z = landing + step
    const y = deck - step
    if ([-width, 0, width].every(x => p.ground(x, z) >= y)) break
    for (let x = -width; x <= width; x++) {
      p.post(x, y - 1, z, Block.CryptMasonry)
      p.cell(x, y, z, stairs)
    }
    if (step % 4 === 0) {
      for (const x of [-width - 1, width + 1]) {
        p.post(x, y, z, Block.ArcadePier)
        p.cell(x, y + 1, z, Block.Witchglass)
      }
    }
  }
}

export default definePrefab({ id: 'nebelkrone-abbey', name: 'Schwebende Abtei', site: 'field',
  family: 'necropolis-abbey', landmark: true, profile: { width: 13, length: 12, height: 32, groundProbeReach: 19, maxGroundRelief: 8 }, trimOffset: 1 }, p => {
  const { width: w, length: l } = p
  const deck = p.appearance('Höhe der Galerie', [11, 13, 15])
  const spires = p.appearance('Turmform', ['Doppelnadeln', 'Kronenzinnen', 'Gestaffelte Spitzen'])
  const glass = p.appearance('Fenstergang', ['Bleiverglasung', 'Offene Arkaden']) === 'Bleiverglasung'
  p.box(-w + 1, deck, -l + 1, w - 1, deck, l - 1, Block.CryptMasonry)
  p.box(-2, deck, -l, 2, deck, l, Block.RunePavement)
  for (const x of [-w + 3, w - 3]) for (const z of [-l + 4, l - 4]) {
    const tower = deck + (spires === 'Doppelnadeln' ? 13 : spires === 'Kronenzinnen' ? 9 : z < 0 ? 16 : 9)
    p.box(x - 2, deck - 2, z - 2, x + 2, deck + 1, z + 2, Block.CryptMasonry)
    for (let foot = -1; foot <= 1; foot++) p.post(x + foot, deck - 2, z, Block.ArcadePier)
    p.post(x, deck - 2, z - 1, Block.ArcadePier)
    p.post(x, deck - 2, z + 1, Block.ArcadePier)
    p.box(x - 1, deck + 1, z - 1, x + 1, tower, z + 1, Block.CryptMasonry)
    p.box(x - 2, tower - 1, z - 2, x + 2, tower - 1, z + 2, Block.OssuaryRelief)
    p.box(x, tower + 1, z, x, tower + 3, z, Block.ArcadePier)
    p.cell(x, tower + 4, z, Block.Witchglass)
  }
  for (const x of [-w + 4, w - 4]) {
    for (const z of [-6, 0, 6]) {
      p.place(lancet, [x, deck + 1, z], { halfSpan: 3, shoulder: 5, glass }, 1)
      p.cell(x, deck + 2, z + 3, Block.Witchglass)
    }
    p.box(x, deck + 9, -l + 3, x, deck + 9, l - 3, Block.OssuaryRelief)
  }
  p.place(lancet, [0, deck + 1, l - 2], { halfSpan: 5, shoulder: 6 })
  p.place(lancet, [0, deck + 1, -l + 2], { halfSpan: 5, shoulder: 6, glass: true })
  for (const side of [-1, 1]) {
    p.box(side * (w - 4), deck + 9, -l + 3, side * 8, deck + 9, l - 4, Block.CryptMasonry)
  }
  for (let rise = 0; rise <= 8; rise++) {
    const x = 8 - rise
    p.box(-x, deck + 8 + rise, -l + 3, -x, deck + 9 + rise, l - 4, Block.CryptMasonry)
    p.box(x, deck + 8 + rise, -l + 3, x, deck + 9 + rise, l - 4, Block.CryptMasonry)
  }
  p.box(-3, deck + 1, -l + 4, 3, deck + 1, -l + 6, Block.OssuaryRelief)
  p.cell(0, deck + 2, -l + 5, Block.MourningBell)
  for (const x of [-3, 3]) p.cell(x, deck + 2, -l + 5, Block.Witchglass)
  stairway(p, l + 1, deck)
})
