import { COAL_HEAT } from '../game/crafting'
import type { Session } from '../game/session'
import { Block } from '../world/block-ids'
import { button, el, iconNode } from './elements'

/** Let coal be loaded independently of the recipe being prepared. */
export function furnaceControls(session: Session, icon: (id: number) => string, light: () => void) {
  const heat = session.furnaceHeat
  const coal = session.inventory.count(Block.Coal)
  const controls = el('section', 'furnace-controls')
  const fuel = el('div', 'furnace-fuel')
  const status = el('p', 'furnace-heat', heat ? `Heiß · ${heat} Hitze übrig` : 'Ofen kalt')
  status.setAttribute('role', 'status')
  const ignite = button(heat ? 'Kohle nachlegen' : 'Mit Kohle anheizen', light)
  ignite.dataset.focus = 'furnace-light'
  ignite.disabled = !coal || heat > 1
  fuel.append(iconNode(Block.Coal, icon), el('span', '', `${coal} Kohle im Vorrat`), ignite)
  controls.append(status, fuel, el('p', 'muted', `Eine Kohle liefert ${COAL_HEAT} Hitze. Bei höchstens 1 Resthitze kannst du nachlegen.`))
  return controls
}
