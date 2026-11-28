import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import type { IslandPrefab } from '../../../island-prefab'
import { woodlandPlanks } from '../../../parts/woodland-planks'

type Kind = 'Mal' | 'Tor' | 'Laube' | 'Beet' | 'Turm' | 'Steg' | 'Ring' | 'Hof'

interface OutpostSpec {
  id: string
  name: string
  kind: Kind
  span: 3 | 5 | 7
  floor: number
  accent: number
  loot: number
  site?: 'field' | 'forest' | 'mountain'
}

const specs: readonly OutpostSpec[] = [
  { id: 'outpost-1', name: 'Kleiner Steinmann', kind: 'Mal', span: 3, floor: Block.MossCobble, accent: Block.Granite, loot: Item.StormRivet },
  { id: 'outpost-2', name: 'Doppelter Steinmann', kind: 'Mal', span: 5, floor: Block.SpringLoam, accent: Block.Limestone, loot: Item.CliffCapers },
  { id: 'outpost-3', name: 'Ziegelmal am Weg', kind: 'Mal', span: 3, floor: Block.Terracotta, accent: Block.FlemishBrick, loot: Item.GreyBarley },
  { id: 'outpost-4', name: 'Moosmal', kind: 'Mal', span: 5, floor: Block.MossCobble, accent: Block.MossCobble, loot: Item.Dewcaps },
  { id: 'outpost-5', name: 'Hoher Steinmann', kind: 'Mal', span: 7, floor: Block.Granite, accent: Block.Granite, loot: Item.SnowLichen },
  { id: 'outpost-6', name: 'Wurzelmal', kind: 'Mal', span: 3, floor: Block.RootLoam, accent: Block.RootWicker, loot: Item.MistBerries, site: 'forest' },
  { id: 'outpost-7', name: 'Schiefermal', kind: 'Mal', span: 5, floor: Block.SporeLoam, accent: Block.Granite, loot: Item.FrostSloes, site: 'mountain' },
  { id: 'outpost-8', name: 'Lehmmal', kind: 'Mal', span: 7, floor: Block.SpringLoam, accent: Block.Terracotta, loot: Item.HarborOats },
  { id: 'outpost-9', name: 'Schmales Feldtor', kind: 'Tor', span: 3, floor: Block.MossCobble, accent: Block.FlemishBrick, loot: Item.Windgrain },
  { id: 'outpost-10', name: 'Breites Feldtor', kind: 'Tor', span: 5, floor: Block.SpringLoam, accent: Block.Limestone, loot: Item.GreyBarley },
  { id: 'outpost-11', name: 'Moostor', kind: 'Tor', span: 7, floor: Block.MossCobble, accent: Block.MossCobble, loot: Item.Dewcaps },
  { id: 'outpost-12', name: 'Ziegeltor', kind: 'Tor', span: 5, floor: Block.Terracotta, accent: Block.FlemishBrick, loot: Item.AmberApricots },
  { id: 'outpost-13', name: 'Waldtor', kind: 'Tor', span: 3, floor: Block.RootLoam, accent: Block.Log, loot: Item.CloudHaws, site: 'forest' },
  { id: 'outpost-14', name: 'Grattor', kind: 'Tor', span: 7, floor: Block.Granite, accent: Block.Granite, loot: Item.StormRivet, site: 'mountain' },
  { id: 'outpost-15', name: 'Kleine Laube', kind: 'Laube', span: 3, floor: Block.Boards, accent: Block.Leaves, loot: Item.Glowfigs },
  { id: 'outpost-16', name: 'Lange Laube', kind: 'Laube', span: 7, floor: Block.Boards, accent: Block.Leaves, loot: Item.SlopePlums },
  { id: 'outpost-17', name: 'Herbstlaube', kind: 'Laube', span: 5, floor: Block.Boards, accent: Block.AutumnLeaves, loot: Item.AmberApricots },
  { id: 'outpost-18', name: 'Mooslaube', kind: 'Laube', span: 5, floor: Block.MossCobble, accent: Block.MossCobble, loot: Item.Dewcaps },
  { id: 'outpost-19', name: 'Bretterlaube', kind: 'Laube', span: 3, floor: Block.Boards, accent: Block.Boards, loot: Item.ThornPear, site: 'forest' },
  { id: 'outpost-20', name: 'Hanglaube', kind: 'Laube', span: 7, floor: Block.SpringLoam, accent: Block.Leaves, loot: Item.Sunpods, site: 'mountain' },
  { id: 'outpost-21', name: 'Schmales Beet', kind: 'Beet', span: 3, floor: Block.SpringLoam, accent: Block.BogFern, loot: Item.Duskberries },
  { id: 'outpost-22', name: 'Langes Beet', kind: 'Beet', span: 7, floor: Block.SpringLoam, accent: Block.BogFern, loot: Item.HarborOats },
  { id: 'outpost-23', name: 'Pilzbeet', kind: 'Beet', span: 5, floor: Block.SporeLoam, accent: Block.DewcapPatch, loot: Item.Dewcaps },
  { id: 'outpost-24', name: 'Schleierbeet', kind: 'Beet', span: 5, floor: Block.SporeLoam, accent: Block.VeilMushroom, loot: Item.MistBerries, site: 'forest' },
  { id: 'outpost-25', name: 'Dornbeet', kind: 'Beet', span: 3, floor: Block.RootLoam, accent: Block.MistBerryBramble, loot: Item.ThornPear },
  { id: 'outpost-26', name: 'Pflaumenbeet', kind: 'Beet', span: 7, floor: Block.SpringLoam, accent: Block.SlopePlumBush, loot: Item.SlopePlums },
  { id: 'outpost-27', name: 'Niedriger Turmfuß', kind: 'Turm', span: 3, floor: Block.Granite, accent: Block.Granite, loot: Item.StormRivet },
  { id: 'outpost-28', name: 'Ziegelner Turmfuß', kind: 'Turm', span: 5, floor: Block.Terracotta, accent: Block.FlemishBrick, loot: Item.CinderPods },
  { id: 'outpost-29', name: 'Moosturm', kind: 'Turm', span: 3, floor: Block.MossCobble, accent: Block.MossCobble, loot: Item.SnowLichen },
  { id: 'outpost-30', name: 'Holzturm', kind: 'Turm', span: 5, floor: Block.Boards, accent: Block.Log, loot: Item.CloudHaws, site: 'forest' },
  { id: 'outpost-31', name: 'Wachtfuß am Grat', kind: 'Turm', span: 7, floor: Block.Granite, accent: Block.Limestone, loot: Item.FrostSloes, site: 'mountain' },
  { id: 'outpost-32', name: 'Leuchtturmfuß', kind: 'Turm', span: 3, floor: Block.Limestone, accent: Block.GlowMoss, loot: Item.Brinefruit },
  { id: 'outpost-33', name: 'Kurzer Brettersteg', kind: 'Steg', span: 3, floor: Block.Boards, accent: Block.Log, loot: Item.Windgrain },
  { id: 'outpost-34', name: 'Langer Brettersteg', kind: 'Steg', span: 7, floor: Block.Boards, accent: Block.Log, loot: Item.HarborOats },
  { id: 'outpost-35', name: 'Moossteg', kind: 'Steg', span: 5, floor: Block.MossCobble, accent: Block.RootWicker, loot: Item.Dewcaps, site: 'forest' },
  { id: 'outpost-36', name: 'Ziegelsteg', kind: 'Steg', span: 5, floor: Block.Terracotta, accent: Block.FlemishBrick, loot: Item.GreyBarley },
  { id: 'outpost-37', name: 'Hangsteg', kind: 'Steg', span: 7, floor: Block.Granite, accent: Block.Limestone, loot: Item.CliffCapers, site: 'mountain' },
  { id: 'outpost-38', name: 'Farnsteg', kind: 'Steg', span: 3, floor: Block.RootLoam, accent: Block.BogFern, loot: Item.Duskberries, site: 'forest' },
  { id: 'outpost-39', name: 'Kleiner Steinring', kind: 'Ring', span: 3, floor: Block.MossCobble, accent: Block.Granite, loot: Item.StormRivet },
  { id: 'outpost-40', name: 'Weiter Steinring', kind: 'Ring', span: 5, floor: Block.SpringLoam, accent: Block.Limestone, loot: Item.Sunpods },
  { id: 'outpost-41', name: 'Ziegelring', kind: 'Ring', span: 3, floor: Block.Terracotta, accent: Block.FlemishBrick, loot: Item.CinderPods },
  { id: 'outpost-42', name: 'Wurzelring', kind: 'Ring', span: 5, floor: Block.RootLoam, accent: Block.RootWicker, loot: Item.MistBerries, site: 'forest' },
  { id: 'outpost-43', name: 'Moosring', kind: 'Ring', span: 7, floor: Block.MossCobble, accent: Block.GlowMoss, loot: Item.Dewcaps },
  { id: 'outpost-44', name: 'Gratring', kind: 'Ring', span: 5, floor: Block.Granite, accent: Block.Granite, loot: Item.SnowLichen, site: 'mountain' },
  { id: 'outpost-45', name: 'Kleiner Ziegelhof', kind: 'Hof', span: 5, floor: Block.Terracotta, accent: Block.FlemishBrick, loot: Item.GreyBarley },
  { id: 'outpost-46', name: 'Weiter Bruchsteinhof', kind: 'Hof', span: 7, floor: Block.MossCobble, accent: Block.Granite, loot: Item.Windgrain },
  { id: 'outpost-47', name: 'Holzhof', kind: 'Hof', span: 5, floor: Block.Boards, accent: Block.Log, loot: Item.ThornPear, site: 'forest' },
  { id: 'outpost-48', name: 'Farnhof am Weg', kind: 'Hof', span: 7, floor: Block.SpringLoam, accent: Block.BogFern, loot: Item.Duskberries },
  { id: 'outpost-49', name: 'Lehmhof', kind: 'Hof', span: 3, floor: Block.SpringLoam, accent: Block.Terracotta, loot: Item.HarborOats },
  { id: 'outpost-50', name: 'Hochhof', kind: 'Hof', span: 7, floor: Block.Granite, accent: Block.Limestone, loot: Item.CliffCapers, site: 'mountain' },
]

