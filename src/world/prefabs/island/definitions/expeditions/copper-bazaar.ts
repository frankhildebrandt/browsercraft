import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { exchangeHall, marketArcade } from '../../parts/copper-bazaar/hall'
import { marketStall, type StallUse } from '../../parts/copper-bazaar/stall'
import { entranceSteps } from '../../parts/entrance-steps'

export default definePrefab({
  lore: { stories: [
    'Als das erste Kupfer ausblieb, hängten die Händler leere Schalen in die Bögen. Wer hindurchging, hörte am Klang, welcher Stand noch Kredit gab.',
    'Der erste Händler wog hier mit zwei Kupferschalen. Seine Tochter schlug sie zum Marktschluss wie Becken zusammen.',
    'Zur Ernte brachte früher jeder Hof einen Laib hierher. Wer sein Feld verloren hatte, nahm abends zwei mit.',
  ] },
  id: 'expedition-copper-bazaar', name: 'Bogenmarkt der Kupfergärten', site: 'field', family: 'expedition-market', residents: ['curio', 'grocer'],
  profile: { width: 11, length: 12, height: 13, groundProbeReach: 15, maxGroundRelief: 9 }, trimOffset: 5, landmark: true }, p => {
  const { width: w, length: l } = p
  const layout = p.appearance('Marktgrundriss', ['Spiegelhöfe', 'Versetzte Gassen', 'Einseitige Ladenzeile'])
  const count = p.appearance('Ladenkammern', [4, 5, 6, 7, 8])
  const radius = p.appearance('Kuppelweite', [4, 5])
  const height = p.appearance('Kuppelhöhe', [3, 4])
  const floor = p.appearance('Hofbelag', ['Flutmosaik', 'Klinker']) === 'Flutmosaik' ? Block.TideMosaic : Block.HoneyClinker
  const awning = p.appearance('Markisen', ['Leinen', 'Ocker']) === 'Leinen' ? Block.CanvasLinen : Block.CanvasOchre
  const old = p.appearance('Baualter', ['Alter Ziegelbasar', 'Jüngere Kupferhalle']) === 'Alter Ziegelbasar'
  const condition = p.appearance('Erhaltungszustand', ['Gepflegt', 'Patina', 'Lücken in den Markisen'])
  const glass = p.appearance('Glasfarbe', ['Seegrün', 'Bernstein']) === 'Seegrün' ? Block.TealAbbeyWindow : Block.AmberAbbeyWindow
  const flank = p.appearance('Erster Hof', [-1, 1])
  const brick = old ? Block.FlemishBrick : Block.SunstoneBrick
  const copper = old ? Block.StormCopper : Block.CopperPanel

  p.foundation(w, l, brick, -1)
  p.box(-w, 0, -l, w, 0, l, floor)
  p.box(-w + 1, 1, -l + 1, w - 1, 3, l - 1, Block.Air)
  p.place(exchangeHall, [0, 0, 0], { radius, height, glass, brick, copper,
    patch: condition === 'Gepflegt' ? undefined : (x, z) => p.roll(556, x, z) < .27 })
  for (const side of [-1, 1]) {
    p.place(marketArcade, [0, 0, side * (l - 4)], { brick, roof: old ? Block.ClayRoof : Block.CopperRoof,
      breach: condition === 'Lücken in den Markisen' && side === flank })
    const court = side * (l - 2), bank = layout === 'Spiegelhöfe' ? flank : side * flank
    const x = bank * (w - 4)
    p.box(-w + 1, 0, court, w - 1, 0, court, Block.GardenPaving)
    p.box(x - 1, 0, court - 1, x + 1, 0, court + 1, Block.TideMosaic)
    p.cell(x, 0, court, Block.Water)
    p.cell(-x, 1, court, Block.StonePlanter)
    p.cell(-x, 2, court, p.palette.growth)
    for (const post of [-w, w]) {
      p.cell(post, 1, side * (l - 1), Block.SunstoneBrick)
      p.cell(post, 2, side * (l - 1), Block.CopperLantern)
    }
  }

  const far = l - 4, middle = 3
  const east = [far, middle, -far, -middle].map(z => [flank, z])
  const west = [-far, -middle, far, middle].map(z => [-flank, z])
  const slots = layout === 'Einseitige Ladenzeile' ? [...east, ...west] : layout === 'Versetzte Gassen'
    ? east.flatMap((cell, i) => [cell, west[i]]) : east.flatMap(([side, z]) => [[side, z], [-side, z]])
  const roles: readonly StallUse[] = ['draper', 'glass', 'lanterns', 'pottery', 'scribe', 'grocer', 'lanterns', 'pottery']
  for (const [i, [side, z]] of slots.slice(0, count).entries()) {
    const x = side * (w - 3)
    p.box(side * 2, 0, z, x, 0, z, Block.GardenPaving)
    p.place(marketStall, [x, 0, z], { use: roles[i], brick, glass, canvas: awning,
      worn: condition === 'Lücken in den Markisen' && i % 2 === 1, stock: 3 + Math.floor(p.roll(82, x, z) * 4) }, side < 0 ? 3 : 1)
  }
  p.box(-1, 0, -l, 1, 0, l, Block.TideMosaic)
  p.box(0, 1, -l, 0, 2, l, Block.Air)
  p.place(entranceSteps, [-1, 0, l], { width: 2 })
  p.place(entranceSteps, [1, 0, -l], { width: 2 }, 2)
})
