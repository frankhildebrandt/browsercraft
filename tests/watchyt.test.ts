import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { RoomStore } from '../server/room-store'
import { WatchYTAccounts, watchytCookie, watchytIdentity } from '../server/watchyt'
import { readClientMessage } from '../src/multiplayer/protocol'
import type { AccountInfo } from '../src/multiplayer/protocol'
import { embeddedIslandJoin } from '../src/ui/online-lobby'

const account = {
  authenticated: true,
  authType: 'discord',
  user: { id: '123456789012345678', displayName: 'Frank', username: 'frank' },
}

test('only the dedicated WatchYT session cookie is sent to the verifier', () => {
  expect(watchytCookie('watchyt_share_token=other; a=test; watchyt_session=payload.signature')).toBe('watchyt_session=payload.signature')
  expect(watchytCookie('watchyt_share_token=other')).toBeUndefined()
  expect(watchytCookie('watchyt_session=first; watchyt_session=second')).toBeUndefined()
  expect(watchytCookie('watchyt_session=invalid value')).toBeUndefined()
  expect(() => new WatchYTAccounts('https://example.invalid/api')).toThrow()
})

test('only verified Discord identities get a saved character key independent of the display name', () => {
  const identity = watchytIdentity(account)!
  expect(identity.name).toBe('Frank')
  expect(watchytIdentity({ ...account, user: { ...account.user, displayName: 'Morgenrot' } })).toEqual({
    account: identity.account, name: 'Morgenrot',
  })
  expect(watchytIdentity({ ...account, authType: 'share' })).toBeUndefined()
  expect(watchytIdentity({ ...account, authenticated: false })).toBeUndefined()
  expect(watchytIdentity({ ...account, user: { id: '../other' } })).toBeUndefined()
  const request = { type: 'join', code: 'A234567', name: 'Frank', avatar: 'mira', account: 'watchyt' }
  expect(readClientMessage(JSON.stringify(request))).toEqual(request)
  expect(readClientMessage(JSON.stringify({ ...request, account: 'share' }))).toBeNull()
})

test('each WatchYT account remembers its own figure and most recent island', () => {
  const directory = mkdtempSync(join(tmpdir(), 'wuerfelwild-watchyt-'))
  try {
    const first = watchytIdentity(account)!.account
    const second = watchytIdentity({ ...account, user: { ...account.user, id: '123456789012345679' } })!.account
    const store = new RoomStore(directory)
    store.rememberProfile(first, { avatar: 'mira', code: 'A234567' })
    store.rememberProfile(second, { avatar: 'runa', code: 'B234567' })
    store.rememberProfile(first, { avatar: 'taro', code: 'C234567' })
    const reopened = new RoomStore(directory)
    expect(reopened.profile(first)).toEqual({ avatar: 'taro', code: 'C234567' })
    expect(reopened.profile(second)).toEqual({ avatar: 'runa', code: 'B234567' })
  } finally { rmSync(directory, { recursive: true, force: true }) }
})

const signedIn: AccountInfo = { enabled: true, profile: { name: 'Frank', avatar: 'mira', code: 'A234567' } }

test('a WatchYT embed joins the last island with the verified name and saved figure', () => {
  expect(embeddedIslandJoin(signedIn, true, false)).toEqual({
    type: 'join', code: 'A234567', name: 'Frank', avatar: 'mira', account: 'watchyt',
  })
})

test('a standalone view or an explicit invitation keeps its manual join flow', () => {
  expect(embeddedIslandJoin(signedIn, false, false)).toBeUndefined()
  expect(embeddedIslandJoin(signedIn, true, true)).toBeUndefined()
})

test('reloading the WatchYT embed falls back to the existing starting island without creating one', () => {
  const withStart: AccountInfo = { enabled: true, profile: { name: 'Frank', startCode: 'B234567' } }
  expect(embeddedIslandJoin(withStart, true, false)).toBeUndefined()
  expect(embeddedIslandJoin(withStart, true, false, true)).toEqual({
    type: 'join', code: 'B234567', name: 'Frank', avatar: 'runa', account: 'watchyt',
  })
  expect(embeddedIslandJoin(withStart, false, false, true)).toBeUndefined()
  expect(embeddedIslandJoin(withStart, true, true, true)).toBeUndefined()
  expect(embeddedIslandJoin({ enabled: true, profile: { ...signedIn.profile!, startCode: 'B234567' } }, true, false, true))
    .toMatchObject({ code: 'A234567', avatar: 'mira' })
})

test('a first visit, unavailable session or incomplete character stays in the lobby', () => {
  const profiles: AccountInfo[] = [
    { enabled: false },
    { enabled: true },
    { ...signedIn, unavailable: true },
    { enabled: true, profile: { name: 'Frank' } },
    { enabled: true, profile: { name: 'Frank', code: 'A234567' } },
    { enabled: true, profile: { name: 'Frank', avatar: 'mira', code: 'INVALID' } },
  ]
  for (const profile of profiles) expect(embeddedIslandJoin(profile, true, false)).toBeUndefined()
})
