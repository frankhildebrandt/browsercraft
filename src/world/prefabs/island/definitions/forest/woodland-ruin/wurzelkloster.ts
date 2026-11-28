import { monasteryCourt } from '../../../parts/root-monastery/court'
import { rootMonasteryPlan } from '../../../parts/root-monastery/plan'
import { monasteryRoom } from '../../../parts/root-monastery/rooms'
import { definePrefab } from '../../../prefab-design'

export default definePrefab({
  lore: { stories: [
    'Die Mönche sollen den stärksten Pfeiler aus Dank stehen gelassen haben. Bei den Grabungen fanden wir dort nur Wurzeln. Vielleicht waren die Wurzeln genau der Pfeiler, den sie meinten.',
  ] },
  id: 'woodland-ruin-4', name: 'Wurzelkloster', family: 'woodland-ruin', site: 'forest',
  profile: { width: 12, length: 13, height: 10, groundProbeReach: 13, maxGroundRelief: 8, requiresAccess: true }, trimOffset: 3,
}, p => {
  const plan = rootMonasteryPlan(p)
  monasteryCourt(p, plan)
  for (const room of plan.rooms) {
    const loot = 2 + Math.floor(p.roll(198, room.at[0], room.at[2]) * 4)
    p.place(monasteryRoom, room.at, { room, plan, loot }, room.turn)
  }
})
