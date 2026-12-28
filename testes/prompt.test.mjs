import test from 'node:test';
import assert from 'node:assert/strict';
import { montar, pedirPrompt, lerPecas, textoLimpo, aplicarFusao, mudancasDesde, ORDEM } from '../app/wwwroot/prompt.js';
const base = { ordem: [...ORDEM], campos: { papel: 'Editora', objetivo: ' Explicar X. ' }, tecnicas: { planejar: true }, destino: 'claude', idioma: 'pt', tamanho: 'medio' };

test('rascunho em texto puro, ignora peças vazias e respeita a ordem', () => {
  assert.match(montar(base), /^PAPEL\nEditora\n\nOBJETIVO\nExplicar X\.\n\nMÉTODO\n• Monte/);
  assert.match(montar({ ...base, ordem: [...ORDEM].reverse() }), /^OBJETIVO/);
  assert.equal(montar({ ...base, destino: 'chatgpt' }), montar(base));
});
test('imagem vira um parágrafo sem técnicas', () => {
  assert.equal(montar({ ...base, destino: 'imagem' }), 'Editora. Explicar X.');
  assert.ok(!pedirPrompt({ ...base, destino: 'imagem' }).includes('plano breve'));
});
test('sem peças, rascunho vazio', () => assert.equal(montar({ ...base, campos: {} }), ''));
test('lê JSON com texto em volta e recusa lixo', () => {
  assert.deepEqual(lerPecas('Aqui:\n```json\n{"papel":" A ","tom":3,"extra":"x"}\n```'), { papel: 'A' });
  assert.throws(() => lerPecas('não sei'), /formato/);
  assert.throws(() => lerPecas('{"x":1}'), /nenhuma/);
});
test('textoLimpo tira etiquetas, Markdown e colchetes', () => {
  const sujo = '```markdown\n<papel>\nVocê é **editora**.\n</papel>\n\n<criterios_de_aceite>\n- **Pipeline Blender → Unreal:** padronize\n  * *itálico* e `código`\n- [ ] tarefa\n</criterios_de_aceite>\n\n---\n## Tom ##\n> Leve, veja [guia](https://a.b/c)\n1. Use {{nome_do_app}} e [seu público]\n```';
  const limpo = 'PAPEL\nVocê é editora.\n\nCRITERIOS DE ACEITE\n• Pipeline Blender → Unreal: padronize\n  • itálico e código\n• tarefa\n\nTOM\nLeve, veja guia (https://a.b/c)\n1. Use (preencher: nome do app) e (seu público)';
  assert.equal(textoLimpo(sujo), limpo);
  assert.equal(textoLimpo(limpo), limpo);
  assert.equal(textoLimpo('<a>\n<b>x</b>\n</a>'), 'A\nB\nx');
});
test('textoLimpo preserva símbolos que são conteúdo', () => {
  for (const x of ['2 * 3 * 4', 'os *.js e *.ts', 'lista[0] e m[i][j]', 'snake_case __init__', 'use a tag <div> aqui', 'C# e a -> b', '["a", 1]']) assert.equal(textoLimpo(x), x);
});
test('fusão aplica trocas únicas e ignora ambíguas ou inexistentes', () => {
  const r = trocas => JSON.stringify({ base: 'b', trocas });
  assert.equal(aplicarFusao(r([{ de: 'dois', para: 'dois e $& meio' }, { de: 'um', para: 'X' }, { de: 'nada', para: 'Y' }, { de: '', para: 'Z' }]), 'A', 'um um dois'), 'um um dois e $& meio');
  assert.equal(aplicarFusao(r([]), 'A', 'B'), 'B');
  assert.throws(() => aplicarFusao('{"base":"c"}', 'A', 'B'), /formato/);
});
test('mudancasDesde junta as versões puladas e compara números, não letras', () => {
  const h = [{ versao: '1.0.10', novidades: ['c'], correcoes: [] }, { versao: '1.0.9', novidades: ['b'], correcoes: ['x'] }, { versao: '1.0.8', novidades: ['a'], correcoes: [] }];
  assert.deepEqual(mudancasDesde(h, '1.0.8'), { novidades: ['c', 'b'], correcoes: ['x'] });
  assert.deepEqual(mudancasDesde(h, '1.0.10'), { novidades: [], correcoes: [] });
});
