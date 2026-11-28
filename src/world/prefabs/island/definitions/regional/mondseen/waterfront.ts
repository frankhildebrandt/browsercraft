import { Block } from '../../../../../block-ids'
import { entranceSteps } from '../../../parts/entrance-steps'
import { soundArchive } from '../../../parts/moon-sound-court/archive'
import { listeningPool } from '../../../parts/moon-sound-court/basin'
import { soundPavilion, type PavilionUse } from '../../../parts/moon-sound-court/pavilion'
import { defineRegionalSite } from '../../../parts/regional/design'

const chords = { 'Ohne Grundton': 0, 'Ohne Mittelton': 1, 'Ohne Oberton': 2 } as const
const uses: readonly PavilionUse[] = ['reading', 'pottery', 'listen', 'view']

export default defineRegionalSite({
  id: 'mondseen-waterfront', biome: 'mondseen', name: 'Klanghof am Mondsee', site: 'shore',
  lore: { stories: [
    'In das Ruder waren Rechenaufgaben gekratzt. Daran wusste ihr alter Lehrer sofort, wem es gehörte.',
  ] },
  profile: { width: 9, length: 9, height: 8, groundProbeReach: 13, maxGroundRelief: 12, waterBody: 'freshwater' },
  furnishing: Block.Bookcase,
}, (p, { accent }) => {
  const layout = p.appearance('Uferplan', ['Doppelhof', 'Westarkaden', 'Ostarkaden'])
  const count = p.appearance('Pavillons', [2, 3, 4])
  const silent = chords[p.appearance('Klangbild', ['Ohne Grundton', 'Ohne Mittelton', 'Ohne Oberton'])]
  const poolLength = p.appearance('Beckenlänge', [3, 4, 5])
  const age = p.appearance('Baualter', ['Alte Muschelterrassen', 'Jüngere Seegärten'])
  const worn = p.appearance('Erhaltungszustand', ['Gepflegt', 'Vom Wasser gezeichnet']) === 'Vom Wasser gezeichnet'
  const glass = p.appearance('Farbglas', ['Blaugrün', 'Violett']) === 'Violett' ? Block.VioletAbbeyWindow : Block.TealAbbeyWindow
  const old = age === 'Alte Muschelterrassen'
  const wall = old ? Block.TideLimestone : Block.LimestoneAshlar
  const trim = old ? Block.TideMosaic : Block.MarbleFrieze
  const tile = old ? Block.SlateMosaic : Block.OxidizedCopper
  const { width: w, length: l } = p
  const face = 4 - l, primary = layout === 'Ostarkaden' ? 1 : -1

  p.foundation(w, l, wall, -1)
  p.box(-w, 0, -l, w, 0, l, Block.VioletTuff)
  p.box(-w, 1, -l, w, 4, l, Block.Air)
  p.box(-1, 0, face, 1, 0, l, Block.TravertineTile)
  p.place(soundArchive, [0, 0, face], { silent, wall, trim, glass })
  for (const side of [-1, 1]) {
    p.place(listeningPool, [side * 3, 0, 3], { length: poolLength, step: side === primary ? 0 : poolLength - 1, rim: wall })
    p.box(side * 3, 1, l, side * w, 1, l, Block.CopperFence)
    p.box(side * 2, 1, l - 1, side * 2, 2, l - 1, accent)
    p.cell(side * 2, 3, l - 1, Block.QuartzLantern)
  }
  const bays = layout === 'Doppelhof' ? [[primary, 5], [-primary, 5], [primary, -3], [-primary, -3]]
    : [[primary, -3], [primary, 5], [-primary, -3], [-primary, 5]]
  for (const [i, [side, z]] of bays.slice(0, count).entries()) {
    p.place(soundPavilion, [side * 8, 0, z], { role: uses[i], wall, glass, tile, worn }, side < 0 ? 3 : 1)
  }
  p.place(entranceSteps, [-4, 0, -l], { width: 2 }, 2)
})
