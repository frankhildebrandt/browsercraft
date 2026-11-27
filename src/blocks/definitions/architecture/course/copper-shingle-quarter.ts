import { Block } from '../../../../world/block-ids'
import { OpenCourse, courses, layeredQuarter } from './course-forms'

export default new OpenCourse(Block.CopperShingleQuarter, 'Kupferschindel · Viertelblock', '#64a394', layeredQuarter(courses), Block.OxidizedCopper)
