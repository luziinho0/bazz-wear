// Peças em 3D: malhas, tecido e cabides. Usado pela tela inicial e pelo gerador de imagens.
import * as THREE from 'three';

const TIPOS = { camiseta: 0, moletom: 1, calca: 2, bone: 3 };
const MALHA = { camiseta: 'shirt', moletom: 'hoodie', calca: 'pants' };
// x, y, largura e altura da estampa no molde (metros)
const AREA = { camiseta: [-.150, -.330, .300, .150], moletom: [-.125, -.365, .250, .125], calca: [5, 5, 1, 1], bone: [-.056, .026, .112, .056] };

const cache = new Map(), base = new URL('../assets/', import.meta.url);
let comuns;

/** Cria uma peça pendurada. `eixo` balança no varão; `peca` gira em torno do gancho. */
export async function criarPeca({ tipo, cor, estampa: est, contorno, imagem, area, cos }) {
  comuns ??= { knit: malhaTricot(), etiqueta: etiqueta(), vazio: vazio() };
  const u = { uSway: { value: new THREE.Vector3() }, uPrint: { value: imagem ? await foto(imagem) : est ? estampa(est, contorno) : comuns.vazio }, uArea: { value: new THREE.Vector4(...(area || AREA[tipo])) }, uCos: { value: new THREE.Color(cos || cor) }, uKnit: { value: comuns.knit }, uLabel: { value: comuns.etiqueta } };
  const geo = tipo === 'bone' ? geoBone() : await carregar(MALHA[tipo]);
  const pendulo = new THREE.Group(), eixo = new THREE.Group(), peca = new THREE.Group();
  pendulo.position.y = .095; eixo.position.y = -.095; pendulo.add(eixo); eixo.add(peca);
  const mat = tecido(u, tipo, cor), malha = new THREE.Mesh(geo, mat);
  malha.castShadow = malha.receiveShadow = true; malha.customDepthMaterial = profundidade(u);
  peca.add(malha);
  if (tipo === 'bone') { malha.position.set(0, -.245, .118); malha.rotation.x = .2; eixo.add(gancho(0)); peca.add(suporte()); }
  else if (tipo === 'calca') { eixo.add(gancho(.03)); peca.add(presilhas()); }
  else { eixo.add(gancho(0)); peca.add(cabide(tipo === 'moletom' ? .72 : 1)); }
  if (tipo === 'moletom') peca.add(cordoes(geo, u));
  return { pendulo, peca, sway: u.uSway.value };
}

// ---------- malha ----------
function carregar(nome) {
  if (!cache.has(nome)) cache.set(nome, (async () => {
    const r = await fetch(new URL(nome + '.bin', base)); if (!r.ok) throw new Error('malha ' + r.status);
    const b = await r.arrayBuffer(), [n, m] = new Uint32Array(b, 0, 2); let o = 8;
    const g = new THREE.BufferGeometry(), at = (nome, T, passo, itens) => { const a = new T(b, o, n * passo); o += n * passo * T.BYTES_PER_ELEMENT; g.setAttribute(nome, new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(a, passo), itens, 0, true)); };
    at('position', Int16Array, 4, 3); at('uv', Int16Array, 2, 2); at('aFeat', Int16Array, 4, 4); at('normal', Int8Array, 4, 3); at('aAo', Uint8Array, 4, 2);
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, o, m), 1));
    return g;
  })());
  return cache.get(nome);
}

