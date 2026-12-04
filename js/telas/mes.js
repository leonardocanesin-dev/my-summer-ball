// ============================================================
// telas/mes.js — aba MÊS
//
// Calendário do mês com a quantidade de tarefas pendentes em cada
// dia. Tocando num dia, a lista breve dele aparece logo abaixo.
// ============================================================

import { h, listaDeItens, navegadorPeriodo, interruptor } from '../componentes.js';
import { itensDoDia } from '../agenda.js';
import { hojeISO, diasNoMes, nomeDoMes, dataPorExtenso, deISO, paraISO } from '../datas.js';
import { estaAgrupado, alternarAgrupado } from '../preferencias.js';

// Mês exibido e dia selecionado (null = mês atual / hoje)
let ano = null;
let mes = null; // 0 a 11
let selecionado = null;

// Usado pelo botão "+" para já sugerir o dia selecionado.
export function diaSelecionado() {
  return selecionado || hojeISO();
}

export function render(raiz, ctx) {
  const hoje = hojeISO();
  const dataHoje = deISO(hoje);
  if (ano === null) {
    ano = dataHoje.getFullYear();
    mes = dataHoje.getMonth();
  }
  const eMesAtual = ano === dataHoje.getFullYear() && mes === dataHoje.getMonth();

  // Se o dia selecionado não é deste mês, escolhe hoje (ou o dia 1)
  const prefixo = paraISO(new Date(ano, mes, 1)).slice(0, 7);
  if (!selecionado || !selecionado.startsWith(prefixo)) {
    selecionado = eMesAtual ? hoje : `${prefixo}-01`;
  }

  const mudarMes = (delta) => {
    const nova = new Date(ano, mes + delta, 1);
    ano = nova.getFullYear();
    mes = nova.getMonth();
    selecionado = null;
    ctx.atualizar();
  };

  const itensSelecionado = itensDoDia(selecionado, hoje);
  const agrupar = estaAgrupado('mes');

  raiz.replaceChildren(
    h('header', { class: 'topo' },
      h('h1', {}, 'Mês'),
      navegadorPeriodo(
        nomeDoMes(ano, mes),
        () => mudarMes(-1),
        () => mudarMes(1),
        eMesAtual ? null : () => { ano = null; selecionado = null; ctx.atualizar(); },
      ),
      h('div', { class: 'linha-opcoes' },
        interruptor('Separar por tags', agrupar, () => { alternarAgrupado('mes'); ctx.atualizar(); }),
      ),
    ),
    calendario(hoje, ctx),
    h('section', { class: 'dia' },
      h('h2', { class: 'dia-titulo' }, dataPorExtenso(selecionado)),
      listaDeItens(itensSelecionado, { dia: selecionado, hoje, compacto: true, ctx }, 'Sem tarefas neste dia', agrupar),
    ),
  );
}

function calendario(hoje, ctx) {
  const celulas = [];

  // Cabeçalho: segunda a domingo
  for (const letra of ['S', 'T', 'Q', 'Q', 'S', 'S', 'D']) {
    celulas.push(h('span', { class: 'cal-semana', 'aria-hidden': 'true' }, letra));
  }

  // Espaços vazios antes do dia 1 (para cair no dia da semana certo)
  const vazios = (new Date(ano, mes, 1).getDay() + 6) % 7;
  for (let i = 0; i < vazios; i++) celulas.push(h('span'));

  for (let d = 1; d <= diasNoMes(ano, mes); d++) {
    const dia = paraISO(new Date(ano, mes, d));
    const itens = itensDoDia(dia, hoje);
    const pendentes = itens.filter((i) => !i.feita).length;

    let marca = '';
    if (pendentes) marca = String(pendentes);
    else if (itens.length) marca = '✓';

    const classes = ['cal-dia'];
    if (dia === hoje) classes.push('hoje');
    if (dia === selecionado) classes.push('selecionado');
    if (itens.length && !pendentes) classes.push('completo');
    if (pendentes && dia < hoje) classes.push('pendente-passado');

    celulas.push(
      h('button', {
        type: 'button',
        class: classes.join(' '),
        'aria-label': `${dataPorExtenso(dia)}: ${pendentes} pendentes`,
        onclick: () => { selecionado = dia; ctx.atualizar(); },
      },
        h('span', { class: 'cal-num' }, String(d)),
        h('span', { class: 'cal-qtd' }, marca),
      ),
    );
  }

  return h('div', { class: 'calendario' }, celulas);
}
