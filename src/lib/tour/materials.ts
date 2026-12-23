import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { noiseMap, paper } from './textures';

export function place<T extends THREE.Object3D>(
  parent: THREE.Object3D, object: T, x = 0, y = 0, z = 0,
) {
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}

export function solid<M extends THREE.Material>(
  parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: M,
  x = 0, y = 0, z = 0,
) {
  return place(parent, new THREE.Mesh(geometry, material), x, y, z);
}

export function block(
  parent: THREE.Object3D, mat: THREE.Material,
  w: number, h: number, d: number, x: number, y: number, z: number, bevel = 0, bevelSegs = 1,
) {
  const shape = bevel ? new RoundedBoxGeometry(w, h, d, bevelSegs, bevel) : new THREE.BoxGeometry(w, h, d);
  return solid(parent, shape, mat, x, y, z);
}

export function turned(
  parent: THREE.Object3D, mat: THREE.Material, r: number, h: number,
  x: number, y: number, z: number, foot = r,
) {
  return solid(parent, new THREE.CylinderGeometry(r, foot, h, r > .15 ? 32 : 16), mat, x, y, z);
}

export function enamel(color: number, shine = 25, specular = 0x39332a) {
  return new THREE.MeshPhongMaterial({ color, shininess: shine, specular });
}

export function print(
  parent: THREE.Object3D, map: THREE.Texture, w: number, h: number,
  x: number, y: number, z: number,
) {
  const mat = new THREE.MeshPhongMaterial({ map, specular: 0x201b16, shininess: 32 });
  return solid(parent, new THREE.PlaneGeometry(w, h), mat, x, y, z);
}

export function contactTexture() {
  return paper(128, 128, c => {
    const grad = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, '#211409ee');
    grad.addColorStop(.43, '#281c10a8');
    grad.addColorStop(.72, '#39251339');
    grad.addColorStop(1, '#34221800');
    c.fillStyle = grad;
    c.fillRect(0, 0, 128, 128);
  });
}

export function contact(
  parent: THREE.Object3D, map: THREE.Texture, w: number, d: number, x: number, y: number, z: number,
) {
  const mat = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
  solid(parent, new THREE.PlaneGeometry(w, d), mat, x, y, z).rotation.x = -Math.PI / 2;
}

/**
 * Merges static meshes sharing the same material into one draw call per bucket.
 * Collapses ~200 architectural meshes into ~8 GPU draw calls.
 */
export class StaticBatcher {
  private buckets = new Map<THREE.Material, THREE.BufferGeometry[]>();

  add(geo: THREE.BufferGeometry, mat: THREE.Material, matrix?: THREE.Matrix4) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.clearGroups();
    if (matrix) g.applyMatrix4(matrix);
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    const needUv = Boolean((mat as THREE.MeshPhongMaterial).map);
    if (needUv && !g.getAttribute('uv')) {
      const count = g.getAttribute('position').count;
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
    for (const key of Object.keys(g.attributes)) {
      if (key !== 'position' && key !== 'normal' && !(needUv && key === 'uv')) {
        g.deleteAttribute(key);
      }
    }
    let list = this.buckets.get(mat);
    if (!list) {
      list = [];
      this.buckets.set(mat, list);
    }
    list.push(g);
    geo.dispose();
  }

  addBox(
    mat: THREE.Material,
    w: number, h: number, d: number,
    x: number, y: number, z: number,
    bevel = 0,
    bevelSegs = 1,
    rot?: THREE.Euler,
    parentMatrix?: THREE.Matrix4,
  ) {
    const geo = bevel ? new RoundedBoxGeometry(w, h, d, bevelSegs, bevel) : new THREE.BoxGeometry(w, h, d);
    const local = new THREE.Matrix4();
    if (rot) local.makeRotationFromEuler(rot);
    local.setPosition(x, y, z);
    if (parentMatrix) local.premultiply(parentMatrix);
    this.add(geo, mat, local);
  }

  addCylinder(
    mat: THREE.Material,
    r: number, h: number,
    x: number, y: number, z: number,
    foot = r,
    rot?: THREE.Euler,
    parentMatrix?: THREE.Matrix4,
  ) {
    const geo = new THREE.CylinderGeometry(r, foot, h, r > .15 ? 32 : 16);
    const local = new THREE.Matrix4();
    if (rot) local.makeRotationFromEuler(rot);
    local.setPosition(x, y, z);
    if (parentMatrix) local.premultiply(parentMatrix);
    this.add(geo, mat, local);
  }

  addDecal(
    mat: THREE.Material,
    w: number, d: number,
    x: number, y: number, z: number,
    parentMatrix?: THREE.Matrix4,
  ) {
    const geo = new THREE.PlaneGeometry(w, d);
    const local = new THREE.Matrix4().makeRotationX(-Math.PI / 2);
    local.setPosition(x, y, z);
    if (parentMatrix) local.premultiply(parentMatrix);
    this.add(geo, mat, local);
  }

