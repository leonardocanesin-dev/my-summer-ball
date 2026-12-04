// ============================================================
// componentes.js — pedaços de tela reutilizados por várias abas
// ============================================================

import { alternarItem } from './agenda.js';
import { dataCurta, NOMES_DIAS_CURTOS, ORDEM_SEMANA } from './datas.js';
import { buscarTag, agruparPorTags } from './tags.js';

// h() cria um elemento HTML de forma curta. Exemplo:
//   h('p', { class: 'aviso' }, 'Olá')  ->  <p class="aviso">Olá</p>
// Textos passados como filhos viram texto puro (nunca código), então
// qualquer coisa digitada pelo usuário aparece com segurança.
export function h(tag, props = {}, ...filhos) {
  const el = document.createElement(tag);
  for (const [chave, valor] of Object.entries(props)) {
    if (valor === false || valor == null) continue;
    if (chave === 'class') el.className = valor;
    else if (chave.startsWith('on')) el.addEventListener(chave.slice(2), valor);
    else el.setAttribute(chave, valor === true ? '' : valor);
  }
  el.append(...filhos.flat(Infinity).filter((f) => f != null && f !== false));
  return el;
}

// Linha de uma tarefa (avulsa ou recorrente).
//   item:     objeto vindo de itensDoDia()
//   dia:      dia em que o item está sendo mostrado
//   hoje:     data de hoje
//   compacto: versão menor, sem observação (Semana, Mês, Home)
//   ctx:      funções do app (atualizar, abrirTarefa, abrirRecorrente)
export function criarItem(item, { dia, hoje, compacto = false, ctx }) {
  const futuro = dia > hoje; // não dá para marcar como feito o que ainda não chegou

  const check = h('button', {
    type: 'button',
    class: 'check',
    'aria-label': item.feita ? 'Desmarcar tarefa' : 'Marcar como feita',
    'aria-pressed': String(item.feita),
    disabled: futuro,
    onclick: () => {
      alternarItem(item, dia);
      ctx.atualizar();
    },
  });

  const textos = h('span', { class: 'textos' },
    h('span', { class: 'titulo' },
      item.titulo,
      item.tipo === 'recorrente' ? h('span', { class: 'icone-recorrente', title: 'Tarefa recorrente' }, ' ↻') : null,
      compacto ? pontosTags(item.tags) : null, // versão compacta: só bolinhas coloridas
    ),
    !compacto ? etiquetasTags(item.tags) : null,
    item.obs && !compacto ? h('span', { class: 'obs' }, item.obs) : null,
    item.atrasada ? h('span', { class: 'etiqueta-atrasada' }, `Atrasada · era para ${dataCurta(item.dataOrigem)}`) : null,
  );

  const corpo = h('button', {
    type: 'button',
    class: 'corpo',
    onclick: () => (item.tipo === 'avulsa' ? ctx.abrirTarefa(item.id) : ctx.abrirRecorrente(item.id)),
  },
    textos,
    item.horario ? h('span', { class: 'hora' }, item.horario) : null,
  );

  return h('li', { class: `item${item.feita ? ' feita' : ''}${compacto ? ' compacto' : ''}` }, check, corpo);
}

// ---------- Tags ----------

// Etiquetas com nome (listas completas): ● Trabalho  ● Casa
export function etiquetasTags(ids) {
  const tags = (ids || []).map(buscarTag).filter(Boolean);
  if (!tags.length) return null;
  return h('span', { class: 'tags' },
    tags.map((tag) => h('span', { class: 'tag', style: `--cor-tag:${tag.cor}` }, tag.nome)),
  );
}

// Só bolinhas coloridas (listas compactas)
export function pontosTags(ids) {
  const tags = (ids || []).map(buscarTag).filter(Boolean);
  if (!tags.length) return null;
  return h('span', { class: 'pontos-tags', 'aria-label': 'Tags: ' + tags.map((t) => t.nome).join(', ') },
    tags.map((tag) => h('span', { class: 'ponto-tag', style: `--cor-tag:${tag.cor}`, title: tag.nome })),
  );
}

// Título de um grupo quando "Separar por tags" está ligado
export function tituloGrupo(tag, quantidade) {
  return h('h3', { class: 'grupo-titulo' },
    h('span', { class: 'ponto-tag', style: `--cor-tag:${tag ? tag.cor : 'var(--cor-chip-inativo)'}` }),
    tag ? tag.nome : 'Sem tag',
    h('span', { class: 'grupo-contagem' }, String(quantidade)),
  );
}

// Interruptor liga/desliga (usado no "Separar por tags")
export function interruptor(texto, ligado, aoAlternar) {
  return h('button', {
    type: 'button',
    class: 'interruptor',
    role: 'switch',
    'aria-checked': String(ligado),
    onclick: aoAlternar,
  }, h('span', { class: 'trilho', 'aria-hidden': 'true' }), texto);
}

// Lista de itens (ou um aviso, se vazia).
// agrupar = true: separa em grupos por tag (uma tarefa com 2 tags aparece nos 2).
export function listaDeItens(itens, opcoes, textoVazio, agrupar = false) {
  if (!itens.length) return h('p', { class: 'vazio-pequeno' }, textoVazio);
  if (!agrupar) return h('ul', { class: 'lista' }, itens.map((item) => criarItem(item, opcoes)));

  return h('div', { class: 'grupos' },
    agruparPorTags(itens).map(({ tag, itens: doGrupo }) => [
      tituloGrupo(tag, doGrupo.length),
      h('ul', { class: 'lista' }, doGrupo.map((item) => criarItem(item, opcoes))),
    ]),
  );
}

// Barra de progresso (feitas / total).
export function barraProgresso(feitas, total) {
  const porcentagem = total ? Math.round((feitas / total) * 100) : 0;
  return h('div', { class: 'progresso', 'aria-hidden': 'true' },
    h('div', { class: 'barra', style: `width:${porcentagem}%` }),
  );
}

// Cabeçalho com setas ‹ › para trocar de semana/mês.
// "voltar" (opcional) mostra um botão para retornar ao período atual.
export function navegadorPeriodo(titulo, anterior, proximo, voltar) {
  return h('div', { class: 'nav-periodo' },
    h('button', { type: 'button', class: 'seta', 'aria-label': 'Anterior', onclick: anterior }, '‹'),
    h('span', { class: 'nav-titulo' }, titulo),
    h('button', { type: 'button', class: 'seta', 'aria-label': 'Próximo', onclick: proximo }, '›'),
    voltar ? h('button', { type: 'button', class: 'link nav-voltar', onclick: voltar }, 'Voltar para hoje') : null,
  );
}

// Etiquetas Seg Ter Qua... destacando os dias escolhidos.
export function chipsDias(dias) {
  return h('span', { class: 'chips' },
    ORDEM_SEMANA.map((d) =>
      h('span', { class: 'chip' + (dias.includes(d) ? ' ativo' : '') }, NOMES_DIAS_CURTOS[d]),
    ),
  );
}
