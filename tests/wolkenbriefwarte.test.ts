import { expect, test } from 'vitest'
import { Block as B } from '../src/world/block-ids'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import { weatherStations } from '../src/world/prefabs/island/parts/wolkenbrief/instruments'
import { chunkOf } from '../src/world/grid'
import { World } from '../src/world/world'
import { Terrain } from '../src/world/terrain'
import { prefabVisitor } from './prefab-visitor'

test('the observatory is an Alpine infill and preserves the published Graubünden sites', () => {
  expect(islandPrefabCatalog.regionalFor('alpen')).toContainEqual(expect.objectContaining({ id: 'alpen-wolkenbriefwarte', infill: 'afterTrails' }))
  const t = new Terrain('alpen:Graubünden-3~reich', undefined, 768, 'oval')
  const places = t.prefabs.map(p => [p.design.name, p.x, p.y, p.z, p.rotation])
  expect(places).toContainEqual(['Steinbockwarte', 43, 98, 115, 3])
  expect(places).toContainEqual(['Lärchenjochhütte', -99, 73, 31, 3])
}, 30_000)

test.each([
  { seed: 8, anchor: [-65, 133, 74, 3], entry: [-50, 128, 74], twin: true },
  { seed: 20, anchor: [-212, 130, -55, 2], entry: [-212, 129, -67], twin: false },
])('collect two observations, stamp and reread the dispatch on Wolkenpost $seed', ({ seed, anchor, entry, twin }) => {
  const v = prefabVisitor(`alpen:Wolkenpost ${seed}~reich`, 'alpen-wolkenbriefwarte')
  const { desk, wind, cloud, sheet } = weatherStations
  expect([v.site.x, v.site.y, v.site.z, v.site.rotation]).toEqual(anchor)
  expect(v.site.accessPoints[0].at).toEqual(entry)
  expect(v.site.configuration.get('Dachform')).toBe(twin ? 'Doppelhaube mit Windtürmchen' : 'Hohe Meridiankuppel')
  expect(v.read(0, twin ? 17 : 19, -3)).toBe(B.BrassPanel)
  expect(v.read(-4, 17, 2)).toBe(twin ? B.CobaltVane : B.Air)
  const door = [v.point(0, 4, 6), v.point(0, 4, 2), v.point(0, 4, -2)]
  const writingPlace = v.point(-2, 4, -3)
  for (const stop of [...v.approach.slice(1), ...door, writingPlace]) v.walk(stop)
  v.interact(...desk, .08)
  expect(v.notices.at(-1)).toContain('fehlt die Windmessung')
  const low = [v.point(-3, 4, -2), v.point(-8, 4, -2)]
  for (const stop of low) v.walk(stop)
  v.session.weather.setOverride(twin ? 'wind' : 'clear')
  v.interact(...wind, .7)
  const windValue = twin ? 2 : 0
  expect(v.read(...wind)).toBe(B.WindRecorder + windValue + 1)
  for (const stop of [low[0], writingPlace]) v.walk(stop)
  v.interact(...desk, .08)
  expect(v.notices.at(-1)).toContain('fehlt die Wolkenmessung')
  const high = [v.point(0, 4, 2), v.point(1, 4, 3), v.point(1, 10, -4), v.point(4, 10, -4), v.point(8, 10, -4)]
  for (const stop of high) v.walk(stop)
  v.session.weather.setOverride(twin ? 'clear' : 'overcast')
  v.interact(...cloud, .63)
  const cloudValue = twin ? 0 : 2
  expect(v.read(...cloud)).toBe(B.CloudMirror + cloudValue + 1)
  v.session.weather.setOverride('snow')
  for (const stop of [...high.slice(0, -1).reverse(), writingPlace]) v.walk(stop)
  v.world.set(...v.site.world(...sheet), B.FreightCrate)
  v.interact(...desk, .08)
  expect(v.notices.at(-1)).toContain('Ausgabefach')
  expect(v.read(...cloud)).toBe(B.CloudMirror + cloudValue + 1)
  v.world.set(...v.site.world(...sheet), B.Air)
  v.interact(...desk, .08)
  const report = twin ? 'starker Wind, wenige Wolken' : 'schwacher Wind, geschlossene Wolkendecke'
  expect(v.notices.at(-1)).toContain(report)
  expect(v.read(...sheet)).toBe(B.WeatherDispatch + windValue * 3 + cloudValue)
  expect(v.read(...wind)).toBe(B.WindRecorder)
  expect(v.read(...cloud)).toBe(B.CloudMirror)
  v.interact(...sheet, .08)
  expect(v.notices.at(-1)).toContain(report)
  const saved = new World(v.world.id, v.world.seed, v.world.snapshot(), v.world.terrain.version, true, undefined, 768, 'oval')
  const at = v.site.world(...sheet), cx = chunkOf(at[0]), cz = chunkOf(at[2])
  const loaded = saved.terrain.generateColumn(cx, cz)
  saved.acceptData(cx, cz, saved.request(cx, cz).revision, loaded.data, loaded.oceanFloor, loaded.sections)
  expect(saved.read(...at)).toBe(v.read(...sheet))
  for (const stop of [...door.slice().reverse(), ...v.approach.slice().reverse()]) v.walk(stop)
}, 30_000)
