import { Block } from '../../../../../block-ids'
import { WATERLINE } from '../../../../../ocean'
import { joinLanding, landingCourse, landwardJoin, tidalFrontage } from '../../../parts/stone-landing'
import { definePrefab } from '../../../prefab-design'

export default definePrefab({
  lore: { stories: [
    'Die Treppe entstand, weil die Fährfrau ihren alten Vater bei Ebbe nicht mehr an Bord heben konnte. Beim ersten Versuch stieg er allein hinunter und half ihr beim Ablegen.',
  ] },
  id: 'breakwater-8', name: 'Kaimauer mit Treppe', family: 'breakwater', site: 'shore',
  profile: { width: 6, length: 5, height: 5, groundProbeReach: 6, maxGroundRelief: 12,
    waterBody: 'ocean', faceWater: 'coast', requiresAccess: true }, trimOffset: 7,
}, p => {
  const width = (p.appearance('Kailänge', [11, 13, 15]) - 1) / 2
  const steps = p.appearance('Treppenstufen', [2, 3, 4])
  const terrace = p.appearance('Tiefe der Kaifläche', [3, 4])
  const preferred = p.appearance('Treppenlage', ['Mittig', 'Linke Seite', 'Rechte Seite'])
  const masonry = p.appearance('Mauerwerk', ['Kalkstein', 'Schiefer'])
  const weathered = p.appearance('Erhaltungszustand', ['Gepflegt', 'Ausgebessert']) === 'Ausgebessert'
  const coping = masonry === 'Kalkstein' ? Block.LimestoneAshlar : Block.SlateAshlar
  const stair = masonry === 'Kalkstein' ? Block.LimestoneStairs : Block.SlateAshlarStairs
  const sea = WATERLINE - p.y
  const deck = sea + steps
  const lanes = { Mittig: 0, 'Linke Seite': -width + 2, 'Rechte Seite': width - 3 } as const
  const sides = Object.keys(lanes) as (keyof typeof lanes)[]
  const sites = [preferred, ...sides.filter(side => side !== preferred)]
  for (const side of sites) {
    const x = lanes[side]
    const water = tidalFrontage(p, x)
    if (water === undefined) continue
    const front = water - steps - 1
    const back = front - terrace + 1
    const join = landwardJoin(p, x, back, deck)
    if (!join) continue

    p.describe('Treppenlage', side)
    p.describe('Treppenachse', x)
    p.describe('Wasserzugang', water)
    for (let px = -width; px <= width; px++) for (let z = back; z <= front; z++) {
      const wall = weathered && p.roll(27, px, z) < .23 ? Block.MossedAshlar : coping
      p.post(px, deck - 1, z, wall)
      p.cell(px, deck, z, z === front ? coping : p.palette.trim)
      p.box(px, deck + 1, z, px, Math.max(deck + 3, p.ground(px, z)), z, Block.Air)
    }
    for (let step = 1; step <= steps; step++) {
      landingCourse(p, x, front + step, deck + 1 - step, stair + (p.rotation + 2) % 4)
    }
    landingCourse(p, x, water, sea, coping)
    joinLanding(p, x, back, deck, join, stair, coping)
    for (const px of [-width + 1, width - 1]) {
      p.cell(px, deck + 1, front, Block.TarredTimber)
      p.cell(px, deck + 2, front, Block.CopperLantern)
    }
    const store = x < 0 ? width - 2 : 2 - width
    p.cell(store, deck + 1, back, Block.FreightCrate)
    p.treasure(store, deck + 1, back + 1, [{ id: Block.RopeCoil, count: 3 }, { id: Block.CopperLantern, count: 1 }])
    return
  }
})
