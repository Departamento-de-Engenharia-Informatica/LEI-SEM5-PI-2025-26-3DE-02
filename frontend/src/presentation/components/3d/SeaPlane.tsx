/**
 * Componente SeaPlane - Plano do mar para a visualizaÃ§Ã£o 3D do porto
 * Sprint B - User Story 3.3.1
 */

import * as THREE from 'three'

export interface SeaColors {
  deepColor: string
  shallowColor: string
  foamColor: string
}

export interface SeaPlaneInstance {
  mesh: THREE.Mesh
  update: (elapsed: number) => void
  setColors: (colors: SeaColors) => void
}

interface SeaPlaneProps {
  width: number
  depth: number
}

const vertexShader = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  varying float vElevation;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float waveX = sin((pos.x * 0.12) + (uTime * 0.7));
    float waveY = cos((pos.y * 0.15) - (uTime * 0.5));
    float waveZ = sin((pos.x + pos.y) * 0.08 + uTime * 0.6);
    float detail1 = sin((pos.x * 0.3 + pos.y * 0.2) + uTime * 0.9) * 0.15;
    float detail2 = cos((pos.x - pos.y) * 0.25 + uTime * 1.1) * 0.1;
    float elevation = (waveX * 0.4 + waveY * 0.35 + waveZ * 0.25) + detail1 + detail2;
    pos.z += elevation;
    vElevation = elevation;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`

const fragmentShader = /* glsl */ `
  varying vec2 vUv;
  varying float vElevation;
  uniform vec3 uDeepColor;
  uniform vec3 uShallowColor;
  uniform vec3 uFoamColor;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    f = f * f * (3.0 - 2.0 * f);
    float ab = mix(a, b, f.x);
    float cd = mix(c, d, f.x);
    return mix(ab, cd, f.y);
  }

  void main() {
    // Depth-based gradient (more blue in deeper areas)
    float depthGradient = smoothstep(0.15, 0.9, vUv.y);
    vec3 waterColor = mix(uShallowColor, uDeepColor, depthGradient);
    
    // Foam at wave peaks
    float foamAmount = smoothstep(0.1, 0.65, vElevation + 0.25);
    waterColor = mix(waterColor, uFoamColor, foamAmount * 0.6);
    
    // Sparkle/reflection highlights
    float sparkle = pow(hash(vUv * 25.0), 8.0) * 0.3;
    float detail = noise(vUv * 15.0) * 0.15;
    
    vec3 finalColor = waterColor + vec3(sparkle + detail);
    gl_FragColor = vec4(finalColor, 0.93);
  }
`

/**
 * Função que cria o plano do mar em three.js com shader customizado.
 * Features: multi-layered wave simulation, depth-based coloring, sparkle effects
 */
const createSeaPlane = ({ width, depth }: SeaPlaneProps): SeaPlaneInstance => {
  const geometry = new THREE.PlaneGeometry(width, depth, 256, 256)
  const uniforms = {
    uTime: { value: 0 },
    uDeepColor: { value: new THREE.Color('#0f172a') },
    uShallowColor: { value: new THREE.Color('#38bdf8') },
    uFoamColor: { value: new THREE.Color('#e0f2fe') },
  }

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    transparent: true,
    side: THREE.DoubleSide,
  })

  const mesh = new THREE.Mesh(geometry, material)
  mesh.rotation.x = -Math.PI / 2
  mesh.receiveShadow = true

  const update = (elapsed: number) => {
    uniforms.uTime.value = elapsed
  }

  const setColors = ({ deepColor, shallowColor, foamColor }: SeaColors) => {
    uniforms.uDeepColor.value.set(deepColor)
    uniforms.uShallowColor.value.set(shallowColor)
    uniforms.uFoamColor.value.set(foamColor)
  }

  return { mesh, update, setColors }
}

export default createSeaPlane
