import { alignRunningGrade as align, terrainGuide as guide, type GradePoint } from 'slop3.js/navigation/grades'

const preferredRun = 24
const surveyRadius = 160

export function terrainGuide(points: readonly GradePoint[], targets: readonly number[]) {
  return guide(points, targets, surveyRadius, preferredRun)
}

export function alignRunningGrade(points: readonly GradePoint[], anchors: readonly (number | undefined)[], heights?: readonly number[]) {
  return align(points, anchors, preferredRun, heights)
}