// ---------- tecido ----------
const BALANCO = `
uniform vec3 uSway;
vec3 balancar(vec3 p){ float d = max(0., -p.y - .05); float k = d*d*(1. + .4*sin(p.x*7. + p.y*5.)); float g = uSway.y * d * 1.3; float c = cos(g), s = sin(g); p.xz = mat2(c,-s,s,c)*p.xz; p.x += uSway.x*k; p.z += uSway.z*k; return p; }`;
function profundidade(u) {
  const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide, depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = s => { s.uniforms.uSway = u.uSway; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + BALANCO).replace('#include <begin_vertex>', 'vec3 transformed = balancar(position);'); };
  return m;
}
const RELEVO = `
uniform sampler2D uPrint, uKnit, uLabel; uniform vec4 uArea; uniform vec3 uCos; varying vec4 vF; varying vec2 vAo; varying vec2 vM;
float dentro(vec2 q){ return step(0., q.x) * step(q.x, 1.) * step(0., q.y) * step(q.y, 1.); }
float linha(float d){ return smoothstep(.0011, .0002, abs(d)); }
float vinco(float d){ return smoothstep(.0018, .0, abs(d)); }
float caixa(vec2 p, vec2 c, vec2 b){ vec2 d = abs(p - c) - b; return max(d.x, d.y); }
float bolso(float d, float alto){ return alto * smoothstep(.0008, -.0008, d); }
// f guarda distâncias até as costuras, em metros; cada tipo de peça usa de um jeito
float relevo(vec4 f, vec2 p, float px){
  float some = 1. - smoothstep(.0009, .0026, px);
  float h = 0.;
#if TIPO != 3
  h += .0016 * smoothstep(.02, .07, min(f.x, f.y)) * (texture2D(uKnit, p * vec2(3.1, 1.7) + p.yx * .6).g + .5 * texture2D(uKnit, p * vec2(5.3, 7.9)).g);
#endif
  float tr = texture2D(uKnit, p * 90.).r * some;
  float pt = mix(.6, .55 + .45 * sin(f.w * 6.2832 / .0034), some);
#if TIPO == 0
  h += tr * .00020;
  h += smoothstep(.0205, .0192, f.x) * (.0011 + .00055 * some * sin(f.w * 6.2832 / .0030));
  h -= .0007 * linha(f.x - .0207) + .0004 * linha(f.x - .0245) * pt;
  h -= .0005 * (linha(f.y - .0215) + linha(f.y - .0155)) * pt;
  h += .00055 * smoothstep(.0226, .0210, f.y);
  h -= .0013 * vinco(f.z) * step(.022, f.y);
  h += .0005 * smoothstep(-.0005, .0025, f.z) * smoothstep(.012, .003, f.z);
#elif TIPO == 1
  h += tr * .00012;
  if (p.x > 2.5) { h -= .0005 * linha(f.y - .022) * pt + .0012 * vinco(f.z); }
  else {
    float rib = smoothstep(.0615, .0600, f.y);
    h += rib * (.0008 * some * sin(f.w * 6.2832 / .0052) - .0004); h -= .0012 * vinco(f.y - .0612) + .0014 * vinco(f.x);
    h -= .0014 * vinco(f.z) * step(.062, f.y) + .0004 * linha(f.z + .006) * pt * step(.062, f.y);
    if (p.x < .75) { vec2 q = vec2(abs(p.x), p.y); float d = max(max(q.y + .43, q.x - .165), dot(q - vec2(.105, -.43), normalize(vec2(.13, .06)))); h += bolso(d, .0022) * (1. - rib); h -= .0005 * (linha(d + .006) + linha(d + .012)) * (1. - rib); }
  }
#else
#if TIPO == 2
  bool tras = p.x > .75; vec2 q = vec2(tras ? p.x - 1.5 : p.x, p.y); float ax = abs(q.x);
  h += texture2D(uKnit, p * vec2(140., 60.) + p.yx * 40.).r * some * .00010;
  h += .0012 * smoothstep(.0410, .0398, f.x); h -= .0005 * (linha(f.x - .036) + linha(f.x - .005));
  h += bolso(min(caixa(vec2(ax, q.y), vec2(.075, -.024), vec2(.006, .027)), caixa(vec2(ax, q.y), vec2(.172, -.024), vec2(.006, .027))), .0016);
  h -= .0013 * vinco(q.x) * step(q.y, -.041) * step(-.34, q.y);
  if (!tras) { float bra = q.y < -.15 ? length(vec2(q.x, (q.y + .15) * 1.0)) - .034 : q.x - .034; h -= .0005 * linha(bra) * step(0., q.x) * step(q.y, -.041);
    float fa = dot(vec2(ax, q.y) - vec2(.135, -.041), normalize(vec2(.150, .085))); float zona = step(q.y, -.041) * step(-.20, q.y); h -= (.0016 * vinco(fa) + .0005 * linha(fa + .007)) * zona; h -= .0009 * smoothstep(0., .002, fa) * zona; }
  else { float d = max(caixa(vec2(ax, q.y), vec2(.112, -.175), vec2(.066, .075)), (-q.y - .25) + abs(ax - .112) * .28 + .0); h += bolso(d, .0018); h -= .0005 * (linha(d + .004) + linha(d + .010)); }
  float cg = caixa(vec2(f.z, q.y), vec2(0., -.545), vec2(.092, .095)); h += bolso(cg, .0030); h -= .0005 * linha(cg + .005);
  float ab = caixa(vec2(f.z, q.y), vec2(0., -.470), vec2(.096, .030)); h += bolso(ab, .0028); h -= .0005 * linha(ab + .005);
  h -= .0012 * vinco(f.z) * step(q.y, -.041) * step(0., cg); h -= .0005 * linha(f.z - .006) * step(0., cg) * pt;
  h -= .0005 * linha(f.y - .021) * pt; h += .0006 * smoothstep(.0222, .0208, f.y);
#else
  h += texture2D(uKnit, p * vec2(140., 60.) + p.yx * 40.).r * some * .00008;
  if (f.z > .5) { h -= .0006 * linha(f.x - .0035) * pt; h -= .0010 * linha(f.x - .0020) * step(f.x, .0045) + .0006 * linha(f.x - .009 + .004 * step(1., f.x)); h -= .0004 * linha(mod(f.x, .0075) - .0037) * step(.0045, f.x); }
  else { h -= .0014 * vinco(f.x); h -= .0004 * linha(f.x - .0042) * pt; h -= .0005 * linha(f.y - .006); }
#endif
#endif
  return h;
}`;
function tecido(u, tipo, cor) {
  const m = new THREE.MeshPhysicalMaterial({ color: cor, roughness: .92, side: THREE.DoubleSide, sheen: .35, sheenRoughness: .55 });
  m.sheenColor.set(cor).lerp(new THREE.Color('#ffffff'), .35);
  m.defines.TIPO = TIPOS[tipo];
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 aFeat; attribute vec2 aAo; varying vec4 vF; varying vec2 vAo; varying vec2 vM;` + BALANCO)
      .replace('#include <begin_vertex>', 'vec3 transformed = balancar(position); vF = aFeat; vAo = aAo; vM = uv * vec2(4., 2.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + RELEVO)
      .replace('#include <map_fragment>', `
  bool costas = vM.x > .75 && vM.x < 2.5; vec2 pp = vec2(costas ? vM.x - 1.5 : vM.x, vM.y);
#if TIPO == 2
  diffuseColor.rgb = mix(diffuseColor.rgb, uCos, smoothstep(.0410, .0400, vF.x));
#endif
  float tinta = 0.; vec2 qE = (pp - uArea.xy) / uArea.zw, qL = (pp - vec2(-.026, -.073)) / vec2(.052, .031);
  vec4 cEst = texture2D(uPrint, qE), cEti = texture2D(uLabel, qL);
  if (gl_FrontFacing) { tinta = cEst.a * dentro(qE) * (vM.x > .75 ? 0. : 1.); diffuseColor.rgb = mix(diffuseColor.rgb, cEst.rgb, tinta); }
#if TIPO < 2
  else if (costas) { float e = dentro(qL); diffuseColor.rgb = mix(diffuseColor.rgb, cEti.rgb, e); tinta = .6 * e; }
#endif
  float oclui = gl_FrontFacing ? vAo.x : vAo.y;
  diffuseColor.rgb *= mix(.93 + .12 * texture2D(uKnit, pp * 90.).r, 1., tinta);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, .62, tinta);')
      .replace('#include <normal_fragment_maps>', `{
  float px = length(fwidth(vM)), lado = gl_FrontFacing ? 1. : -.5;
  vec2 pdx = dFdx(vM), pdy = dFdy(vM); vec4 fdx = dFdx(vF), fdy = dFdy(vF);
  float h0 = relevo(vF, vM, px);
  vec2 dH = vec2(relevo(vF + fdx, vM + pdx, px) - h0, relevo(vF + fdy, vM + pdy, px) - h0) * lado * (1. - .6 * tinta);
  vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
  vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1);
  normal = normalize(abs(det) * normal - sign(det) * (dH.x * r1 + dH.y * r2));
}`)
      .replace('#include <aomap_fragment>', `
  float ao = clamp(oclui, 0., 1.); reflectedLight.indirectDiffuse *= ao; reflectedLight.indirectSpecular *= ao; reflectedLight.directDiffuse *= mix(1., ao, .35);`);
  };
  return m;
}

