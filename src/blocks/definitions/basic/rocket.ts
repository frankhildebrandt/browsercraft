import { Block } from '../../../world/block-ids'
import { BlockType } from '../../block-type'

/** Collision hull only. The renderer moves the rocket as one object during a flight. */
export default new BlockType(Block.Rocket, 'Rakete', '#edf2ee', Infinity, {
  drop: Block.Air, render: 'empty', occludes: false, target: false, build: false, dock: true,
})
