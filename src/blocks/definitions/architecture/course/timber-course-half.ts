import { Block } from '../../../../world/block-ids'
import { OpenCourse, layeredHalf, planks } from './course-forms'

export default new OpenCourse(Block.TimberCourseHalf, 'Balkenlage · Halbblock', '#b98553', layeredHalf(planks), Block.Boards)
