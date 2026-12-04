// ============================================================
// telas/hoje.js — aba HOJE
//
// Lista completa do dia: avulsas, recorrentes e atrasadas.
// Botão "Separar por tags" agrupa a lista por categoria.
// ============================================================

import { h, barraProgresso, listaDeItens, interruptor } from '../componentes.js';
import { itensDoDia } from '../agenda.js';
import { hojeISO, dataPorExtenso } from '../datas.js';
import { estaAgrupado, alternarAgrupado } from '../preferencias.js';

export function render(raiz, ctx) {
  const hoje = hojeISO();
  const itens = itensDoDia(hoje, hoje);
  const feitas = itens.filter((i) => i.feita).length;
  const agrupar = estaAgrupado('hoje');

  raiz.replaceChildren(
    h('header', { class: 'topo' },
      h('h1', {}, 'Hoje'),
      h('p', { class: 'data' }, dataPorExtenso(hoje)),
      barraProgresso(feitas, itens.length),
      h('div', { class: 'linha-opcoes' },
        h('p', { class: 'resumo' }, itens.length ? `${feitas} de ${itens.length} concluídas` : ''),
        interruptor('Separar por tags', agrupar, () => { alternarAgrupado('hoje'); ctx.atualizar(); }),
      ),
    ),
    listaDeItens(itens, { dia: hoje, hoje, ctx }, 'Nada para hoje. Toque em + para adicionar uma tarefa.', agrupar),
  );
}
