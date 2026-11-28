import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { entranceSteps } from '../../../parts/entrance-steps'
import { salternFlume } from '../../../parts/saltern/flume'
import { saltShed, type SaltShedUse } from '../../../parts/saltern/shed'

export default defineRegionalSite({
  id: 'salzpfanne-terrace', biome: 'salzpfanne', name: 'Salzsiederhof mit Trockenbeeten', site: 'field',
  lore: { stories: [
    'Das erste Fass zurückgewonnenes Salz ging an die Frau mit dem kleinsten Garten. Sie hatte im Regen am meisten verloren.',
  ] },
  profile: { width: 11, length: 10, height: 8, groundProbeReach: 15, maxGroundRelief: 9, minimumDryRise: 4 },
  furnishing: Block.CeramicJug,
}, (p, { accent }) => {
  const { width: w, length: l } = p
  const layout = p.appearance('Beckenplan', ['Doppelreihe', 'Westterrassen', 'Ostterrassen'])
  const pans = p.appearance('Solebecken', [4, 5, 6])
  const sheds = p.appearance('Salzhütten', [2, 3, 4])
  const age = p.appearance('Baualter', ['Alter Kalkhof', 'Jüngere Soleterrassen'])
  const worn = p.appearance('Erhaltungszustand', ['Gepflegt', 'Salzverkrustet']) === 'Salzverkrustet'
  const lining = p.appearance('Beckenbelag', ['Elfenbein', 'Ocker']) === 'Elfenbein' ? Block.IvoryTile : Block.OchreTile
  const banks = p.appearance('Vorratsbeckenbreite', [1, 2])
  const rim = age === 'Alter Kalkhof' ? Block.TideLimestone : Block.LimestoneAshlar
  const tile = age === 'Alter Kalkhof' ? Block.IvoryTile : Block.SandstoneAshlar
  const gate = 4 - l
  const main = layout === 'Westterrassen' ? -1 : 1
  p.foundation(w, l, rim, -1)
  p.box(-w, 0, -l, w, 0, l, Block.SaltCrust)
  p.box(-w + 1, 1, -l + 1, w - 1, 3, l - 1, Block.Air)
  p.box(-1, 0, -l, 1, 0, l, accent)
  p.box(-7, 0, gate, 7, 0, gate, Block.TravertineTile)
  for (const side of [-1, 1]) {
    const x = side * 4
    p.place(salternFlume, [x, 0, 0], { gate, pans: side === main ? Math.ceil(pans / 2) : Math.floor(pans / 2), banks, rim, lining })
    for (const z of [-l + 1, l - 1]) {
      p.cell(side * 2, 1, z, Block.LimeRib)
      p.cell(side * 2, 2, z, Block.SaltLantern)
    }
    p.cell(side * 7, 1, l - 2, Block.FreightCrate)
  }
  const near = l - 3, rear = gate - 2
  const sites = layout === 'Doppelreihe' ? [[main, near], [-main, near], [main, rear], [-main, rear]]
    : [[main, near], [main, rear], [-main, near], [-main, rear]]
  const roles: readonly SaltShedUse[] = ['store', 'filters', 'weigh', 'rest']
  for (const [i, [side, z]] of sites.slice(0, sheds).entries()) {
    const x = side * (w - 2)
    p.place(saltShed, [x, 0, z], { use: roles[i], rim, tile, worn }, side < 0 ? 3 : 1)
  }
  p.place(entranceSteps, [-1, 0, l], { width: 2 })
})
