// Língua da interface e demais configurações. O texto em português é a própria chave; testes/idioma.test.mjs acusa o que faltar traduzir.
export const EN = {
  // Página
  'Peças do prompt': 'Prompt pieces', 'Histórico': 'History', 'Configurações': 'Settings', 'Procurar atualizações': 'Check for updates',
  'Minimizar': 'Minimize', 'Maximizar': 'Maximize', 'Restaurar': 'Restore', 'Fechar': 'Close', 'Janela': 'Window',
  'Qual é a ideia?': 'What’s the idea?', 'Escreva do seu jeito. A IA separa em peças.': 'Write it your way. The AI splits it into pieces.',
  'Separar em peças': 'Split into pieces', 'Limpar tudo': 'Clear all', 'Salvar no histórico': 'Save to history',
  'Escultura 3D: cada peça é uma parte do prompt. Arraste para girar.': '3D sculpture: each piece is one part of the prompt. Drag to rotate.',
  'Sortear visual': 'Shuffle look', 'Ateliê': 'Studio', 'Ateliê: personalizar o visual': 'Studio: customize the look', 'Coleção': 'Collection', 'Acabamento': 'Finish', 'Fundo': 'Background', 'Letra do prompt': 'Prompt font',
  'Prompt pronto': 'Finished prompt', 'Destino': 'Made for', 'Idioma': 'Language', 'Português': 'Portuguese', 'Inglês': 'English', 'Espanhol': 'Spanish', 'Tamanho': 'Length', 'Curto': 'Short', 'Médio': 'Medium', 'Longo': 'Long',
  'Técnicas': 'Techniques', 'Quem escreve': 'Who writes', 'Forjar prompt': 'Forge prompt', 'Versões': 'Versions', 'Texto do prompt': 'Prompt text', 'O prompt aparece aqui enquanto você preenche as peças.': 'Your prompt shows up here as you fill in the pieces.',
  'Copiar': 'Copy', 'Salvar .txt': 'Save .txt', 'Copiar e abrir': 'Copy and open',
  'Apaga só a lista guardada neste computador. O texto que está na tela continua.': 'Deletes only the list saved on this computer. The text on screen stays.', 'Apagar tudo': 'Delete all', 'Apagar': 'Delete',
  'Versão nova do Monolito': 'New version of Monolito', 'Novidades': 'What’s new', 'Erros corrigidos': 'Fixes', 'Deixar para depois': 'Later', 'Instalar agora': 'Install now',
  'Idioma do app': 'App language', 'Tamanho da interface': 'Interface size', 'Animações': 'Animations', 'Janela sempre por cima': 'Keep window on top', 'Avisar de versão nova': 'Tell me about new versions', 'IAs neste computador': 'AIs on this computer', 'Restaurar padrões': 'Restore defaults',
  'Pequeno': 'Small', 'Normal': 'Normal', 'Grande': 'Large', 'Maior': 'Larger', 'Completas': 'Full', 'Reduzidas': 'Reduced', 'Não': 'No', 'Sim': 'Yes', 'Sozinho': 'Automatically', 'Só quando eu procurar': 'Only when I check',
  'pronto para usar': 'ready to use', 'não encontrado': 'not found', 'Espere o prompt terminar para mudar isto.': 'Wait for the prompt to finish before changing this.',
  // Peças, destinos e técnicas
  'Papel': 'Role', 'Contexto': 'Context', 'Objetivo': 'Goal', 'Formato': 'Format', 'Tom': 'Tone', 'Limites': 'Limits', 'Método': 'Method',
  'Quem a IA deve ser': 'Who the AI should be', 'O que ela precisa saber': 'What it needs to know', 'O que deve ser feito': 'What needs to be done', 'Como a resposta chega': 'What the answer looks like', 'Como deve soar': 'How it should sound', 'O que evitar ou respeitar': 'What to avoid or respect',
  'Editora sênior de uma revista de ciência': 'Senior editor at a science magazine', 'O texto vai para leitores curiosos, sem formação técnica': 'Readers are curious but not technical', 'Explicar como funciona um buraco negro': 'Explain how a black hole works', 'Três parágrafos curtos e uma analogia final': 'Three short paragraphs and a closing analogy', 'Claro e direto, com um pouco de humor': 'Clear and direct, with a bit of humor', 'Sem fórmulas. Avisar quando algo for hipótese': 'No formulas. Say when something is a hypothesis',
  'Agente de código': 'Coding agent', 'Gerador de imagem': 'Image generator', 'Gerador de vídeo': 'Video generator',
  'Perguntar antes': 'Ask first', 'Planejar': 'Plan', 'Autorrevisão': 'Self-review', 'Usar exemplo': 'Use an example',
  'Se faltar alguma informação essencial, faça até três perguntas antes de começar.': 'If any essential information is missing, ask up to three questions before you start.', 'Monte um plano breve antes de responder.': 'Make a short plan before answering.', 'Antes de entregar, confira a resposta contra cada requisito e corrija o que falhar.': 'Before delivering, check the answer against each requirement and fix whatever fails.', 'Inclua um exemplo curto do resultado esperado.': 'Include a short example of the expected result.',
  'Totem': 'Totem', 'Concreto': 'Concrete', 'Máquina': 'Machine', 'Gesso': 'Plaster', 'Verniz': 'Gloss', 'Cromo': 'Chrome', 'Arame': 'Wire', 'Preto': 'Black', 'Branco': 'White', 'Reta': 'Sans', 'Serifada': 'Serif', 'Mono': 'Mono',
  'Afastar': 'Spread', 'Torcer': 'Twist', 'Altura': 'Height', 'Giro': 'Spin', 'Luz': 'Light', 'Baixo': 'Low', 'Alto': 'High', 'mais rápido': 'fastest', 'pensa um pouco mais': 'thinks a little longer', 'capricha mais e demora mais': 'more care, more time', 'Duelo': 'Duel', 'Esforço: {0}': 'Effort: {0}',
  // Mensagens
  'limite de uso da conta atingido{0}. Enquanto isso, escolha outra IA em "Quem escreve".': 'account usage limit reached{0}. Meanwhile, pick another AI under "Who writes".', ', volta às {0}': ', resets at {0}',
  'login vencido ou ausente. Para entrar de novo, rode no terminal "claude auth login" (Claude) ou "codex login" (Codex).': 'login expired or missing. To sign in again, run "claude auth login" (Claude) or "codex login" (Codex) in a terminal.',
  'Baixando {0}%': 'Downloading {0}%', 'Não deu para instalar: {0} Nada mudou no seu Monolito.': 'Couldn’t install: {0} Nothing changed in your Monolito.', 'não respondeu a tempo.': 'didn’t answer in time.', 'Claude: {0} O Codex assumiu…': 'Claude: {0} Codex took over…',
  'Subir': 'Move up', 'Descer': 'Move down', '{0}. Ex.: {1}': '{0}. E.g. {1}', 'Monolito completo': 'Monolith complete', '{0} de 6 peças no lugar': '{0} of 6 pieces in place', 'Escolha uma peça para começar': 'Pick a piece to start',
  'Rascunho': 'Draft', 'Fusão': 'Fusion', 'Interromper': 'Stop', 'Abrir {0}': 'Open {0}', 'Nenhuma IA encontrada. O rascunho funciona sem ela; para forjar, instale o Claude Code ou o Codex.': 'No AI found. The draft works without one; to forge, install Claude Code or Codex.',
  'Interrompido.': 'Stopped.', 'Interrompido. Suas peças continuam aqui.': 'Stopped. Your pieces are still here.', 'Separando a ideia em peças…': 'Splitting the idea into pieces…', 'Peças no lugar. Ajuste o que quiser e forje.': 'Pieces in place. Adjust anything you like, then forge.', 'Desfazer': 'Undo', 'Peças anteriores de volta.': 'Your previous pieces are back.',
  'Claude e Codex estão escrevendo, cada um a sua versão…': 'Claude and Codex are each writing their own version…', '{0} está escrevendo…': '{0} is writing…', 'A versão "Claude" foi escrita por {0}, por causa do proxy no seu Claude Code.': 'The "Claude" version was written by {0}, because of the proxy in your Claude Code.', 'O Codex escreveu no lugar do Claude: {0}': 'Codex wrote instead of Claude: {0}',
  '{0} terminou e o prompt já pode ser usado. Dando mais {1} s ao {2}…': '{0} is done and the prompt is ready to use. Giving {2} {1} more seconds…', 'demorou demais e ficou de fora.': 'took too long and was left out.', 'Fundindo as duas versões…': 'Merging the two versions…', 'Prompt forjado em {0} s, esforço {1}. Está no histórico.': 'Prompt forged in {0} s, {1} effort. It’s in your history.',
  'Tudo limpo. Pronto para um novo prompt.': 'All clear. Ready for a new prompt.', 'Seu texto voltou.': 'Your text is back.', 'Sem título': 'Untitled', 'Rascunho, ': 'Draft, ', 'Os prompts que você forjar ficam guardados aqui.': 'The prompts you forge are kept here.', 'Confirmar: apagar 1 item': 'Confirm: delete 1 item', 'Confirmar: apagar {0} itens': 'Confirm: delete {0} items',
  'Atualizar para {0}': 'Update to {0}', 'Sem resposta do GitHub': 'No answer from GitHub', 'Você já tem a mais recente': 'You’re up to date', 'Nenhuma novidade nesta versão.': 'Nothing new in this version.', 'Nenhum erro corrigido nesta versão.': 'No fixes in this version.', 'Tentar de novo': 'Try again', 'Procurando…': 'Checking…', 'Espere o prompt terminar antes de instalar.': 'Wait for the prompt to finish before installing.', 'O Monolito fecha e abre sozinho quando terminar.': 'Monolito will close and reopen by itself when done.',
  'Salvo no histórico.': 'Saved to history.', 'Prompt copiado.': 'Prompt copied.', 'Prompt copiado. Cole com Ctrl+V no {0}.': 'Prompt copied. Paste it with Ctrl+V in {0}.', 'Salvo como prompt.txt na pasta Downloads.': 'Saved as prompt.txt in your Downloads folder.', 'O 3D não abriu neste computador, mas o resto funciona.': 'The 3D view didn’t open on this computer, but everything else works.',
  'A IA respondeu fora do formato esperado.': 'The AI answered in an unexpected format.', 'A IA respondeu fora do formato esperado. Tente de novo.': 'The AI answered in an unexpected format. Try again.', 'A IA não devolveu nenhuma peça. Tente de novo.': 'The AI didn’t return any pieces. Try again.',
};

