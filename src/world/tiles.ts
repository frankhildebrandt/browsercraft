import { blockRegistry } from '../blocks/catalog'
import { decorativeBlocks } from '../blocks/definitions/decoration/catalog'
import { geologicalBlocks } from '../blocks/definitions/geology/catalog'
import { terrainBlocks } from '../blocks/definitions/terrain/catalog'
import { architectureStates } from './architecture-blocks'
import { Block } from './block-ids'
import { doorStates } from './construction'
import { harborFinish } from './harbor-materials'
import { otherWoods, woodVariant } from './wood-species'
import { Tile, TreeTile, WoodTile, biomeTile, decorativeTile, doorTile, geologyTile, speciesRingsTile, woodTile } from './atlas-layout'
import { leafLitter, saplings } from './tree-seeds'
import { flowingLava, LAVA_STRENGTH } from './lava-level'

export * from './atlas-layout'

export function treeSpriteTile(id: number) {
  const sapling = saplings.get(id)
  if (sapling) return TreeTile.Shoot + sapling.stage
  return leafLitter.get(id)?.seeds ? TreeTile.Seeded : TreeTile.Leaves
}

const slotsPerState = 5

/** Resolve material families once, including axis-specific faces when a material uses them. */
class BlockFaceAtlas {
  private readonly faces = new Uint16Array(blockRegistry.byId.length * slotsPerState)

  constructor() {
    blockRegistry.byId.forEach(block => {
      const faces = block.textures
      if (typeof faces === 'string') this.set(block.id, Tile[faces])
      else if (faces) this.set(block.id, Tile[faces.side], Tile[faces.top ?? faces.side], Tile[faces.bottom ?? faces.side],
        Tile[faces.x ?? faces.side], Tile[faces.z ?? faces.side])
    })
    for (const block of terrainBlocks) {
      const side = biomeTile(block.id)
      const cover = block.faceCover
      this.set(block.id, side, cover ? biomeTile(cover.top) : side, cover ? biomeTile(cover.bottom) : side)
    }
    for (const block of geologicalBlocks) {
      const side = geologyTile(block.id)
      const cap = block.finish === 'wood' ? speciesRingsTile(block.id) : side
      this.set(block.id, side, cap, cap)
    }
    for (let level = 1; level <= LAVA_STRENGTH; level++) this.copyFinish(flowingLava(level), Block.Lava)
    for (const block of decorativeBlocks) {
      for (let state = 0; state < block.stateCount; state++) {
        this.set(block.id + state, decorativeTile(block.id)!, decorativeTile(block.id, true))
      }
    }
    for (let facing = 0; facing < 4; facing++) this.copyFinish(Block.Bed + 4 + facing, Block.CanvasLinen)
    doorStates.forEach((state, id) => {
      if (!state) return
      if (state.kind.finish === undefined) this.set(id, doorTile(state.kind.index, state.upper))
      else this.copyFinish(id, state.kind.finish)
    })
    for (const wood of otherWoods) {
      const boards = woodTile(wood, WoodTile.Boards)
      const chest = woodTile(wood, WoodTile.ChestTop)
      this.set(wood.boards, boards)
      this.set(woodVariant(Block.Bench, wood), woodTile(wood, WoodTile.Bench), woodTile(wood, WoodTile.BenchTop), boards)
      this.set(woodVariant(Block.Chest, wood), woodTile(wood, WoodTile.Chest), chest, chest)
      this.set(woodVariant(Block.Glow, wood), woodTile(wood, WoodTile.Glow))
    }
    for (const [id, state] of architectureStates) this.copyFinish(id, state.block.finish)
    for (const [id, finish] of harborFinish) this.copyFinish(id, finish)
    for (const id of saplings.keys()) this.set(id, treeSpriteTile(id))
    for (const id of leafLitter.keys()) this.set(id, treeSpriteTile(id))
  }

  get(id: number, dy: number, dx = 0, dz = 0): number {
    const slot = dy > 0 ? 1 : dy < 0 ? 2 : dx ? 3 : dz ? 4 : 0
    return this.faces[id * slotsPerState + slot] ?? Tile.Meadow
  }

  private set(id: number, side: number, top = side, bottom = side, x = side, z = side) {
    this.faces.set([side, top, bottom, x, z], id * slotsPerState)
  }

  private copyFinish(id: number, finish: number) {
    this.set(id, this.get(finish, 0), this.get(finish, 1), this.get(finish, -1), this.get(finish, 0, 1), this.get(finish, 0, 0, 1))
  }
}

const atlas = new BlockFaceAtlas()
export const faceTile = (id: number, dy: number, dx = 0, dz = 0) => atlas.get(id, dy, dx, dz)
