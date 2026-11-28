import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { entranceSteps } from '../../parts/entrance-steps'
import { gardenPavilion, type GardenUse } from '../../parts/spring-garden/pavilion'
import { gardenPlantings } from '../../parts/spring-garden/plantings'
import { gardenWatercourse } from '../../parts/spring-garden/watercourse'

export default definePrefab({
  lore: { stories: [
    'Im Quellgarten wuchsen die süßesten Blätter neben der bittersten Quelle. Ein Hirtenkind entdeckte die zweite, klare Wasserader, als es einem durstigen Käfer folgte.',
  ] },
  id: 'grauweite-quellgarten', name: 'Quellgarten', site: 'shore',
  family: 'steppe-oasis', landmark: true, profile: { width: 7, length: 6, height: 7, groundProbeReach: 8,
    maxGroundRelief: 8, waterBody: 'freshwater' }, trimOffset: 1 }, p => {
  const { width: w, length: l } = p
  const roof = p.appearance('Schattendach', ['Lamellen', 'Windtuch', 'Steingitter'])
  const rise = p.appearance('Terrassenstufen', [1, 2])
  const rooms = p.appearance('Pavillons', [2, 3, 4])
  const layout = p.appearance('Gartenplan', ['Kreuzachsen', 'Wechselnde Höfe', 'Spiegelhöfe'])
  const beds = p.appearance('Beete', [4, 6])
  const condition = p.appearance('Erhaltungszustand', ['Gepflegt', 'Verwittert'])
  const source = p.appearance('Quellbecken', ['Schmal', 'Breit']) === 'Schmal' ? 1 : 2
  const side = p.appearance('Samenlager', ['Links', 'Rechts']) === 'Links' ? -1 : 1

  p.foundation(w, l, Block.WindAshlar, -1)
  p.box(-w, 0, -l, w, 0, l, Block.WindAshlar)
  p.box(-w, 0, -l, w, rise, -l + 2, Block.WindAshlar)
  p.box(-1, 0, 4, 1, 0, l, Block.BasinMosaic)
  for (const x of [-3, 3]) {
    p.box(x, 0, -l + 3, x, 0, l - 2, Block.BasinMosaic)
    for (let step = 1; step <= rise; step++) {
      const z = -l + 3 + rise - step
      p.post(x, step - 1, z, Block.WindAshlar)
      p.cell(x, step, z, Block.SandstoneAshlarStairs + (p.rotation + 2) % 4)
    }
  }

  const far = -l + 2, near = l - 2
  const otherRear = layout === 'Spiegelhöfe' ? -side : side
  const sockets = [[side, near], [otherRear, far], [-side, near], [-otherRear, far]]
  const uses: readonly GardenUse[] = ['seeds', 'tea', 'potting', 'rest']
  for (const [i, [bank, z]] of sockets.slice(0, rooms).entries()) {
    const y = z < 0 ? rise : 0
    const x = bank * (w - 2)
    if (y > 0) p.box(x - 2, 0, z - 2, x + 2, y, z + 2, Block.WindAshlar)
    const front = z > 0
    if (front) p.box(0, 0, z - 3, x, 0, z - 3, Block.BasinMosaic)
    p.place(gardenPavilion, [x, y, z], { use: uses[i], roof, worn: condition === 'Verwittert',
      crop: 3 + Math.floor(p.roll(353, bank, z) * 5) }, front ? 2 : 0)
  }
  p.place(gardenWatercourse, [0, 0, 0], { rise, length: l, reservoirWidth: source })
  gardenPlantings(p, { layout, beds })
  p.place(entranceSteps, [-1, 0, l], { width: 2 })
})
