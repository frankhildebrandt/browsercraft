import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { entranceSteps } from '../../parts/entrance-steps'
import { grainMill } from '../../parts/wayfarer-farm/mill'
import { farmAnnex, farmRows, type FarmRoom } from '../../parts/wayfarer-farm/yard'

export default definePrefab({
  lore: { stories: [
    'Als der Müller erkrankte, brachten die Bauern ihr Korn schon geschrotet. Am ersten Tag nach seiner Genesung mahlte er für alle, bis seine Tochter ihn vom Rad wegholte.',
  ] },
  id: 'expedition-wayfarer-farm', residents: ['farmer', 'farmer'], name: 'Wegbauernhof mit Kornmühle', site: 'field',
  family: 'expedition-farm', landmark: true, trimOffset: 0,
  profile: { width: 10, length: 10, height: 22, groundProbeReach: 13, maxGroundRelief: 8 } }, p => {
  const floors = p.appearance('Mühlengeschosse', [2, 3, 4])
  const rooms = p.appearance('Hofräume', [2, 3, 4])
  const layout = p.appearance('Hofplan', ['Doppelhof', 'Westhof', 'Osthof'])
  const millX = layout === 'Doppelhof' ? 0 : layout === 'Westhof' ? 1 : -1
  const timberCap = p.appearance('Baualter', ['Alter Fachwerkhof', 'Jüngerer Ziegelhof']) === 'Alter Fachwerkhof'
  const worn = p.appearance('Erhaltungszustand', ['Gepflegt', 'Windschäden']) === 'Windschäden'
  const span = p.appearance('Flügellänge', [5, 6])
  const blade = p.appearance('Segeltuch', ['Leinweiß', 'Ocker']) === 'Leinweiß' ? Block.CanvasLinen : Block.CanvasOchre
  const diagonal = p.appearance('Flügelstellung', ['Kreuz', 'Schräg']) === 'Schräg'
  const crop = p.appearance('Saat', ['Windkorn', 'Hafenhafer']) === 'Windkorn' ? Block.WindgrainPatch : Block.HarborOatPatch
  const rows = p.appearance('Saatreihen', [2, 3, 4])
  const mixed = p.appearance('Mischkultur', ['Reinsaat', 'Mit Salzbohnen']) === 'Mit Salzbohnen'
  const { width: w, length: l } = p
  const height = floors * 4
  const millZ = 4 - l
  p.describe('Mühlenachse', millX)
  p.describe('Flügelachse', height + 1)

  p.foundation(w, l, Block.LimestoneAshlar, -1)
  p.box(-w, 0, -l, w, 0, l, Block.HeatherTurf)
  p.box(-2, 0, millZ + 4, 2, 0, l, Block.CutStone)
  p.box(-w + 2, 0, 2, w - 2, 0, 3, Block.GardenPaving)
  for (const x of [-2, 2]) p.box(x, 0, l - 2, x, 0, l, Block.GardenPaving)
  p.place(grainMill, [millX, 0, millZ], { floors, height, blade, span, timberCap, diagonal, worn })

  const near = l - 3, far = -2
  const side = layout === 'Osthof' ? 1 : -1
  const roomLots = layout === 'Doppelhof' ? [[side, near], [-side, near], [side, far], [-side, far]]
    : [[side, near], [side, far], [-side, near], [-side, far]]
  const uses: readonly FarmRoom[] = ['granary', 'bakehouse', 'tools', 'rest']
  for (const [i, [bank, z]] of roomLots.slice(0, rooms).entries()) {
    const x = bank * (w - 2)
    p.box(x, 0, z, bank * 2, 0, z, Block.GardenPaving)
    p.place(farmAnnex, [x, 0, z], { use: uses[i], covering: timberCap ? 'tile' : 'slate',
      worn, grain: 4 + Math.floor(p.roll(816, x, z) * 5) }, bank > 0 ? 1 : 3)
  }
  for (const bank of [-1, 1]) {
    const x = bank * (w - 2)
    const fieldX = x - 2
    p.place(farmRows, [fieldX, 0, -l + 1], { length: 4, rows: Math.min(rows, 3), primary: crop, mixed })
    p.place(farmRows, [fieldX, 0, 2], { length: 3, rows, primary: Block.WindgrainPatch, mixed })
    p.workspot('harvest', bank * (w - 5), 3, [bank * (w - 3), 3], 1)
    p.cell(bank * 3, 1, l - 1, Block.WoodPaneling)
    p.cell(bank * 3, 2, l - 1, Block.CopperLantern)
  }
  p.place(entranceSteps, [-1, 0, l], { width: 2 })
})
