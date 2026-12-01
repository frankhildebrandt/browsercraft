import { decodeAppearance } from '../../src/characters/appearance'
import { CharacterPreview } from '../../src/render/characters/character-preview'
import type { SceneView } from './scene'

/** Capture each character code using the editor's renderer, orientation and selected equipment focus. */
export async function editorView(view: SceneView, width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')!
  context.fillStyle = '#d7d4ca'
  context.fillRect(0, 0, width, height)
  const tile = document.createElement('canvas')
  const preview = new CharacterPreview(tile)
  const figures = view.figures ?? []
  const slot = view.editor === true ? false : view.editor ?? false
  const angle = slot === 'back' ? Math.PI + .34 : slot && slot.startsWith('right') ? -.34 : .34
  try {
    for (const [index, figure] of figures.entries()) {
      const appearance = decodeAppearance(figure.avatar)
      if (!appearance || !await preview.show(appearance)) throw new Error('Figur für den Editorabgleich konnte nicht geladen werden.')
      preview.draw(angle, slot)
      const cell = width / figures.length
      const scale = Math.min(cell / tile.width, height / tile.height)
      const w = tile.width * scale, h = tile.height * scale
      context.drawImage(tile, cell * index + (cell - w) / 2, (height - h) / 2, w, h)
    }
  } finally { preview.dispose() }
  return canvas.toDataURL('image/png')
}
