import { HOTBAR_SIZE } from '../game/inventory'
import type { Pose } from '../game/player'
import { validCode, validPose } from '../multiplayer/protocol'
import { validAvatar } from '../characters/appearance'
import type { Avatar } from '../characters/appearance'
import { isCreativeItem } from '../items/catalog'
import { validIslandRevision } from '../world/island-admin'

const KEY = 'wuerfelwild.update-resume'

interface LocalResume { type: 'local'; id: string; flying: boolean }
export interface OnlineResume {
  type: 'online'
  code: string
  name: string
  avatar: Avatar
  pose: Pose
  selected: number
  bar: number[]
  flying: boolean
  account?: 'watchyt'
  islandRevision?: number
}
type Resume = LocalResume | OnlineResume

export function storeResume(resume?: Resume) {
  if (resume) sessionStorage.setItem(KEY, JSON.stringify(resume))
  else sessionStorage.removeItem(KEY)
}

export function takeResume(): Resume | undefined {
  try {
    const saved = sessionStorage.getItem(KEY)
    if (!saved) return
    sessionStorage.removeItem(KEY)
    const resume = JSON.parse(saved) as Resume
    if (resume?.type === 'local' && typeof resume.id === 'string' && resume.id.length) return resume
    if (resume?.type === 'online' && validCode(resume.code) && validPose(resume.pose) && typeof resume.name === 'string' &&
      resume.name.trim().length && resume.name.length <= 24 && validAvatar(resume.avatar) &&
      (resume.account === undefined || resume.account === 'watchyt') &&
      (resume.islandRevision === undefined || validIslandRevision(resume.islandRevision)) &&
      typeof resume.flying === 'boolean' && Number.isInteger(resume.selected) && resume.selected >= 0 && resume.selected < HOTBAR_SIZE &&
      Array.isArray(resume.bar) && resume.bar.length === HOTBAR_SIZE && resume.bar.every(isCreativeItem)) return resume
  } catch { /* A rejected handoff leaves the normal world and room selectors available. */ }
}
