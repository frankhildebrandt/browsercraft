import { Block } from '../../../../world/block-ids'
import { OpenCourse, courses, layeredHalf } from './course-forms'

export default new OpenCourse(Block.CedarShingleHalf, 'Holzschindel · Halbblock', '#a16a4c', layeredHalf(courses), Block.CedarBoards)
