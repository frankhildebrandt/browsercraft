import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { entranceSteps } from '../../parts/entrance-steps'
import { windMonoliths } from '../../parts/thunder-ring/monoliths'
import { weatherVault } from '../../parts/thunder-ring/weather-vault'

export default definePrefab({
  lore: { stories: [
    'Eine Hirtin band ihre verlorene Glocke an den Ring. Als der Wind drehte, antwortete vom Gegenhang ihre entlaufene Ziege. Sie ließ die Glocke hängen.',
  ] },
  id: 'expedition-thunder-ring', name: 'Windring', site: 'field', family: 'expedition-stone-ring',
  profile: { width: 10, length: 10, height: 7, groundProbeReach: 13, maxGroundRelief: 9, minimumDryRise: 8 }, trimOffset: 4, landmark: true }, p => {
  const { length: l } = p
  const count = p.appearance('Setzung', [8, 10, 12])
  const shape = p.appearance('Ringform', ['Ellipsenring', 'Doppelring', 'Offene Sichel'])
  const depth = p.appearance('Kammertiefe', [5, 6, 7])
  const rooms = p.appearance('Wetterkammern', [2, 3, 4])
  const stair = p.appearance('Treppenachse', [-2, 2])
  const age = p.appearance('Baualter', ['Jüngere Wetterwarte', 'Alter Messplatz', 'Uralte Steinsetzung'])
  const condition = p.appearance('Erhaltungszustand', ['Gepflegt', 'Verwittert', 'Gestürzt'])
  const stone = age === 'Jüngere Wetterwarte' ? Block.StormCopper : age === 'Alter Messplatz' ? Block.MossedAshlar : Block.VioletTuff
  windMonoliths(p, { count, shape, stone, loss: condition === 'Gepflegt' ? 0 : condition === 'Verwittert' ? .18 : .34 })

  for (let z = -4; z <= l; z++) for (let x = -3; x <= 3; x++) p.post(x, 0, z, Block.SunstoneBrick)
  p.box(-1, 0, -4, 1, 0, l, Block.CompassMosaic)
  p.box(-3, 0, -2, 3, 0, 2, Block.CompassMosaic)
  p.cell(0, 1, 0, Block.ChartPlinth)
  p.cell(0, 2, 0, Block.WindCollector)
  p.cell(-2, 1, -2, Block.Sunlens)
  p.cell(2, 1, -2, Block.CobaltVane)
  weatherVault(p, { depth, rooms, stair })
  p.place(entranceSteps, [-1, 0, l], { width: 2 })
})
