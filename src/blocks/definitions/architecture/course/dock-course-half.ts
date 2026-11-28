import { Block } from '../../../../world/block-ids'
import { OpenCourse, layeredHalf, planks } from './course-forms'

export default new OpenCourse(Block.DockCourseHalf, 'Stegbohle · Halbblock', '#b4845e', layeredHalf(planks), Block.Dock)
