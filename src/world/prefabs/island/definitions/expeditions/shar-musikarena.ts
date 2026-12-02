import { Block as B } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { arenaCourt, audienceBanks } from '../../parts/music-arena/auditorium'
import { festivalCanopy, stageAndBackline } from '../../parts/music-arena/stage'
import { landwardSteps } from '../../parts/signal-station/quarters'

const colors = {
  Petrol: { cloth: B.TealHide, slope: B.TealHideRoof, trim: B.OxidizedCopper },
  Zinnober: { cloth: B.RussetHide, slope: B.RussetHideRoof, trim: B.BeatenCopper },
  Safran: { cloth: B.CanvasOchre, slope: B.OchreCanvasRoof, trim: B.BrassPanel },
} as const

export default definePrefab({
  id: 'shar-musikarena', name: 'Musikarena SHAR', family: 'music-arena', site: 'field',
  landmark: true, infill: 'afterTrails', islandChance: 1 / 8, trimOffset: 2,
  profile: { width: 14, length: 14, height: 17, groundProbeReach: 14, maxGroundRelief: 6,
    minimumDryRise: 1, requiresAccess: true },
  lore: { stories: [
    'Beim ersten Konzert saß der Orgelbauer in der letzten Reihe. Als sein Enkel auf der Bühne die dritte Taste fand, stimmte der ganze Rang in den Akkord ein.',
  ] },
}, p => {
  const color = colors[p.appearance('Festivalfarben', ['Petrol', 'Zinnober', 'Safran'])]
  const roof = p.appearance('Bühnendach', ['Firstsegel', 'Doppelsegel'])
  const banks = p.appearance('Ränge', ['Dreistufig', 'Fächerrang', 'Logenrang'])
  arenaCourt(p, color.trim)
  audienceBanks(p, banks, color.trim)
  stageAndBackline(p, color.trim)
  festivalCanopy(p, roof, color)
  p.place(landwardSteps, [0, 0, 15], { run: 0 })
})
