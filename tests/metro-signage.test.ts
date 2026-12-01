import { afterEach, expect, test, vi } from 'vitest'
import type { Mesh, MeshBasicMaterial, PlaneGeometry } from 'three'
import { MetroMonitor } from '../src/render/metro-monitor'
import { MetroSigns } from '../src/render/metro-signs'
import { IslandMetroLayer } from '../src/ui/island-metro-layer'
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

test('one map pin serves both lines at a common entrance and retains the selected line', () => {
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
  map.load(interchange())
  const pins = panels.get('island-map-metro-stations')!.children
  expect(pins).toHaveLength(2)
  expect(pins[0].title).toContain('Umstieg U2')
  panels.get('island-map-metro-lines')!.children[1].click()
  pins[0].click()
  expect(panels.get('island-map-metro-info')!.textContent).toContain('Zugang bei X 16, Z 8 · Umstieg U1')
})
