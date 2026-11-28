import { execFileSync } from 'node:child_process'
import { packager } from '@electron/packager'
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'

const platform = process.argv[2]
if (!['darwin', 'linux', 'win32'].includes(platform)) throw new Error('Erwartetes Buildziel: darwin, linux oder win32.')
if (platform === 'darwin' && process.platform !== 'darwin') throw new Error('Der macOS-Build benötigt einen Mac.')
const arch = platform === 'darwin' ? process.arch : 'x64'
const npm = process.env.npm_execpath
if (!npm) throw new Error('Bitte über npm run desktop:mac, desktop:linux oder desktop:windows bauen.')
const directory = await mkdtemp(join(tmpdir(), 'browsercraft-desktop-'))
try {
  const { version, devDependencies } = JSON.parse(await readFile('package.json', 'utf8'))
  await bundleSoundtrack(directory)
  await cp('desktop', directory, { recursive: true })
  await cp('assets/desktop-island.png', join(directory, 'island.png'))
  await cp('assets/desktop-island.svg', join(directory, 'island.svg'))
  await cp('docs/szenenbilder/bergruecken/1/ruecken.png', join(directory, 'ridge.png'))
  await cp('src/ui/fonts/pixelify-sans.ttf', join(directory, 'pixelify-sans.ttf'))
  await cp('dist-desktop', join(directory, 'dist'), { recursive: true })
  await cp('dist-server', join(directory, 'dist-server'), { recursive: true })
  await cp('package-lock.json', join(directory, 'package-lock.json'))
  await cp('package.json', join(directory, 'package.json'))
  execFileSync(process.execPath, [npm, 'ci', '--os=' + platform, '--cpu=' + arch, '--no-bin-links', '--omit=dev', '--ignore-scripts', '--no-audit', '--no-fund'], { cwd: directory, stdio: 'inherit' })
  await writeFile(join(directory, 'package.json'), JSON.stringify({ name: 'Browsercraft', version, type: 'module', main: 'main.cjs' }))
  const mac = platform === 'darwin'
  const [path] = await packager({ dir: directory, name: 'Browsercraft', appBundleId: 'game.browsercraft.desktop',
    icon: mac ? 'assets/Browsercraft.icns' : platform === 'win32' ? 'assets/Browsercraft.ico' : undefined,
    extendInfo: { NSBonjourServices: ['_browsercraft._tcp'], NSLocalNetworkUsageDescription: 'Browsercraft findet Spielserver und gibt deine Insel auf Wunsch im lokalen Netzwerk frei.' },
    platform, arch, electronVersion: devDependencies.electron,
    out: 'artifacts/desktop', overwrite: true, prune: false, asar: false })
  if (mac) {
    const bundle = join(path, 'Browsercraft.app')
    execFileSync('codesign', ['--force', '--deep', '--sign', '-', bundle])
    console.log(bundle)
  } else {
    const windows = platform === 'win32'
    const archive = resolve(path + (windows ? '.zip' : '.tar.gz'))
    const cwd = dirname(path)
    const folder = basename(path)
    await rm(archive, { force: true })
    if (windows && process.platform !== 'win32') execFileSync('zip', ['-qr', archive, folder], { cwd })
    else execFileSync('tar', [windows ? '-acf' : '-czf', archive, folder], {
      cwd, env: { ...process.env, COPYFILE_DISABLE: '1' },
    })
    console.log(archive)
  }
} finally {
  await rm(directory, { recursive: true, force: true })
}

/** Include exactly the committed soundtrack files, credits and license in each native package. */
async function bundleSoundtrack(directory) {
  const source = process.env.SOUNDTRACK_CHECKOUT
  if (!source) throw new Error('SOUNDTRACK_CHECKOUT muss auf den lokalen Soundtrack-Checkout zeigen.')
  const archive = join(directory, 'soundtrack.tar')
  const target = join(directory, 'soundtrack')
  try {
    execFileSync('git', ['-C', source, 'cat-file', '-e', 'HEAD:alpen/catalog.json'])
    execFileSync('git', ['-C', source, 'archive', '--format=tar', '-o', archive, 'HEAD'])
  } catch (cause) {
    throw new Error('SOUNDTRACK_CHECKOUT muss einen lesbaren Soundtrack-Checkout enthalten.', { cause })
  }
  await mkdir(target)
  execFileSync('tar', ['-xf', archive, '-C', target])
  await rm(archive)
}
