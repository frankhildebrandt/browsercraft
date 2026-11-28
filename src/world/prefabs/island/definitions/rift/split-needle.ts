import { Block, Item } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { basaltFin } from '../../parts/brandnadel/basalt-fin'
import { needleLanding } from '../../parts/brandnadel/overlook'
import { landwardSteps } from '../../parts/signal-station/quarters'

const forms = ['Offene Spalte', 'Klemmblock', 'Versetzte Flanke'] as const

export default definePrefab({
  lore: { stories: [
    'Als die Brandnadel barst, hielt eine Botin den Spalt für unpassierbar. Im Morgenlicht sah sie auf beiden Seiten die gleiche Ader. An ihrem schwachen Ende führte ein alter Abstieg hinab.',
  ] },
  id: 'rift-split-needle', name: 'Gespaltene Brandnadel', site: 'mountain', family: 'rift-needle', landmark: true,
  profile: { width: 7, length: 6, height: 16, groundProbeReach: 9, maxGroundRelief: 12,
    faceUphill: 'back', requiresAccess: true }, trimOffset: 3,
}, p => {
  const { width: w, length: l } = p
  const height = p.appearance('Kammhöhe', [10, 13, 16])
  const form = p.appearance('Spaltform', forms)
  const rise = p.appearance('Absatzhöhe', [2, 3, 4])
  const side = p.appearance('Aussichtsseite', ['Links', 'Rechts']) === 'Links' ? -1 : 1
  const broken = p.appearance('Verwitterung', ['Scharfe Kanten', 'Gebrochene Säulen']) === 'Gebrochene Säulen'
  const vents = p.appearance('Schwefelaustritte', [1, 2])
  const bend = form === 'Versetzte Flanke'
  const lane = (z: number) => bend ? side * Math.min(2, Math.max(0, -z)) : 0

  for (const flank of [-1, 1]) {
    const crest = height - Math.floor(p.roll(47, flank, 0) * 4)
    const offset = bend ? flank * 2 : 0
    const ribs = [-3, -2, -1, 0, 1, 2, 3].map(z => crest - Math.abs(z) - Math.floor(p.roll(48, flank, z) * 3))
    p.place(basaltFin, [flank * 3, 0, offset], { ribs, face: -flank, broken })
    p.post(flank * 5, 0, -2, Block.ScarRock)
    p.cell(flank * 5, 1, -2, Block.BasaltHalf)
  }
  for (let z = -l; z <= l; z++) {
    const x = lane(z)
    for (const dx of [-1, 0, 1]) p.post(x + dx, 0, z, Block.GlassScree)
    p.box(x - 1, 1, z, x + 1, 4, z, Block.Air)
  }
  if (form === 'Klemmblock') {
    p.box(-2, 4, 0, 2, 4, 0, Block.ScarRock)
    p.box(-1, 5, 0, 1, 5, 0, Block.BasaltColumn)
  }
  const steps = { run: l + 1, drop: 10, stair: Block.BasaltStairs, footing: Block.ScarRock }
  p.place(landwardSteps, [0, 0, 0], steps)
  p.place(landwardSteps, [lane(-l), 0, 0], steps, 2)
  p.place(needleLanding, [0, 0, 0], { w, l, rise, side, loot: [
    { id: Item.Crystal, count: 1 }, { id: Block.SulfurGlass, count: 1 + Math.floor(p.roll(54) * 3) },
  ] })
  for (const z of vents === 1 ? [3] : [3, -3]) {
    p.post(-side * 2, 0, z, Block.ScarRock)
    p.cell(-side * 2, 1, z, Block.SulfurVent)
  }
})