function placeOutpost(spec: OutpostSpec, p: IslandPrefab) {
  const span = spec.span
  const open = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Offen'
  p.place(woodlandPlanks, [0, 0, 0], {
    halfWidth: 1, halfLength: span, center: () => 0,
    supported: (z: number) => Math.abs(z) === span || z % 2 === 0, rails: [], weathered: false,
  })
  for (let z = -span; z <= span; z++) for (const x of [-1, 0, 1]) p.cell(x, 0, z, spec.floor)
  for (let z = -span + 1; z <= span - 1; z++) {
    if (spec.kind === 'Mal' && Math.abs(z) === span - 1) {
      p.post(2, 2, z, spec.accent)
      p.post(-2, 1, z, spec.accent)
    }
    if (spec.kind === 'Tor' && z === 0) {
      p.post(-2, 3, z, spec.accent)
      p.post(2, 3, z, spec.accent)
      p.cell(0, 3, z, spec.accent)
    }
    if (spec.kind === 'Laube') for (const x of [-1, 0, 1]) p.cell(x, 3, z, spec.accent)
    if (spec.kind === 'Beet' && z % 2 === 0) for (const x of [-2, 2]) p.cell(x, 1, z, spec.accent)
    if (spec.kind === 'Turm' && Math.abs(z) === span - 1) for (const x of [-2, 2]) p.post(x, 4, z, spec.accent)
    if (spec.kind === 'Steg' && z % 2 === 0) for (const x of [-2, 2]) p.post(x, 0, z, spec.accent)
    if (spec.kind === 'Ring' && (Math.abs(z) === span - 1 || z === 0)) for (const x of [-2, 2]) p.cell(x, 1, z, spec.accent)
    if (spec.kind === 'Hof') for (const x of [-2, 2]) p.cell(x, 1, z, spec.accent)
  }
  for (let z = -span; z <= span; z++) p.box(0, 1, z, 0, 2, z, Block.Air)
  if (!open) p.cell(0, 1, 0, Block.OakGate + p.rotation % 2)
  p.treasure(1, 1, -span, [
    { id: spec.loot, count: 1 + Math.floor(p.roll(61, 1, -span) * 2) },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(1, 2, -span, Block.FreightCrate)
  p.post(4, 0, 1, spec.floor)
  p.cell(4, 1, 1, Block.GlowMoss)
  p.describe('Hofbreite', p.width)
  p.describe('Hoflänge', span)
  p.describe('Art', spec.kind)
}

export const outposts = specs.map(spec => definePrefab({
  lore: { stories: [
    'Jede Heimkehrerin legte hier einen Stein ab. Einmal fehlte einer. Die Familie kehrte auf den Pfad zurück und fand die Vermisste mit verstauchtem Fuß unterhalb der Kuppe.',
  ] },
  id: spec.id, name: spec.name, family: 'outpost', site: spec.site ?? 'field',
  profile: { width: 5, length: 5, height: 6, groundProbeReach: 8, maxGroundRelief: spec.site === 'mountain' ? 12 : 6, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 2,
}, p => placeOutpost(spec, p)))

export const outpostSpecs = specs
