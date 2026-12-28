// Publica a versão do topo de novidades.json: testa, compila e cria a release que os apps instalados leem.
// Uso: node publicar.mjs [--so-montar]
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';

const roda = (cmd, ...args) => execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8' }).trim();
const gh = process.env.GH ?? 'gh';
const historico = JSON.parse(readFileSync('novidades.json', 'utf8'));
const { versao, novidades, correcoes } = historico[0];

const csproj = readFileSync('app/Monolito.csproj', 'utf8').match(/<Version>(.+?)</)[1];
if (csproj !== versao) throw new Error(`Monolito.csproj está na ${csproj}, mas novidades.json está na ${versao}.`);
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

const lista = (titulo, itens) => itens.length ? `## ${titulo}\n\n${itens.map(x => `- ${x}`).join('\n')}\n\n` : '';
writeFileSync('dist/notas.md', `${lista('Novidades', novidades)}${lista('Correções', correcoes)}Baixe o \`Monolito.exe\` abaixo e abra. Não precisa instalar.\n`);
if (!soMontar) console.log(roda(gh, 'release', 'create', `v${versao}`, 'dist/Monolito.exe', 'dist/atualizacao.json', '--target', roda('git', 'rev-parse', 'HEAD'), '--title', `Monolito ${versao}`, '--notes-file', 'dist/notas.md'));
