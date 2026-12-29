// Publica a versão do topo de novidades.json: testa, compila e cria a release que os apps instalados leem.
// Uso: node publicar.mjs [--so-montar]
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';

const roda = (cmd, ...args) => execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8' }).trim();
const gh = process.env.GH ?? 'gh';
const historico = JSON.parse(readFileSync('novidades.json', 'utf8'));
const { versao } = historico[0];

const csproj = readFileSync('app/Monolito.csproj', 'utf8').match(/<Version>(.+?)</)[1];
if (csproj !== versao) throw new Error(`Monolito.csproj está na ${csproj}, mas novidades.json está na ${versao}.`);

const lista = (titulo, itens) => itens.length ? `${titulo}\n\n${itens.map(x => `- ${x}`).join('\n')}\n\n` : '';
const mudancas = (v, nivel) => lista(`${nivel} Novidades`, v.novidades) + lista(`${nivel} Correções`, v.correcoes);
// Gerado antes da checagem de commits: um changelog desatualizado impede o lançamento.
writeFileSync('CHANGELOG.md', `# Histórico de versões\n\nGerado por \`publicar.mjs\` a partir de \`novidades.json\`. As versões anteriores à 1.0.8 não foram publicadas no GitHub.\n\n${historico.map(v => `## ${v.versao} (${v.data.split('-').reverse().join('/')})\n\n${mudancas(v, '###')}`).join('').trimEnd()}\n`);

const soMontar = process.argv.includes('--so-montar');
if (!soMontar) {
  if (roda('git', 'status', '--porcelain')) throw new Error('Há mudanças sem commit.');
  roda('git', 'fetch', '-q');
  if (roda('git', 'rev-parse', 'HEAD') !== roda('git', 'rev-parse', '@{u}')) throw new Error('Envie os commits antes: git push.');
}

roda(process.execPath, '--test', 'testes/*.test.mjs');
rmSync('dist', { recursive: true, force: true });
roda('dotnet', 'publish', 'app', '-c', 'Release', '-o', 'dist');
const sha256 = createHash('sha256').update(readFileSync('dist/Monolito.exe')).digest('hex');
writeFileSync('dist/atualizacao.json', JSON.stringify({ versao, sha256, historico }, null, 2));

writeFileSync('dist/notas.md', `${mudancas(historico[0], '##')}Baixe o \`Monolito.exe\` abaixo e abra. Não precisa instalar.\n\nSHA-256 do \`Monolito.exe\`: \`${sha256}\`\n`);
if (!soMontar) console.log(roda(gh, 'release', 'create', `v${versao}`, 'dist/Monolito.exe', 'dist/atualizacao.json', '--target', roda('git', 'rev-parse', 'HEAD'), '--title', `Monolito ${versao}`, '--notes-file', 'dist/notas.md'));
