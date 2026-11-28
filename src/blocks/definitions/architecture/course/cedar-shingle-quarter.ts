import { Block } from '../../../../world/block-ids'
import { OpenCourse, courses, layeredQuarter } from './course-forms'

export default new OpenCourse(Block.CedarShingleQuarter, 'Holzschindel · Viertelblock', '#a16a4c', layeredQuarter(courses), Block.CedarBoards)
