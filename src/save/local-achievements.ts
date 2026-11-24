import { AchievementProgress, type AchievementData } from '../game/achievements/journal'

const key = 'wuerfelwild.character-achievements.v1'

export function localAchievements() {
  try {
    return new AchievementProgress(JSON.parse(localStorage.getItem(key) ?? 'null'))
  } catch {
    return new AchievementProgress()
  }
}

export function saveLocalAchievements(data: AchievementData) {
  try {
    localStorage.setItem(key, JSON.stringify(data))
  } catch {
    // The active character keeps the journal available for the current tab.
  }
}
