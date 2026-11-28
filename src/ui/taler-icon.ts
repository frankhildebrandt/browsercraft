/**
 * Inline SVG of the Würfeltaler: a gold coin with a raised rim and an embossed cube in the three shades of the
 * Browsercraft crest. It scales with the font size of its container.
 */
export const talerIcon = `<svg class="taler-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
  <circle cx="8" cy="8" r="7.6" fill="#7b4f1b"/>
  <circle cx="8" cy="8" r="6.6" fill="#e9b94c"/>
  <circle cx="8" cy="8" r="5.5" fill="none" stroke="#c18a30" stroke-width=".7"/>
  <path d="M8 3.7 11.7 5.75 8 7.8 4.3 5.75Z" fill="#fff0b2"/>
  <path d="M4.3 5.75 8 7.8V12.1L4.3 10.05Z" fill="#b97e26"/>
  <path d="M11.7 5.75 8 7.8V12.1L11.7 10.05Z" fill="#f4cd62"/>
</svg>`

/** Markup of a balance chip with the coin icon; `id` names the chip and `<id>-value` its number. */
export const talerChip = (id: string, className: string) =>
  `<span id="${id}" class="${className} taler-chip" title="Würfeltaler" hidden>${talerIcon}<span id="${id}-value"></span></span>`
