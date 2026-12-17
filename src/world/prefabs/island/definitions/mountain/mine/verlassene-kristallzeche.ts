import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { crystalChamber } from '../../../parts/crystal-mine/chamber'
import { aditGallery, aditMouth } from '../../../parts/crystal-mine/adit'
import { landwardSteps } from '../../../parts/signal-station/quarters'

export default definePrefab({
  lore: { stories: [
    'Aus der Kristallzeche nahm der letzte Steiger nur das Namensbrett mit. Die schönsten Kristalle ließ er an der Wand, damit seine Nachfolger den Ort noch mit eigenen Augen sehen konnten.',
  ] },
  id: 'mine-8', name: 'Verlassene Kristallzeche', family: 'mine', residents: ['miner'], site: 'mountain',
  profile: { width: 7, length: 9, height: 8, groundProbeReach: 9, maxGroundRelief: 14,
    faceUphill: 'back', requiresAccess: true }, trimOffset: 7,
}, p => {
  const { width: w, length: l, palette: { stone } } = p
  const depth = p.appearance('Abstieg', [3, 4])
  const count = p.appearance('Kammern', [1, 2, 3])
  const width = p.appearance('Kammerbreite', [2, 3])
  const quartz = p.appearance('Ader', ['Quarz', 'Amethyst', 'Opal'])
  const side = p.appearance('Lagerseite', ['Links', 'Rechts']) === 'Links' ? -1 : 1
  const gate = p.appearance('Lagerzugang', ['Offenes Lager', 'Eisengitter']) === 'Eisengitter'
  const rubble = p.appearance('Erhaltung', ['Gestützt', 'Verschütteter Rand']) === 'Verschütteter Rand'
  const portal = p.appearance('Mundloch', ['Holzjoch', 'Steinrahmen'])
  const gem = quartz === 'Quarz' ? Block.Quartz : quartz === 'Amethyst' ? Block.Amethyst : Block.OpalOre
  const entrance = l - 2, floor = -depth, near = entrance - depth - 2, far = 4 - l

  p.place(aditMouth, [0, 0, entrance], { depth, portal, rubble })
  p.place(landwardSteps, [0, 0, 0], { run: l + 1, drop: 12, stair: Block.StoneStairs, footing: stone })
  p.place(aditGallery, [0, floor, 1 - l], { run: near + l - 1, gem, rubble })
  const placeChamber = (bearing: number, row: number, halfWidth: number, storage: boolean) => {
    p.place(crystalChamber, [bearing * 2, floor, row],
      { reach: w - 2, halfWidth, gem, gate: storage && gate,
        loot: storage ? [{ id: Item.Crystal, count: 2 + Math.floor(p.roll(28) * 3) }, { id: Block.QuartzLantern, count: 1 }] : [] },
      bearing < 0 ? 1 : 3)
  }
  placeChamber(side, far, width, true)
  if (count >= 2) placeChamber(-side, far, width, false)
  if (count === 3) placeChamber(side, 0, 2, false)
  p.workspot('mine', 0, far, [-side * 2, far], floor + 1)
})
