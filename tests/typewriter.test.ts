import { expect, test } from 'vitest'
import { Typewriter } from '../src/ui/typewriter'

test('the text appears at its rate, whole characters at a time, with a pause after a sentence', () => {
  const writer = new Typewriter('Hallo. Grüß dich!', 10)
  expect(writer.visible).toBe('')
  expect(writer.advance(.35)).toBe(true)
  expect(writer.visible).toBe('Hal')
  writer.advance(.3)
  expect(writer.visible).toBe('Hallo.')
  writer.advance(.5)
  expect(writer.visible).toBe('Hallo.')
  writer.advance(2)
  expect(writer.visible.startsWith('Hallo. Gr')).toBe(true)
  writer.finish()
  expect(writer.done).toBe(true)
  expect(writer.visible).toBe('Hallo. Grüß dich!')
  expect(writer.advance(1)).toBe(false)
})
