import { Block as B } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(B.BathQuartzite, 'Quarzit in dünnen Lagen', '#657877', {
  category: 'masonry', pattern: 'quartzCourses', top: 'polished',
  ingredients: [[B.FjordGneiss, 2], [B.Quartz, 1]], output: 3,
})