  flush(parent: THREE.Object3D): THREE.Mesh[] {
    const meshes: THREE.Mesh[] = [];
    for (const [mat, list] of this.buckets) {
      if (list.length === 0) continue;
      const merged = list.length === 1 ? list[0] : mergeGeometries(list, false);
      if (merged) {
        const mesh = new THREE.Mesh(merged, mat);
        parent.add(mesh);
        meshes.push(mesh);
        if (list.length > 1) list.forEach(g => g.dispose());
      }
    }
    this.buckets.clear();
    return meshes;
  }
}

const vertexShader = /* glsl */ `
  varying vec3 p, n;
  void main() {
    p = (modelMatrix * vec4(position, 1.)).xyz;
    n = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
  }
`;

// Single-fetch baked limestone grain (R=fine dust, G=smoothed wash, B=speckle)
// and analytic joint anti-aliasing (no fwidth/pow overhead) for mobile speed.
const stoneShader = /* glsl */ `
  uniform sampler2D grain;
  uniform float time, dusk, surface;
  uniform vec3 lime;
  varying vec3 p, n;
  void main() {
    vec3 N = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    vec2 q = vec2(p.x + p.z, p.y + p.z * abs(N.y));
    vec3 gTex = texture2D(grain, q * vec2(.032, .052)).rgb - .5;
    float fleck = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711,.005837)))) - .5;
    vec3 pigment = lime * (1. + gTex.g * .085 + gTex.b * .075 + gTex.r * .11);
    float bay = abs(mod(p.z, 5.6)-2.8);
    float x = abs(p.x);
    float height = max(p.y,0.);
    float distanceToEye = length(cameraPosition-p);
    vec3 key = normalize(vec3(-.82, .93, -.44));
    float sky = .26 + .14*N.y - .095*N.x - .038*N.z;
    float rim = smoothstep(.0, .95, dot(N,key));
    float track = p.z - .58*p.y + .42*p.x + .34*sin(.16*time);
    float aperture = abs(mod(track+1.3,5.6)-2.8);
    float sun = 1. - smoothstep(1.24,1.40,aperture);
    sun *= .22 + .78*smoothstep(.012,.078, abs(mod(track+.13,1.4)-.7));
    float high = smoothstep(1., 8.5, height);
    float edge = .15*exp(-height*1.35) + .33*exp(-height*11.);
    float pool = 1.-smoothstep(11.,13.,p.z);
    float recess = smoothstep(4.55,7.6,x) * pool;
    float window = exp(-.44*abs(x-5.85)) * (.44+.56*high);
    float halo = exp(-.19*bay*bay-.18*pow(abs(height-2.25),2.));
    float shade = 1. - edge - .22*recess*(1.-halo);
    float bounce = window*.42 + recess*halo*.68 + .21*high;
    float carving = length(vec2(p.x,p.y-4.55));
    if(p.z < -11.17) {
      bounce += .47*exp(-abs(carving-4.46)*1.4);
      sun *= .7;
    }
    if(p.z>12.) {
      float seam = abs(mod(p.z-.5,4.)-2.);
      bounce += .27*exp(-seam*1.65);
      shade *= .76;
    }
    if(surface == 1.) {
      vec2 uv = p.xz / vec2(1.65, 1.4);
      float fw = max(.005, distanceToEye * .0024);
      vec2 joint = 1. - smoothstep(0., fw, abs(fract(uv + .5) - .5));
      pigment *= 1. - .22 * max(joint.x, joint.y);
      shade *= 1. - .27 * exp(-max(7.95 - x, 0.) * 3.);
    }
    if(surface == 2.) {
      pigment *= .84 + .16 * sin(118. * q.x);
    }
    vec3 c = pigment * ((sky + bounce) * mix(vec3(1.,.98,.955), vec3(.32,.35,.47),dusk)
      + (.24+rim*.94)*sun * mix(vec3(1.,.89,.69),vec3(1.,.44,.14),dusk)) * shade;
    if (p.z < 12.2 && height < 2.8) {
      float rp = .5 + .5 * sin(13.*q.x + time + 3.*sin(q.y*12. + q.x*4. - time*.7));
      rp *= rp; rp *= rp;
      c += vec3(.095,.09,.066) * rp * exp(-height * 1.62) * pool;
    }
    float fog = 1.-exp(-.001*distanceToEye*distanceToEye);
    c = mix(c, mix(vec3(.91,.84,.71),vec3(.38,.26,.2),dusk), fog*.65);
    gl_FragColor = vec4(c + (.014*fleck)*sqrt(max(c,vec3(.02))),1.);
    #include <colorspace_fragment>
  }
`;

