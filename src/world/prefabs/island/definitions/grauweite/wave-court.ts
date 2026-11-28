import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'

export default definePrefab({
  lore: { stories: [
    'Ein Taucher hielt die Wellen im Stein für Werkspuren. Erst als er im Sand daneben dieselbe Form unter seinen Händen spürte, verstand er, wie alt der Boden war.',
  ] },
  id: 'grauweite-wellenhof', name: 'Versunkener Wellenhof', site: 'reef',
  family: 'steppe-drowned', landmark: true, profile: { width: 5, length: 5, height: 6, groundProbeReach: 7, waterBody: 'ocean' },
  trimOffset: 4 }, p => {
  const relic = p.appearance('Fundstück', ['Muschel', 'Altes Wellenrelief'])
  const w = p.width, l = p.length
  p.foundation(w, l, Block.WindLimestone, -1)
  p.box(-w, 0, -l, w, 0, l, Block.WindAshlar)
  p.box(-1, 0, -l, 1, 0, l, Block.BasinMosaic)
  p.box(-w, 1, -l, w, 1, -l, Block.WaveCarving)
  for (const x of [-w + 1, w - 1]) for (const z of [-l + 1, 0, l - 1]) {
    const rise = 2 + Math.floor(p.roll(262, x, z) * 3)
    p.box(x, 1, z, x, rise, z, Block.WindAshlar)
    p.cell(x, rise, z, Block.WaveCarving)
  }
  p.box(-2, 1, -l + 2, 2, 1, -l + 2, Block.WindAshlar)
  p.cell(0, 2, -l + 2, relic === 'Muschel' ? Block.DriftPearl : Block.WaveCarving)
  p.cell(-2, 2, -l + 2, Block.TideBlossom)
  p.cell(2, 2, -l + 2, Block.Starwort)
})
