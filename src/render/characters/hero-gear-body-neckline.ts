/** Dip the front neckline and curve the armhole below the outer edge of each shoulder strap. */
export function neckline(x: number, y: number, z: number, width: number) {
  const high = Math.max(0, Math.min(1, (y - 1.194) / .12))
  const across = Math.abs(x) / Math.max(.01, width / 2)
  const front = Math.max(0, Math.min(1, (z + .005) / .07))
  const underArm = Math.max(0, Math.min(1, (across - .54) / .46))
  const dip = .096 * underArm * underArm * (1 - .25 * Math.min(1, Math.abs(z) / .13))
  return y + high * (.012 - .057 * Math.exp(-5 * across * across) * front - dip)
}
