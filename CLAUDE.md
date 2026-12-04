# My Summer Ball — app de tarefas e rotinas

(Antes se chamava "Meu Dia": os nomes internos `meu-dia` — chave dos dados, backup, cache — continuam iguais de propósito.)

App pessoal que orienta o dia. Uso no computador e no iPhone (instalado na Tela de Início),
publicado no GitHub Pages.

## Abas

| Aba | O que mostra |
|---|---|
| **Home** | Saudação com o nome + clima compacto no cabeçalho (toque → pop-up com o tempo hora a hora e botão Atualizar). Depois: progresso de hoje, próxima tarefa, atrasos. Espaço `#home-extras` reservado. |
| **Hoje** | Lista completa do dia (avulsas + recorrentes + atrasadas). |
| **Semana** | Lista breve de segunda a domingo, com setas para outras semanas. |
| **Mês** | Calendário com nº de pendentes por dia; tocar num dia mostra a lista dele. |
| **Tarefas** | Tarefas **recorrentes** e os dias da semana em que se repetem. |
| **Config.** | Seu nome · Aparência (Dia/Noite/Automático) · Tags (criar/editar/excluir) · Clima (local) · Backup (salvar/restaurar). Sem botão +. |

Hoje, Semana, Mês e Tarefas têm o botão **"Separar por tags"** (liga/desliga, lembrado por aba).

## Fase atual

- [x] **Fase 1 — Base (MVP)**: criar/editar/concluir/excluir tarefas, dados salvos, PWA instalável e offline.
- [x] **Abas** (pedido extra): Home, Hoje, Semana, Mês, Tarefas.
- [~] **Fase 2 — Rotinas**: parcialmente adiantada. Já existem tarefas recorrentes por dia da semana que entram
  sozinhas em Hoje/Semana/Mês e voltam desmarcadas a cada dia. **Falta**: rotinas com lista de passos
  (ex.: "Rotina da manhã" com vários itens).
- [x] **Previsão do tempo na Home** (pedido extra) — compacta no cabeçalho + pop-up do dia.
- [x] **Aba Configurações**: nome, modo dia/noite, local do clima, backup + lembrete semanal.
  (Adianta da Fase 5: backup JSON e modo escuro.)
- [x] **Tags / Categoria** (pedido extra): cada tarefa pode ter várias tags; gerenciadas em Config.
  (Adianta "categorias" da Fase 5.)
- [ ] Lembretes/notificações — **adiado pelo usuário**. Opções já discutidas: exportar para o Calendário do iPhone (.ics, sem servidor)
  ou Web Push com servidor pequeno (ex.: Cloudflare Workers).
- [ ] Fase 3 — Orientação durante o dia ("Agora" — a Home já mostra a "Próxima" —, lembretes, períodos)
- [ ] Fase 4 — Acompanhamento (histórico, sequência, resumo semanal)
- [ ] Fase 5 — Extras (categorias, backup JSON, modo escuro)

## Como rodar no computador

O app precisa ser aberto por um servidor (não funciona com duplo clique no `index.html`,
porque usa módulos JavaScript e service worker). Na pasta do projeto, no PowerShell:

```powershell
python -m http.server 8000
```

Abra http://localhost:8000. Para parar: `Ctrl + C` no terminal.
Para simular celular no Chrome/Edge: `F12` → `Ctrl+Shift+M`.

## Estrutura

```
index.html              página única: seções das abas, barra de abas, janelas
manifest.webmanifest    nome, ícone e cores do app instalado
sw.js                   service worker (offline) — lista de arquivos + versão do cache
css/style.css           visual (mobile primeiro)
js/app.js               ponto de partida: controla as abas e redesenha a aba ativa
js/storage.js           ÚNICO arquivo que lê/grava o localStorage (+ migração de versões)
js/agenda.js            itensDoDia(): junta avulsas + recorrentes de um dia, com a ordem
js/tarefas.js           tarefas avulsas (CRUD + concluir)
js/recorrentes.js       tarefas recorrentes (CRUD + concluir por dia)
js/dialogos.js          janelas de criar/editar (avulsa e recorrente)
js/componentes.js       peças reutilizadas: h(), linha de tarefa, barra, setas, chips
js/clima.js             previsão do tempo: localização (GPS ou cidade) + Open-Meteo
js/clima-ui.js          clima no cabeçalho, pop-up "Tempo hoje" e escolha do local (Config.)
js/preferencias.js      nome do usuário, tema (aplica data-tema no <html>) e "Separar por tags" por aba
js/tags.js              tags: criar/editar/excluir, cores e agruparPorTags()
js/backup.js            salvar/ler/restaurar arquivo JSON + regra do lembrete semanal
js/lembrete-backup.js   janela "Backup semanal" das segundas-feiras
js/datas.js             funções de data (formato 'AAAA-MM-DD')
js/exemplos.js          dados de exemplo criados no primeiro acesso
js/telas/*.js           uma tela por aba (home, hoje, semana, mes, tarefas)
icons/                  ícones PNG: sol pixelizado com rosto (gerados por ferramentas/gerar_icone_sol.py
                        a partir de ferramentas/rosto.png; gerar_icones.py é o ícone antigo, o "check" azul)
ferramentas/            scripts auxiliares (não fazem parte do app)
```

## Decisões tomadas

