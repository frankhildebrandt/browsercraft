import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { lancet } from '../../parts/lancet'

export default definePrefab({ id: 'nebelkrone-crypt', name: 'Versunkene Gruft', site: 'field',
  family: 'necropolis-crypt', landmark: true, profile: { width: 7, length: 7, height: 12, groundProbeReach: 14, minimumDryRise: 12 }, trimOffset: 3 }, p => {
  const depth = p.appearance('Treppenabstieg', [7, 9])
  const alcoves = p.appearance('Nischen', [2, 3])
  const w = p.width, l = p.length
  p.box(-w, -depth - 1, -l, w, 2, l, Block.CryptMasonry)
  p.box(-w + 1, -depth, -l + 1, w - 1, -2, l - 1, Block.Air)
  p.box(-2, -depth - 1, -l + 1, 2, -depth - 1, l, Block.RunePavement)
  const stairs = Block.CryptStairs + p.rotation
  for (let step = 0; step <= depth + 3; step++) {
    const z = l + 1 - step
    const y = 3 - step
    p.box(-2, y + 1, z, 2, y + 4, z, Block.Air)
    p.box(-2, y, z, 2, y, z, stairs)
    if (step === 0) for (let x = -2; x <= 2; x++) p.post(x, y - 1, z, Block.CryptMasonry)
  }
  for (let step = 1; step <= 12; step++) {
    const z = l + 1 + step, y = 3 - step
    if ([-2, 0, 2].every(x => p.ground(x, z) >= y)) break
    for (let x = -2; x <= 2; x++) {
      p.post(x, y - 1, z, Block.CryptMasonry)
      p.cell(x, y, z, Block.CryptStairs + (p.rotation + 2) % 4)
    }
  }
  p.place(lancet, [0, 3, l + 1], { halfSpan: 3, shoulder: 4 })
  for (let i = 0; i < alcoves; i++) for (const x of [-w + 2, w - 2]) {
    const z = -l + 2 + i * 3
    p.box(x, -depth, z, x, -depth + 1, z + 1, Block.OssuaryRelief)
    p.cell(x, -depth + 2, z, Block.Witchglass)
  }
  p.cell(0, -depth, -l + 1, Block.Chest)
})
