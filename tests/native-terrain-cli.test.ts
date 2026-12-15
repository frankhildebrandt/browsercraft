import { spawnSync } from 'node:child_process'
import { expect, test } from 'vitest'

test.each([
  ['scenes', [], '--native-terrain erfordert --webgpu'],
  ['scenes', ['--webgpu', '--check'], '--check zeichnet kein Gelände'],
  ['bench', [], '--native-terrain erfordert --webgpu'],
  ['bench', ['--webgpu', '--bundles'], 'nicht kombinierbar'],
  ['bench', ['--webgpu', '--vertex-pulling'], 'nur eine Option'],
  ['bench', ['--webgpu', '--direct-terrain'], 'nur eine Option'],
  ['bench', ['--webgpu', '--terrain-batches'], 'nur eine Option'],
] as const)('%s rejects incompatible native terrain options before rendering (%j)', (tool, args, message) => {
  const { status, stderr } = spawnSync(process.execPath, [
    `tools/${tool}/run.mjs`, 'invalid-test-scene', '--native-terrain', ...args,
  ], { encoding: 'utf8' })
  expect(status).toBe(1)
  expect(stderr).toContain(message)
})
