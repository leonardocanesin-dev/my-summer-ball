// ============================================================
// telas/config.js — aba CONFIGURAÇÕES
//
// Seções: Seu nome · Aparência (dia/noite) · Tags · Clima (local) · Backup
// ============================================================

import { h } from '../componentes.js';
import { obterConfig, definirNome, definirTema, aplicarTema } from '../preferencias.js';
import { blocoLocalClima } from '../clima-ui.js';
import { salvarBackup, lerBackup, restaurarBackup } from '../backup.js';
import { listarTags, criarTag, editarTag, excluirTag, contarUsoDaTag, CORES_TAGS, NOMES_CORES } from '../tags.js';

// Mensagens temporárias (somem ao sair e voltar para a aba)
let nomeSalvo = false;
let mensagemBackup = null;   // { tipo: 'ok' | 'erro', texto }
let restauracao = null;      // backup lido, esperando confirmação

// Estado da seção Tags
let tagEmEdicao = null;      // id da tag aberta para editar
let confirmandoExclusao = false;
let criandoTag = false;

function dataHora(iso) {
  const d = new Date(iso);
  return `${d.toLocaleDateString('pt-BR')} às ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
}

export function render(raiz, ctx) {
  const config = obterConfig();

  raiz.replaceChildren(
    h('header', { class: 'topo' }, h('h1', {}, 'Configurações')),
    secaoNome(config, ctx),
    secaoAparencia(config, ctx),
    secaoTags(ctx),
    h('section', { class: 'cartao' }, h('h2', {}, 'Clima'), blocoLocalClima(ctx)),
    secaoBackup(config, ctx),
  );
}

// Ao sair da aba, limpa as mensagens e edições pela metade
export function aoSair() {
  nomeSalvo = false;
  mensagemBackup = null;
  restauracao = null;
  tagEmEdicao = null;
  confirmandoExclusao = false;
  criandoTag = false;
}

// ---------- Tags ----------
function secaoTags(ctx) {
  const tags = listarTags();

  const linhas = tags.map((tag) => {
    if (tag.id === tagEmEdicao) return linhaEditandoTag(tag, ctx);
    const uso = contarUsoDaTag(tag.id);
    return h('li', { class: 'linha-tag' },
      h('span', { class: 'tag', style: `--cor-tag:${tag.cor}` }, tag.nome),
      h('span', { class: 'tag-uso' }, `${uso} tarefa${uso === 1 ? '' : 's'}`),
      h('button', {
        type: 'button',
        class: 'link',
        onclick: () => { tagEmEdicao = tag.id; confirmandoExclusao = false; criandoTag = false; ctx.atualizar(); },
      }, 'Editar'),
    );
  });

  // Criar nova tag
  let criar;
  if (criandoTag) {
    const campo = h('input', { maxlength: '24', placeholder: 'Nome da nova tag', 'aria-label': 'Nome da nova tag', autocomplete: 'off' });
    criar = h('form', {
      class: 'form-linha',
      onsubmit: (evento) => {
        evento.preventDefault();
        criarTag(campo.value);
        criandoTag = false;
        ctx.atualizar();
      },
    },
      campo,
      h('button', { type: 'submit', class: 'btn-secundario' }, 'Criar'),
      h('button', { type: 'button', class: 'mini', 'aria-label': 'Cancelar', onclick: () => { criandoTag = false; ctx.atualizar(); } }, '×'),
    );
    setTimeout(() => campo.focus(), 0);
  } else {
    criar = h('button', {
      type: 'button',
      class: 'btn-secundario',
      onclick: () => { criandoTag = true; tagEmEdicao = null; ctx.atualizar(); },
    }, '+ Nova tag');
  }

  return h('section', { class: 'cartao', id: 'config-tags' },
    h('h2', {}, 'Tags'),
    h('p', { class: 'texto-ajuda' }, 'Categorias para organizar as tarefas. Escolha as tags na janela de cada tarefa.'),
    tags.length ? h('ul', { class: 'lista-tags' }, linhas) : h('p', { class: 'cartao-texto' }, 'Nenhuma tag ainda.'),
    criar,
  );
}

function linhaEditandoTag(tag, ctx) {
  let corEscolhida = tag.cor;
  const campo = h('input', { value: tag.nome, maxlength: '24', 'aria-label': 'Nome da tag', autocomplete: 'off' });

  const paleta = h('div', { class: 'paleta', role: 'group', 'aria-label': 'Cor da tag' },
    CORES_TAGS.map((cor, i) =>
      h('button', {
        type: 'button',
        class: 'cor-opcao',
        style: `--cor-tag:${cor}`,
        'aria-label': `Cor ${NOMES_CORES[i]}`,
        'aria-pressed': String(cor === corEscolhida),
        onclick: (evento) => {
          corEscolhida = cor;
          for (const botao of paleta.children) botao.setAttribute('aria-pressed', String(botao === evento.currentTarget));
        },
      }),
    ),
  );

  const uso = contarUsoDaTag(tag.id);
  const fechar = () => { tagEmEdicao = null; confirmandoExclusao = false; ctx.atualizar(); };

  return h('li', { class: 'linha-tag editando' },
    h('form', {
      class: 'form-linha',
      onsubmit: (evento) => {
        evento.preventDefault();
        editarTag(tag.id, { nome: campo.value, cor: corEscolhida });
        fechar();
      },
    }, campo, h('button', { type: 'submit', class: 'btn-secundario' }, 'Salvar')),
    paleta,
    h('div', { class: 'botoes-clima' },
      confirmandoExclusao
        ? h('button', {
            type: 'button',
            class: 'btn-perigo',
            onclick: () => { excluirTag(tag.id); fechar(); },
          }, uso ? `Excluir (sai de ${uso} tarefa${uso === 1 ? '' : 's'})` : 'Excluir mesmo')
        : h('button', {
            type: 'button',
            class: 'link link-perigo',
            onclick: () => { confirmandoExclusao = true; ctx.atualizar(); },
          }, 'Excluir tag'),
      h('button', { type: 'button', class: 'link', onclick: fechar }, 'Cancelar'),
    ),
  );
}

// ---------- Seu nome ----------
function secaoNome(config, ctx) {
  const campo = h('input', {
    name: 'nome',
    value: config.nome,
    maxlength: '40',
    autocomplete: 'given-name',
    placeholder: 'Ex.: Ana',
    'aria-label': 'Seu nome',
  });

  return h('section', { class: 'cartao' },
    h('h2', {}, 'Qual seu nome?'),
    h('form', {
      class: 'form-linha',
      onsubmit: (evento) => {
        evento.preventDefault();
        definirNome(campo.value);
        nomeSalvo = true;
        ctx.atualizar();
      },
    }, campo, h('button', { type: 'submit', class: 'btn-secundario' }, 'Salvar')),
    h('p', { class: nomeSalvo ? 'ok-texto' : 'texto-ajuda' },
      nomeSalvo ? 'Salvo ✓' : 'Aparece na saudação da Home: "Bom dia, …".'),
  );
}

// ---------- Aparência ----------
function secaoAparencia(config, ctx) {
  const opcoes = [
    ['dia', '☀️ Dia'],
    ['noite', '🌙 Noite'],
    ['auto', 'Automático'],
  ];

  return h('section', { class: 'cartao' },
    h('h2', {}, 'Aparência'),
    h('div', { class: 'segmentado', role: 'group', 'aria-label': 'Tema' },
      opcoes.map(([valor, texto]) =>
        h('button', {
          type: 'button',
          'aria-pressed': String(config.tema === valor),
          onclick: () => { definirTema(valor); ctx.atualizar(); },
        }, texto),
      ),
    ),
    h('p', { class: 'texto-ajuda' }, 'Automático segue o modo claro/escuro do celular.'),
  );
}

// ---------- Backup ----------
function secaoBackup(config, ctx) {
  // Campo de arquivo escondido, acionado pelo botão "Restaurar"
  const seletor = h('input', {
    type: 'file',
    accept: '.json,application/json',
    hidden: true,
    onchange: async () => {
      const arquivo = seletor.files[0];
      if (!arquivo) return;
      try {
        restauracao = lerBackup(await arquivo.text());
        mensagemBackup = null;
      } catch (erro) {
        restauracao = null;
        mensagemBackup = { tipo: 'erro', texto: erro.message };
      }
      ctx.atualizar();
    },
  });

  const salvarAgora = async () => {
    try {
      const salvou = await salvarBackup();
      mensagemBackup = salvou ? { tipo: 'ok', texto: 'Backup salvo ✓' } : null;
    } catch {
      mensagemBackup = { tipo: 'erro', texto: 'Não foi possível salvar o arquivo.' };
    }
    ctx.atualizar();
  };

  const partes = [
    h('h2', {}, 'Backup dos dados'),
    h('p', { class: 'cartao-texto' },
      config.ultimoBackup ? `Último backup: ${dataHora(config.ultimoBackup)}` : 'Nenhum backup salvo ainda.'),
    h('p', { class: 'texto-ajuda' },
      'Salva um arquivo com todas as suas tarefas e configurações. No iPhone, escolha "Salvar em Arquivos" ' +
      '(de preferência no iCloud Drive). Toda segunda-feira o app lembra você.'),
    h('div', { class: 'botoes-clima' },
      h('button', { type: 'button', class: 'btn-secundario', onclick: salvarAgora }, '💾 Salvar dados'),
      h('button', { type: 'button', class: 'btn-secundario', onclick: () => seletor.click() }, 'Restaurar de um arquivo'),
    ),
    seletor,
  ];

  // Confirmação antes de substituir tudo
  if (restauracao) {
    const quando = restauracao.exportadoEm ? ` de ${dataHora(restauracao.exportadoEm)}` : '';
    partes.push(
      h('div', { class: 'aviso-restaurar' },
        h('p', { class: 'cartao-texto' },
          `Backup${quando}: ${restauracao.tarefas} tarefas e ${restauracao.recorrentes} recorrentes.`),
        h('p', { class: 'cartao-texto' }, h('strong', {}, 'Isso substitui todos os dados atuais.')),
        h('div', { class: 'botoes-clima' },
          h('button', {
            type: 'button',
            class: 'btn-perigo',
            onclick: () => {
              restaurarBackup(restauracao.dados);
              aplicarTema();
              restauracao = null;
              mensagemBackup = { tipo: 'ok', texto: 'Dados restaurados ✓' };
              ctx.atualizar();
            },
          }, 'Substituir meus dados'),
          h('button', { type: 'button', class: 'btn-secundario', onclick: () => { restauracao = null; ctx.atualizar(); } }, 'Cancelar'),
        ),
      ),
    );
  }

  if (mensagemBackup) {
    partes.push(h('p', { class: mensagemBackup.tipo === 'ok' ? 'ok-texto' : 'erro' }, mensagemBackup.texto));
  }

  return h('section', { class: 'cartao' }, partes);
}
