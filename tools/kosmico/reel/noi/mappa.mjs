// La mappa vera della prima luce (NASA / WMAP, la stessa dell'app) stesa sul cielo dell'altare, al suo posto: ogni macchia è nella direzione da cui arriva davvero, a quell'ora, sopra Monte d'Accoddi.
// Ha gli stessi colori del secondo capitolo, dove Rigel la racconta: azzurro dove è appena più fredda, crema e arancio dove è appena più calda. Chi guarda la deve riconoscere. Qui però è notte: vale un quindicesimo della luce di allora, e sotto si vede ancora il cielo.
import * as THREE from 'three';
export async function volta(K) {
  const s = K.app.altare.s, tex = await new THREE.TextureLoader().loadAsync('/kosmico/assets/univ/cmb.jpg'); tex.wrapS = THREE.RepeatWrapping; tex.colorSpace = THREE.NoColorSpace; tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = false;
  const g = new THREE.BufferGeometry(); g.setAttribute('aCorner', new THREE.BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2)); g.setAttribute('position', g.getAttribute('aCorner')); g.setIndex([0, 1, 2, 0, 2, 3]); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9);
  const u = { uMap: { value: tex }, uQ: { value: 0 }, uR: s.u.uR, uP: s.u.uP, uCentro: s.u.uCentro, uGal: s.u.uGal, uOriz: s.u.uOriz };
  const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'precision highp float; in vec2 aCorner; uniform mat3 uR; uniform vec2 uP, uCentro; out vec3 vDir; void main(){ vDir = uR * vec3((aCorner - uCentro) / uP, -1.0); gl_Position = vec4(aCorner, 0.0, 1.0); }',
    // ingrandita di molto, la mappa va letta con una curva liscia e non con delle rette, o si vedrebbero i suoi quadretti
    fragmentShader: `precision highp float; in vec3 vDir; layout(location = 0) out vec4 o; uniform sampler2D uMap, uOriz; uniform mat3 uGal; uniform float uQ;
float libero(vec3 d){ float el = asin(clamp(d.y, -1.0, 1.0)) * 57.29578; if (el > 1.95) return 1.0; float A = fract((103.0 - atan(-d.z, d.x) * 57.29578) / 360.0), v = clamp((1.9 - el) / 2.4, 0.0, 1.0) * 0.98958 + 0.005208; return (1.0 - smoothstep(0.1, 0.9, textureLod(uOriz, vec2(A, v * 0.5 + 0.5), 0.0).r)) * smoothstep(-0.004, 0.004, d.y); }
vec4 cub(float v){ vec4 n = vec4(1.0, 2.0, 3.0, 4.0) - v, s = n * n * n; float x = s.x, y = s.y - 4.0 * s.x, z = s.z - 4.0 * s.y + 6.0 * s.x; return vec4(x, y, z, 6.0 - x - y - z) / 6.0; }
float bic(vec2 uv){ vec2 R = vec2(1024.0, 512.0), p = uv * R - 0.5, f = fract(p); p -= f; vec4 cx = cub(f.x), cy = cub(f.y), c = p.xxyy + vec2(-0.5, 1.5).xyxy, s = vec4(cx.xz + cx.yw, cy.xz + cy.yw), q = (c + vec4(cx.yw, cy.yw) / s) / R.xxyy; float sx = s.x / (s.x + s.y), sy = s.z / (s.z + s.w); return mix(mix(textureLod(uMap, q.yw, 0.0).r, textureLod(uMap, q.xw, 0.0).r, sx), mix(textureLod(uMap, q.yz, 0.0).r, textureLod(uMap, q.xz, 0.0).r, sx), sy); }
void main(){ vec3 d = normalize(vDir), g = uGal * d; float t = bic(vec2(0.5 - atan(g.y, g.x) / 6.2831853, 0.5 + asin(clamp(g.z, -1.0, 1.0)) / 3.14159265));
  float x = min(t * 1.15, 1.0); vec3 f = mix(vec3(0.008, 0.04, 0.24), vec3(0.03, 0.2, 0.72), smoothstep(0.0, 0.26, x)); f = mix(f, vec3(0.62, 0.62, 0.42), smoothstep(0.2, 0.46, x)); f = mix(f, vec3(1.0, 0.36, 0.03), smoothstep(0.44, 0.7, x)); f = mix(f, vec3(0.75, 0.03, 0.01), smoothstep(0.72, 1.0, x));
  float a = uQ * libero(d) * smoothstep(-0.01, 0.16, d.y); o = vec4(f * 0.065 * a, 0.55 * a); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 5; o.visible = false; s.A.add(o); return { o, quanto(q) { o.visible = q > 0.0005; u.uQ.value = q; } };
}
