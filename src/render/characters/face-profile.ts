const faces = [
  { width: 1.06, height: 1.03, depth: 1.05, jaw: 1.04, chin: .90, cheeks: .96, crown: .99, brow: 1.08, bridge: 1.12 },
  { width: .96, height: 1, depth: .96, jaw: .85, chin: .64, cheeks: 1.06, crown: 1.02, brow: .94, bridge: .90 },
] as const

export function faceProfile(presentation: number) {
  return faces[presentation]
}
