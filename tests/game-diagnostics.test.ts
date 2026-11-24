import { expect, test, vi } from 'vitest'
import { GameDiagnostics } from '../src/game/diagnostics'

test('a 1.4-second frame gap reports the preceding frame and its measured phases', () => {
  const stats = vi.fn(() => '691 Draw Calls')
  const log = new GameDiagnostics(stats)
  log.begin('playing', 0, 100)
  log.mark('Chunks', 104)
  log.mark('Renderer', 125)
  log.done(126)
  expect(stats).not.toHaveBeenCalled()
  log.begin('pause', 1400, 1500, 1440)
  expect(log.text('Test')).toContain('playing | Abstand 1400 ms | Frame-CPU 26 ms · seit Frame-Ende 1374 ms · rAF-Aufruf +60 ms | Chunks 4 ms, Renderer 21 ms | 691 Draw Calls')
  expect(stats).toHaveBeenCalledTimes(1)
  log.breakFrameSequence()
  log.begin('playing', 3000, 4600)
  expect(log.text('Test')).not.toContain('3000 ms')
})

test('the report is bounded, coalesces bursts and drops URLs from error messages', () => {
  const log = new GameDiagnostics(() => '')
  log.task('Chunk-Antwort', 40, 100)
  log.task('Chunk-Antwort', 99, 220)
  expect(log.text('Test')).toContain('Chunk-Antwort | 99 ms (2×)')
  log.error('Test', new Error('Datei fehlt https://example.invalid/login?key=hidden'))
  expect(log.text('Test')).toContain('Datei fehlt [Adresse]')
  expect(log.text('Test')).not.toContain('key=hidden')
  for (let i = 1; i <= 125; i++) log.task('Browser-Long-Task', 60, 1500 * i)
  expect(log.text('Test').split('\n')).toHaveLength(122)
  expect(log.text('Test')).not.toContain('Chunk-Antwort')
})
