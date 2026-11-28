import { spawn, spawnSync } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'

const node = process.execPath
const npm = process.env.npm_execpath
const cwd = fileURLToPath(new URL('../', import.meta.url))
for (const script of ['build', 'build:server', 'build:rust']) {
  const build = spawnSync(node, [npm, 'run', script], { cwd, stdio: 'inherit' })
  if (build.error) throw build.error
  if (build.status !== 0) process.exit(build.status ?? 1)
}

const port = process.env.WUERFELWILD_DEV_GAME_PORT ?? '4180'
const children = []
let stopping = false
function stop(code) {
  if (stopping) return
  stopping = true
  process.exitCode = code
  for (const child of children) child.kill()
}

function start(command, args, env = process.env) {
  const child = spawn(command, args, { cwd, env, stdio: 'inherit' })
  children.push(child)
  child.once('exit', (code, signal) => stop(code ?? (signal ? 1 : 0)))
  child.once('error', error => { console.error(error); stop(1) })
}
process.on('SIGINT', () => stop(130))
process.on('SIGTERM', () => stop(143))

start('server-rust/target/debug/browsercraft-server', [], { ...process.env, HOST: '127.0.0.1', PORT: port, WUERFELWILD_NODE: node })
for (let attempt = 0; attempt < 100 && !stopping; attempt++) {
  const ready = await fetch(`http://127.0.0.1:${port}/healthz`, { signal: AbortSignal.timeout(500) })
    .then(response => response.ok).catch(() => false)
  if (stopping) break
  if (ready) {
    start(node, ['node_modules/vite/bin/vite.js', ...process.argv.slice(2)])
    break
  }
  await delay(100)
}
if (!stopping && children.length === 1) {
  console.error('Der lokale Spielserver ist nicht bereit.')
  stop(1)
}
