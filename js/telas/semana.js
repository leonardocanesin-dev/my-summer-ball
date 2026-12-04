// ============================================================
// telas/semana.js — aba SEMANA
//
// Lista breve dos 7 dias (segunda a domingo), com setas para
// ver a semana anterior ou a próxima.
// ============================================================

import { h, listaDeItens, navegadorPeriodo, interruptor } from '../componentes.js';
import { itensDoDia } from '../agenda.js';
import { hojeISO, somarDias, inicioDaSemana, diaDaSemana, dataCurta, NOMES_DIAS_CURTOS } from '../datas.js';
import { estaAgrupado, alternarAgrupado } from '../preferencias.js';

// Segunda-feira da semana exibida (null = semana atual)
let inicio = null;

export function render(raiz, ctx) {
  const hoje = hojeISO();
  const semanaAtual = inicioDaSemana(hoje);
  const segunda = inicio || semanaAtual;
  const domingo = somarDias(segunda, 6);

  const mudar = (dias) => {
    inicio = somarDias(segunda, dias);
    ctx.atualizar();
  };

  const dias = Array.from({ length: 7 }, (_, i) => somarDias(segunda, i));
  const agrupar = estaAgrupado('semana');

  raiz.replaceChildren(
    h('header', { class: 'topo' },
      h('h1', {}, 'Semana'),
      navegadorPeriodo(
        `${dataCurta(segunda)} – ${dataCurta(domingo)}`,
        () => mudar(-7),
        () => mudar(7),
        segunda !== semanaAtual ? () => { inicio = null; ctx.atualizar(); } : null,
      ),
      h('div', { class: 'linha-opcoes' },
        interruptor('Separar por tags', agrupar, () => { alternarAgrupado('semana'); ctx.atualizar(); }),
      ),
    ),
    ...dias.map((dia) => blocoDoDia(dia, hoje, ctx, agrupar)),
  );
}

function blocoDoDia(dia, hoje, ctx, agrupar) {
  const itens = itensDoDia(dia, hoje);
  const feitas = itens.filter((i) => i.feita).length;

  return h('section', { class: 'dia' + (dia === hoje ? ' dia-hoje' : '') + (dia < hoje ? ' dia-passado' : '') },
    h('h2', { class: 'dia-titulo' },
      `${NOMES_DIAS_CURTOS[diaDaSemana(dia)]}, ${dataCurta(dia)}`,
      dia === hoje ? h('span', { class: 'badge' }, 'Hoje') : null,
      h('span', { class: 'dia-contagem' }, itens.length ? `${feitas}/${itens.length}` : ''),
    ),
    listaDeItens(itens, { dia, hoje, compacto: true, ctx }, 'Sem tarefas', agrupar),
  );
}
