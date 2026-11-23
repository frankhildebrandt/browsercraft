import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import type { RoomRecord } from '../src/multiplayer/protocol'
import { validIslandName } from '../src/multiplayer/protocol'
import { allocateIslandName, islandNameKey } from '../server/island-name'
import { IslandNetwork } from '../server/island-network'
import { RoomStore } from '../server/room-store'

test('automatic names stay short and varied even when the same candidate is picked repeatedly', () => {
  const names = new Set<string>()
  for (let index = 0; index < 1_000; index++) {
    const name = allocateIslandName(names, undefined, 0n)
    expect(name).toMatch(/^\p{Lu}\p{L}{4,23}$/u)
    names.add(islandNameKey(name))
  }
  expect(names.size).toBe(1_000)
})

test('a name collision gets a compact suffix and supports the entire 128-bit range', () => {
  const base = 'Falkenbucht'
  const used = new Set([islandNameKey(base)])
  const max = (1n << 128n) - 1n
  function fullName(id: bigint) {
    const group = new Set(used)
    for (let length = 4; length < 26; length++) {
      const name = allocateIslandName(group, base, id)
      expect(name).toMatch(new RegExp(`^${base} · [A-Z2-9]{${length}}$`))
      group.add(islandNameKey(name))
    }
    const name = allocateIslandName(group, base, id)
    expect(name).toMatch(new RegExp(`^${base} · [A-Z2-9]{26}$`))
    group.add(islandNameKey(name))
    return { name, next: allocateIslandName(group, base, id) }
  }
  const first = fullName(0n)
  const last = fullName(max)
  expect(first.name).not.toBe(last.name)
  expect(first.next).not.toBe(first.name)
  expect(last.next).toBe(first.name)
})

test('name matching normalizes spelling and retains a valid length with Unicode island names', () => {
  expect(islandNameKey('  Küsten\u00a0 Bucht ')).toBe(islandNameKey('KU\u0308STEN BUCHT'))
  const base = `${'Ä'.repeat(34)}🦀🦀🦀🦀`
  const name = allocateIslandName(new Set([islandNameKey(base)]), base, 0n)
  expect(validIslandName(name)).toBe(true)
  expect(name).not.toMatch(/[\ud800-\udfff]/u)
  expect(name.endsWith(' · 2222')).toBe(true)
})

test('duplicate saved island names are disambiguated on startup and stay fixed on restart', () => {
  const directory = mkdtempSync(join(tmpdir(), 'wuerfelwild-island-names-'))
  try {
    const origin: RoomRecord = { code: 'A234567', seed: 'Seed', generator: 7, mode: 'collect',
      island: 'Silberbucht', time: 78, deltas: [], fires: [], location: { cell: [0, 0] } }
    const duplicate: RoomRecord = { ...origin, code: 'B234567', island: 'silberbucht', location: undefined }
    const store = new RoomStore(directory)
    store.write(duplicate)
    store.write(origin)
    const network = new IslandNetwork(store)
    const renamed = store.read(duplicate.code)!
    expect(store.read(origin.code)).toEqual({ ...origin, format: 1 })
    expect(renamed.island).toMatch(/^silberbucht · [A-Z2-9]{4}$/)
    expect(network.chart(duplicate.code, () => 0)?.origin.name).toBe(renamed.island)
    expect(network.allocateName('Silberbucht')).not.toBe(origin.island)
    expect(() => network.add({ code: 'C234567', name: 'SILBERBUCHT', mode: 'collect', count: 0,
      location: { cell: [1, 1] } })).toThrow('Inselname')
    const reopened = new RoomStore(directory)
    expect(new IslandNetwork(reopened).chart(duplicate.code, () => 0)?.origin.name).toBe(renamed.island)
    expect(reopened.read(duplicate.code)).toEqual(renamed)
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
})
