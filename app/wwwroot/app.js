import { PECAS, ORDEM, DESTINOS, TECNICAS, montar, pedirPecas, pedirPrompt, pedirFusao, aplicarFusao, lerPecas, textoLimpo, mudancasDesde } from './prompt.js';
import { criarCena } from './cena.js';

const $ = s => document.querySelector(s);
const el = (tag, props = {}, ...filhos) => { const e = Object.assign(document.createElement(tag), props); e.append(...filhos); return e; };
const mov = !matchMedia('(prefers-reduced-motion: reduce)').matches;
const animar = (e, quadros, opcoes) => mov ? e.animate(quadros, { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards', ...opcoes }) : null;
const surgir = (itens, dy = 18, passo = 55, delay = 0) => [...itens].forEach((e, i) => animar(e, [{ opacity: 0, transform: `translateY(${dy}px)` }, {}], { delay: delay + i * passo }));
const letras = (e, texto, passo = 32) => {
  e.replaceChildren(...[...texto].map(c => el('span', { textContent: c })));
  [...e.children].forEach((l, i) => animar(l, [{ opacity: 0, transform: 'translateY(.5em) rotate(9deg) scale(.7)' }, {}], { duration: 520, delay: i * passo, easing: 'cubic-bezier(.2,1.5,.4,1)' }));
};
const VISUAL = {
  kit: { totem: 'Totem', concreto: 'Concreto', maquina: 'Máquina' },
  acabamento: { gesso: 'Gesso', verniz: 'Verniz', cromo: 'Cromo', arame: 'Arame' },
  tema: { noite: 'Preto', papel: 'Branco' },
  letra: { grotesca: 'Reta', serifada: 'Serifada', mono: 'Mono' },
};
const AJUSTES = { afastar: ['Afastar', 0, 0.8], torcer: ['Torcer', 0, 60], espessura: ['Altura', 0.6, 1.5], giro: ['Giro', 0, 1], luz: ['Luz', -180, 180] };
// tolerancia: segundos que uma IA lenta ganha antes de o app seguir sem ela
const ESFORCOS = {
  low: { nome: 'Baixo', dica: 'mais rápido', tolerancia: 15 },
  medium: { nome: 'Médio', dica: 'pensa um pouco mais', tolerancia: 30 },
  high: { nome: 'Alto', dica: 'capricha mais e demora mais', tolerancia: 60 },
};
const MOTORES = { claude: 'Claude', codex: 'Codex', duelo: 'Duelo' };

const ler = (k, padrao) => { try { return JSON.parse(localStorage.getItem(k)) ?? padrao; } catch { return padrao; } };
const padrao = {
  ideia: '', ordem: ORDEM, campos: {}, tecnicas: { revisar: true }, destino: 'claude', idioma: 'pt', tamanho: 'medio', motor: 'codex', esforco: 'low', rev: 3,
  visual: { kit: 'totem', acabamento: 'gesso', tema: 'noite', letra: 'grotesca', afastar: 0, torcer: 0, espessura: 1, giro: 0.2, luz: 45 },
  versoes: {}, aba: 'rascunho',
};
const salvo = ler('estado', {});
// Até a revisão 1 o padrão era Duelo, que dependia da IA mais lenta.
if (!salvo.rev) { delete salvo.motor; }
const s = { ...structuredClone(padrao), ...salvo, visual: { ...padrao.visual, ...salvo.visual } };
let historico = ler('historico', []), cena = null, motores = {}, ocupado = null;
// Até a revisão 2 os prompts eram guardados com Markdown e etiquetas.
if ((salvo.rev ?? 0) < 3) {
  for (const o of [s, ...historico]) for (const k in o.versoes) o.versoes[k] = textoLimpo(o.versoes[k]);
  localStorage.setItem('historico', JSON.stringify(historico));
  s.rev = 3;
}

// ---------- Ponte com o programa (ausente quando a página abre num navegador comum) ----------
const ponte = window.chrome?.webview;
const esperas = new Map();
const explicar = t => /usage limit|limit reached|hit your limit/i.test(t) ? `limite de uso da conta atingido${t.match(/(?:try again|resets?) (?:at )?(\d[\d:]* ?[ap]m)/i)?.[1].replace(/^/, ', volta às ') ?? ''}. Enquanto isso, escolha outra IA em "Quem escreve".`
  : /authenticat|OAuth|not logged in|\/login/i.test(t) ? 'login vencido ou ausente. Para entrar de novo, rode no terminal "claude auth login" (Claude) ou "codex login" (Codex).' : t;
let proximo = 1;
ponte?.addEventListener('message', ({ data: m }) => {
  if (m.tipo === 'motores') { motores = m; pintarMotores(); letras($('#versao'), `v${m.versao}`); }
  if (m.tipo === 'atualizacao') oferecer(m);
  if (m.tipo === 'sem-atualizacao') semVersaoNova(m.falhou);
  if (m.tipo === 'baixando') { $('#instalar').textContent = `Baixando ${m.pct}%`; $('#instalar').style.setProperty('--baixado', m.pct + '%'); }
  if (m.tipo === 'falha-atualizacao') instalando(false, `Não deu para instalar: ${m.texto} Nada mudou no seu Monolito.`);
  if (m.tipo === 'resposta') { const p = esperas.get(m.id); esperas.delete(m.id); m.ok ? p?.resolve(m) : p?.reject(new Error(explicar(m.texto))); }
});
function gerar(motor, texto, esforco = 'low') {
  const id = proximo++;
  const p = new Promise((resolve, reject) => esperas.set(id, { resolve, reject }));
  p.cancelar = motivo => {
    const e = esperas.get(id);
    if (!e) return;
    esperas.delete(id);
    ponte.postMessage({ tipo: 'cancelar', id });
    e.reject(new Error(motivo));
  };
  esperas.get(id).cancelar = p.cancelar;
  ponte.postMessage({ tipo: 'gerar', id, motor, texto, esforco });
  return p;
}
/** Pede ao motor escolhido. Se o Claude falhar ou passar da tolerância, o Codex entra junto e vale quem terminar antes. */
async function comReserva(motor, texto, vale, esforco = 'low') {
  const a = gerar(motor, texto, esforco);
  if (motor === 'codex' || !motores.codex) return { ...await a, motor };
  let b, pronto = false, motivo = 'não respondeu a tempo.';
  const principal = a.then(r => { pronto = true; return { ...r, motor }; });
  const reserva = Promise.race([principal.catch(e => { motivo = e.message; }), new Promise(r => setTimeout(r, ESFORCOS[esforco].tolerancia * 1000))]).then(() => {
    if (pronto || !vale()) throw new Error('Reserva dispensada.');
    avisar(`Claude: ${motivo} O Codex assumiu…`);
    b = gerar('codex', texto, esforco);
    return b.then(r => ({ ...r, motor: 'codex', motivo }));
  });
  try { return await Promise.any([principal, reserva]); }
  catch (e) { throw e.errors?.[0] ?? e; }
  finally { a.cancelar('Dispensado.'); b?.cancelar('Dispensado.'); }
}

// ---------- Interface ----------
const guardar = () => localStorage.setItem('estado', JSON.stringify(s));
function avisar(t, erro = false, acao) {
  $('#aviso').className = erro ? 'erro' : '';
  if (t) animar($('#aviso'), [{ opacity: 0, transform: 'translateX(-12px)' }, {}]);
  $('#aviso').replaceChildren(t, ...(acao ? [' ', el('button', { className: 'texto', textContent: acao[0], onclick: acao[1] })] : []));
}

function palavra(k) {
  const p = $('#palavra');
  p.className = k ? `f-${k}` : '';
  p.replaceChildren();
  if (!k) return;
  p.textContent = PECAS[k].nome;
  p.style.setProperty('--corpo', '100px');
  const faixa = document.createRange(); faixa.selectNodeContents(p);
  p.style.setProperty('--corpo', Math.min(420, 100 * $('#palco').clientWidth * 0.94 / faixa.getBoundingClientRect().width) + 'px');
  letras(p, PECAS[k].nome);
}

const seta = d => `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${d}"/></svg>`;
function pintarPecas() {
  $('#pecas').replaceChildren(...s.ordem.map((k, i) => {
    const mover = (para, nome, d) => el('button', {
      className: 'mover', innerHTML: seta(d), disabled: para < 0 || para >= s.ordem.length, ariaLabel: `${nome} ${PECAS[k].nome}`, title: nome,
      onclick: () => {
        const topo = () => new Map([...$('#pecas').children].map(li => [li.dataset.k, li.getBoundingClientRect().top]));
        const antes = topo();
        s.ordem.splice(i, 1); s.ordem.splice(para, 0, k); pintarPecas(); mudou(); $(`#p-${k}`).focus({ preventScroll: true });
        const depois = topo();
        for (const li of $('#pecas').children) animar(li, [{ transform: `translateY(${antes.get(li.dataset.k) - depois.get(li.dataset.k)}px)` }, {}], { duration: 480 });
      },
    });
    const campo = el('textarea', {
      id: `p-${k}`, value: s.campos[k] ?? '', placeholder: `${PECAS[k].dica}. Ex.: ${PECAS[k].ex}`, rows: 2,
      oninput: e => { s.campos[k] = e.target.value; li.classList.toggle('cheia', !!e.target.value.trim()); mudou(); },
      onfocus: () => { cena?.focar(k); palavra(k); },
      onblur: () => { cena?.focar(null); palavra(null); },
    });
    const li = el('li', { className: s.campos[k]?.trim() ? 'cheia' : '' },
      el('div', { className: 'topo' }, el('label', { htmlFor: `p-${k}`, className: `f-${k}`, textContent: PECAS[k].nome }),
        mover(i - 1, 'Subir', 'M8 13V3M3.5 7.5 8 3l4.5 4.5'), mover(i + 1, 'Descer', 'M8 3v10M3.5 8.5 8 13l4.5-4.5')), campo);
    li.dataset.k = k;
    return li;
  }));
}

function mudou() {
  const n = ORDEM.filter(k => s.campos[k]?.trim()).length;
  const conta = n === 6 ? 'Monolito completo' : n ? `${n} de 6 peças no lugar` : 'Escolha uma peça para começar';
  if (conta !== $('#contagem').textContent) { $('#contagem').textContent = conta; animar($('#contagem'), [{ opacity: 0, transform: 'translateY(14px)' }, {}]); }
  cena?.atualizar(s);
  if (s.aba === 'rascunho') { cancelAnimationFrame(escrita); $('#resultado').value = montar(s); }
  pintarBotoes();
  guardar();
}

const textoAtual = () => s.aba === 'rascunho' ? montar(s) : s.versoes[s.aba] ?? '';
let escrita = 0;
/** Revela o texto aos poucos. Copiar e salvar usam textoAtual(), então nunca pegam texto pela metade. */
function escrever(texto) {
  const r = $('#resultado'), t0 = performance.now(), dura = Math.min(1600, 300 + texto.length);
  cancelAnimationFrame(escrita);
  // Em segundo plano o navegador pausa a animação e o texto pareceria não ter chegado.
  if (!mov || document.hidden) { r.value = texto; r.readOnly = s.aba === 'rascunho'; return; }
  r.readOnly = true;
  const passo = t => {
    const f = Math.min(1, (t - t0) / dura);
    r.value = texto.slice(0, Math.ceil(texto.length * f)) + (f < 1 ? '▌' : '');
    if (f < 1) escrita = requestAnimationFrame(passo); else r.readOnly = s.aba === 'rascunho';
  };
  escrita = requestAnimationFrame(passo);
}

function pintarAbas(revelar = false) {
  const nomes = { rascunho: 'Rascunho', claude: 'Claude', codex: 'Codex', fusao: 'Fusão' };
  if (s.aba !== 'rascunho' && !s.versoes[s.aba]) s.aba = 'rascunho';
  $('#abas').replaceChildren(...Object.keys(nomes).filter(k => k === 'rascunho' || s.versoes[k]).map(k => {
    const b = el('button', { textContent: nomes[k], onclick: () => { s.aba = k; pintarAbas(); guardar(); animar($('#resultado'), [{ opacity: 0.2, transform: 'translateX(14px)' }, {}], { duration: 280 }); } });
    b.setAttribute('aria-pressed', s.aba === k);
    return b;
  }));
  $('#resultado').readOnly = s.aba === 'rascunho';
  cancelAnimationFrame(escrita);
  if (revelar) escrever(textoAtual()); else $('#resultado').value = textoAtual();
  pintarBotoes();
}

function pintarBotoes() {
  const tem = !!montar(s), ia = motores.claude || motores.codex, texto = !!textoAtual().trim();
  const rotulo = ocupado ? 'Interromper' : 'Forjar prompt';
  if ($('#forjar').textContent !== rotulo) letras($('#forjar'), rotulo, 14);
  $('#forjar').classList.toggle('forjando', !!ocupado);
  $('#forjar').disabled = !ocupado && (!tem || !ia);
  $('#separar').disabled = !!ocupado || !ia || !$('#ideia').value.trim();
  const escrito = !!$('#ideia').value.trim() || ORDEM.some(k => s.campos[k]?.trim());
  for (const b of ['#limpar', '#arquivar']) $(b).disabled = !!ocupado || !escrito;
  for (const b of ['#copiar', '#salvar']) $(b).disabled = !texto;
  $('#abrir').hidden = !DESTINOS[s.destino].url;
  $('#abrir').disabled = !texto;
  $('#abrir').textContent = `Abrir ${DESTINOS[s.destino].nome}`;
}

function pintarEsforco() {
  const dizer = () => { $('#dica-esforco').textContent = `Esforço: ${ESFORCOS[s.esforco].dica}`; };
  opcoes($('#esforco'), Object.fromEntries(Object.entries(ESFORCOS).map(([k, e]) => [k, e.nome])), () => s.esforco, v => { s.esforco = v; dizer(); animar($('#dica-esforco'), [{ opacity: 0, transform: 'translateX(-10px)' }, {}]); guardar(); });
  dizer();
}

function pintarMotores() {
  const pode = { claude: motores.claude, codex: motores.codex, duelo: motores.claude && motores.codex };
  if (!pode[s.motor]) s.motor = Object.keys(pode).find(k => pode[k]) ?? s.motor;
  opcoes($('#motor'), MOTORES, () => s.motor, v => { s.motor = v; guardar(); }, k => !pode[k]);
  if (!motores.claude && !motores.codex) avisar('Nenhuma IA encontrada. O rascunho funciona sem ela; para forjar, instale o Claude Code ou o Codex.');
  pintarBotoes();
}

function opcoes(caixa, itens, atual, escolher, travado = () => false) {
  const chaves = Object.keys(itens), marca = el('i', { className: 'marca' });
  marca.style.width = `${100 / chaves.length}%`;
  const botoes = chaves.map(k => el('button', { textContent: itens[k], disabled: travado(k), onclick: e => { escolher(k, e); marcar(); } }));
  const marcar = () => {
    marca.style.transform = `translateX(${chaves.indexOf(atual()) * 100}%)`;
    botoes.forEach((b, i) => b.setAttribute('aria-pressed', atual() === chaves[i]));
  };
  marcar();
  caixa.replaceChildren(marca, ...botoes);
}

function vestir() {
  document.documentElement.dataset.tema = s.visual.tema;
  document.documentElement.dataset.letra = s.visual.letra;
  ponte?.postMessage({ tipo: 'tema', escuro: s.visual.tema === 'noite' });
  cena?.atualizar(s);
  guardar();
}
/** O tema novo se abre em círculo a partir do clique. */
function trocarTema({ clientX: x, clientY: y }) {
  if (!mov) return vestir();
  document.startViewTransition(vestir).ready.then(() => document.documentElement.animate(
    { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${Math.hypot(innerWidth, innerHeight)}px at ${x}px ${y}px)`] },
    { duration: 750, easing: 'cubic-bezier(.6,0,.2,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
}
function pintarAtelie() {
  for (const c of document.querySelectorAll('[data-visual]')) {
    const k = c.dataset.visual;
    opcoes(c, VISUAL[k], () => s.visual[k], (v, e) => { s.visual[k] = v; k === 'tema' ? trocarTema(e) : vestir(); });
  }
  $('#ajustes').replaceChildren(...Object.entries(AJUSTES).map(([k, [nome, min, max]]) =>
    el('label', {}, nome, el('input', { type: 'range', min, max, step: (max - min) / 100, value: s.visual[k], oninput: e => { s.visual[k] = +e.target.value; vestir(); } }))));
}

// ---------- IA ----------
async function trabalhar(fazer) {
  const vez = ocupado = {}, inicio = Date.now();
  const contar = () => { $('#forjar').dataset.tempo = `${Math.floor((Date.now() - inicio) / 1000)} s`; };
  contar();
  const relogio = setInterval(contar, 1000);
  cena?.trabalhar(true);
  pintarBotoes();
  try { await fazer(() => vez === ocupado); }
  catch (e) { if (vez === ocupado) avisar(e.message, true); }
  finally { clearInterval(relogio); if (vez === ocupado) soltar(); }
}
function soltar() { ocupado = null; cena?.trabalhar(false); pintarBotoes(); }
function interromper() {
  soltar();
  for (const e of [...esperas.values()]) e.cancelar('Interrompido.');
  avisar('Interrompido. Suas peças continuam aqui.');
}

const separar = () => trabalhar(async vale => {
  avisar('Separando a ideia em peças…');
  const motor = s.motor === 'claude' ? 'claude' : 'codex';
  const novas = lerPecas((await comReserva(motor, pedirPecas($('#ideia').value.trim(), s), vale)).texto);
  if (!vale()) return;
  const antes = { ...s.campos };
  s.campos = { ...s.campos, ...novas };
  s.aba = 'rascunho';
  pintarPecas(); mudou(); pintarAbas(true); surgir($('#pecas').children, 26, 80);
  avisar('Peças no lugar. Ajuste o que quiser e forje.', false, ['Desfazer', () => { s.campos = antes; pintarPecas(); mudou(); avisar('Peças anteriores de volta.'); }]);
});

const forjar = () => trabalhar(async vale => {
  const inicio = Date.now(), { esforco } = s, { tolerancia } = ESFORCOS[esforco];
  const base = structuredClone(s), pedido = pedirPrompt(base), versoes = {};
  const quem = s.motor === 'duelo' ? ['claude', 'codex'] : [s.motor];
  avisar(quem.length > 1 ? 'Claude e Codex estão escrevendo, cada um a sua versão…' : `${MOTORES[quem[0]]} está escrevendo…`);
  const falhas = [], notas = [];
  const quando = Date.now();
  // Cada versão entra no histórico ao chegar: interromper a espera não perde o que já foi escrito.
  const mostrar = aba => {
    s.versoes = { ...versoes }; s.aba = aba;
    registrar({ ...base, versoes: { ...versoes }, aba }, quando);
    pintarAbas(true); guardar(); cena?.celebrar();
  };
  const pedidos = quem.length > 1 ? quem.map(m => gerar(m, pedido, esforco).then(r => ({ ...r, motor: m }))) : [comReserva(quem[0], pedido, vale, esforco)];
  await Promise.all(quem.map(async (escolhido, i) => {
    let m = escolhido;
    try {
      const r = await pedidos[i];
      if (!vale()) return;
      m = r.motor;
      versoes[m] = textoLimpo(r.texto);
      if (m === 'claude' && r.modelo && !r.modelo.includes('claude')) notas.push(`A versão "Claude" foi escrita por ${r.modelo}, por causa do proxy no seu Claude Code.`);
      mostrar(m);
      if (m !== escolhido) notas.push(`O Codex escreveu no lugar do Claude: ${r.motivo}`);
      if (quem.length > 1 && Object.keys(versoes).length === 1 && !falhas.length) {
        avisar(`${MOTORES[m]} terminou e o prompt já pode ser usado. Dando mais ${tolerancia} s ao ${MOTORES[quem.find(x => x !== m)]}…`);
        setTimeout(() => { if (vale() && Object.keys(versoes).length === 1) for (const e of [...esperas.values()]) e.cancelar('demorou demais e ficou de fora.'); }, tolerancia * 1000);
      }
    } catch (e) { falhas.push(`${MOTORES[m]}: ${e.message}`); }
  }));
  if (!vale()) return;
  if (falhas.length === quem.length) throw new Error(falhas.join(' '));
  if (versoes.claude && versoes.codex) {
    avisar('Fundindo as duas versões…');
    try { versoes.fusao = textoLimpo(aplicarFusao((await comReserva('claude', pedirFusao(base, versoes.claude, versoes.codex), vale)).texto, versoes.claude, versoes.codex)); } catch (e) { falhas.push(`Fusão: ${e.message}`); }
    if (!vale()) return;
    if (versoes.fusao) mostrar('fusao');
  }
  avisar([`Prompt forjado em ${Math.round((Date.now() - inicio) / 1000)} s, esforço ${ESFORCOS[esforco].nome.toLowerCase()}. Está no histórico.`, ...falhas, ...notas].join(' '));
});

// ---------- Histórico ----------
function registrar({ ideia, ordem, campos, tecnicas, destino, idioma, tamanho, versoes, aba }, quando = Date.now()) {
  const item = structuredClone({ ideia, ordem, campos, tecnicas, destino, idioma, tamanho, versoes, aba });
  // Salvar o mesmo conteúdo de novo só atualiza a data, sem duplicar.
  const igual = h => JSON.stringify({ ...h, quando: 0 }) === JSON.stringify({ quando: 0, ...item });
  historico = [{ quando, ...item }, ...historico.filter(h => h.quando !== quando && !igual(h))].slice(0, 40);
  localStorage.setItem('historico', JSON.stringify(historico));
}
function limpar() {
  const antes = structuredClone({ ideia: s.ideia, campos: s.campos, versoes: s.versoes, aba: s.aba });
  Object.assign(s, { ideia: '', campos: {}, versoes: {}, aba: 'rascunho' });
  pintarTudo(); surgir($('#pecas').children, 26, 60);
  avisar('Tudo limpo. Pronto para um novo prompt.', false, ['Desfazer', () => { Object.assign(s, antes); pintarTudo(); avisar('Seu texto voltou.'); }]);
  $('#ideia').focus();
}
function pintarHistorico() {
  $('#apagar').hidden = !historico.length;
  $('#apagar-tudo').textContent = 'Apagar tudo';
  $('#lista').replaceChildren(...(historico.length ? historico.map(h => el('li', {},
    el('button', { className: 'item', onclick: () => { const { quando, ...resto } = structuredClone(h); Object.assign(s, resto); $('#historico').close(); pintarTudo(); } },
      el('b', { textContent: h.campos.objetivo || h.ideia || Object.values(h.campos).find(Boolean) || 'Sem título' }),
      el('span', { textContent: `${Object.keys(h.versoes).length ? '' : 'Rascunho, '}${DESTINOS[h.destino].nome}, ${new Date(h.quando).toLocaleString('pt-BR', { dateStyle: 'medium', timeStyle: 'short' })}` })),
    el('button', { className: 'texto', textContent: 'Apagar', onclick: async e => {
      const li = e.target.closest('li');
      historico = historico.filter(x => x !== h); localStorage.setItem('historico', JSON.stringify(historico));
      await animar(li, [{ height: li.offsetHeight + 'px' }, { height: 0, opacity: 0, transform: 'translateX(60px)' }], { duration: 260 })?.finished;
      pintarHistorico();
    } }),
  )) : [el('li', { textContent: 'Os prompts que você forjar ficam guardados aqui.', style: 'padding:16px 0' })]));
}

// ---------- Atualização ----------
let oferecida = '';
function rotuloAtualizar(texto, travado = false) {
  const b = $('#atualizar');
  b.textContent = texto; b.disabled = travado;
  animar(b, [{ opacity: 0, transform: 'translateX(-8px)' }, {}]);
}
function semVersaoNova(falhou) {
  if (oferecida) return rotuloAtualizar(`Atualizar para ${oferecida}`);
  rotuloAtualizar(falhou ? 'Sem resposta do GitHub' : 'Você já tem a mais recente');
  setTimeout(() => { if (!oferecida && !$('#atualizar').disabled) rotuloAtualizar('Procurar atualizações'); }, 5000);
}
function oferecer({ versao, historico, manual }) {
  if (versao === oferecida) { if (manual) { rotuloAtualizar(`Atualizar para ${versao}`); abrirAtualizacao(); } return; }
  oferecida = versao;
  const itens = (id, textos, vazio) => $(id).replaceChildren(...(textos.length ? textos : [vazio]).map(t => el('li', { textContent: t })));
  const { novidades, correcoes } = mudancasDesde(historico, motores.versao);
  $('#titulo-atualizacao').textContent = versao;
  itens('#novidades', novidades, 'Nenhuma novidade nesta versão.');
  itens('#correcoes', correcoes, 'Nenhum erro corrigido nesta versão.');
  $('#atualizar').className = 'texto nova';
  rotuloAtualizar(`Atualizar para ${versao}`);
  if (!ocupado || manual) abrirAtualizacao();
}
function abrirAtualizacao() {
  $('#atualizacao').showModal();
  surgir($('#atualizacao').children, 18, 45, 80);
}
function instalando(sim, texto) {
  $('#instalar').disabled = $('#depois').disabled = sim;
  $('#estado-atualizacao').textContent = texto;
  if (!sim) { $('#instalar').textContent = 'Tentar de novo'; $('#instalar').style.removeProperty('--baixado'); }
}

// ---------- Ligações ----------
function pintarTudo() {
  $('#ideia').value = s.ideia;
  for (const k of ['destino', 'idioma', 'tamanho']) $('#' + k).value = s[k];
  $('#tecnicas').replaceChildren(...Object.entries(TECNICAS).map(([k, t]) => el('label', { title: t.texto },
    el('input', { type: 'checkbox', checked: !!s.tecnicas[k], onchange: e => { s.tecnicas[k] = e.target.checked; mudou(); } }), t.nome)));
  pintarPecas(); pintarAbas(); mudou();
}
$('#destino').append(...Object.entries(DESTINOS).map(([k, d]) => new Option(d.nome, k)));
for (const k of ['destino', 'idioma', 'tamanho']) $('#' + k).onchange = e => { s[k] = e.target.value; mudou(); };
$('#ideia').oninput = e => { s.ideia = e.target.value; pintarBotoes(); guardar(); };
$('#separar').onclick = separar;
$('#limpar').onclick = limpar;
$('#arquivar').onclick = () => { registrar(s); avisar('Salvo no histórico.'); animar($('#abrir-historico'), [{ transform: 'scale(1.35)' }, {}]); };
// Texto novo aposenta o Desfazer: ele apagaria o que acabou de ser digitado.
$('#entrada').addEventListener('input', () => { if ($('#aviso button')) avisar(''); });
$('#forjar').onclick = () => ocupado ? interromper() : forjar();
$('#resultado').oninput = e => { if (s.aba !== 'rascunho') { s.versoes[s.aba] = e.target.value; pintarBotoes(); guardar(); } };
const copiar = async () => { await navigator.clipboard.writeText(textoAtual()); avisar('Prompt copiado.'); animar($('#resultado'), [{ filter: 'invert(1)' }, {}], { duration: 380 }); };
$('#copiar').onclick = copiar;
$('#abrir').onclick = async () => { await copiar(); avisar(`Prompt copiado. Cole com Ctrl+V no ${DESTINOS[s.destino].nome}.`); window.open(DESTINOS[s.destino].url); };
$('#salvar').onclick = () => {
  const url = URL.createObjectURL(new Blob([textoAtual()], { type: 'text/plain' }));
  el('a', { href: url, download: 'prompt.txt' }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  avisar('Salvo como prompt.txt na pasta Downloads.');
};
$('#abrir-atelie').onclick = e => { const a = $('#atelie'); a.hidden = !a.hidden; e.target.setAttribute('aria-expanded', !a.hidden); };
$('#sortear').onclick = e => {
  const um = o => { const k = Object.keys(o); return k[Math.floor(Math.random() * k.length)]; };
  const outros = Object.fromEntries(Object.entries(VISUAL.kit).filter(([k]) => k !== s.visual.kit));
  Object.assign(s.visual, { kit: um(outros), acabamento: um(VISUAL.acabamento), tema: um(VISUAL.tema), afastar: Math.random() * 0.4, torcer: Math.random() * 60, espessura: 0.75 + Math.random() * 0.5, luz: Math.random() * 180 - 90 });
  pintarAtelie();
  s.visual.tema === document.documentElement.dataset.tema ? vestir() : trocarTema(e);
};
$('#abrir-historico').onclick = () => { pintarHistorico(); $('#historico').showModal(); surgir($('#lista').children, 14, 35, 80); };
$('#fechar-historico').onclick = () => $('#historico').close();
$('#apagar-tudo').onclick = e => {
  // Não tem desfazer, então o primeiro clique só pede confirmação.
  const confirmar = `Confirmar: apagar ${historico.length} ${historico.length === 1 ? 'item' : 'itens'}`;
  if (e.target.textContent !== confirmar) { e.target.textContent = confirmar; return; }
  historico = []; localStorage.setItem('historico', '[]');
  pintarHistorico(); $('#fechar-historico').focus();
};
$('#atualizar').onclick = () => {
  if (oferecida) return abrirAtualizacao();
  rotuloAtualizar('Procurando…', true);
  ponte.postMessage({ tipo: 'procurar' });
};
$('#depois').onclick = () => $('#atualizacao').close();
$('#atualizacao').oncancel = e => { if ($('#instalar').disabled) e.preventDefault(); };
$('#instalar').onclick = () => {
  if (ocupado) { $('#estado-atualizacao').textContent = 'Espere o prompt terminar antes de instalar.'; return; }
  guardar();
  instalando(true, 'O Monolito fecha e abre sozinho quando terminar.');
  ponte.postMessage({ tipo: 'instalar' });
};
addEventListener('keydown', e => {
  if (e.ctrlKey && e.key === 'Enter' && !document.querySelector('dialog[open]') && !ocupado && !$('#forjar').disabled) forjar();
  if (e.key === 'Escape' && !$('#atelie').hidden) $('#abrir-atelie').click();
});

pintarTudo(); pintarAtelie(); vestir(); pintarMotores(); pintarEsforco();
letras($('h1'), 'Monolito', 60);
surgir([$('.rotulo-ideia'), $('#ideia'), $('#separar'), ...$('#pecas').children], 26, 60, 150);
surgir($('#saida').children, 26, 60, 250);
$('#palco').addEventListener('pointermove', e => {
  const b = e.currentTarget.getBoundingClientRect();
  $('#palavra').style.translate = `${((e.clientX - b.left) / b.width - 0.5) * -36}px ${((e.clientY - b.top) / b.height - 0.5) * -24}px`;
});
if (ponte) { avisar(''); ponte.postMessage({ tipo: 'motores' }); }
try {
  cena = await criarCena($('#cena'), {
    escolher: k => { $(`#p-${k}`).focus(); $(`#p-${k}`).scrollIntoView({ block: 'center', behavior: 'smooth' }); },
    passar: k => palavra(k ?? document.activeElement?.id?.match(/^p-(.+)/)?.[1]),
  });
  cena.atualizar(s);
} catch (e) { console.error(e); $('#contagem').textContent = 'O 3D não abriu neste computador, mas o resto funciona.'; }
