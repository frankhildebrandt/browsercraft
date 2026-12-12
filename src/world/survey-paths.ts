// Outside the range of trailKey even on the largest island. Both zero and negative keys are valid.
const EMPTY = 0x7fffffff

/** An immutable table of key / packed-height-and-block pairs, shared as one transferable buffer. */
export function packPaths(paths: Iterable<[number, number, number]>) {
  const entries = Array.from(paths)
  // Keep at least a third of the slots free for short linear probes, including unsuccessful lookups.
  const table = new Int32Array(Math.ceil(entries.length * 1.5) * 2).fill(EMPTY)
  for (const [key, height, block] of entries) {
    const index = slot(table, key)
    table[index] = key
    table[index + 1] = (height << 16) | block
  }
  return table
}

function slot(table: Int32Array, key: number) {
  // Use the high bits of the product so adjacent rows (keys spaced by 65536) do not collide.
  let index = Math.floor((Math.imul(key, 0x9e3779b1) >>> 0) / 0x100000000 * (table.length / 2)) * 2
  while (table[index] !== EMPTY && table[index] !== key) {
    index += 2
    if (index === table.length) index = 0
  }
  return index
}

export function pathAt(table: Int32Array, key: number): [height: number, block: number] | undefined {
  if (!table.length) return
  const index = slot(table, key)
  if (table[index] === EMPTY) return
  const packed = table[index + 1]
  return [packed >> 16, packed & 0xffff]
}
