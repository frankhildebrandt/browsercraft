import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { arch } from '../../parts/arch'
import { entranceSteps } from '../../parts/entrance-steps'
import { slateGable } from '../../parts/slate-gable'
import { lightNiche, type NicheUse } from '../../parts/sunlens/light-niche'
import { sunlensVault } from '../../parts/sunlens/vault'

export default definePrefab({
  lore: { stories: [
    'Der Schleifer fing das Licht mit einer gesprungenen Linse ein. Auf der Wand erschienen zwei Sonnen. Seine Tochter übernahm die Vorführung und verdiente das Geld für eine neue Linse.',
  ] },
  id: 'expedition-sunlens-gallery', name: 'Sonnenlinsengalerie', site: 'mountain', family: 'expedition-gallery',
  profile: { width: 7, length: 8, height: 9, groundProbeReach: 11, maxGroundRelief: 10 }, trimOffset: 0, landmark: true }, p => {
  const { width: w, length: l, height: h } = p
  const arches = p.appearance('Lichtschächte', [2, 3, 4])
  const chambers = p.appearance('Kristallkammern', [2, 3, 4])
  const layout = p.appearance('Galeriegrundriss', ['Spiegelflügel', 'Versetzte Kammern', 'Gegengewölbe'])
  const color = p.appearance('Glasfarbe', ['Bernstein', 'Veilchen', 'Seegrün'])
  const glass = color === 'Bernstein' ? Block.AmberAbbeyWindow : color === 'Veilchen' ? Block.VioletAbbeyWindow : Block.TealAbbeyWindow
  const age = p.appearance('Baualter', ['Junges Schleifhaus', 'Alte Geodenwarte'])
  const condition = p.appearance('Erhaltungszustand', ['Gepflegt', 'Verwittert', 'Aufgebrochen'])
  const stone = age === 'Junges Schleifhaus' ? Block.Quartz : Block.Amethyst

  p.foundation(w, l, Block.VioletTuff, -1)
  p.box(-w, 0, -l, w, 0, l, Block.VioletTuff)
  p.box(-1, 0, -l + 1, 1, 0, l, Block.CompassMosaic)
  for (const x of [-3, 3]) {
    p.box(x, 1, -l, x, 1, l - 1, Block.SunstoneBrick)
    p.box(x, 4, -l, x, 6, l - 1, Block.VioletTuff)
    if (condition !== 'Gepflegt') for (let z = -l + 5; z < l - 1; z += 3) p.cell(x, 1, z, Block.MossedAshlar)
  }
  const near = l - 3
  const openings = layout === 'Spiegelflügel' ? [[-1, near], [1, near], [-1, 0], [1, 0]]
    : layout === 'Versetzte Kammern' ? [[-1, near], [1, -1], [-1, -1], [1, near]]
      : [[1, 0], [-1, 1], [1, near + 1], [-1, near + 1]]
  const uses: readonly NicheUse[] = ['polishing', 'geode', 'charts', 'survey']
  for (const [i, [side, z]] of openings.slice(0, chambers).entries()) {
    const x = side * (w - 2)
    p.box(side * 2, 0, z, x, 0, z, Block.SunstoneBrick)
    p.box(side * 3, 1, z, side * 3, 3, z, Block.Air)
    p.place(lightNiche, [x, 0, z], { use: uses[i], glass, stone, damaged: condition === 'Aufgebrochen' }, side < 0 ? 3 : 1)
  }
  for (let i = 0; i < arches; i++) {
    const z = l - 1 - Math.round(i * (l + 1) / (arches - 1))
    p.place(arch, [0, 0, z], { halfWidth: 3, height: 5 + i % 2, material: Block.SunstoneBrick })
    for (const x of [-2, 2]) {
      p.cell(x, 1, z, Block.CompassMosaic)
      p.cell(x, 2, z, i % 2 === 0 ? Block.Sunlens : Block.QuartzLantern)
    }
  }
  p.place(slateGable, [0, 0, 1], { width: 4, length: l - 1, eaves: h - 2, wall: Block.VioletTuff,
    underlay: Block.SunstoneBrick, tile: age === 'Junges Schleifhaus' ? Block.CopperRoof : Block.SlateRoof,
    breach: condition === 'Aufgebrochen' })
  sunlensVault(p, stone)
  p.place(entranceSteps, [-1, 0, l], { width: 2 })
})
