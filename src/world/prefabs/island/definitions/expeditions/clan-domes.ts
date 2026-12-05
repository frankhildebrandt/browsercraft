import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { clanCompound } from '../../parts/clan-domes/compound'
import type { Earth } from '../../parts/clan-domes/dome'

const earths = {
  Bernsteinlehm: { body: Block.AmberClay, rib: Block.RedClay, yard: Block.SteppeDust },
  Rotlehm: { body: Block.RedClay, rib: Block.AmberClay, yard: Block.RedDust },
} as const satisfies Record<string, Earth>

const hides = { Rötel: Block.RussetHide, Naturleder: Block.Rawhide, Türkis: Block.TealHide } as const

export default definePrefab({
  id: 'expedition-clan-domes', name: 'Kuppelgehöft der Rostsippe', family: 'clan-domes', site: 'field',
  landmark: true, residents: ['warden', 'villager'], trimOffset: 1,
  profile: { width: 15, length: 15, height: 14, groundProbeReach: 14, maxGroundRelief: 6, requiresAccess: true },
  lore: { stories: [
    'Eine Kuppel der Rostsippe wird nicht gemauert, sondern gewickelt. Jeden Tag kommt ein Wulst Lehm dazu, und erst wenn er trocken ist, der nächste. Wer es eilig hat, baut ein Zelt.',
    'Die Rippen außen an den Kuppeln sind keine Zier. Auf ihnen steht man, wenn nach der Regenzeit die Risse verstrichen werden. Kinder benutzen sie auch ohne Regenzeit.',
    'Das Tor zwischen den Schnitzpfählen wird bei Sonnenuntergang geschlossen. Wer danach kommt, ruft seinen Namen über die Mauer und wartet, bis jemand nachsieht, ob die Stimme dazu passt.',
  ] },
}, p => {
  const earth = earths[p.appearance('Lehm', ['Bernsteinlehm', 'Rotlehm'])]
  const hide = hides[p.appearance('Häute', ['Rötel', 'Naturleder', 'Türkis'])]
  clanCompound(p, { earth, hide })
})
