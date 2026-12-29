// Tela inicial: quarto branco com a arara.
import * as THREE from 'three';
import { criarPeca, luzes, ajustarRenderer, placa, arara } from './roupas.js';
import { TESTE_BAW } from './produtos.js';
import { ARARA_BAW } from './teste-baw.js';

// x = lugar no varão; meia/base = área de toque; zoom = altura visível ao abrir a peça; cy = centro dela
const ARARA = [
  { cat: 'calcas', tipo: 'calca', cor: '#2f3034', x: -1.34, meia: .27, base: -.97, zoom: 1.45, cy: -.44 },
  { cat: 'camisetas', tipo: 'camiseta', cor: '#efece4', estampa: '#1c62e0', contorno: '#15171c', x: -.72, meia: .33, base: -.76, zoom: 1.2, cy: -.36 },
  { cat: 'moletons', tipo: 'moletom', cor: '#1450bd', estampa: '#ffffff', contorno: '#15171c', x: .01, meia: .36, base: -.76, zoom: 1.25, cy: -.37 },
  { cat: 'camisetas', tipo: 'camiseta', cor: '#2c2d32', estampa: '#1c62e0', contorno: '#ffffff', x: .74, meia: .33, base: -.76, zoom: 1.2, cy: -.36, repetida: true },
  { cat: 'bones', tipo: 'bone', cor: '#26272b', estampa: '#ffffff', contorno: '#1553c4', x: 1.27, meia: .14, base: -.36, zoom: .62, cy: -.17 }
];
if (TESTE_BAW) ARARA.forEach((p, i) => Object.assign(p, ARARA_BAW[i]));
const NOMES = { calcas: 'Calças', camisetas: 'Camisetas', moletons: 'Moletons', bones: 'Bonés' };
const LETREIRO = 1.15, CHAO = -1.26, LATERAL = 1.71, VOLTA = 2 * Math.PI, limitar = (v, a, b) => Math.max(a, Math.min(b, v));

