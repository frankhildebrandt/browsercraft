/** Offer a rendered photo as a PNG download named after the capture time. */
export function savePhoto(photo: Blob, taken = new Date()) {
  const url = URL.createObjectURL(photo)
  const link = document.createElement('a')
  const stamp = taken.toISOString().slice(0, 19).replaceAll(':', '-')
  link.href = url
  link.download = `wuerfelwild-${stamp}.png`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
