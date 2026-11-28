import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { tent } from '../../parts/tent'
import { entranceSteps } from '../../parts/entrance-steps'
import type { PrefabBuilder } from '../../prefab-builder'

/** Join the ribs face to face so their eroded crowns survive gravity. */
function fossilRib(p: PrefabBuilder, { span, height }: { span: number; height: number }) {
  for (const side of [-1, 1]) {
    p.post(side * span, 0, 0, Block.WindLimestone)
    for (let inset = 0; inset <= span; inset++) {
      const x = (span - inset) * side
      const y = Math.floor(height * Math.sqrt(1 - (1 - inset / span) ** 2))
      const previous = inset === 0 ? 0 : Math.floor(height * Math.sqrt(1 - ((span - inset + 1) / span) ** 2))
      p.box(x, previous, 0, x, y + 1, 0, Block.LimeRib)
    }
  }
}

export default definePrefab({
  lore: { stories: [
    'Die Rippen gaben dem Lager gerade genug Schatten für die Kranken. Ein Händler wollte eine als Andenken mitnehmen. Die Genesenen kauften sie ihm mit ihrem ersten Wochenlohn wieder ab.',
  ] },
  id: 'grauweite-ripprast', name: 'Rippenrast', site: 'field',
  family: 'steppe-fossil', landmark: true, profile: { width: 9, length: 11, height: 13, groundProbeReach: 13, maxGroundRelief: 9 }, trimOffset: 0 }, p => {
  const ribs = p.appearance('Rippenbögen', [3, 4, 5])
  const span = p.appearance('Spannweite', [6, 7, 8])
  const length = (ribs - 1) * 2
  const ochre = p.appearance('Rasttuch', ['Rostrot', 'Kalkweiß']) === 'Rostrot'
  for (let z = -length - 2; z <= length + 2; z++) {
    for (let x = -2; x <= 2; x++) p.post(x, 0, z, Block.ShellGravel)
  }
  for (let index = 0; index < ribs; index++) {
    const z = index * 4 - length
    const height = 6 + Math.floor(p.roll(281, index) * 3) + (index === Math.floor(ribs / 2) ? 2 : 0)
    p.place(fossilRib, [0, 1, z], { span, height })
  }
  p.place(entranceSteps, [-1, 0, length + 2], { width: 2 })
  p.place(tent, [span + 2, 0, -1], { halfWidth: 2, halfLength: 3, ochre }, 1)
  for (const x of [-3, 3]) {
    p.post(x, 0, length + 1, Block.WindAshlar)
    p.cell(x, 1, length + 1, Block.SaltLantern)
  }
})