export async function criarCena(canvas, etiquetas, { aoAbrir, aoFechar, aoPassar, dica }) {
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  let dpr = Math.min(devicePixelRatio, 2);
  ajustarRenderer(renderer);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, .1, 30), meiaTan = Math.tan(13 * Math.PI / 180);
  const letreiro = quarto(scene); luzes(scene, renderer, { mapa: innerWidth < 700 ? 1536 : 2048, altura: 1.4 });

  const pecas = await Promise.all(ARARA.map(async (c, i) => {
    const p = await criarPeca(c); p.pendulo.position.x = c.x; scene.add(p.pendulo);
    return { ...c, ...p, i, tam: 1, cresce: { bone: 1.35, calca: 1.07 }[c.tipo] || 1.14, fator: { calca: .55, moletom: .75 }[c.tipo] || 1, giro: 0, vG: 0, alvo: 0, bX: 0, vX: 0, bZ: 0, vZ: 0, lag: new THREE.Vector3(), vL: new THREE.Vector3() };
  }));

  // ---------- câmera ----------
  // "passeio": em tela estreita só cabe uma peça por vez e o dedo desliza a arara
  let W = 1, H = 1, escala = 1, passeio = false, foco = null, centro = 2, panX = ARARA[centro].x;
  const cam = { x: 0, y: -.42, v: 2.2, sobe: 0 }, meta = { ...cam };
  function enquadrar(ja) {
    const asp = W / H; passeio = asp < 1.25;
    meta.sobe = foco && W >= 760 ? 1 : 0; // peça aberta de perto: o letreiro sai por cima em vez de aparecer cortado
    if (foco) {
      const lateral = W >= 760, larg = lateral ? W - 400 : W, alt = lateral ? H : H * .54;
      meta.v = Math.max(foco.zoom * H / alt, (foco.meia * 2 + .16) / larg * H); const m = meta.v / H;
      meta.x = foco.x + (lateral ? 200 * m : 0); meta.y = foco.cy + (lateral ? .02 : .05 - (H - alt) / 2 * m);
    } else if (passeio) { meta.v = Math.max(2.14, .94 / asp); meta.x = panX; meta.y = -.55; }
    else { meta.v = Math.max(2.3, 3.66 / asp); meta.x = 0; meta.y = -.5; }
    escala = (passeio ? Math.min(1, .62 * meta.v * asp / LETREIRO) : 1);
    if (calmo) animarLetras(true); if (ja) Object.assign(cam, meta);
  }
  function redesenhar() { renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); }
  function tamanho() {
    W = canvas.clientWidth; H = canvas.clientHeight; if (!W || !H) return;
    redesenhar(); camera.aspect = W / H; camera.updateProjectionMatrix(); enquadrar(true); desenhar(); pedir();
  }
  // peça sob o mouse: cresce e ganha a ficha com preço e tamanhos
  let vista = null;
  function passar(p) { if (foco) p = null; if (p === vista) return; vista = p; aoPassar(p); pedir(); }
  function abrir(p) {
    passar(null); foco = p; p.alvo = Math.round(p.alvo / VOLTA) * VOLTA; panX = p.x; centro = p.i; if (!calmo) p.vG += 2.2;
    enquadrar(calmo); etiquetas.hidden = true; aoAbrir(p.cat, p.nome); pedir();
  }
  function fechar() { if (!foco) return; foco = null; enquadrar(calmo); etiquetas.hidden = false; aoFechar(); pedir(); }

  // ---------- nomes clicáveis sob as peças ----------
  for (const p of pecas) if (!p.repetida) {
    const b = p.botao = document.createElement('button'); b.type = 'button'; b.textContent = NOMES[p.cat]; b.onclick = () => abrir(p);
    b.onpointerenter = e => { if (e.pointerType === 'mouse') passar(p); }; b.onpointerleave = b.onblur = () => passar(null);
    b.onfocus = () => { if (!b.matches(':focus-visible')) return; if (passeio) { panX = p.x; centro = p.i; enquadrar(); pedir(); } passar(p); };
    etiquetas.append(b);
  }

  // ---------- toque e mouse ----------
  let toque = null, sobre = null;
  const achar = e => {
    const r = canvas.getBoundingClientRect(), m = cam.v / H, x = cam.x + (e.clientX - r.left - W / 2) * m, y = cam.y - (e.clientY - r.top - H / 2) * m;
    let melhor = null, d = 1; for (const p of pecas) { const k = Math.abs(x - p.x) / p.meia; if (k < d && y < .1 && y > p.base - .02) { d = k; melhor = p; } } return melhor;
  };
  canvas.addEventListener('pointerdown', e => { toque = { x: e.clientX, x0: e.clientX, y0: e.clientY, p: achar(e), andou: 0, v: 0 }; canvas.setPointerCapture(e.pointerId); passar(null); pedir(); });
  canvas.addEventListener('pointermove', e => {
    if (!toque) {
      if (e.pointerType !== 'mouse') return;
      const p = achar(e); canvas.style.cursor = !p ? '' : foco ? 'grab' : 'pointer';
      if (p && p !== sobre && !calmo) { p.vZ += .1 * Math.sign(e.movementX || 1); pedir(); }
      sobre = p; passar(p); return;
    }
    const d = e.clientX - toque.x; toque.x = e.clientX; toque.andou = Math.max(toque.andou, Math.hypot(e.clientX - toque.x0, e.clientY - toque.y0)); if (toque.andou < 5) return;
    if (passeio && !foco) {
      panX = limitar(panX - d * cam.v / H, pecas[0].x - .12, pecas.at(-1).x + .12); toque.v = .7 * toque.v + .3 * d; enquadrar(); cam.x = meta.x;
      if (!calmo) for (const p of pecas) p.vZ -= d * .0011;
    } else { const p = foco || toque.p; if (p) { p.alvo += d * .009; if (!calmo) p.vZ += d * .0016; canvas.style.cursor = 'grabbing'; } }
    pedir();
  });
  function soltar(valeu) {
    if (!toque) return; const q = toque; toque = null; canvas.style.cursor = '';
    if (valeu && q.andou < 6) { if (foco) { if (q.p !== foco) fechar(); } else if (q.p) abrir(q.p); return pedir(); }
    if (passeio && !foco) {
      const alvo = panX - q.v * 9 * cam.v / H; let k = pecas.reduce((a, b) => Math.abs(b.x - alvo) < Math.abs(a.x - alvo) ? b : a).i;
      if (k === centro && Math.abs(q.v) > 2.5) k = limitar(centro - Math.sign(q.v), 0, pecas.length - 1);
      centro = k; panX = pecas[k].x; enquadrar();
    }
    pedir();
  }
  canvas.addEventListener('pointerleave', () => { sobre = null; passar(null); });
  canvas.addEventListener('pointerup', () => soltar(true)); canvas.addEventListener('pointercancel', () => soltar(false));

  // ---------- movimento ----------
  let t = 0, antes = 0, pedido = 0, ativo = true, soma = 0, conta = 0;
  function mover(p, dt) {
    const girando = toque && (foco ? p === foco : !passeio && p === toque.p);
    if (!girando) p.alvo += (Math.round(p.alvo / VOLTA) * VOLTA - p.alvo) * Math.min(1, dt * .55);
    const aG = (p.alvo - p.giro) * 34 - p.vG * 8, f = p.i * 1.9, br = calmo ? 0 : 1; p.vG += aG * dt; p.giro += p.vG * dt;
    const aZ = -13 * p.bZ - 1.1 * p.vZ + br * (.08 * Math.sin(t * .9 - f) + .05 * Math.sin(t * 1.7 + f)), aX = -13 * p.bX - 1.1 * p.vX + br * (.11 * Math.sin(t * .7 + f) + .05 * Math.sin(t * 1.9 - f));
    p.vZ += aZ * dt; p.bZ += p.vZ * dt; p.vX += aX * dt; p.bX += p.vX * dt;
    // o tecido chega atrasado em relação ao cabide
    const { lag, vL } = p; vL.x += ((-aZ * .035 - lag.x) * 40 - vL.x * 3.2) * dt; vL.y += ((-aG * .012 - lag.y) * 40 - vL.y * 3.2) * dt; vL.z += ((aX * .035 - lag.z) * 40 - vL.z * 3.2) * dt; lag.addScaledVector(vL, dt);
    const falta = (p === vista ? p.cresce : 1) - p.tam; p.tam += falta * (calmo ? 1 : Math.min(1, dt * 11)); p.pendulo.scale.setScalar(p.tam); p.pendulo.position.z = (p.tam - 1) * .25;
    p.pendulo.rotation.set(p.bX, 0, p.bZ); p.peca.rotation.y = p.giro; p.sway.copy(lag).multiplyScalar(p.fator);
    return Math.abs(p.alvo - p.giro) + Math.abs(p.vG) + Math.abs(p.vZ) + Math.abs(p.bZ) + Math.abs(falta) > .002;
  }
  // letreiro: só respira, num ciclo de 5 s; a luz de trás cresce e as letras aumentam de leve
  function animarLetras(parado) {
    const { letras, brilho } = letreiro.userData, r = parado ? .5 : .5 - .5 * Math.cos(t * VOLTA / 5);
    brilho.material.opacity = .22 + .56 * r; letreiro.scale.setScalar(escala * (1 + .024 * r)); for (const l of letras) l.position.z = .045;
  }
  animarLetras(true);
  function desenhar() {
    camera.position.set(cam.x, cam.y + .06, cam.v / 2 / meiaTan); camera.lookAt(cam.x, cam.y, 0); letreiro.position.x = passeio ? cam.x : 0; letreiro.position.y = .26 + .8 * cam.sobe;
    renderer.render(scene, camera);
    const m = H / cam.v; for (const p of pecas) if (p.botao) p.botao.style.transform = `translate(${W / 2 + (p.x - cam.x) * m}px, ${H / 2 - (p.base * p.tam - .035 - cam.y) * m}px) translateX(-50%)`;
    if (vista) { // ao lado da peça; perto da borda direita, passa para o outro lado
      const l = dica.offsetWidth, meio = W / 2 + (vista.x - cam.x) * m, lado = vista.meia * vista.cresce * m + 10; let x = meio + lado; if (x + l > W - 12) x = meio - lado - l;
      dica.style.transform = `translate(${limitar(x, 12, W - l - 12)}px, ${H / 2 + (cam.y + .13) * m}px)`;
    }
  }
  function quadro(agora) {
    pedido = 0; const bruto = agora - antes, dt = limitar(bruto / 1000 || 0, 0, .05); antes = agora; let mexe = !calmo;
    for (let k = 0; k < 3; k++) { t += dt / 3; for (const p of pecas) mexe = mover(p, dt / 3) || mexe; }
    const s = 1 - Math.exp(-dt * 6); for (const k in cam) { cam[k] += (meta[k] - cam[k]) * s; if (Math.abs(meta[k] - cam[k]) > .001) mexe = true; }
    if (!calmo) animarLetras();
    desenhar();
    if (bruto < 200) { soma += bruto; if (++conta === 50) { if (soma / 50 > 26 && document.hasFocus()) aliviar(); soma = conta = 0; } }
    if (mexe || toque) pedir();
  }
  // aparelho lento: baixa a nitidez e, por último, congela as sombras
  function aliviar() { if (dpr > 1) { dpr = Math.max(1, dpr - .5); redesenhar(); } else renderer.shadowMap.autoUpdate = false; }
  function pedir() { if (!pedido && ativo) pedido = requestAnimationFrame(quadro); }

  // só gasta bateria quando a arara está à vista
  let naTela = true, naRota = true;
  function rever() { const v = naTela && naRota && !document.hidden; if (v === ativo) return; ativo = v; if (v) { antes = performance.now(); soma = conta = 0; pedir(); } else { cancelAnimationFrame(pedido); pedido = 0; } }
  new IntersectionObserver(l => { naTela = l.at(-1).isIntersecting; rever(); }).observe(canvas);
  document.addEventListener('visibilitychange', rever); new ResizeObserver(tamanho).observe(canvas);
  await renderer.compileAsync(scene, camera); tamanho(); antes = performance.now();

  return {
    fechar, naRota(v) { naRota = v; if (!v) fechar(); rever(); },
    teste: { // ferramentas de verificação, expostas só em localhost
      pecas, abrir,
      medir(n = 60) { const gl = renderer.getContext(), p = new Uint8Array(4), a = performance.now(); for (let i = 0; i < n; i++) { desenhar(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p); } return { ms: (performance.now() - a) / n, ...renderer.info.render, dpr }; },
      foto: () => new Promise(r => { animarLetras(true); desenhar(); canvas.toBlob(r, 'image/webp', .82); })
    }
  };
}

function quarto(scene) {
  const branco = new THREE.MeshStandardMaterial({ color: '#fbfbfa', roughness: .95 }), P = CHAO;
  const parede = new THREE.Mesh(new THREE.PlaneGeometry(30, 7), branco); parede.position.set(0, P + 3.5, -.45);
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(30, 8), new THREE.MeshStandardMaterial({ color: '#efefee', roughness: .8 })); piso.rotation.x = -Math.PI / 2; piso.position.set(0, P, 3.55);
  const rodape = new THREE.Mesh(new THREE.BoxGeometry(30, .085, .016), branco); rodape.position.set(0, P + .042, -.442);
  for (const m of [parede, piso, rodape]) m.receiveShadow = true; rodape.castShadow = true;
  const l = placa(LETREIRO); l.position.set(0, .26, -.45); scene.add(parede, piso, rodape, arara(LATERAL, .083, CHAO), l); return l;
}
