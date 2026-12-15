import { weatherWrapGlsl, flurryMotionGlsl, flurrySpriteGlsl, flurryShapeGlsl } from 'slop3.js/webgl/weather-particles'
import { FIREFLY_RANGE } from './firefly-clusters'
import { PRECIPITATION_GRID } from './precipitation'

/** Particle kinds of the rarer weather phenomena, one instanced layer each. */
export const wonderKinds = { hail: 0, petals: 1, glimmer: 2, sparkle: 3 } as const
export type Wonder = keyof typeof wonderKinds

export const wonderVertex = `
  attribute vec3 offset;
  uniform float clock;
  uniform float kind;
  uniform float amount;
  uniform float brightness;
  uniform vec2 wind;
  uniform vec2 drift;
  uniform sampler2D rainCeiling;
  uniform vec2 rainOrigin;
  varying vec2 shape;
  varying float opacity;
  varying vec3 tint;

  float ceilingAt(vec2 xz) {
    return texture2D(rainCeiling, (floor(xz) - rainOrigin + .5) / ${PRECIPITATION_GRID}.0).r;
  }

  ${weatherWrapGlsl}
  ${flurryMotionGlsl}
  ${flurrySpriteGlsl}

  void main() {
    vec3 span = vec3(${FIREFLY_RANGE * 2}.0, 23.0, ${FIREFLY_RANGE * 2}.0);
    vec4 fall = s3FlurryMotion(offset, drift, clock, kind);
    vec3 relative = s3WrapWeather(offset, span, fall.xyz, cameraPosition);
    vec3 world = cameraPosition + relative;
    float ceiling = ceilingAt(world.xz);
    float life = 1.0;
    if (kind == 0.0 && world.y < ceiling) {
      vec4 hit = s3HailBounce(world, ceiling, wind, fall.w, offset.z);
      world = hit.xyz;
      life = hit.w;
      relative = world - cameraPosition;
    }
    vec4 p = viewMatrix * vec4(world, 1.0);
    shape = position.xy;
    if (world.y < ceiling - .01 || p.z > -.3 || life <= 0.0) {
      opacity = 0.0;
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    p.xy += s3FlurryCorner(shape, offset, kind, clock, wind, viewMatrix, fall.w, life >= 1.0 && world.y > ceiling + .05);
    vec4 shade = s3FlurryTint(offset, kind, clock, world.y, brightness);
    tint = shade.rgb;
    opacity = s3WeatherFade(relative, span.xy * .5) * smoothstep(.3, 1.6, -p.z) * amount * life * shade.a;
    gl_Position = projectionMatrix * p;
  }
`

export const wonderFragment = `
  uniform float kind;
  varying vec2 shape;
  varying float opacity;
  varying vec3 tint;
  ${flurryShapeGlsl}
  void main() {
    vec4 shade = s3FlurryShape(shape, kind, tint);
    gl_FragColor = vec4(shade.rgb, shade.a * opacity);
    #include <colorspace_fragment>
  }
`
