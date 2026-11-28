import { AVATARS, avatarName, validAvatar } from '../characters/appearance'
import type { Avatar } from '../characters/appearance'
import { PROTOCOL, ROOM_SIZE, validCode } from '../multiplayer/protocol'
import type { AccountInfo, Connect } from '../multiplayer/protocol'
import { by } from './elements'

const playerNameKey = 'wuerfelwild.player-name'

function savedPlayerName() {
  try { return localStorage.getItem(playerNameKey) ?? '' }
  catch { return '' }
}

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
  private readonly retry = by<HTMLButtonElement>('online-retry')
  private readonly label = by('connection-label')
  private readonly player = this.form.querySelector<HTMLInputElement>('[name="player"]')!
  private readonly join = by<HTMLButtonElement>('online-join')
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

  constructor(connect: (profile: Connect) => void, avatar: Avatar, retry: () => void) {
    this.player.value = savedPlayerName()
    this.localAvatar = avatar
    this.setAvatar(avatar, false)
    this.retry.addEventListener('click', retry)
    this.form.addEventListener('submit', event => {
      event.preventDefault()
      if (!this.ready) return
      const name = this.player.value.trim()
      if (!name) {
        this.status.textContent = 'Gib deinen Spielernamen ein.'
        return
      }
      if (!this.account) {
        try { localStorage.setItem(playerNameKey, name) } catch { /* Play without persistent storage. */ }
      }
      const profile = { name, avatar: this.avatar, account: this.account }
      if (validCode(this.invite)) connect({ type: 'join', ...profile, code: this.invite })
      else connect({ type: 'enter', ...profile })
    })
  }

  checking() {
    this.setReady(false)
    this.label.textContent = 'Verbinde mit Spielserver'
    this.status.textContent = 'Server wird geprüft …'
    this.retry.hidden = true
  }

  available(protocol: number | undefined, info: AccountInfo) {
    const available = protocol === PROTOCOL
    const { profile } = info
    const login = by<HTMLAnchorElement>('watchyt-login')
    const throughWatchYT = this.page.pathname.startsWith('/wuerfelwild/') || this.embedded
    login.hidden = !throughWatchYT || !info.enabled || Boolean(profile) || Boolean(info.unavailable)
    if (this.embedded) login.target = '_top'
    const previousAccount = this.account
    this.account = profile ? 'watchyt' : undefined
    this.player.readOnly = Boolean(profile)
    if (profile) {
      this.player.value = profile.name
      if (!previousAccount && validAvatar(profile.avatar)) this.setAvatar(profile.avatar)
    } else if (previousAccount) {
      this.player.value = savedPlayerName()
      this.accountAvatar = undefined
      this.setAvatar(this.localAvatar, false)
    }
    this.setReady(available && (!info.unavailable || !throughWatchYT) && (!this.embedded || Boolean(profile)))
    this.label.textContent = available ? 'Spielserver erreichbar' : 'Kein Spielserver verbunden'
    this.retry.hidden = this.ready
    this.status.textContent = info.unavailable && throughWatchYT ? 'Die WatchYT-Anmeldung ist gerade nicht erreichbar.' :
      !available ? (protocol === undefined ? 'Der Spielserver ist nicht erreichbar.' : 'Dieser Client und der Spielserver verwenden unterschiedliche Versionen.') :
        profile ? `WatchYT-Charakter von ${profile.name}` :
          this.embedded ? 'Melde dich bei WatchYT an, um deinen Charakter zu laden.' :
            `Bis zu ${ROOM_SIZE} Personen pro Insel.`
    if (this.ready && !this.triedAutomaticJoin) {
      const join = embeddedIslandJoin(info, this.embedded, validCode(this.invite), this.embedded && reloadedWindow())
      if (join) this.triedAutomaticJoin = true
      return join
    }
  }

  private setReady(ready: boolean) {
    this.ready = ready
    this.join.disabled = !ready
  }

  automaticJoinFailed(detail: string) {
    this.status.textContent = `Automatischer Beitritt fehlgeschlagen. ${detail} Versuch es über Beitreten erneut.`
  }
}
