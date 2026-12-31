import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EN, tr, mudarLingua } from '../app/wwwroot/idioma.js';
import { montar, pedirPecas, mudancasDesde, PECAS, DESTINOS, TECNICAS, ORDEM } from '../app/wwwroot/prompt.js';
const ler = f => readFileSync(new URL(`../app/wwwroot/${f}`, import.meta.url), 'utf8');
const falta = textos => [...new Set(textos)].filter(x => /\p{L}{2}/u.test(x) && !(x in EN));

test('todo texto da página tem tradução', () => {
  const html = ler('index.html').replace(/<head>[\s\S]*<\/head>|<script[\s\S]*?<\/script>/g, '');
  const textos = [...html.matchAll(/>([^<]+)</g), ...html.matchAll(/(?:placeholder|aria-label|title)="([^"]+)"/g)].map(m => m[1].trim());
  assert.deepEqual(falta(textos), ['Monolito']);
});
test('todo texto do código tem tradução', () => {
  const fonte = ler('app.js') + ler('prompt.js');
  assert.deepEqual(falta([...fonte.matchAll(/\btr\('((?:[^'\\]|\\.)*)'/g)].map(m => m[1])), []);
  const tabelas = [...ler('app.js').matchAll(/^const (?:VISUAL|AJUSTES|ESFORCOS|AJUSTAVEIS) = \{[\s\S]*?\n\};$/gm)].join('\n');
  assert.deepEqual(falta([...tabelas.matchAll(/(?:: |\[)'([^']+)'/g)].map(m => m[1])), ['English']);
  assert.deepEqual(falta([...Object.values(PECAS).flatMap(Object.values), ...Object.values(TECNICAS).flatMap(Object.values), ...Object.values(DESTINOS).map(d => d.nome)]), ['Claude', 'ChatGPT', 'Gemini']);
});
test('as lacunas {0} são as mesmas nas duas línguas', () => {
  const lacunas = x => (x.match(/\{\d\}/g) ?? []).sort().join();
  for (const [pt, en] of Object.entries(EN)) assert.equal(lacunas(en), lacunas(pt), pt);
});
test('em inglês, o rascunho, as peças e as novidades saem em inglês', () => {
  const s = { ordem: ORDEM, campos: { papel: 'Editor' }, tecnicas: { planejar: true }, destino: 'claude' };
  const h = [{ versao: '1.0.1', novidades: ['oi'], correcoes: [], en: { novidades: ['hi'], correcoes: [] } }];
  mudarLingua('en');
  try {
    assert.equal(montar(s), 'ROLE\nEditor\n\nMETHOD\n• Make a short plan before answering.');
    assert.match(pedirPecas('x', s), /cada peça em inglês/);
    assert.deepEqual(mudancasDesde(h, '1.0.0').novidades, ['hi']);
    assert.equal(tr('{0} de 6 peças no lugar', 2), '2 of 6 pieces in place');
  } finally { mudarLingua('pt'); }
  assert.deepEqual(mudancasDesde(h, '1.0.0').novidades, ['oi']);
});
test('a versão nova traz as novidades nas duas línguas', () => {
  const [v] = JSON.parse(readFileSync(new URL('../novidades.json', import.meta.url), 'utf8'));
  for (const k of ['novidades', 'correcoes']) assert.equal(v.en[k].length, v[k].length);
});
