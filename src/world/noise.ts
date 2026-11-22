export function seedHash(value: string): number {
  let hash = 2166136261
  for (let index = 0; index < value.length; index++) hash = Math.imul(hash ^ value.charCodeAt(index), 16777619)
  return hash >>> 0
}

export function hashAt(x: number, y: number, z: number, seed: number): number {
  let hash = seed ^ Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177)
  hash = Math.imul(hash ^ hash >>> 16, 2246822519)
  return ((hash ^ hash >>> 13) >>> 0) / 4294967296
}

const smooth = (v: number) => v * v * (3 - 2 * v)
const mix = (a: number, b: number, amount: number) => a + (b - a) * amount

export function noise(x: number, z: number, seed: number): number {
  const ix = Math.floor(x)
  const iz = Math.floor(z)
  const sx = smooth(x - ix)
  const sz = smooth(z - iz)
  return mix(mix(hashAt(ix, 0, iz, seed), hashAt(ix + 1, 0, iz, seed), sx),
    mix(hashAt(ix, 0, iz + 1, seed), hashAt(ix + 1, 0, iz + 1, seed), sx), sz)
}
