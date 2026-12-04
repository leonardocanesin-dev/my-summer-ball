// ============================================================
// telas/home.js — aba HOME
//
// Cabeçalho com saudação (com o nome do usuário) e o tempo agora
// (toque para ver o dia). Depois: progresso de hoje, próxima tarefa
// e atrasos. O espaço no fim (#home-extras) fica reservado para novos cartões.
// ============================================================

import { h, barraProgresso, criarItem } from '../componentes.js';
import { itensDoDia } from '../agenda.js';
import { hojeISO, horaAtual, dataPorExtenso } from '../datas.js';
import { obterConfig } from '../preferencias.js';
import { chipClima } from '../clima-ui.js';

function saudacao() {
  const hora = new Date().getHours();
  if (hora < 12) return 'Bom dia';
  if (hora < 18) return 'Boa tarde';
  return 'Boa noite';
}

export function render(raiz, ctx) {
  const hoje = hojeISO();
  const itens = itensDoDia(hoje, hoje);
  const pendentes = itens.filter((i) => !i.feita);
  const feitas = itens.length - pendentes.length;
  const atrasadas = pendentes.filter((i) => i.atrasada);
  const opcoes = { dia: hoje, hoje, compacto: true, ctx };
  const nome = obterConfig().nome;

  // Próxima: a primeira pendente com horário a partir de agora;
  // se não houver, a primeira sem horário.
  const agora = horaAtual();
  const proxima =
    pendentes.find((i) => !i.atrasada && i.horario && i.horario >= agora) ||
    pendentes.find((i) => !i.atrasada && !i.horario);

  let textoHoje;
  if (!itens.length) textoHoje = 'Nada marcado para hoje.';
  else if (!pendentes.length) textoHoje = 'Tudo feito por hoje!';
  else textoHoje = `${pendentes.length} pendente${pendentes.length > 1 ? 's' : ''} · ${feitas} concluída${feitas === 1 ? '' : 's'}`;

  raiz.replaceChildren(
    h('header', { class: 'topo topo-home' },
      h('div', { class: 'topo-linha' },
        h('div', { class: 'topo-textos' },
          h('h1', {}, nome ? `${saudacao()}, ${nome}` : saudacao()),
          h('p', { class: 'data' }, dataPorExtenso(hoje)),
        ),
        chipClima(ctx),
      ),
    ),

    // Cartão: resumo de hoje
    h('section', { class: 'cartao' },
      h('h2', {}, 'Hoje'),
      h('p', { class: 'cartao-destaque' }, textoHoje),
      barraProgresso(feitas, itens.length),
      h('button', { type: 'button', class: 'link', onclick: () => { location.hash = '#hoje'; } }, 'Ver lista de hoje →'),
    ),

    // Cartão: próxima tarefa
    proxima
      ? h('section', { class: 'cartao' },
          h('h2', {}, 'Próxima'),
          h('ul', { class: 'lista' }, criarItem(proxima, opcoes)),
        )
      : null,

    // Cartão: atrasos
    atrasadas.length
      ? h('section', { class: 'cartao alerta' },
          h('h2', {}, `Atrasos (${atrasadas.length})`),
          h('ul', { class: 'lista' }, atrasadas.map((i) => criarItem(i, opcoes))),
        )
      : h('section', { class: 'cartao ok' },
          h('h2', {}, 'Atrasos'),
          h('p', { class: 'cartao-texto' }, 'Nenhuma tarefa atrasada.'),
        ),

    // Espaço reservado para próximos cartões da Home
    h('div', { id: 'home-extras' }),
  );
}