- **Stack**: HTML + CSS + JavaScript puro, sem framework e sem build. Motivo: simples de rodar e manter.
- **Abas** por endereço (`#home`, `#hoje`, `#semana`, `#mes`, `#tarefas`): recarregar mantém a aba. Padrão: Home.
- **Dados** (`localStorage`, chave `meu-dia:dados`, versão 3):
  `{ versao, tarefas: [...], recorrentes: [...], conclusoes: { 'AAAA-MM-DD': [idRecorrente] }, tags: [{id, nome, cor}], config, clima }`.
  Migrações automáticas em `storage.js`: 1 → 2 adiciona recorrentes de exemplo; 2 → 3 adiciona as tags de exemplo
  (Trabalho, Casa, Saúde, Pessoal, Finanças) e as aplica só às tarefas de exemplo.
  Conteúdo corrompido é copiado para `meu-dia:dados:corrompido` antes de recomeçar.
- **Datas** em texto `AAAA-MM-DD`. O dia vira à meia-noite (`HORA_VIRADA_DO_DIA` em `js/datas.js`). Semana começa na segunda.
- **Tarefa avulsa** tem data (padrão: hoje). Não feita → aparece em Hoje como "Atrasada" até ser concluída.
  Em dias passados (Semana/Mês) só aparecem as avulsas concluídas naquele dia — as pendentes "andam" para hoje.
- **Tarefa recorrente** tem dias da semana e `inicio` (data de criação): não aparece em dias anteriores ao início.
  A conclusão é guardada por dia em `conclusoes`, então ela volta desmarcada todo dia.
- **Dias futuros**: aparecem, mas o círculo de marcar fica desativado.
- **Excluir** pede confirmação com dois toques no próprio botão ("Excluir" → "Excluir?").
  Não usar `confirm()`/`alert()` do navegador: o navegador do app Claude bloqueia essas caixinhas.
- **Previsão do tempo**: Open-Meteo (gratuito, sem cadastro/chave). Localização pelo GPS (com permissão) ou cidade buscada
  pelo nome (geocoding do Open-Meteo). Só lat/lon arredondadas (~1 km) ou o nome da cidade saem do aparelho.
  Guardada em `dados.clima`, válida por 30 min (não busca a cada toque). Após erro, só tenta de novo pelo botão.
  Pede 2 dias para as "próximas horas" continuarem à noite. O navegador do app Claude bloqueia GPS → testar com cidade.
- **Tema**: `config.tema` = 'dia' | 'noite' | 'auto'. As cores são variáveis CSS; o modo noite redefine as mesmas
  variáveis em `:root[data-tema="noite"]` e em `@media (prefers-color-scheme: dark)` para 'auto' (blocos iguais — mudar os dois).
  Um `<script>` no `<head>` aplica o tema antes de desenhar (evita piscar branco).
- **Backup**: arquivo `meu-dia-backup-AAAA-MM-DD.json` = `{ app: 'meu-dia', formato: 1, exportadoEm, dados }`.
  No celular usa a folha de compartilhar (→ "Salvar em Arquivos"); no computador baixa o arquivo.
  Restaurar mostra um resumo e pede confirmação antes de substituir tudo.
- **Lembrete de backup**: só às segundas, ao abrir o app (ou se virar segunda com ele aberto). "Salvar agora" ou "Agora não"
  grava `config.lembreteBackupSemana` = data da segunda → não pergunta mais naquela semana. Se já salvou no dia, não pergunta.
  Não dá para salvar sozinho: o iPhone exige um toque do usuário para gravar arquivos.
- **Testes**: no navegador do app Claude (servidor local na porta 8000) antes de publicar.
- **GitHub**: repositório público `leonardocanesin-dev/my-summer-ball`, Pages na branch `main` (pasta raiz).
  Endereço: https://leonardocanesin-dev.github.io/my-summer-ball/ — cada `git push` atualiza o site em ~1 min.
  Commits assinados com o e-mail privado do GitHub (config só deste repositório).
  `ferramentas/rosto.png` (foto original do ícone) fica fora do GitHub, no `.gitignore`.
- **Tags**: cada tarefa (avulsa ou recorrente) guarda `tags: [ids]`. Nomes não se repetem (sem diferenciar maiúsculas).
  Criar na janela da tarefa ("+ Nova tag", já fica marcada) ou em Config.; editar nome/cor e excluir só em Config.
  Excluir tira a tag de todas as tarefas. Separar por tags: tarefa com 2 tags aparece nos 2 grupos; grupo "Sem tag" no fim.
  Botão salvo em `config.agruparTags = { hoje, semana, mes, tarefas }`.
- **Botão +**: na aba Tarefas cria recorrente; no Mês, cria avulsa no dia selecionado; nas outras, avulsa para hoje.
- **Ordem**: pendentes → atrasadas primeiro → por horário → sem horário no fim → feitas por último.
- **Publicação**: GitHub Pages (HTTPS, grátis). Caminhos relativos (`./`) para funcionar em `usuario.github.io/repositorio/`.
- **iPhone**: Safari → Compartilhar → "Adicionar à Tela de Início". Os dados do app instalado ficam **separados**
  dos dados do Safari, e cada aparelho tem seus próprios dados.
- **Offline**: service worker "rede primeiro" com `cache: 'no-cache'` (sempre confere se o arquivo mudou). Ao adicionar um arquivo ao app, incluí-lo em `ARQUIVOS` no `sw.js`
  e aumentar a versão em `CACHE`.
- **Lembretes (Fase 3)**: no iPhone, notificações sem servidor têm limitações (app instalado, iOS 16.4+);
  não dá para agendar notificação com o app fechado sem servidor de push.

## Critério de pronto de cada fase

Funciona no computador e no celular, sem erros no console, e os dados sobrevivem a fechar e reabrir a página.
