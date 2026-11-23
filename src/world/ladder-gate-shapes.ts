import type { Box } from './construction'

export const transpose = ([[x0, y0, z0], [x1, y1, z1]]: Box): Box => [[z0, y0, x0], [z1, y1, x1]]
export const oriented = (box: Box, direction: number) => direction % 2 ? transpose(box) : box

function atWall(box: Box, direction: number): Box {
  const [[x0, y0, z0], [x1, y1, z1]] = box
  return oriented(direction === 1 || direction === 2 ? [[x0, y0, 1 - z1], [x1, y1, 1 - z0]] : box, direction)
}

const rails: readonly Box[] = [
  [[.17, 0, .89], [.26, 1, 1]], [[.74, 0, .89], [.83, 1, 1]],
]
const rungs: Box[] = [.13, .39, .65, .91].map(y => [[.26, y - .038, .88], [.74, y + .038, .979]])
const grip: Box = [[.14, 0, .80], [.86, 1, 1]]
export const ladders = Array.from({ length: 4 }, (_, direction) => ({
  grip: [atWall(grip, direction)],
  mesh: [...rails, ...rungs].map(box => atWall(box, direction)),
}))

const posts: readonly Box[] = [
  [[0, 0, .387], [.119, 1, .613]], [[.881, 0, .387], [1, 1, .613]],
]
const levels = [[.25, .39], [.69, .83]]
const closedMesh: Box[] = [
  ...posts,
  ...levels.map(([y, top]): Box => [[.119, y, .439], [.881, top, .561]]),
  [[.467, .39, .444], [.533, .69, .556]],
]
const closedColliders: readonly Box[] = [...posts, [[.119, 0, .439], [.881, .88, .561]]]
const openMesh: Box[] = [
  ...posts,
  ...levels.flatMap(([y, top]): Box[] => [
    [[.011, y, .613], [.115, top, .986]], [[.885, y, .613], [.989, top, .986]],
  ]),
]
const openColliders: readonly Box[] = [...posts,
  [[.011, 0, .613], [.115, .88, .986]], [[.885, 0, .613], [.989, .88, .986]],
]
export const gates = [0, 1].map(direction => ({
  closedMesh: closedMesh.map(box => oriented(box, direction)),
  closedColliders: closedColliders.map(box => oriented(box, direction)),
  openMesh: openMesh.map(box => oriented(box, direction)),
  openColliders: openColliders.map(box => oriented(box, direction)),
}))
