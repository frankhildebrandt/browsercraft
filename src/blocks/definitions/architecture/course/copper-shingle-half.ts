import { Block } from '../../../../world/block-ids'
import { OpenCourse, courses, layeredHalf } from './course-forms'

export default new OpenCourse(Block.CopperShingleHalf, 'Kupferschindel · Halbblock', '#64a394', layeredHalf(courses), Block.OxidizedCopper)