// ---------- boné ----------
function geoBone() {
  if (cache.has('bone')) return cache.get('bone');
  const pos = [], uv = [], ft = [], ao = [], idx = [], NT = 144, NF = 30, H = .118, base = [];
  const v = (x, y, z, mx, my, f, a) => { pos.push(x, y, z); uv.push(mx / 4, my / 2); ft.push(...f); ao.push(...a); return pos.length / 3 - 1; };
  const copa = (th, fi) => {
    const fr = .5 + .5 * Math.cos(th), r = Math.pow(Math.cos(fi), .86 - .30 * fr) * (1 + .014 * Math.abs(Math.sin(3 * th)) * Math.cos(fi)), y = H * Math.pow(Math.sin(fi), .92);
    return [.083 * r * Math.sin(th), y, .099 * r * Math.cos(th), r];
  };
  for (let i = 0; i <= NT; i++) {
    const th = -Math.PI + 2 * Math.PI * i / NT; let arco = 0, ant = null;
    for (let j = 0; j <= NF; j++) {
      const [x, y, z, r] = copa(th, Math.PI / 2 * j / NF); if (ant) arco += Math.hypot(x - ant[0], y - ant[1], z - ant[2]); ant = [x, y, z];
      const g = Math.PI / 3, seam = Math.abs(((th % g) + 1.5 * g) % g - .5 * g) * .092 * r;
      v(x, y, z, th * .092, arco, [seam, arco, 0, arco], [1, .35 + .3 * (1 - j / NF)]);
    }
  }
  for (let i = 0; i < NT; i++) for (let j = 0; j < NF; j++) {
    const th = -Math.PI + 2 * Math.PI * (i + .5) / NT, y = copa(th, Math.PI / 2 * (j + .5) / NF)[1];
    if (y > .016 && ((Math.PI - Math.abs(th)) / .44) ** 2 + ((y - .016) / .036) ** 2 < 1) continue; // abertura do ajuste
    const a = i * (NF + 1) + j, b = a + NF + 1; idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const NS = 56, NL = 14; // aba, com face de cima e de baixo
  for (const lado of [0, 1]) {
    const o = pos.length / 3;
    for (let i = 0; i <= NS; i++) {
      const s = -1 + 2 * i / NS, [x0, , z0] = copa(s * 1.24, 0), L = .074 * Math.pow(Math.max(0, 1 - Math.abs(s) ** 2.7), .55);
      for (let j = 0; j <= NL; j++) {
        const t = j / NL, x = x0 * (1 + .10 * t * (1 - s * s)), z = z0 + L * t - .002, y = .0035 - 3.0 * x * x * Math.min(1, t * 1.6) * (1 - .25 * t) - .006 * t - lado * .0032 * (1 - t ** 10);
        v(x, y, z, x, z + 1, [(1 - t) * L, .5, 1, s * .11], lado ? [.35, .35] : [.55 + .45 * Math.min(1, t * 2.5), .4]);
      }
    }
    for (let i = 0; i < NS; i++) for (let j = 0; j < NL; j++) { const a = o + i * (NL + 1) + j, b = a + NL + 1; lado ? idx.push(a, b, a + 1, b, b + 1, a + 1) : idx.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n);
  g.setAttribute('position', F(pos, 3)); g.setAttribute('uv', F(uv, 2)); g.setAttribute('aFeat', F(ft, 4)); g.setAttribute('aAo', F(ao, 2)); g.setIndex(idx); g.computeVertexNormals();
  // o topo tem vértices repetidos: normal única evita um bico
  const n = g.attributes.normal; for (let i = 0; i <= NT; i++) n.setXYZ(i * (NF + 1) + NF, 0, 1, 0);
  for (let j = 0; j <= NF; j++) { const a = j, b = NT * (NF + 1) + j, w = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, w.x, w.y, w.z); n.setXYZ(b, w.x, w.y, w.z); }
  cache.set('bone', g); return g;
}

// ---------- cabides ----------
const metal = () => new THREE.MeshStandardMaterial({ color: '#c9ccd0', metalness: 1, roughness: .25 });
const sombra = g => { g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); return g; };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const tubo = (pts, r, m, n = 80) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, r, 10), m);
function gancho(y0) {
  const g = new THREE.Group(), m = metal(), pts = [V(0, y0, 0), V(0, y0 / 2 + .025, 0), V(0, .05, 0)];
  for (let i = 0; i <= 14; i++) { const a = -.5 * Math.PI + (i / 14) * 1.5 * Math.PI; pts.push(V(0, .0765 + Math.sin(a) * .0195, Math.cos(a) * .0195)); }
  const anel = new THREE.Mesh(new THREE.CylinderGeometry(.0055, .0065, .008, 20), m); anel.position.y = y0 + .012;
  g.add(tubo(pts, .0021, m), anel); return sombra(g);
}
function cabide(grossura) { // mesma curva do simulador (tools/ShirtSim.cs)
  const cy = x => { const a = Math.abs(x); return .002 - .012 * (a / .05) * Math.min(1, a / .1) - .235 * (a < .02 ? 0 : a < .08 ? (a - .02) ** 2 / .12 : a - .05); };
  const raio = x => { const s = Math.min(1, Math.max(0, (Math.abs(x) - .07) / .12)); return .0085 + .0125 * s * s * (3 - 2 * s); };
  const N = 72, R = 20, pos = [], idx = [], T = .213;
  for (let i = 0; i <= N; i++) {
    const x = -Math.cos(Math.PI * i / N) * (T + .016), a = Math.abs(x), r = grossura * raio(x) * (a > T ? Math.sqrt(Math.max(0, 1 - ((a - T) / .016) ** 2)) : 1);
    for (let j = 0; j <= R; j++) { const b = j / R * 2 * Math.PI; pos.push(x, cy(x) + Math.cos(b) * r, .35 * x * x + Math.sin(b) * r); }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) { const a = i * (R + 1) + j, b = a + R + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return sombra(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#c39a6b', roughness: .48, side: THREE.DoubleSide })));
}
function presilhas() {
  const g = new THREE.Group(), m = metal(), preto = new THREE.MeshStandardMaterial({ color: '#2a2b2f', roughness: .5 });
  g.add(tubo([V(-.19, .03, 0), V(0, .03, 0), V(.19, .03, 0)], .0032, m, 12));
  for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.CapsuleGeometry(.0085, .036, 6, 14), preto); c.scale.set(1.5, 1, 1.15); c.position.set(s * .151, .004, 0); g.add(c); }
  return sombra(g);
}
function suporte() { return sombra(tubo([V(0, 0, 0), V(0, -.06, 0), V(0, -.15, 0), V(0, -.19, .012), V(0, -.195, .05), V(0, -.165, .10), V(0, -.142, .118)], .0021, metal())); }
function cordoes(geo, u) {
  const p = geo.attributes.position, n = geo.attributes.normal, t = geo.attributes.uv, g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: '#f1f1ef', roughness: .8 });
  m.onBeforeCompile = s => { s.uniforms.uSway = u.uSway; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + BALANCO).replace('#include <begin_vertex>', 'vec3 transformed = balancar(position);'); };
  const ponto = (x, y) => { let k = 0, best = 9; for (let i = 0; i < p.count; i++) { const d = Math.hypot(t.getX(i) * 4 - x, t.getY(i) * 2 - y); if (d < best && n.getZ(i) > 0) { best = d; k = i; } } return V(p.getX(k) + n.getX(k) * .006, p.getY(k) + n.getY(k) * .006, p.getZ(k) + n.getZ(k) * .006); };
  for (const [s, fim] of [[-1, -.215], [1, -.198]]) {
    const pts = []; for (let i = 0; i <= 6; i++) pts.push(ponto(s * (.026 + .004 * i / 6), -.094 + (fim + .094) * i / 6));
    for (let k = 0; k < 2; k++) for (let i = 1; i < 6; i++) pts[i].lerp(pts[i - 1].clone().add(pts[i + 1]).multiplyScalar(.5), .5);
    g.add(tubo(pts, .0028, m, 40)); const a = pts[6], ponta = new THREE.Mesh(new THREE.CapsuleGeometry(.0036, .014, 4, 10), m); ponta.position.copy(a); g.add(ponta);
  }
  return sombra(g);
}

