import { afterEach, expect, test, vi } from 'vitest'
import type { Mesh, MeshBasicMaterial, PlaneGeometry } from 'three'
import { MetroMonitor } from '../src/render/metro-monitor'
import { MetroSigns } from '../src/render/metro-signs'
import { stationSigns } from '../src/render/metro-station-signs'
import { IslandMetroLayer } from '../src/ui/island-metro-layer'
import { metroExitHint, metroWaitingHint } from '../src/ui/metro-wayfinding'
import type { MetroLine, MetroStop } from '../src/world/metro/network'

function stop(id: number, line: number, name: string, x: number, z: number, interchange?: number): MetroStop {
  return { id, line, name, hub: false, rail: [x, 12, z], oppositeRail: [x, 12, z + 16],
    platform: [x, 13, z + 8], entrance: [x + 16, 44, z + 8], shaft: [x + 7, 44, z + 6],
    axis: 0, side: 1, style: 0, transfer: interchange === undefined ? undefined : true, interchange }
}

function recordCanvases() {
  vi.stubGlobal('document', { createElement: () => {
    const context = { fillText: vi.fn(), fillRect() {}, strokeRect() {}, save() {}, restore() {},
      measureText: (text: string) => ({ width: text.length * 10 }) }
    return { getContext: () => context }
  } })
}

function labels(mesh: Mesh) {
  const canvas = (mesh.material as MeshBasicMaterial).map!.image as HTMLCanvasElement
  return vi.mocked(canvas.getContext('2d')!.fillText).mock.calls
}

function interchange() {
  const main = stop(0, 0, 'Mitte', 0, 0, 0), branch = stop(1, 1, 'Mitte', 0, 26, 0)
  main.sharedPlatform = 'returning'
  branch.sharedPlatform = 'primary'
  branch.sharedEntrance = main.id
  branch.entrance = main.entrance
  const stops = [main, branch, stop(2, 2, 'Mitte', 200, 200, 1)]
  const lines = stops.map(({ id, line, rail }): MetroLine => ({ id: line, name: 'Stadtlinie', height: 12, style: 0,
    track: [[rail[0], rail[2]], [rail[0] + 30, rail[2]], [rail[0], rail[2]]],
    stops: [{ id, point: 0 }, { id, point: 1, returning: true }] }))
  return { stops, lines }
}

afterEach(() => vi.unstubAllGlobals())

test('the exit prompt names the connecting line and only promises a direct change on the shared side', () => {
  const { stops } = interchange()
  const normal = { position: stops[0].rail, yaw: Math.PI / 2 }
  const shared = { position: stops[0].oppositeRail!, yaw: -Math.PI / 2, returning: true as const }
  expect(metroExitHint(stops[0], stops, shared, Math.PI)).toBe('R · Aussteigen · U2 direkt gegenüber')
  expect(metroExitHint(stops[0], stops, shared, 0)).toBe('R · Aussteigen · Für U2 umdrehen')
  expect(metroExitHint(stops[0], stops, normal, 0)).toBe('R · Aussteigen · Umstieg U2')
  expect(metroExitHint(stops[2], stops, normal, 0)).toBe('R · Aussteigen')
})

test('waiting passengers can distinguish the next stop on either edge, even at a turnaround', () => {
  const stops = [stop(0, 0, 'Nordtor', 0, 0), stop(1, 0, 'Markt', 80, 0), stop(2, 0, 'Südhafen', 160, 0)]
  const line: MetroLine = { id: 0, name: 'Stadtlinie', height: 12, style: 0,
    track: [[0, 0], [80, 0], [160, 0], [184, 0], [184, 16], [160, 16], [80, 16], [0, 16], [-24, 16], [-24, 0], [0, 0]],
    stops: [0, 1, 2, 2, 1, 0].map((id, i) => i >= 3 ? { id, point: i + 2, returning: true } : { id, point: i }) }
  const network = { lines: [line], stops }
  expect(metroWaitingHint(stops[1], network, false)).toContain('Gleis 1 · Nächster Halt Südhafen')
  expect(metroWaitingHint(stops[1], network, true)).toContain('Gleis 2 · Nächster Halt Nordtor')
  expect(metroWaitingHint(stops[2], network, false)).toContain('Nächster Halt Markt')
  const signs = stationSigns(network).filter(sign => sign.title === 'Südhafen' && sign.subtitle.startsWith('Gleis'))
  expect(signs.map(sign => sign.subtitle)).toEqual(['Gleis 1 · → Markt', 'Gleis 2 · → Nordtor'])
})

test('a narrow stair is signposted from the platform and from the connecting passage', () => {
  const network = interchange()
  const branch = network.stops[1]
  delete branch.sharedPlatform
  branch.straightStairs = true
  branch.enclosedStairs = true
  const signs = stationSigns(network).filter(s => s.line === branch.line && s.ceiling !== undefined)
  const lower = signs.find(s => s.position[1] < 18)
  expect(Math.sin(lower!.yaw)).toBeCloseTo(-1)
  const upper = signs.find(s => s.title === 'Gleise 1 und 2')
  expect(Math.sin(upper!.yaw)).toBeCloseTo(1)
  expect(upper!.position[2]).toBe(branch.shaft[2] + .5)
  const onward = stationSigns(network).find(s => s.title === 'Umstieg' && s.position[0] === upper!.position[0])
  expect(onward).toMatchObject({ line: 0, arrow: '↑', subtitle: 'Stadtlinie', position: upper!.position })
  expect(Math.sin(onward!.yaw)).toBeCloseTo(-1)
})

