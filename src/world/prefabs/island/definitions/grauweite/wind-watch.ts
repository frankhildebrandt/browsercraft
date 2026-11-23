import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { entranceSteps } from '../../parts/entrance-steps'

export default definePrefab({ id: 'grauweite-windwarte', name: 'Kalkgratwarte', site: 'mountain',
  family: 'steppe-watch', landmark: true, profile: { width: 5, length: 5, height: 14, groundProbeReach: 7, maxGroundRelief: 10 },
  trimOffset: 2 }, p => {
  const h = p.appearance('Plattformhöhe', [8, 10, 12])
  const trim = p.appearance('Kennung', ['Wellenband', 'Kalkband']) === 'Wellenband' ? Block.WaveCarving : Block.WindLimestone
  p.foundation(5, 5, Block.WindLimestone, -1)
  p.box(-5, 0, -5, 5, 0, 5, Block.WindAshlar)
  p.place(entranceSteps, [-1, 0, 5], { width: 2 })
  p.box(-4, 1, -4, 4, h, -4, Block.WindAshlar)
  for (const x of [-4, 4]) {
    p.box(x, 1, -4, x, h, 4, Block.WindAshlar)
    p.box(Math.min(x, 2 * Math.sign(x)), 1, 4, Math.max(x, 2 * Math.sign(x)), h, 4, Block.WindAshlar)
    p.box(x, h - 2, -4, x, h - 2, 4, trim)
  }
  p.box(-4, 4, 4, 4, h, 4, Block.WindAshlar)
  p.box(-4, h, -4, 4, h, 4, Block.WindAshlar)
  p.box(-1, h, -3, 1, h, -3, Block.Air)
  p.box(0, 1, -3, 0, h + 1, -3, Block.IronLadder + (p.rotation + 2) % 4)
  for (const x of [-4, 4]) for (const z of [-4, 4]) {
    p.box(x, h + 1, z, x, h + 2, z, Block.WindAshlar)
    p.cell(x, h + 3, z, Block.SaltLantern)
  }
  p.box(-4, h + 1, 4, 4, h + 1, 4, trim)
  p.box(-4, h + 1, -4, 4, h + 1, -4, trim)
  p.box(-4, h + 1, -4, -4, h + 1, 4, trim)
  p.box(4, h + 1, -4, 4, h + 1, 4, trim)
})