export let lingua = 'pt';
export const mudarLingua = l => { lingua = l; };
export const tr = (texto, ...valores) => (lingua === 'en' && EN[texto] || texto).replace(/\{(\d)\}/g, (_, i) => valores[i]);

export const PADRAO = { zoom: '1.0', animar: 'sim', topo: 'nao', atualizar: 'sim' };
export let ajustes;
/** Lê as configurações e traduz o HTML antes de o resto do app carregar. */
export function iniciarPagina() {
  const ler = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  // Quem já usava o app continua em português; quem chega agora recebe a língua do Windows.
  ajustes = { lingua: ler('estado') || navigator.language.startsWith('pt') ? 'pt' : 'en', ...PADRAO, ...ler('ajustes') };
  mudarLingua(ajustes.lingua);
  document.documentElement.dataset.animar = ajustes.animar;
  if (lingua === 'pt') return;
  document.documentElement.lang = 'en';
  const nos = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (nos.nextNode()) { const x = nos.currentNode.data.trim(); if (EN[x]) nos.currentNode.data = EN[x]; }
  for (const a of ['placeholder', 'aria-label', 'title']) for (const e of document.querySelectorAll(`[${a}]`)) e.setAttribute(a, tr(e.getAttribute(a)));
}
export const guardarAjustes = () => localStorage.setItem('ajustes', JSON.stringify(ajustes));
