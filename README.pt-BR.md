# Monolito

[English](README.md) | **Português**

[![CI](https://github.com/Gustav4k/Monolito/actions/workflows/ci.yml/badge.svg)](https://github.com/Gustav4k/Monolito/actions/workflows/ci.yml)
[![Versão](https://img.shields.io/github/v/release/Gustav4k/Monolito?label=vers%C3%A3o&color=black)](https://github.com/Gustav4k/Monolito/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/Gustav4k/Monolito/Monolito.exe?label=downloads&color=black)](https://github.com/Gustav4k/Monolito/releases)
[![Licença: todos os direitos reservados](https://img.shields.io/badge/licen%C3%A7a-direitos%20reservados-black)](LICENSE)

Um criador de prompts em preto e branco. Cada parte do prompt (papel, contexto, objetivo, formato, tom e limites) é uma peça 3D que se encaixa numa torre.

![Um prompt sendo montado peça por peça no Monolito](uso.gif)

## Baixar

Pegue o `Monolito.exe` na [versão mais recente](https://github.com/Gustav4k/Monolito/releases/latest) e abra. Funciona no Windows 10 e 11 de 64 bits, sem instalar nada.

O arquivo não tem assinatura digital, então o Windows pode mostrar um aviso na primeira vez. Clique em "Mais informações" e depois em "Executar assim mesmo".

O app fala português e inglês. Para trocar, abra **Configurações**, no topo da janela.

Quando sai uma versão nova, o app mostra o que mudou e pergunta se você quer instalar agora ou deixar para depois. O que mudou em cada uma está no [histórico de versões](CHANGELOG.md).

## Quem escreve

Para a IA escrever, tenha pelo menos um destes programas instalado e com login feito:

- [Codex](https://github.com/openai/codex)
- [Claude Code](https://claude.com/claude-code)

O Monolito usa a sua própria conta neles e não pede chave de API. Sem nenhum dos dois, o rascunho montado pelas peças continua funcionando.

## Seus dados

**No seu computador.** Seus textos, o histórico (até 40 itens) e as configurações ficam em `%LOCALAPPDATA%\Monolito`. Não há conta do Monolito nem servidor nosso.

**O que sai dele, e quando:**

| Ação | O que é enviado | Para quem |
| --- | --- | --- |
| Separar em peças | A ideia e o que já está nas peças | A IA escolhida |
| Forjar prompt | As peças e as técnicas marcadas | A IA escolhida |
| Duelo | As peças e, na fusão, as duas versões escritas | Codex (OpenAI) e Claude Code (Anthropic) |
| Abrir o app | Um pedido para saber se há versão nova, repetido a cada minuto com o app aberto, sem nenhum texto seu | GitHub |

Se o Claude Code falhar ou demorar e o Codex estiver instalado, o Codex recebe o mesmo pedido, mesmo que você tenha escolhido só o Claude. O tratamento dos textos em cada IA segue os termos da sua conta nela.

Dá para desligar a procura automática de versão nova em Configurações, em Avisar de versão nova.

A janela usa o Microsoft Edge WebView2, um componente da Microsoft com as próprias regras de diagnóstico.

**Como apagar.** No Histórico, use Apagar em um item ou Apagar tudo. Limpar tudo esvazia os campos da tela. Para não sobrar nada, feche o app e exclua a pasta `%LOCALAPPDATA%\Monolito`. Isso não apaga o que já foi enviado às IAs.

Achou uma falha de segurança? Veja [como avisar em particular](SECURITY.md).

## Desenvolver

Precisa do SDK do .NET 11 e do Node.

- `dotnet run --project app` abre o app.
- `node --test "testes/*.test.mjs"` roda os testes.
- `blender -b -P blender/build.py` refaz as peças 3D.

Para lançar uma versão, suba o `<Version>` em `app/Monolito.csproj`, coloque a entrada nova no topo de `novidades.json`, rode `node publicar.mjs --so-montar` para refazer o changelog, faça commit e push, e rode `node publicar.mjs` com o GitHub CLI instalado.

## Licença

Todos os direitos reservados. Você pode usar o app de graça e fazer o que quiser com os prompts que criar, mas não pode copiar nem reaproveitar o código sem autorização. Veja a [licença](LICENSE).

## Créditos

Fontes, three.js e outros componentes estão em [CREDITOS.md](CREDITOS.md).
