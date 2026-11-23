import { CanvasTexture, DoubleSide, MeshStandardMaterial, SRGBColorSpace } from 'three'

export function glassMaterial() {
  const image = document.createElement('canvas')
  image.width = image.height = 64
  const ctx = image.getContext('2d')!
  const tint = ctx.createLinearGradient(0, 0, 64, 64)
  tint.addColorStop(0, 'rgba(216, 243, 251, .66)')
  tint.addColorStop(.62, 'rgba(255, 255, 255, .32)')
  tint.addColorStop(1, 'rgba(200, 227, 241, .55)')
  ctx.fillStyle = tint
  ctx.fillRect(0, 0, 64, 64)
  ctx.strokeStyle = 'rgba(248, 252, 255, .35)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(3, 39)
  ctx.lineTo(43, 0)
  ctx.moveTo(14, 44)
  ctx.lineTo(44, 14)
  ctx.stroke()
  const map = new CanvasTexture(image)
  map.colorSpace = SRGBColorSpace
  return new MeshStandardMaterial({ map, vertexColors: true, side: DoubleSide, roughness: .25,
    transparent: true, opacity: .72, depthWrite: false })
}