// ---------- desenhos ----------
function tela(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function textura(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
async function foto(nome) { const t = await new THREE.TextureLoader().loadAsync(new URL('fotos/' + nome, base).href); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function vazio() { return textura(tela(2, 2)[0]); }
function malhaTricot() { // vermelho: pontos em "V" da malha; verde: amassado leve
  const n = 128, k = 8, [c, x] = tela(n, n), d = x.createImageData(n, n); let s = 7; const rd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const v = Array.from({ length: k * k }, rd);
  const on = Array.from({ length: 9 }, () => [Math.floor(rd() * 5) - 2, Math.floor(rd() * 5) - 2, rd() * 6.28]), ondas = (a, b) => on.reduce((q, o) => q + Math.sin(6.2832 * (o[0] * a + o[1] * b) + o[2]), 0) / 5 * .8;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const a = i / n * k, b = j / n * k, dx = Math.abs(a % 1 - .5), f = ((b + dx * .9) % 1 + 1) % 1, coluna = Math.sin(Math.PI * Math.min(1, dx * 2)) ** .6, laco = Math.sin(Math.PI * f) ** .7;
    const val = 255 * (.12 + .74 * coluna * laco + .14 * v[(Math.floor(b) % k) * k + Math.floor(a)]); d.data.set([val, 127 + 127 * ondas(i / n, j / n), val, 255], (j * n + i) * 4);
  }
  x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
// Letreiro PROVISÓRIO: trocar pelo logo original quando o arquivo chegar.
const LETRAS = [
  [[[0, 4], [62, 0], [84, 20], [78, 44], [66, 52], [88, 66], [86, 98], [58, 114], [4, 110], [8, 58]], [[32, 26], [54, 25], [52, 40], [31, 43]], [[32, 65], [58, 65], [55, 86], [30, 88]]],
  [[[118, 0], [158, 2], [184, 112], [150, 110], [144, 88], [122, 88], [114, 114], [80, 108]], [[133, 34], [140, 64], [126, 64]]],
  [[[178, 2], [262, -4], [258, 26], [220, 78], [262, 74], [256, 110], [178, 114], [180, 84], [218, 32], [174, 34]]],
  [[[270, -2], [360, -10], [354, 22], [314, 74], [372, 68], [350, 108], [270, 112], [272, 82], [312, 28], [266, 32]]]
];
// "BAZZ" do cabeçalho (Archivo 900 expandida) redesenhado com curvas. Ordem: B, A, Z, Z; o primeiro
// contorno é a letra, os outros são furos. Ponto com 2 números = reta; com 6 = curva de Bézier.
const Z = d => [[[1918, 162], [2700, 162], [2700, 234], [2300, 679], [2710, 679], [2710, 850], [1888, 850], [1888, 778], [2287, 334], [1918, 334]].map(([x, y]) => [x + d, y])];
const MARCA = [
  [[[134, 162], [720, 162], [860, 162, 933, 222, 933, 330], [933, 420, 890, 478, 808, 492], [900, 505, 950, 565, 950, 655], [950, 780, 870, 850, 730, 850], [134, 850]],
   [[381, 313], [381, 430], [618, 430], [660, 430, 680, 408, 680, 371], [680, 335, 660, 313, 618, 313]],
   [[381, 572], [381, 690], [634, 690], [677, 690, 696, 668, 696, 631], [696, 594, 677, 572, 634, 572]]],
  [[[1290, 162], [1564, 162], [1897, 850], [1631, 850], [1590, 759], [1253, 759], [1213, 850], [958, 850]],
   [[1423, 350], [1328, 588], [1515, 588]]],
  Z(0), Z(837)
];
const VAO = 26, LARG = 3413 + 3 * VAO; // um respiro entre as letras, para cada uma girar solta
const risco = (f, alvo, X, Y) => { f.forEach((q, i) => { const p = q.map((n, k) => k % 2 ? Y(n) : X(n)); q.length === 6 ? alvo.bezierCurveTo(...p) : i ? alvo.lineTo(...p) : alvo.moveTo(...p); }); alvo.closePath(); return alvo; };
export function placa(largura) { // letreiro de loja: letras caixa azuis, afastadas da parede, com luz por trás
  const e = largura / LARG, g = new THREE.Group(), letras = [];
  const m = [new THREE.MeshStandardMaterial({ color: '#1553c4', roughness: .42 }), new THREE.MeshStandardMaterial({ color: '#0d3c99', roughness: .5 })];
  const [c, x] = tela(1024, 384), k = 760 / LARG; x.shadowColor = '#2f74f0'; x.shadowBlur = 46; x.shadowOffsetX = 3000; x.fillStyle = '#000';
  MARCA.forEach((l, i) => {
    const xs = l[0].flatMap(q => q.filter((_, n) => n % 2 === 0)), cx = (Math.min(...xs) + Math.max(...xs)) / 2, meio = cx + i * VAO - 134 - LARG / 2;
    const [s, ...furos] = l.map((f, n) => risco(f, n ? new THREE.Path() : new THREE.Shape(), a => (a - cx) * e, b => (850 - b) * e)); s.holes = furos;
    const geo = new THREE.ExtrudeGeometry(s, { depth: .044, bevelEnabled: true, bevelSize: .002, bevelOffset: -.002, bevelThickness: .003, bevelSegments: 3, curveSegments: 28 }); geo.translate(0, 0, -.022);
    const o = new THREE.Mesh(geo, m); o.position.x = meio * e; g.add(o); letras.push(o);
    risco(l[0], x, a => 512 + (a - cx + meio) * k - 3000, b => 192 + (b - 506) * k);
  });
  sombra(g); x.fill(); x.fill();
  const brilho = new THREE.Mesh(new THREE.PlaneGeometry(1024 / k * e, 384 / k * e), new THREE.MeshBasicMaterial({ map: textura(c), transparent: true, depthWrite: false, opacity: .5 }));
  brilho.position.set(0, 344 * e, .003); g.add(brilho); g.userData = { letras, brilho }; return g;
}
// Arara de chão: duas laterais em U de aço preto, varão entre elas e prateleira de madeira embaixo.
export function arara(meia, varao, chao) {
  const g = new THREE.Group(), R = .0125, D = .17, C = .05, y = chao + .1, aco = new THREE.MeshStandardMaterial({ color: '#2b2e34', metalness: .35, roughness: .36 });
  const barra = (a, b, r = R) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 20), aco); o.position.copy(a).lerp(b, .5); o.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); g.add(o); };
  barra(V(-meia, varao, 0), V(meia, varao, 0), .0105);
  for (const s of [-meia, meia]) {
    const u = new THREE.CurvePath(); u.add(new THREE.LineCurve3(V(s, chao, D), V(s, varao - C, D))); u.add(new THREE.QuadraticBezierCurve3(V(s, varao - C, D), V(s, varao, D), V(s, varao, D - C)));
    u.add(new THREE.LineCurve3(V(s, varao, D - C), V(s, varao, C - D))); u.add(new THREE.QuadraticBezierCurve3(V(s, varao, C - D), V(s, varao, -D), V(s, varao - C, -D))); u.add(new THREE.LineCurve3(V(s, varao - C, -D), V(s, chao, -D)));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(u, 260, R, 16), aco)); barra(V(s, y, D), V(s, y, -D));
    for (const z of [D, -D]) { const pe = new THREE.Mesh(new THREE.CylinderGeometry(.02, .023, .016, 24), aco); pe.position.set(s, chao + .008, z); g.add(pe); }
    const luva = new THREE.Mesh(new THREE.CylinderGeometry(.0165, .0165, .035, 24), aco); luva.rotation.z = Math.PI / 2; luva.position.set(s - Math.sign(s) * .024, varao, 0); g.add(luva); // encaixe do varão
  }
  for (const z of [D, -D]) barra(V(-meia, y, z), V(meia, y, z), .0095);
  const [c, x] = tela(1024, 128); x.fillStyle = '#a98a66'; x.fillRect(0, 0, 1024, 128); // veios da madeira
  for (let i = 0; i < 90; i++) { const a = (i * 47.3) % 128, f = i * 1.7; x.strokeStyle = i % 3 ? '#6f5233' : '#c9ad88'; x.globalAlpha = .22 + .3 * ((i * 7) % 10) / 10; x.lineWidth = .6 + (i % 5) * .5; x.beginPath(); for (let q = 0; q <= 1024; q += 32) x.lineTo(q, a + 3.5 * Math.sin(q / 190 + f) + 1.5 * Math.sin(q / 71 + f * 2)); x.stroke(); }
  const tabua = new THREE.Mesh(new THREE.BoxGeometry(2 * meia - .03, .02, 2 * D - .024), new THREE.MeshStandardMaterial({ map: textura(c), roughness: .6 })); tabua.position.y = y + .004; g.add(tabua);
  sombra(g);
  const [c2, x2] = tela(512, 128); x2.shadowColor = '#15171c'; x2.shadowBlur = 26; x2.shadowOffsetX = 1000; x2.fillRect(34 - 1000, 40, 444, 48); // sombra de contato no chão
  const chaoS = new THREE.Mesh(new THREE.PlaneGeometry(2 * meia * 512 / 444, .9), new THREE.MeshBasicMaterial({ map: textura(c2), transparent: true, depthWrite: false, opacity: .3 }));
  chaoS.rotation.x = -Math.PI / 2; chaoS.position.set(.04, chao + .002, -.03); g.add(chaoS); return g;
}
function letreiro(x, cor, contorno, larg) {
  x.lineJoin = 'round';
  const p = new Path2D(); for (const l of LETRAS) for (const f of l) { f.forEach((q, i) => i ? p.lineTo(...q) : p.moveTo(...q)); p.closePath(); }
  if (contorno) { x.strokeStyle = contorno; x.lineWidth = larg; x.save(); x.translate(5, 6); x.stroke(p); x.restore(); x.stroke(p); }
  x.fillStyle = cor; x.fill(p, 'evenodd');
}
function estampa(cor, contorno) { const [c, x] = tela(1024, 512); x.setTransform(2.38, -.12, -.22, 2.38, 78, 128); letreiro(x, cor, contorno, 13); return textura(c); }
function etiqueta() { const [c, x] = tela(256, 152); x.fillStyle = '#f4f2ec'; x.fillRect(0, 0, 256, 152); x.setTransform(.5, 0, 0, .5, 34, 46); letreiro(x, '#1553c4'); return textura(c); }

