import type { IslandPrefab } from '../../src/world/prefabs/island/island-prefab'
import type { Vec3 } from '../../src/world/grid'
import type { SceneView } from '../../tools/scenes/scene'

/** Turn local prefab coordinates into the centre of that cell; heights stay as given. */
export type LocalPoint = (x: number, y: number, z: number) => Vec3

/** Extra cameras per design id, in the local frame of the placed site. */
export type MoonViews = Readonly<Record<string, (at: LocalPoint, site: IslandPrefab) => SceneView[]>>
