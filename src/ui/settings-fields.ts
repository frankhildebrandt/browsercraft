import { effectSettings, gradeRanges, type EffectKey, type GradeKey } from '../render/graphics-effects'

type Options = Readonly<Record<string, string>> | readonly (readonly [string, string])[]

/** Option elements in the given order; records list numeric keys first, so pass `ordered` entries where it matters. */
export const selectOptions = (options: Options) =>
  (Array.isArray(options) ? options : Object.entries(options)).map(([id, name]) => `<option value="${id}">${name}</option>`).join('')
/** Entries of `options` in the order of `steps`. */
export const ordered = <K extends string>(options: Readonly<Record<K, string>>, steps: readonly K[]) =>
  steps.map(step => [step, options[step]] as const)
export const range = (id: string, label: string, min = 0, max = 1, step = .01) =>
  `<label>${label}<output id="${id}-out" for="${id}"></output><input id="${id}" type="range" min="${min}" max="${max}" step="${step}"></label>`
export const select = (id: string, label: string, options: Options) =>
  `<label>${label}<select id="${id}">${selectOptions(options)}</select></label>`
export const effect = (id: EffectKey) => select(id, effectSettings[id].label, effectSettings[id].options)
export const grade = (id: GradeKey) => {
  const { label, min, max, step } = gradeRanges[id]
  return range(id, label, min, max, step)
}
export const heading = (title: string) => `<h3 class="settings-heading">${title}</h3>`
export const labels = (options: Readonly<Record<string, { label: string }>>) =>
  Object.fromEntries(Object.entries(options).map(([id, { label }]) => [id, label]))

/** A modal settings dialog above the pause menu; "Zurück" and Escape return to the dialog below. */
export const subdialog = (id: string, title: string, content: string) => `
  <dialog id="settings-${id}" class="panel settings-dialog" aria-labelledby="settings-${id}-title">
    <header class="panel-head">
      <h2 id="settings-${id}-title" tabindex="-1">${title}</h2>
      <button type="button" data-close-subdialog>Zurück</button>
    </header>
    ${content}
  </dialog>
`

/** A button in a menu that opens the subdialog `id`. */
export const subdialogButton = (id: string, label: string, extra = '') =>
  `<button type="button" data-subdialog="settings-${id}" aria-haspopup="dialog" ${extra}>${label}</button>`
