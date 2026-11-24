const faces = [
  { width: 1.06, height: 1.03, depth: 1.05, jaw: 1.04, chin: .90, cheeks: .96, crown: .99, brow: 1.08, bridge: 1.12 },
  { width: .96, height: 1, depth: .96, jaw: .85, chin: .64, cheeks: 1.06, crown: 1.02, brow: .94, bridge: .90 },
] as const

export function faceProfile(presentation: number) {
  return faces[presentation]
}

const balanced = { mesh: 'humanBalanced', eyeX: .218, eyeY: .553, noseLift: .019,
  noseLength: .92, noseProjection: .91, mouthY: .203 } as const
const broad = { mesh: 'humanBroad', eyeX: .219, eyeY: .549, noseLift: .030,
  noseLength: .87, noseProjection: .88, mouthY: .197 } as const
const narrow = { mesh: 'humanNarrow', eyeX: .227, eyeY: .552, noseLift: .014,
  noseLength: .94, noseProjection: .91, mouthY: .205 } as const
const humanFaces = [balanced, balanced, narrow, broad, narrow, balanced] as const

export type HumanFace = typeof humanFaces[number]

export function humanFace(head: number): HumanFace {
  return humanFaces[head]
}
