/** Visit the grid cells inside an ellipse along with their squared normalized distance. */
export function ellipse(w: number, l: number, visit: (x: number, z: number, distance: number) => void) {
  for (let z = -l; z <= l; z++) for (let x = -w; x <= w; x++) {
    const distance = (x / w) ** 2 + (z / l) ** 2
    if (distance <= 1) visit(x, z, distance)
  }
}
