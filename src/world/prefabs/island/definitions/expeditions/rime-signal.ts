import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { entranceSteps } from '../../parts/entrance-steps'
import { rimeQuarters, type RimeUse } from '../../parts/rime-signal/quarters'
import { weatherTower } from '../../parts/rime-signal/tower'

export default definePrefab({
  lore: { stories: [
    'Auf der Signalwacht hielt eine Lehrtochter das Tuch mit bloßen Händen, als die Leine riss. Ihre Finger heilten. Das Schiff unten im Schneetreiben lief mit allen Leuten ein.',
  ] },
  id: 'expedition-rime-signal', name: 'Reifgrat-Signalwacht', site: 'mountain', family: 'expedition-signal',
  profile: { width: 9, length: 8, height: 22, groundProbeReach: 13, maxGroundRelief: 12 }, trimOffset: 2, landmark: true }, p => {
  const { length: l, width: w } = p
  const layout = p.appearance('Wartenplan', ['Mittelturm', 'Westwarte', 'Ostwarte'])
  const floors = p.appearance('Messgeschosse', [2, 3, 4])
  const shelters = p.appearance('Schutzräume', [2, 3, 4])
  const old = p.appearance('Baualter', ['Alter Vermessungsturm', 'Jüngere Wetterwarte']) === 'Alter Vermessungsturm'
  const iced = p.appearance('Erhaltungszustand', ['Gepflegt', 'Vereist']) === 'Vereist'
  const glass = p.appearance('Messglas', ['Klarglas', 'Eisgrün']) === 'Klarglas' ? Block.ClearBasaltWindow : Block.TealAbbeyWindow
  const beacon = p.appearance('Kennung', ['Gold', 'Eisblau']) === 'Gold' ? Block.Sunlens : Block.QuartzLantern
  const towerX = layout === 'Mittelturm' ? 0 : (layout === 'Westwarte' ? -1 : 1) * (w - 4)
  const towerZ = -l + 4
  p.describe('Turmachse', towerX)
  p.describe('Turmzeile', towerZ)
  p.foundation(w, l, Block.RimeShale, -1)
  p.box(-w, 0, -l, w, 0, l, Block.RimeShale)
  p.box(-w + 1, 1, -l + 1, w - 1, 3, l - 1, Block.Air)
  p.box(-1, 0, towerZ + 5, 1, 0, l, Block.SlateAshlar)
  p.box(towerX, 0, towerZ + 4, 0, 0, towerZ + 5, Block.SlateAshlar)
  p.place(weatherTower, [towerX, 0, towerZ], { floors, glass, old, iced })
  const side = towerX < 0 ? 1 : -1
  const rooms = [[side, l - 2], [-side, l - 2], [side, -l + 2], [side, 0]]
  const roles: readonly RimeUse[] = ['stores', 'watch', 'rest', 'samples']
  for (const [i, [bank, z]] of rooms.slice(0, shelters).entries()) {
    const x = bank * (w - 2)
    p.box(bank * 2, 0, z, x, 0, z, Block.SlateAshlar)
    p.place(rimeQuarters, [x, 0, z], { use: roles[i], old, iced }, bank > 0 ? 1 : 3)
  }
  for (const x of [-2, 2]) {
    p.cell(x, 1, l - 1, Block.RimeveinPillar)
    p.cell(x, 2, l - 1, beacon)
  }
  p.place(entranceSteps, [-1, 0, l], { width: 2 })
})
