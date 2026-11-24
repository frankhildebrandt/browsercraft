import { AVATARS, avatarName, validAvatar } from '../characters/appearance'
import type { Avatar } from '../characters/appearance'
import { validCode } from '../multiplayer/protocol'
import type { AccountInfo, Connect } from '../multiplayer/protocol'
import { by } from './elements'

const LAST_ROOM = 'wuerfelwild.online-room'

export function embeddedIslandJoin(info: AccountInfo, embedded: boolean, invited: boolean, reloaded = false): Connect | undefined {
  const { profile } = info
  if (!embedded || invited || !info.enabled || info.unavailable || !profile) return
  const returning = validCode(profile.code)
  const code = returning ? profile.code : reloaded ? profile.startCode : undefined
  if (!validCode(code)) return
  const avatar = validAvatar(profile.avatar) ? profile.avatar : returning ? undefined : AVATARS[0].id
  if (avatar) return { type: 'join', code, name: profile.name, avatar, account: 'watchyt' }
}

function reloadedWindow() {
  const reloaded = (view: Window) => view.performance.getEntriesByType('navigation')
    .some(entry => (entry as PerformanceNavigationTiming).type === 'reload')
  if (reloaded(window)) return true
  try { return Boolean(window.top && window.top !== window && reloaded(window.top)) }
  catch { return false }
}

export class OnlineLobby {
  private readonly form = by<HTMLFormElement>('online-form')
  private readonly status = by('online-status')
  private readonly panel = by<HTMLDetailsElement>('online-lobby')
  private readonly room = this.form.querySelector<HTMLInputElement>('[name="room"]')!
  private readonly page = new URL(location.href)
  private readonly invite = this.page.searchParams.get('room')?.toUpperCase()
  private readonly embedded = this.page.searchParams.get('embed') === 'watchyt'
  private account?: 'watchyt'
  private ready = false
  private triedAutomaticJoin = false

  private accountAvatar?: Avatar
  private localAvatar: Avatar

  get avatar() { return this.accountAvatar ?? this.localAvatar }
  get usesAccount() { return this.account === 'watchyt' }

  setAvatar(avatar: Avatar, account = this.usesAccount) {
    if (account) this.accountAvatar = avatar
    else this.localAvatar = avatar
    by('online-character-name').textContent = avatarName(this.avatar)
  }

  constructor(connect: (profile: Connect) => void, avatar: Avatar) {
    this.localAvatar = avatar
    this.setAvatar(avatar, false)
    let invite = this.invite
    if (!invite) {
      try { invite = localStorage.getItem(LAST_ROOM) ?? undefined } catch { /* A room can still be joined by code. */ }
    }
    if (validCode(invite)) {
      this.room.value = invite
      this.panel.open = true
    }
    if (this.embedded) this.panel.open = true
    this.form.addEventListener('submit', event => {
      event.preventDefault()
      if (!this.ready) return
      const fields = new FormData(this.form)
      const name = String(fields.get('player')).trim()
      const avatar = this.avatar
      const code = String(fields.get('room')).trim().toUpperCase()
      const type = (event.submitter as HTMLButtonElement | null)?.value
      if (!name) {
        this.status.textContent = 'Gib deinen Spielernamen ein.'
        return
      }
      if (type === 'join' || (!type && code)) {
        if (!validCode(code)) {
          this.status.textContent = 'Gib den siebenstelligen Raumcode ein.'
          return
        }
        connect({ type: 'join', name, avatar, code, account: this.account })
      } else {
        connect({ type: 'host', name, avatar, account: this.account, seed: by<HTMLInputElement>('world-seed').value.trim(),
          island: String(fields.get('island')).trim() || undefined })
      }
    })
  }

  available(available: boolean, info: AccountInfo) {
    const { profile } = info
    const login = by<HTMLAnchorElement>('watchyt-login')
    const throughWatchYT = this.page.pathname.startsWith('/wuerfelwild/') || this.embedded
    login.hidden = !throughWatchYT || !info.enabled || Boolean(profile) || Boolean(info.unavailable)
    if (this.embedded) login.target = '_top'
    this.ready = available && (!info.unavailable || !throughWatchYT) && (!this.embedded || Boolean(profile))
    if (profile) {
      this.account = 'watchyt'
      const name = this.form.querySelector<HTMLInputElement>('[name=player]')!
      name.value = profile.name
      name.readOnly = true
      if (!validCode(this.invite)) this.room.value = profile.code ?? ''
      if (validAvatar(profile.avatar)) this.setAvatar(profile.avatar)
      this.panel.open = true
    }
    this.status.textContent = info.unavailable ? 'Die WatchYT-Anmeldung ist gerade nicht erreichbar.' +
      (this.ready ? ' Der eigenständige Mehrspieler ist für Gäste verfügbar.' : '') :
      !available ? 'Starte Würfelwild mit dem Mehrspieler-Server.' :
        profile ? `WatchYT-Charakter von ${profile.name}` :
          this.embedded ? 'Melde dich bei WatchYT an, um deinen Charakter zu laden.' :
            'Bis zu acht Personen pro Insel. Alle Inseln erscheinen auf der Inselkarte.'
    by<HTMLButtonElement>('online-host').disabled = !this.ready
    by<HTMLButtonElement>('online-join').disabled = !this.ready
    if (available) by('connection-label').textContent = 'Solo und Mehrspieler'
    if (this.ready && !this.triedAutomaticJoin) {
      const join = embeddedIslandJoin(info, this.embedded, this.invite !== undefined, this.embedded && reloadedWindow())
      if (join) this.triedAutomaticJoin = true
      return join
    }
  }

  automaticJoinFailed(detail: string) {
    this.panel.open = true
    this.status.textContent = `Automatischer Beitritt fehlgeschlagen. ${detail} Du kannst eine Insel manuell wählen.`
  }

  remember(code: string) {
    this.room.value = code
    try { localStorage.setItem(LAST_ROOM, code) } catch { /* The code remains available in the lobby. */ }
  }
}
