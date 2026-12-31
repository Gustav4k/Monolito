# Segurança

## Como avisar sobre uma falha

Não abra uma issue pública. Use o [aviso privado do GitHub](https://github.com/Gustav4k/Monolito/security/advisories/new) e conte o que acontece, como repetir e em qual versão.

Só a versão mais recente recebe correções.

## O que o app faz

- **Textos:** ficam no seu computador e só são enviados quando você clica em Separar em peças ou Forjar prompt. O [README](README.pt-BR.md#seus-dados) explica o que vai para cada IA.
- **Codex e Claude Code:** o Monolito chama o programa que você já tem instalado. Seu texto entra pela entrada padrão, nunca pela linha de comando. O Claude Code roda sem ferramentas, e o Codex roda sem terminal e em modo só leitura. O Monolito não lê nem guarda suas senhas ou tokens.
- **Interface:** só carrega arquivos de dentro do próprio programa. Links abrem no seu navegador.
- **Atualização:** o app baixa a versão nova deste repositório por HTTPS e confere o SHA-256 antes de trocar o arquivo. Nada é instalado sem você clicar em Instalar agora.

## Limites conhecidos

- O `Monolito.exe` não tem assinatura digital.
- O SHA-256 fica na mesma release que o programa. Ele detecta download incompleto ou alterado no caminho, mas não protege se alguém invadir a conta do GitHub.
- O histórico fica no seu computador sem criptografia própria. Quem usa a sua conta do Windows consegue ler.