/** Luz de estúdio compartilhada entre a tela inicial e as imagens do catálogo. */
export function luzes(scene, renderer, { mapa = 2048, largura = 2.3, altura = 1.25 } = {}) {
  const e = new THREE.Scene(), caixa = new THREE.BoxGeometry();
  const painel = (cor, f, p, s) => { const m = new THREE.Mesh(caixa, new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).multiplyScalar(f), side: THREE.DoubleSide })); m.position.set(...p); m.scale.set(...s); e.add(m); };
  painel('#ffffff', .55, [0, 0, 0], [12, 8, 12]); painel('#fffdfa', 7, [-5, 1.5, 2.5], [.1, 4, 3.5]); painel('#f6f9ff', 2, [5.2, 1, 1], [.1, 4, 3]); painel('#ffffff', 2.4, [0, 3.8, 0], [5, .1, 5]); painel('#a5a5a5', 1, [0, -3.8, 0], [11, .1, 11]);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(e, .03).texture; scene.environmentIntensity = .72; pm.dispose();
  const sol = new THREE.DirectionalLight('#fffcf7', 2.1); sol.position.set(-1.75, 1.7, 2.3); sol.target.position.set(0, -.4, 0);
  sol.castShadow = true; sol.shadow.mapSize.set(mapa, mapa / 2); sol.shadow.radius = 9; sol.shadow.blurSamples = 16; sol.shadow.intensity = .5; sol.shadow.bias = -.0004; sol.shadow.normalBias = .004;
  Object.assign(sol.shadow.camera, { left: -largura, right: largura, top: altura, bottom: -altura, near: .5, far: 6.5 });
  scene.add(sol, sol.target); return sol;
}
export function ajustarRenderer(r) { r.shadowMap.enabled = true; r.shadowMap.type = THREE.VSMShadowMap; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.07; }
