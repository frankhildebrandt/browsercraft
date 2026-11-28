import { build, normalizePath } from 'vite'
import { fileURLToPath, pathToFileURL } from 'node:url'

const captureRunner = { path: fileURLToPath(new URL('./capture.ts', import.meta.url)), name: 'capture' }
// Media such as character textures and tool models load straight from the project's public folder.
const mediaBase = pathToFileURL(fileURLToPath(new URL('../../public/', import.meta.url))).href

/**
 * Bundle a trusted local scene into one self-contained page without starting Vite or a game server.
 * The runner module export receives the built scene and the options and returns the page result.
 */
export async function scenePage(scenePath, parameters, options, runner = captureRunner) {
  const entry = 'virtual:wuerfelwild-capture'
  const source = `
    import makeScene from ${JSON.stringify(normalizePath(scenePath))}
    import { ${runner.name} as run } from ${JSON.stringify(normalizePath(runner.path))}
    const fail = error => window.finishScene({ error: error.message ?? String(error) })
    try {
      Promise.resolve(run(makeScene(${JSON.stringify(parameters)}), ${JSON.stringify(options)})).then(window.finishScene, fail)
    } catch (error) { fail(error) }`
  const bundle = await build({
    configFile: false, publicDir: false, envDir: false, logLevel: 'error', base: mediaBase,
    define: { __MEDIA_PATH__: '""', __CLIENT_VERSION__: '""' },
    plugins: [{ name: 'scene-entry', resolveId: id => id === entry ? '\0' + entry : undefined,
      load: id => id === '\0' + entry ? source : undefined }],
    build: { write: false, target: 'es2022', minify: false, modulePreload: false,
      rolldownOptions: { input: entry, output: { format: 'iife', name: 'WuerfelwildScene', codeSplitting: false } } },
  })
  const code = [bundle].flat().flatMap(part => part.output).find(file => file.type === 'chunk' && file.isEntry).code
  return `<!doctype html><meta charset="utf-8"><title>Browsercraft Szene</title><body>
<script id="result" type="application/json"></script>
<script>
const errors = [];
const logError = console.error.bind(console);
console.error = (...args) => { errors.push(args.join(' ')); logError(...args) };
window.finishScene = result => {
  const json = JSON.stringify(errors.length ? {error: errors.join('\\n')} : result).replaceAll('<', '\\\\u003c');
  document.querySelector('#result').textContent = json;
  window.webkit?.messageHandlers?.scene?.postMessage(json);
};
window.addEventListener('error', e => window.finishScene({error:e.message}));
</script><script>${code.replace(/<\/script/gi, '<\\/script')}</script></body>`
}
