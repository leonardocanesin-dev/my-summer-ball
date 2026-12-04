// ============================================================
// tarefas.js — criar, editar, concluir e excluir tarefas avulsas
//
// Toda função que altera algo chama salvar() no final, para que a
// mudança sobreviva a fechar e abrir o navegador.
// ============================================================

import { obterDados, salvar } from './storage.js';
import { hojeISO } from './datas.js';
import { limparTags } from './tags.js';

// Gera um identificador único simples (data atual + parte aleatória).
function novoId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// Limpa e padroniza os campos vindos do formulário.
function normalizar(campos) {
  return {
    titulo: String(campos.titulo || '').trim(),
    data: campos.data || hojeISO(),
    horario: campos.horario || '',
    obs: String(campos.obs || '').trim(),
    tags: limparTags(campos.tags), // ids das categorias
  };
}

export function buscarTarefa(id) {
  return obterDados().tarefas.find((t) => t.id === id);
}

export function criarTarefa(campos) {
  const tarefa = {
    id: novoId(),
    ...normalizar(campos),
    feita: false,
    feitaNoDia: null,
    criadaEm: new Date().toISOString(),
  };
  obterDados().tarefas.push(tarefa);
  salvar();
  return tarefa;
}

export function editarTarefa(id, campos) {
  const tarefa = buscarTarefa(id);
  if (!tarefa) return;
  Object.assign(tarefa, normalizar(campos));
  salvar();
}

// Marca como feita (ou desmarca). Guardamos em qual dia foi concluída
// para que uma tarefa atrasada concluída hoje continue aparecendo hoje.
export function alternarFeita(id) {
  const tarefa = buscarTarefa(id);
  if (!tarefa) return;
  tarefa.feita = !tarefa.feita;
  tarefa.feitaNoDia = tarefa.feita ? hojeISO() : null;
  salvar();
}

export function excluirTarefa(id) {
  const dados = obterDados();
  dados.tarefas = dados.tarefas.filter((t) => t.id !== id);
  salvar();
}
