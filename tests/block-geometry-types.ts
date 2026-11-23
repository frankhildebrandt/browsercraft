import { BlockType } from '../src/blocks/block-type'
import { torchShape } from '../src/blocks/definitions/basic/torch'
import { ArchitecturalBlock } from '../src/blocks/families/architectural-block'
import { DockBlock } from '../src/blocks/families/dock-block'
import { WoodenBlock } from '../src/blocks/families/wooden-block'
import { unitBox } from '../src/blocks/geometry'

export function blockGeometryTypeContract() {
  new BlockType(65000, 'Opaque', '#fff', 1)
  new WoodenBlock(65000, 'Torch', '#fff', 1, { render: 'torch', mountedModel: torchShape })
  new BlockType(65000, 'Forage', '#fff', 1, { render: 'forage', sprite: unitBox })
  new BlockType(65000, 'Sapling', '#fff', 1, { render: 'tree-sprite', box: unitBox })
  new BlockType(65000, 'Furniture', '#fff', 1, { render: 'furniture', parts: [unitBox] })

  // @ts-expect-error The base constructor requires a mount model for a torch.
  new BlockType(65000, 'Torch', '#fff', 1, { render: 'torch' })
  // @ts-expect-error The dock family preserves the torch requirement.
  new DockBlock(65000, 'Dock torch', '#fff', undefined, { render: 'torch' })
  // @ts-expect-error A sprite requires bounds, even with common properties present.
  new BlockType(65000, 'Sapling', '#fff', 1, { render: 'tree-sprite', solid: false })
  // @ts-expect-error A furniture parts list must contain a box.
  new BlockType(65000, 'Furniture', '#fff', 1, { render: 'furniture', parts: [] })
  // @ts-expect-error An architectural render requires a form profile.
  new BlockType(65000, 'Architecture', '#fff', 1, { render: 'architecture' })
  // @ts-expect-error The roof profile requires its own slope geometry.
  new ArchitecturalBlock(65000, 'Roof', '#fff', { kind: 'roof', states: 4, output: 1, suffix: 'dach' }, 1)
  // @ts-expect-error A window's collision box does not supply its glass geometry.
  new ArchitecturalBlock(65000, 'Window', '#fff', { kind: 'window', states: 2, output: 1, suffix: 'fenster', boxes: () => [unitBox] }, 1)
}
