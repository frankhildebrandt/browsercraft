import { execFileSync } from 'node:child_process'
import { packager } from '@electron/packager'
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

if (process.platform !== 'darwin') throw new Error('Der macOS-Build benötigt einen Mac.')
const directory = await mkdtemp(join(tmpdir(), 'browsercraft-mac-'))
try {
  const { version, devDependencies } = JSON.parse(await readFile('package.json', 'utf8'))
  await cp('desktop', directory, { recursive: true })
  await cp('assets/desktop-island.svg', join(directory, 'island.svg'))
  await cp('docs/szenenbilder/bergruecken/1/ruecken.png', join(directory, 'ridge.png'))
  await cp('src/ui/fonts/pixelify-sans.ttf', join(directory, 'pixelify-sans.ttf'))
  await cp('dist-desktop', join(directory, 'dist'), { recursive: true })
  await cp('dist-server', join(directory, 'dist-server'), { recursive: true })
  await cp('package-lock.json', join(directory, 'package-lock.json'))
  await cp('package.json', join(directory, 'package.json'))
  execFileSync('npm', ['ci', '--omit=dev', '--ignore-scripts', '--no-audit', '--no-fund'], { cwd: directory, stdio: 'inherit' })
  await writeFile(join(directory, 'package.json'), JSON.stringify({ name: 'Browsercraft', version, type: 'module', main: 'main.cjs' }))
  const paths = await packager({ dir: directory, name: 'Browsercraft', appBundleId: 'game.browsercraft.desktop', icon: 'assets/Browsercraft.icns',
    extendInfo: { NSBonjourServices: ['_browsercraft._tcp'], NSLocalNetworkUsageDescription: 'Browsercraft findet Spielserver und gibt deine Insel auf Wunsch im lokalen Netzwerk frei.' },
    platform: 'darwin', arch: process.arch, electronVersion: devDependencies.electron,
    out: 'artifacts/desktop', overwrite: true, prune: false, asar: false })
  for (const path of paths) {
    execFileSync('codesign', ['--force', '--deep', '--sign', '-', join(path, 'Browsercraft.app')])
  }
  console.log(paths.map(path => join(path, 'Browsercraft.app')).join('\n'))
} finally {
  await rm(directory, { recursive: true, force: true })
}
