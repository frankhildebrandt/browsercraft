import { expect, test } from 'vitest'
import { islandAdmins } from '../server/admin-access'
import { watchytAccountKey } from '../server/watchyt'

test('listed Discord accounts are admins on every island, others only on their own', () => {
  const isAdmin = islandAdmins({ WUERFELWILD_ADMIN_DISCORD_IDS: ' 42 , 7' })
  expect(isAdmin(watchytAccountKey('42'))).toBe(true)
  expect(isAdmin(watchytAccountKey('7'))).toBe(true)
  expect(isAdmin(watchytAccountKey('8'))).toBe(false)
  expect(isAdmin(watchytAccountKey('42'), false)).toBe(false)
})

test('a local installation can make every player an admin', () => {
  const isAdmin = islandAdmins({ WUERFELWILD_EVERYONE_ADMIN: '1' })
  expect(isAdmin('anyone')).toBe(true)
  expect(isAdmin('guest', false)).toBe(true)
  expect(islandAdmins({ WUERFELWILD_EVERYONE_ADMIN: '0' })('anyone')).toBe(false)
})

test('everyone-admin is refused for unknown values and in the WatchYT-only production mode', () => {
  expect(() => islandAdmins({ WUERFELWILD_EVERYONE_ADMIN: 'ja' })).toThrow(/0 oder 1/)
  expect(() => islandAdmins({ WUERFELWILD_EVERYONE_ADMIN: '1', WUERFELWILD_WATCHYT_ONLY: '1' })).toThrow(/WatchYT/)
})
