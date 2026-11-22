import { AVATARS, validCode } from '../multiplayer/protocol'
import type { Avatar, Connect } from '../multiplayer/protocol'
import { by, el } from './elements'

const LAST_ROOM = 'wuerfelwild.online-room'

export class OnlineLobby {
  private readonly form = by<HTMLFormElement>('online-form')
  private readonly status = by('online-status')

  constructor(connect: (profile: Connect) => void) {
    const options = by('avatar-options')
    for (const [index, avatar] of AVATARS.entries()) {
      const label = el('label', 'avatar-option')
      const radio = el('input')
      radio.type = 'radio'
      radio.name = 'avatar'
      radio.value = avatar.id
      radio.checked = index === 0
      const picture = el('img')
      picture.src = `${import.meta.env.BASE_URL}characters/${avatar.id}.png`
      picture.alt = ''
      picture.loading = 'lazy'
      label.append(radio, picture, el('span', '', avatar.name))
      options.append(label)
    }
    let invite = new URL(location.href).searchParams.get('room')?.toUpperCase()
    if (!invite) {
      try { invite = localStorage.getItem(LAST_ROOM) ?? undefined } catch { /* A room can still be joined by code. */ }
    }
    if (validCode(invite)) {
      this.form.querySelector<HTMLInputElement>('[name="room"]')!.value = invite
      by<HTMLDetailsElement>('online-lobby').open = true
    }
    this.form.addEventListener('submit', event => {
      event.preventDefault()
      const fields = new FormData(this.form)
      const name = String(fields.get('player')).trim()
      const avatar = String(fields.get('avatar')) as Avatar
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
        connect({ type: 'join', name, avatar, code })
      } else {
        connect({ type: 'host', name, avatar, seed: by<HTMLInputElement>('world-seed').value.trim(),
          island: String(fields.get('island')).trim() || undefined,
          mode: fields.get('roomMode') === 'collect' ? 'collect' : 'free' })
      }
    })
  }

  available(available: boolean) {
    this.status.textContent = available ? 'Bis zu acht Personen pro Insel. Alle Inseln erscheinen auf der Inselkarte.' :
      'Starte Würfelwild mit dem Mehrspieler-Server.'
    by<HTMLButtonElement>('online-host').disabled = !available
    by<HTMLButtonElement>('online-join').disabled = !available
    if (available) by('connection-label').textContent = 'Solo und Mehrspieler'
  }

  remember(code: string) {
    this.form.querySelector<HTMLInputElement>('[name="room"]')!.value = code
    try { localStorage.setItem(LAST_ROOM, code) } catch { /* The code remains available in the lobby. */ }
  }
}
