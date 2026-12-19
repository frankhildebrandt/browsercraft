import { Block as B } from '../../../../block-ids'
import { definePrefab } from '../../../../prefabs/island/prefab-design'
import type { LunarPrefab } from '../../lunar-prefab'
import { plain } from '../../siting'
import { belts, cinders, globe, homeland, medallion, moons, rings, sun } from './bodies'
import { descent, desk, driveTrain, vault } from './gear-chamber'
import { arms, spindle } from './movement'
import { SUN, TERRACE, constellations, metals, orbits, planets, seat, type Planet } from './plan'
import { skyFloor, steps } from './terrace'

const skies = { Obsidian: B.PolishedObsidian, Kobalt: B.BlueCeramic, Schiefer: B.BlueSlate }
const ringed = {
  Bernstein: { light: B.Sandstone, dark: B.AmberClay, ring: B.CanvasLinen },
  Türkis: { light: B.BasinMosaic, dark: B.TealHide, ring: B.RoseMarble },
  Violett: { light: B.MageRoofTile, dark: B.RoyalBrocade, ring: B.GoldFiligree },
}

const design = definePrefab({
  id: 'mond-planetenuhr', name: 'Die Planetenuhr', family: 'planet-clock', site: 'field', trimOffset: 0,
  profile: { width: TERRACE, length: TERRACE, height: SUN + 7, groundProbeReach: TERRACE, requiresAccess: true },
  lore: { stories: [
    'Die Stillen hatten keine Namen für die fünf Monde, nur eine Handbewegung für jeden. Die Uhr zeigt, wo sie gerade stehen. Wer die Hand an die Spindel legt, spürt, welcher als Nächstes aufgeht.',
    'Tamo Reck hat das Getriebe geölt, drei Schrauben übrig behalten und trotzdem nichts kaputt gemacht. Die Schrauben liegen in der Truhe. Seitdem geht die Uhr vier Minuten vor.',
    'Auf der kleinen Erde liegt ein Kontinent, den es heute nicht mehr gibt. Jorin Falk hat die Stelle zweimal gezählt und dann beschlossen, es Ilva Sorn erst nach dem Frühstück zu sagen.',
  ] },
}, p => {
  const works = metals[p.appearance('Metall', ['Kupfer', 'Messing', 'Grünspan'])]
  const offsets = constellations[p.appearance('Konstellation', ['Gegenschein', 'Dreieck', 'Kreuz'])]
  const dawn = p.roll(1) * Math.PI * 2
  const bearings = { cinder: dawn + offsets.cinder, amber: dawn + offsets.amber, earth: dawn, ringed: dawn + offsets.ringed }
  const middle = (planet: Planet) => seat(orbits[planet], bearings[planet])
  const giant = ringed[p.appearance('Ringplanet', ['Bernstein', 'Türkis', 'Violett'])]
  steps(p)
  skyFloor(p, works, skies[p.appearance('Himmelsboden', ['Obsidian', 'Kobalt', 'Schiefer'])])
  vault(p, works)
  descent(p)
  spindle(p, works)
  driveTrain(p, works)
  desk(p)
  arms(p, bearings, works)
  const surfaces = {
    cinder: cinders, amber: belts(B.SunstoneBrick, B.OchreTile),
    ringed: belts(giant.light, giant.dark), earth: homeland(orbits.earth.radius, p.seed),
  }
  for (const planet of planets) {
    medallion(p, middle(planet), surfaces[planet])
    globe(p, middle(planet), orbits[planet].radius, surfaces[planet])
  }
  rings(p, middle('ringed'), orbits.ringed.radius, giant.ring)
  moons(p, middle('earth'), p.roll(3) * Math.PI, works.ring)
  sun(p)
})

export default {
  design, siting: plain(18, 14), pads: [{ halfWidth: TERRACE + 3, halfLength: TERRACE + 6, blend: 6 }],
} satisfies LunarPrefab
