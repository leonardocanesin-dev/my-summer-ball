// ============================================================
// telas/tarefas.js — aba TAREFAS
//
// Lista das tarefas RECORRENTES, mostrando em quais dias da semana
// cada uma se repete e suas tags. Toque numa para editar; "+" cria.
// Botão "Separar por tags" agrupa por categoria.
// ============================================================

import { h, chipsDias, etiquetasTags, tituloGrupo, interruptor } from '../componentes.js';
import { listarRecorrentes } from '../recorrentes.js';
import { agruparPorTags } from '../tags.js';
import { estaAgrupado, alternarAgrupado } from '../preferencias.js';

const UM_DIA = ['Todo domingo', 'Toda segunda', 'Toda terça', 'Toda quarta', 'Toda quinta', 'Toda sexta', 'Todo sábado'];

// Texto curto que resume os dias: "Todos os dias", "Dias úteis", "Toda segunda"...
function resumoDias(dias) {
  const chave = [...dias].sort().join(',');
  if (chave === '0,1,2,3,4,5,6') return 'Todos os dias';
  if (chave === '1,2,3,4,5') return 'Dias úteis';
  if (chave === '0,6') return 'Fim de semana';
  if (dias.length === 1) return UM_DIA[dias[0]];
  return `${dias.length}x por semana`;
}

function linha(r, ctx) {
  return h('li', { class: 'item item-recorrente' },
    h('button', { type: 'button', class: 'corpo', onclick: () => ctx.abrirRecorrente(r.id) },
      h('span', { class: 'textos' },
        h('span', { class: 'titulo' }, r.titulo),
        h('span', { class: 'obs' }, [resumoDias(r.dias), r.obs].filter(Boolean).join(' · ')),
        chipsDias(r.dias),
        etiquetasTags(r.tags),
      ),
      r.horario ? h('span', { class: 'hora' }, r.horario) : null,
    ),
  );
}

export function render(raiz, ctx) {
  const lista = listarRecorrentes();
  const agrupar = estaAgrupado('tarefas');

  let conteudo;
  if (!lista.length) {
    conteudo = h('p', { class: 'vazio' }, 'Nenhuma tarefa recorrente ainda. Toque em + para criar.');
  } else if (agrupar) {
    conteudo = h('div', { class: 'grupos' },
      agruparPorTags(lista).map(({ tag, itens }) => [
        tituloGrupo(tag, itens.length),
        h('ul', { class: 'lista' }, itens.map((r) => linha(r, ctx))),
      ]),
    );
  } else {
    conteudo = h('ul', { class: 'lista' }, lista.map((r) => linha(r, ctx)));
  }

  raiz.replaceChildren(
    h('header', { class: 'topo' },
      h('h1', {}, 'Tarefas'),
      h('p', { class: 'data' }, 'Tarefas que se repetem toda semana'),
      h('div', { class: 'linha-opcoes' },
        interruptor('Separar por tags', agrupar, () => { alternarAgrupado('tarefas'); ctx.atualizar(); }),
      ),
    ),
    conteudo,
  );
}