const waterShader = /* glsl */ `
  uniform sampler2D reflection, grain;
  uniform float time, dusk;
  uniform vec2 resolution;
  uniform vec4 ripples[4];
  varying vec3 p, n;
  void main() {
    vec2 uv = gl_FragCoord.xy / resolution;
    uv.y = 1.-uv.y;
    vec2 a = p.xz*vec2(.008,.055);
    vec2 w = texture2D(grain, a+time*vec2(.0023,-.0042)).rg
      + .5*texture2D(grain,a*2.1-time*.0028).gb-.75;
    float fresnel = pow(1.-abs(normalize(cameraPosition-p).y),3.);
    float creek = 1.-smoothstep(11.35,11.72,p.z);
    vec2 shift = w * vec2(.003,.024) * (.23+.77*creek);
    float crest = 0.;
    for (int i = 0; i < 4; i++) {
      float age = time - ripples[i].z;
      if (age > 0. && age < 3.6) {
        vec2 delta = p.xz - ripples[i].xy;
        float d = length(delta);
        float front = d - age * 2.55;
        float env = exp(-front * front * 1.35) * exp(-d * .20) * exp(-age * .88) * ripples[i].w;
        float wave = sin(front * 9.8) * env;
        vec2 dir = delta / max(d, .001);
        shift += dir * wave * .022;
        crest += max(0., wave) * 1.55;
      }
    }
    vec3 mirror = texture2D(reflection,clamp(uv+shift,.002,.998)).rgb;
    vec3 bed = mix(vec3(.075,.119,.113),vec3(.027,.044,.061),dusk);
    vec3 color = mix(bed,mirror,.44+.43*fresnel);
    color += vec3(.074,.065,.047) * smoothstep(.34,.69,w.g);
    color += mix(vec3(.28,.24,.18),vec3(.30,.20,.12),dusk) * crest;
    color *= 1.-.42*exp(-abs(abs(p.x)-3.68)*2.4);
    gl_FragColor = vec4(color,1.);
    #include <colorspace_fragment>
  }
`;

export function daylight() {
  const ripples = Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, -99, 0));
  let rippleSlot = 0;
  let lastRippleTime = -99;
  const common = { grain: { value: noiseMap() }, time: { value: 0 }, dusk: { value: 0 } };
  function stone(color: number, kind = 0, doubleSided = false) {
    return new THREE.ShaderMaterial({
      uniforms: { ...common, lime: { value: new THREE.Color(color) }, surface: { value: kind } },
      vertexShader,
      fragmentShader: stoneShader,
      side: doubleSided ? THREE.DoubleSide : THREE.FrontSide,
    });
  }

  // Ultra-lean planar reflection target: bilinear RGB texture without stencil/mips
  const isCoarse = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
  const target = new THREE.WebGLRenderTarget(1, 1, {
    stencilBuffer: false,
    generateMipmaps: false,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
  });
  let lastTargetW = 1;
  let lastTargetH = 1;
  const resolution = new THREE.Vector2();
  const mirror = new THREE.PerspectiveCamera();
  const waterBounds = new THREE.Box3(
    new THREE.Vector3(-4, -0.05, -12.5),
    new THREE.Vector3(4, 0.05, 12.2),
  );
  const water = new THREE.Mesh(new THREE.PlaneGeometry(8, 36), new THREE.ShaderMaterial({
    uniforms: {
      ...common,
      reflection: { value: target.texture },
      resolution: { value: resolution },
      ripples: { value: ripples },
    },
    vertexShader,
    fragmentShader: waterShader,
  }));
  water.rotation.x = -Math.PI / 2;
  water.position.z = -6;

  function triggerRipple(x: number, z: number, strength = 1) {
    const t = common.time.value;
    ripples[rippleSlot].set(x, z, t, strength);
    rippleSlot = (rippleSlot + 1) % ripples.length;
    lastRippleTime = t;
  }

  function hasActiveRipple() {
    const t = common.time.value;
    return t >= lastRippleTime && t - lastRippleTime < 3.6;
  }

  function reflect(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    beforeReflect?: () => void,
    afterReflect?: () => void,
  ) {
    renderer.getDrawingBufferSize(resolution);
    const maxDim = isCoarse ? 256 : 440;
    const maxRatio = isCoarse ? 0.30 : 0.42;
    const ratio = Math.min(maxRatio, maxDim / Math.max(resolution.x, resolution.y, 1));
    const tw = Math.max(1, Math.ceil(resolution.x * ratio));
    const th = Math.max(1, Math.ceil(resolution.y * ratio));
    if (tw !== lastTargetW || th !== lastTargetH) {
      target.setSize(tw, th);
      lastTargetW = tw;
      lastTargetH = th;
    }
    mirror.copy(camera, false);
    mirror.position.y *= -1;
    mirror.rotation.x *= -1;
    mirror.projectionMatrix.elements[9] *= -1;
    water.visible = false;
    beforeReflect?.();
    renderer.setRenderTarget(target);
    renderer.render(scene, mirror);
    renderer.setRenderTarget(null);
    afterReflect?.();
    water.visible = true;
    return { w: tw, h: th };
  }

  return {
    stone,
    water,
    waterBounds,
    reflect,
    triggerRipple,
    hasActiveRipple,
    getTargetSize: () => ({ w: lastTargetW, h: lastTargetH }),
    ...common,
  };
}
