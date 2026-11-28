import { Block } from '../../../../world/block-ids'
import { OpenCourse, layeredQuarter, planks } from './course-forms'

export default new OpenCourse(Block.DockCourseQuarter, 'Stegbohle · Viertelblock', '#b4845e', layeredQuarter(planks), Block.Dock)
