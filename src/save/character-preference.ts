import { validAvatar } from '../characters/appearance'
import type { Avatar } from '../characters/appearance'

const key = 'wuerfelwild.appearance'

export function readAvatar(): Avatar {
  try {
    const value = localStorage.getItem(key)
    if (validAvatar(value)) return value
  } catch { /* The classic figure is available without storage. */ }
  return 'runa'
}

export function writeAvatar(avatar: Avatar) {
  try {
    localStorage.setItem(key, avatar)
    return true
  } catch { return false }
}
