import type { Vector3 } from 'three'

/**
 * Estimate how hollow (positive) or rounded (negative) the surface is around each vertex.
 * Hand-painted characters darken creases such as eye sockets and brighten ridges; this value drives that
 * paint in the shader. The 1-ring estimate is blurred twice so the strokes stay soft.
 */
export function surfaceCavity(vertices: readonly Vector3[], normals: readonly Vector3[], triangles: readonly number[]) {
  const neighbors = vertices.map(() => new Set<number>())
  for (let i = 0; i < triangles.length; i += 4) {
    const a = triangles[i], b = triangles[i + 1], c = triangles[i + 2]
    neighbors[a].add(b).add(c)
    neighbors[b].add(a).add(c)
    neighbors[c].add(a).add(b)
  }
  let cavity = new Float32Array(vertices.length)
  for (const [index, ring] of neighbors.entries()) {
    const vertex = vertices[index], normal = normals[index]
    let sum = 0
    for (const other of ring) {
      const dx = vertices[other].x - vertex.x, dy = vertices[other].y - vertex.y, dz = vertices[other].z - vertex.z
      const length = Math.hypot(dx, dy, dz)
      if (length > 1e-6) sum += (dx * normal.x + dy * normal.y + dz * normal.z) / length
    }
    cavity[index] = ring.size ? sum / ring.size : 0
  }
  for (let pass = 0; pass < 2; pass++) {
    const blurred = new Float32Array(cavity.length)
    for (const [index, ring] of neighbors.entries()) {
      let sum = cavity[index] * 2
      for (const other of ring) sum += cavity[other]
      blurred[index] = sum / (ring.size + 2)
    }
    cavity = blurred
  }
  return cavity
}

/** Fragment code that paints creases warm and dark, ridges light, and adds a soft top light. */
export const paintedShading = `
  float paintUp = dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz));
  float crease = clamp(vPaintCavity * paintStrength, 0.0, 1.0);
  float ridge = clamp(-vPaintCavity * paintStrength, 0.0, 1.0);
  vec3 painted = mix(vec3(1.0), paintCrease, crease) * (1.0 + ridge * 0.22);
  diffuseColor.rgb *= painted * (0.88 + 0.16 * paintUp);
`
