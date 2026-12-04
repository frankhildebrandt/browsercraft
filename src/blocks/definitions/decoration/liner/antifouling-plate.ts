import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

/** The bottom plating never falls: it keeps a moored hull afloat even when every line to the quay is cut. */
export default new DecorativeBlock(Block.AntifoulingPlate, 'Rumpfplatte mit rotem Unterwasseranstrich', '#7e3529', {
  category: 'metal', pattern: 'hullRivets', falls: false, output: 4, ingredients: [[Block.HullPlate, 4], [Block.RedClay, 1]],
})
