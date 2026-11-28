import type { Achievement } from '../game/achievements/catalog'
import { achievementReward } from '../game/wallet/rewards'
import { formatTalerChange } from '../game/wallet/taler-format'
import { medal } from './achievement-medal'
import { el } from './elements'
import { talerIcon } from './taler-icon'

function sparks(tier: Achievement['tier']) {
  const burst = el('span', 'achievement-burst')
  burst.setAttribute('aria-hidden', 'true')
  const count = 10 + tier * 4
  for (let i = 0; i < count; i++) {
    const angle = i * 2 * Math.PI / count
    const distance = 48 + tier * 13 + i % 3 * 15
    const spark = el('i')
    spark.style.setProperty('--spark-x', `${Math.round(Math.cos(angle) * distance)}px`)
    spark.style.setProperty('--spark-y', `${Math.round(Math.sin(angle) * distance * .76)}px`)
    spark.style.setProperty('--spark-delay', `${i % 4 * 34}ms`)
    burst.append(spark)
  }
  return burst
}

/** The "+35 Taler" line of an achievement that pays a reward. */
function reward(taler: number) {
  const line = el('small', 'achievement-reward')
  line.innerHTML = talerIcon
  line.append(formatTalerChange(taler))
  return line
}

export function celebration(entry: Achievement) {
  const card = el('div', `achievement-celebration unlock-tier-${entry.tier}`)
  const graphic = medal(entry)
  const emblem = el('div', 'achievement-emblem')
  emblem.append(sparks(entry.tier), graphic)
  const detail = el('div', 'achievement-unlock-text')
  const scope = entry.scope === 'island' ? 'Inselerfolg' : 'Weltweiter Erfolg'
  detail.append(el('small', 'eyebrow', 'Erfolg freigeschaltet'), el('strong', '', entry.title),
    el('small', 'achievement-scope', `${scope} · ${['Bronze', 'Silber', 'Gold'][entry.tier - 1]}`))
  const taler = achievementReward(entry)
  if (taler) detail.append(reward(taler))
  card.append(emblem, detail)
  return card
}
