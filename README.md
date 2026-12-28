# Monolito

Um criador de prompts em preto e branco. Cada parte do prompt (papel, contexto, objetivo, formato, tom e limites) é uma peça 3D que se encaixa numa torre.

![Tela do Monolito](tela.png)

## Baixar

Pegue o `Monolito.exe` na [versão mais recente](https://github.com/Gustav4k/Monolito/releases/latest) e abra. Funciona no Windows 10 e 11 de 64 bits, sem instalar nada.

O arquivo não tem assinatura digital, então o Windows pode mostrar um aviso na primeira vez. Clique em "Mais informações" e depois em "Executar assim mesmo".

Quando sai uma versão nova, o app mostra o que mudou e pergunta se você quer instalar agora ou deixar para depois.

## Quem escreve

Para a IA escrever, tenha pelo menos um destes programas instalado e com login feito:

- [Codex](https://github.com/openai/codex)
- [Claude Code](https://claude.com/claude-code)

O Monolito usa a sua própria conta neles e não pede chave de API. Sem nenhum dos dois, o rascunho montado pelas peças continua funcionando.

## Desenvolver

Precisa do SDK do .NET 11 e do Node.

- `dotnet run --project app` abre o app.
- `node --test "testes/*.test.mjs"` roda os testes.
- `blender -b -P blender/build.py` refaz as peças 3D.

Para lançar uma versão, suba o `<Version>` em `app/Monolito.csproj`, coloque a entrada nova no topo de `novidades.json`, faça commit e push, e rode `node publicar.mjs` com o GitHub CLI instalado.

## Licenças de terceiros

As fontes usam a SIL Open Font License (textos em `app/wwwroot/fontes`) e o three.js usa a licença MIT (`app/wwwroot/lib/LICENSE`).
