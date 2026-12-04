// ============================================================
// agenda.js — junta tarefas avulsas e recorrentes de um dia
//
// Todas as telas (Home, Hoje, Semana, Mês) usam itensDoDia() para
// saber o que mostrar. Cada "item" tem o mesmo formato, venha de
// uma tarefa avulsa ou de uma recorrente:
//   { tipo: 'avulsa' | 'recorrente', id, titulo, horario, obs, tags,
//     feita, atrasada, dataOrigem }
//
// Regras:
//   - avulsa aparece no dia dela (hoje ou futuro);
//   - em HOJE também aparecem as avulsas atrasadas (dias anteriores,
//     não feitas) e as atrasadas concluídas hoje;
//   - em dias PASSADOS, só aparecem as avulsas concluídas naquele dia;
//   - recorrente aparece nos dias da semana escolhidos.
//
// Ordem: pendentes → (atrasadas primeiro) → por horário →
//        sem horário no fim → feitas por último.
// ============================================================

import { obterDados } from './storage.js';
import { hojeISO } from './datas.js';
import { alternarFeita } from './tarefas.js';
import { recorrentesDoDia, recorrenteFeita, alternarRecorrente } from './recorrentes.js';

export function itensDoDia(dia, hoje = hojeISO()) {
  const itens = [];

  for (const t of obterDados().tarefas) {
    let mostrar = false;
    let atrasada = false;

    if (dia < hoje) {
      // Dia passado: só o que foi concluído naquele dia.
      // (Pendentes "andam" para hoje como atrasadas, sem repetir aqui.)
      mostrar = t.feita && (t.feitaNoDia || t.data) === dia;
    } else {
      mostrar = t.data === dia;
      if (dia === hoje && t.data < hoje) {
        if (!t.feita) {
          mostrar = true;
          atrasada = true;
        } else if (t.feitaNoDia === hoje) {
          mostrar = true;
        }
      }
    }

    if (mostrar) {
      itens.push({
        tipo: 'avulsa',
        id: t.id,
        titulo: t.titulo,
        horario: t.horario,
        obs: t.obs,
        tags: t.tags || [],
        feita: t.feita,
        atrasada,
        dataOrigem: t.data,
      });
    }
  }

  for (const r of recorrentesDoDia(dia)) {
    itens.push({
      tipo: 'recorrente',
      id: r.id,
      titulo: r.titulo,
      horario: r.horario,
      obs: r.obs,
      tags: r.tags || [],
      feita: recorrenteFeita(r.id, dia),
      atrasada: false,
      dataOrigem: dia,
    });
  }

  return itens.sort(compararItens);
}

function compararItens(a, b) {
  // 1. Pendentes primeiro
  if (a.feita !== b.feita) return a.feita ? 1 : -1;
  // 2. Atrasadas primeiro
  if (a.atrasada !== b.atrasada) return a.atrasada ? -1 : 1;
  // 3. Por horário; sem horário vai para o fim
  if (a.horario !== b.horario) {
    if (!a.horario) return 1;
    if (!b.horario) return -1;
    return a.horario < b.horario ? -1 : 1;
  }
  return a.titulo.localeCompare(b.titulo, 'pt-BR');
}

// Marca/desmarca um item, seja avulso ou recorrente.
export function alternarItem(item, dia) {
  if (item.tipo === 'avulsa') alternarFeita(item.id);
  else alternarRecorrente(item.id, dia);
}
