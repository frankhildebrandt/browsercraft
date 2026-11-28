import { Block } from '../../../../block-ids'
import { arch } from '../../parts/arch'
import { entranceSteps } from '../../parts/entrance-steps'
import { definePrefab } from '../../prefab-design'

export default definePrefab({
  lore: { stories: [
    'Vor der Feste nahm ein Schmied den Heimkehrern die schweren Schlacken von den Sohlen. Eines Abends lag darin ein verlorener Siegelring. Sein Besitzer zahlte mit einem Paar neuer Stiefel.',
  ] },
  id: 'rift-slag-fort', name: 'Schlackenfeste', site: 'mountain', family: 'rift-fort', landmark: true,
  profile: { width: 10, length: 9, height: 12, groundProbeReach: 14 }, trimOffset: 0 }, p => {
  const { width: w, length: l } = p
  const high = p.appearance('Bastionen', [8, 10, 12])
  const courtyard = p.appearance('Innenhof', ['Schmiedehof', 'Glaslager'])
  p.foundation(w, l, Block.ScarRock, -1)
  p.box(-w, 0, -l, w, 0, l, Block.SlagBrick)
  p.box(-1, 0, -l, 1, 0, l + 2, Block.ScorchedKeystone)
  p.place(entranceSteps, [-1, 0, l + 2], { width: 2 })
  p.box(-w, 1, -l, w, 4, -l, Block.SlagBrick)
  for (const x of [-w, w]) p.box(x, 1, -l, x, 4, l, Block.SlagBrick)
  for (const x of [-w, w]) {
    const inner = x > 0 ? 4 : -4
    p.box(Math.min(x, inner), 1, l, Math.max(x, inner), 4, l, Block.SlagBrick)
    for (const z of [-l + 1, l - 1]) {
      p.box(x - 1, 0, z - 1, x + 1, high, z + 1, Block.SlagBrick)
      p.box(x - 1, high - 2, z - 1, x + 1, high - 2, z + 1, Block.ScorchedKeystone)
      p.box(x - 1, high + 1, z - 1, x + 1, high + 1, z + 1, Block.GlassScree)
      p.cell(x, high + 2, z, Block.SulfurGlass)
    }
    for (let z = -l + 3; z < l - 2; z += 3) p.cell(x, 5, z, Block.ScorchedKeystone)
  }
  p.place(arch, [0, 0, l], { halfWidth: 4, height: 4, material: Block.SlagBrick })
  p.box(-3, 1, -l + 2, 3, 1, -l + 2, Block.GlassScree)
  p.cell(0, 2, -l + 2, courtyard === 'Schmiedehof' ? Block.Furnace : Block.SulfurGlass)
  for (const x of [-3, 3]) p.cell(x, 2, -l + 2, Block.SulfurGlass)
})