test('a passage sign gives each destination a separate line badge and a large direction arrow', () => {
  recordCanvases()
  const { lines } = interchange()
  const signs = new MetroSigns()
  signs.setNetwork({ stops: [], lines: lines.map(line => ({ ...line, stops: [] })), passageTurns: [
    { at: [10, 24, 2], facing: [0, -1], exits: [{ line: 1, turn: 1 }] },
    { at: [24, 24, 2], facing: [0, -1], exits: [{ line: 0, turn: -1 }, { line: 2, turn: 0 }] },
  ] })
  signs.update([14, 24, 0])
  const [single, fork] = signs.object.children.map(sign => labels(sign as Mesh).map(([text]) => text))
  expect(single).toEqual(expect.arrayContaining(['U2', '→', 'Stadtlinie']))
  expect(fork).toEqual(['U1', '←', 'U3', '↑'])
  signs.setNetwork()
})

test('the wagon marks connections on the current, next and subsequent stops in travel order', () => {
  recordCanvases()
  const stops = [stop(0, 0, 'Markt', 0, 0, 0), stop(1, 0, 'Nordtor', 100, 0), stop(2, 0, 'Hafen', 200, 0, 1),
    stop(3, 1, 'Markt', 0, 26, 0), stop(4, 2, 'Hafen', 200, 26, 1)]
  const monitor = new MetroMonitor(0)
  const screen = monitor.mount(3).children[0] as Mesh
  monitor.update({ previous: 0, atStation: true, upcoming: [2, 1, 0] }, stops)
  const text = labels(screen)
  const connections = text.filter(([label]) => label === 'U2' || label === 'U3')
  expect(connections.map(([label]) => label)).toEqual(['U2', 'U3', 'U2'])
  const north = text.find(([label]) => label.includes('Nordtor'))!
  expect(connections.every(([, , y]) => Math.abs(y - north[2]) > 10)).toBe(true)
  expect(text.filter(([label]) => label === 'Umstieg')).toHaveLength(3)
  monitor.dispose()
})

test('the built entrance and both platform directions advertise only reachable lines', () => {
  recordCanvases()
  const network = interchange()
  const [main] = network.stops
  const signs = new MetroSigns()
  signs.setNetwork(network)
  signs.update(main.entrance)
  const atEntrance = signs.object.children.filter(sign => sign.visible).map(sign => labels(sign as Mesh))
  expect(atEntrance).toHaveLength(1)
  expect(atEntrance[0].map(([label]) => label)).toEqual(expect.arrayContaining(['U1', 'Mitte', 'Umstieg', 'U2']))
  signs.update(main.platform)
  const visible = signs.object.children.filter(sign => sign.visible) as Mesh<PlaneGeometry>[]
  const stationSigns = visible.map(sign => labels(sign).map(([label]) => label))
  const platforms = stationSigns.filter(text => text.includes('Mitte'))
  for (const own of ['U1', 'U2']) for (const track of [1, 2]) {
    expect(platforms.some(text => text[0] === own && text.some(label => label.startsWith(`Gleis ${track}`)))).toBe(true)
  }
  expect(platforms.every(text => text.includes('U1') && text.includes('U2') && !text.includes('U3'))).toBe(true)
  expect(platforms.some(text => text.includes('Direkt gegenüber'))).toBe(true)
  const direct = visible.find(sign => labels(sign).some(([label]) => label === 'Direkt gegenüber'))!
  expect(direct.children[0].position.y - direct.children[0].scale.y / 2).toBeCloseTo(direct.geometry.parameters.height / 2)
  expect(stationSigns.some(text => text.includes('Ausgang') && text.includes('↑ Zum Verbindungsgang'))).toBe(true)
  signs.setNetwork()
})

test.each([true, false])('one map pin serves both lines, street entrance %s', street => {
  class MapElement {
    children: MapElement[] = []
    title = ''
    textContent = ''
    dataset = {}
    classList = { toggle() {} }
    style = { setProperty() {} }
    click = () => {}
    setAttribute() {}
    toggleAttribute() {}
    addEventListener(_type: string, listener: () => void) { this.click = listener }
    replaceChildren(...children: MapElement[]) { this.children = children }
  }
  const panels = new Map<string, MapElement>()
  vi.stubGlobal('document', { createElement: () => new MapElement(), getElementById: (id: string) => {
    const panel = new MapElement()
    panels.set(id, panel)
    return panel
  } })
  const map = new IslandMetroLayer(() => {})
  const network = interchange()
  if (!street) network.stops[0].sharedEntrance = 'underground'
  map.load(network)
  const pins = panels.get('island-map-metro-stations')!.children
  expect(pins).toHaveLength(2)
  expect(pins[0].title).toContain('Umstieg U2')
  panels.get('island-map-metro-lines')!.children[1].click()
  pins[0].click()
  const info = panels.get('island-map-metro-info')!.textContent
  expect(info).toContain(street ? 'Zugang bei X 16, Z 8 · Umstieg U1' : 'Kein Straßenzugang · Umstieg U1')
  if (!street) expect(pins[0].title).toContain('Kein Straßenzugang')
})
