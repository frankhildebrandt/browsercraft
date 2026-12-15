import { analogFilmGlsl, bleachBypassGlsl, nordicFilmGlsl, tealOrangeGlsl } from 'slop3.js/webgl/film-stock'

const looks = {
  off: ['', 'color'],
  analog: [analogFilmGlsl, 's3AnalogFilm(color)'],
  tealOrange: [tealOrangeGlsl, 's3TealOrange(color)'],
  bleach: [bleachBypassGlsl, 's3BleachBypass(color)'],
  nordic: [nordicFilmGlsl, 's3NordicFilm(color)'],
}

export type FilmLook = keyof typeof looks

/** Compile only the chosen display-space transform into the color pass. */
export function filmLookShader(look: FilmLook) {
  const [source, result] = looks[look]
  return `${source}\nvec3 filmLook(vec3 color) { return ${result}; }`
}
