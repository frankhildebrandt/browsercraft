import { Block } from '../../../../world/block-ids'
import { OpenCourse, layeredQuarter, planks } from './course-forms'

export default new OpenCourse(Block.TimberCourseQuarter, 'Balkenlage · Viertelblock', '#b98553', layeredQuarter(planks), Block.Boards)
