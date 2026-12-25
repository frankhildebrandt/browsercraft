import type { Color, MeshBasicNodeMaterial, Node, ShaderMaterial, TextureNode, Vector2 } from 'three/webgpu'
import {
  Fn, If, attribute, cameraPosition, float, frontFacing, mix, modelPosition, modelWorldMatrix, normalWorldGeometry,
  positionGeometry, positionWorld, renderGroup, smoothstep, uniform, vec3, vec4,
} from 'three/tsl'
import type { Atmosphere } from '../environment'
import { WATER_PLANE } from '../reflection'
import type { WebGpuLighting } from './lighting'
import type { WebGpuReflection } from './reflection'
import {
  airWindow, fallStreak, glintTint, shoreFoam, skyGradient, waterBody, waterFresnel, waterGlint, waterIndex, waterOpacity,
  waterTransmission, waterTravel,
} from './water-optics'
import { columnDepth, seaPosition, seaSlope, windCrests } from './sea-waves'
import { renderFloat, renderVector } from 'slop3.js/three/render-uniforms'

/** Share waves and scattered light across both sides of the surface, including the alpha channel. */
export function buildWater(material: MeshBasicNodeMaterial, mirror: WebGpuReflection, air: Atmosphere,
  lighting: WebGpuLighting, source: ShaderMaterial, coast: TextureNode) {
  const scalar = (name: string) => renderFloat(() => Number(source.uniforms[name].value))
  const vector = (name: string) => uniform(source.uniforms[name].value as Vector2).setGroup(renderGroup)
  const coastVector = (name: string) => renderVector(() => source.uniforms[name].value)
  const chart = [coastVector('islandOrigin'), coastVector('islandSize'), coastVector('coastUvScale'),
    scalar('useCoastDepth'), coast, coast]
  const depth = attribute<'float'>('waterDepth', 'float')
  const flow = attribute<'vec3'>('waterFlow', 'vec3')
  const exposure = attribute<'float'>('skylight', 'float')
  const swell = attribute<'float'>('waterSwell', 'float')
  const time = renderFloat(() => source.uniforms.clock.value)
  const wind = vector('seaDirection'), phase = vector('seaPhase'), offset = vector('seaWindOffset')
  const frame = vector('seaFrameOffset'), offshore = vector('offshoreWindOffset'), blend = scalar('seaFrameBlend')
  const height = scalar('seaSwell'), chop = scalar('seaChop')
  material.positionNode = seaPosition(positionGeometry, modelWorldMatrix, cameraPosition, depth, swell,
    wind, phase, offset, height, frame, offshore, blend, ...chart)
  const level = positionGeometry.y.add(modelPosition.y).toVarying()
  const shore = level.sub(WATER_PLANE).abs()
  const sea = smoothstep(.04, .32, shore).oneMinus()
  const p = positionWorld.xz
  const column = columnDepth(p, depth, ...chart) as Node<'float'>
  const ocean = smoothstep(6, 17, column)
  const strength = sea.mul(smoothstep(.4, 9.5, column))
  const rain = renderFloat(() => air.rainfall.value)
  const detail = renderFloat(() => air.weatherDetail.value)
  const eye = cameraPosition.sub(positionWorld)
  const view = eye.normalize()
  const top = normalWorldGeometry.y.greaterThan(.5)
  const step = flow.z.lessThan(-.5)
  const submerged = scalar('isUnderwater').greaterThan(.5)
  const back = frontFacing.not().and(top).and(eye.y.greaterThan(0)).and(submerged.not())
  material.maskNode = back.not().and(column.greaterThanEqual(.01))
  material.colorNode = Fn(() => {
    const waves = vec3(seaSlope(p, flow.xy, time, wind, phase, offset, height, chop, rain, detail, strength)).toVar()
    If(blend.greaterThan(0), () => {
      const far = vec3(seaSlope(frame.sub(p), flow.xy.negate(), time, wind, phase, offshore, height, chop, rain, detail, strength))
      waves.assign(mix(waves, far.mul(vec3(-1, -1, 1)), blend))
    })
    const ripple = vec3(waves.x, 0, waves.y).mul(top.or(step).select(1, 0)).toVar()
    const normal = step.select(vec3(0, 1, 0), normalWorldGeometry).sub(ripple).normalize().toVar()
    const facing = normal.dot(view).abs().clamp().toVar()
    const reflected = view.negate().reflect(normal)
    const horizon = uniform(air.horizon.value).setGroup(renderGroup)
    const zenith = uniform(air.topColor.value).setGroup(renderGroup)
    const sky = vec3(skyGradient(reflected.y, horizon, zenith))
    const surface = vec3(positionWorld.x, level, positionWorld.z)
    const reflection = mix(mirror.sample(sky, ripple, surface), sky, chop.mul(.58))
    const fresnel = float(waterFresnel(facing, eye.y))
    const travel = float(waterTravel(column, facing))
    const daylight = renderFloat(() => air.daylight.value)
    const storm = scalar('seaStorm').mul(sea)
    const shallow = uniform(source.uniforms.shoreTint.value as Color).setGroup(renderGroup)
    const water = vec3(waterBody(shallow, ocean, storm, travel, daylight))
    const sun = uniform(air.worldSunDirection.value).setGroup(renderGroup)
    const visible = renderFloat(() => (1 - air.cloudiness.value * .83) * (1 - air.solarVeil.value))
    const lobe = normal.dot(view.add(sun).normalize()).max(0).pow(150)
    const highlight = vec3(glintTint(sun.y)).mul(float(waterGlint(lobe, sun.y, visible)))
    const bright = mix(water, reflection.mul(storm.mul(.24).oneMinus()), fresnel).add(highlight.mul(top.select(1, 0)))
    const drift = p.sub(flow.xy.mul(time.mul(.88)))
    const crests = windCrests(drift, wind, offset, time, waves.z, column, ocean, storm, scalar('seaFoaminess'), sea) as Node<'float'>
    const foam = float(shoreFoam(drift, time, column, sea, flow.z, crests)).mul(top.select(1, 0))
    const fall = flow.z.greaterThan(.2).and(top.not())
    const streak = fall.select(float(fallStreak(drift, positionWorld.y, time)), 0)
    const white = vec3(.59, .66, .70).mul(foam).add(vec3(.23, .36, .40).mul(streak)).mul(mix(.25, .93, daylight))
    const scatter = lighting.water().add(lighting.fall().mul(fall.select(streak.mul(3.6).add(1.2), 0))).toVar()
    const color = bright.add(white).mul(exposure.sqrt()).add(scatter.mul(fresnel.mul(.75).oneMinus()))
    const opacity = float(waterOpacity(travel, fresnel, foam))
    const index = float(waterIndex(scalar('eyeWaterDepth')))
    const window = float(airWindow(facing, index)).mul(float(waterTransmission(eye.length())))
    const haze = uniform(source.uniforms.fogColor.value as Color).setGroup(renderGroup)
    const underwater = vec4(haze.mul(mix(.72, 1.06, facing)).add(scatter), window.oneMinus())
    const above = vec4(color, mix(opacity, streak.mul(.26).add(.53), fall.select(1, 0)))
    return submerged.select(underwater, above)
  })()
  material.opacityNode = float(1)
}
