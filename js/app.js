// Navegação, abas, filtro de tamanho e botões de pedido.
import { LOJA, CATEGORIAS, PRODUTOS as DA_LOJA, TESTE_BAW, PRECOS_FICTICIOS } from './produtos.js';
import { PRODUTOS_BAW } from './teste-baw.js';

const PRODUTOS = TESTE_BAW ? [...PRODUTOS_BAW, ...DA_LOJA] : DA_LOJA;
if (TESTE_BAW) for (const e of document.querySelectorAll('#palco picture > *')) for (const k of ['src', 'srcset']) if (e.hasAttribute(k)) e.setAttribute(k, e.getAttribute(k).replace('fotos/arara', 'fotos/baw-arara'));

const $ = (s, r = document) => r.querySelector(s), app = $('#conteudo'), inicio = $('#inicio'), painel = $('#painel'), dica = $('#dica');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const temZap = /^\d{12,13}$/.test(LOJA.whatsapp), canal = temZap ? 'WhatsApp' : 'Instagram';
const nomeCat = id => CATEGORIAS.find(c => c.id === id).nome;
const conversa = texto => temZap ? `https://wa.me/${LOJA.whatsapp}?text=${encodeURIComponent(texto)}` : `https://ig.me/m/${LOJA.instagram}`;
const pedir = p => conversa(`Oi, Bazz! Tenho interesse nesta peça: ${p.nome}, cor ${p.cor.toLowerCase()}, tamanho ${p.tamanhos.join(' ou ')}. Ainda está disponível?`);
const detalhe = p => p.cor + (p.tamanhos.length ? `, tamanho${p.tamanhos.length > 1 ? 's' : ''} ${p.tamanhos.join(', ')}` : '');
const inventado = p => PRECOS_FICTICIOS && !p.preco && p.ficticio, valor = p => p.preco || inventado(p) || 'Preço sob consulta';
const ORDEM = ['PP', 'P', 'M', 'G', 'GG'], juntar = l => [...new Set(l.flatMap(p => p.tamanhos))].sort((a, b) => ORDEM.indexOf(a) - ORDEM.indexOf(b));
const grade = t => t.length ? `<p class="rotulo">${t.length > 1 ? 'Tamanhos disponíveis' : 'Tamanho disponível'}</p><ul class="tams">${t.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
const externo = 'target="_blank" rel="noopener"';

function cartao(p) {
  const ilustra = p.foto.startsWith('3d-');
  const img = p.foto ? `<img src="assets/fotos/${esc(p.foto)}" width="600" height="720" loading="lazy" alt="${ilustra ? `Ilustração de ${esc(nomeCat(p.cat).toLowerCase())}, cor ${esc(p.cor.toLowerCase())}` : esc(p.nome)}">` : '<span class="tag">Foto em breve</span>';
  return `<li class="cartao${p.vendido ? ' vendido' : ''}"><div class="pendurado${p.foto && !ilustra ? ' foto' : ''}">${img}</div><div class="dados">
    <h3>${esc(p.nome)}</h3><p>${esc(detalhe(p))}</p><p class="preco">${esc(valor(p))}</p>
    ${p.teste ? '<p class="selo provisorio">Modelo de teste</p>' : p.vendido ? '<p class="selo">Vendido</p>' : `<a class="botao" href="${esc(pedir(p))}" ${externo} aria-label="Pedir ${esc(p.nome)}, ${esc(p.cor)}, pelo ${canal}">Pedir pelo ${canal}</a>`}</div></li>`;
}
const ilustrativas = l => l.some(p => p.foto.startsWith('3d-')) ? '<p class="nota">As imagens são ilustrativas e não mostram a estampa. Peça as fotos reais na conversa.</p>' : '';
const avisoPreco = l => l.some(inventado) ? `<p class="nota"><span class="provisorio">${l.some(p => p.teste) ? 'Preços fictícios, só para teste. Nos modelos de teste, os tamanhos também.' : 'Preços fictícios, só para teste.'}</span></p>` : '';

function catalogo(id) {
  const itens = PRODUTOS.filter(p => p.cat === id), nome = nomeCat(id), tams = juntar(itens);
  app.innerHTML = `<section class="pagina"><h1 tabindex="-1">${nome}</h1>${itens.length ? `
    <fieldset class="filtro"${tams.length < 2 ? ' hidden' : ''}><legend>Tamanho</legend>${['Todos', ...tams].map((t, i) => `<label><input type="radio" name="tam" value="${esc(t)}"${i ? '' : ' checked'}><span>${esc(t)}</span></label>`).join('')}</fieldset>
    <ul class="varal"></ul>${avisoPreco(itens)}${ilustrativas(itens)}` : `<p class="vazio">Nenhuma peça de ${nome.toLowerCase()} publicada agora. Chame a gente para saber o que está chegando.</p><a class="botao" href="${esc(conversa(`Oi, Bazz! Vocês têm ${nome.toLowerCase()} disponíveis?`))}" ${externo}>Perguntar pelo ${canal}</a>`}</section>`;
  const lista = $('.varal', app), mostrar = t => { lista.innerHTML = itens.filter(p => t === 'Todos' || p.tamanhos.includes(t)).map(cartao).join(''); };
  if (lista) { mostrar('Todos'); $('.filtro', app).onchange = e => mostrar(e.target.value); }
}

function sobre() {
  app.innerHTML = `<section class="pagina texto"><h1 tabindex="-1">Sobre a Bazz</h1>
    <p class="abre">A Bazz é uma loja de roupas de Conselheiro Lafaiete, em Minas Gerais, que envia para todo o Brasil.</p>
    <p>Por aqui você encontra camisetas, moletons, bonés e tênis originais de marcas como BAW, Adidas e Puma.</p>
    <p>A compra é feita na conversa: você escolhe a peça, chama a gente e combina pagamento e envio direto com a loja.</p>
    <a class="botao" href="#contato">Entrar em contato</a></section>`;
}
function contato() {
  app.innerHTML = `<section class="pagina texto"><h1 tabindex="-1">Entre em contato</h1>
    <p class="abre">Tire dúvidas sobre tamanho, disponibilidade e envio direto com a loja.</p>
    <dl class="canais">
      ${temZap ? `<div><dt>WhatsApp</dt><dd><a href="${esc(conversa('Oi, Bazz! Vim pelo site.'))}" ${externo}>Abrir conversa</a></dd></div>` : ''}
      <div><dt>Instagram</dt><dd><a href="https://www.instagram.com/${LOJA.instagram}/" ${externo}>@${LOJA.instagram}</a></dd></div>
      <div><dt>Cidade</dt><dd>${esc(LOJA.cidade)}</dd></div>
      <div><dt>Envio</dt><dd>Para todo o Brasil</dd></div>
    </dl><a class="botao" href="${esc(conversa('Oi, Bazz! Vim pelo site.'))}" ${externo}>Chamar no ${canal}</a></section>`;
}

// ---------- rotas ----------
let cena, primeira = true;
function rota() {
  const r = location.hash.replace(/^#\/?/, ''), cat = CATEGORIAS.find(c => c.id === r), casa = !cat && r !== 'sobre' && r !== 'contato';
  if (!primeira && casa && r && r !== 'inicio') return; // âncora comum, não é aba
  const trocar = () => {
    inicio.hidden = !casa; app.hidden = casa;
    if (cat) catalogo(cat.id); else if (r === 'sobre') sobre(); else if (r === 'contato') contato(); else app.innerHTML = '';
    document.title = casa ? 'Bazz Wear: roupas originais em Conselheiro Lafaiete' : `${cat ? cat.nome : r === 'sobre' ? 'Sobre' : 'Contato'} | Bazz Wear`;
    for (const a of document.querySelectorAll('header a')) a.getAttribute('href') === '#' + (casa ? 'inicio' : r) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
    $('nav [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
    scrollTo(0, 0); cena?.naRota(casa); if (casa) carregarCena(); if (!primeira) $('h1', casa ? inicio : app)?.focus({ preventScroll: true }); primeira = false;
  };
  if (!primeira && document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(trocar); else trocar();
}
addEventListener('hashchange', rota);

// ---------- 3D: só carrega na tela inicial e em aparelho que aguenta ----------
let carregando;
function carregarCena() {
  if (carregando) return; const fraco = navigator.connection?.saveData || navigator.deviceMemory <= 2 || !window.WebGL2RenderingContext;
  if (fraco) { inicio.classList.add('sem3d'); return; }
  carregando = (async () => {
    await new Promise(r => 'requestIdleCallback' in window ? requestIdleCallback(r, { timeout: 1200 }) : setTimeout(r, 200));
    const { criarCena } = await import('./scene.js');
    cena = await criarCena($('#cena'), $('#etiquetas'), { aoAbrir: abrirPainel, aoFechar: fecharPainel, aoPassar: mostrarDica, dica });
    inicio.classList.add('pronto'); cena.naRota(!inicio.hidden); if (location.hostname === 'localhost') window.__bazz = cena.teste;
  })().catch(e => { console.error(e); inicio.classList.add('sem3d'); });
}
let volta;
const achar = nome => nome && PRODUTOS.find(p => p.nome === nome && !p.vendido);
function mostrarDica(peca) {
  dica.hidden = !peca; if (!peca) return;
  const p = achar(peca.nome), itens = PRODUTOS.filter(x => x.cat === peca.cat && !x.vendido);
  dica.innerHTML = p ? `<strong>${esc(p.nome)}</strong><p class="preco">${esc(valor(p))}</p>${grade(p.tamanhos)}<p class="rotulo">Clique para ver de perto</p>`
    : `<strong>${nomeCat(peca.cat)}</strong><p>${itens.length ? itens.length + (itens.length > 1 ? ' peças' : ' peça') : 'Nenhuma peça publicada agora'}</p>${grade(juntar(itens))}`;
}
function abrirPainel(id, nomePeca) {
  const itens = PRODUTOS.filter(p => p.cat === id && !p.vendido), nome = nomeCat(id), p = achar(nomePeca); volta = document.activeElement;
  const fechar = '<button type="button" class="fechar" aria-label="Fechar">✕</button>';
  painel.innerHTML = p ? `${fechar}<h2 class="peca" tabindex="-1">${esc(p.nome)}</h2><p class="preco">${esc(valor(p))}</p><p class="cor">Cor: ${esc(p.cor.toLowerCase())}</p>${grade(p.tamanhos)}
    <div class="acoes">${p.teste ? '<span class="provisorio selo">Modelo de teste</span>' : `<a class="botao" href="${esc(pedir(p))}" ${externo}>Pedir pelo ${canal}</a>`}<a href="#${id}">Ver ${nome.toLowerCase()} (${itens.length})</a></div>${avisoPreco([p])}` : `${fechar}<h2 tabindex="-1">${nome}</h2>
    ${itens.length ? `<ul>${itens.slice(0, 3).map(p => `<li><a ${p.teste ? `href="#${id}"` : `href="${esc(pedir(p))}" ${externo}`}><strong>${esc(p.nome)}</strong><span>${esc(detalhe(p))}</span><span class="preco">${esc(valor(p))}</span></a></li>`).join('')}</ul>${avisoPreco(itens)}<a class="botao" href="#${id}">Ver ${nome.toLowerCase()} (${itens.length})</a>` : `<p>Nenhuma peça publicada agora.</p><a class="botao" href="${esc(conversa(`Oi, Bazz! Vocês têm ${nome.toLowerCase()} disponíveis?`))}" ${externo}>Perguntar pelo ${canal}</a>`}`;
  painel.hidden = false; inicio.classList.add('aberto'); $('.fechar', painel).onclick = () => cena.fechar(); $('h2', painel).focus({ preventScroll: true });
}
function fecharPainel() { painel.hidden = true; inicio.classList.remove('aberto'); if (volta?.isConnected && !inicio.hidden) volta.focus({ preventScroll: true }); }
addEventListener('keydown', e => { if (e.key === 'Escape') cena?.fechar(); });

$('#abas').innerHTML = CATEGORIAS.map(c => `<a href="#${c.id}">${c.nome}</a>`).join('');
$('#novidades').innerHTML = `<ul class="varal">${PRODUTOS.filter(p => !p.vendido).slice(0, 4).map(cartao).join('')}</ul>${avisoPreco(PRODUTOS)}${ilustrativas(PRODUTOS)}`;
rota();
