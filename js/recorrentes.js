// ============================================================
// recorrentes.js — tarefas que se repetem em dias da semana
//
// Uma tarefa recorrente não tem "feita" própria: guardamos em
// dados.conclusoes, por dia, quais recorrentes foram feitas.
// Assim, a cada dia novo ela volta desmarcada automaticamente.
// ============================================================

import { obterDados, salvar } from './storage.js';
import { hojeISO, diaDaSemana } from './datas.js';
import { limparTags } from './tags.js';

function novoId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function normalizar(campos) {
  const dias = [...new Set((campos.dias || []).map(Number))].sort();
  return {
    titulo: String(campos.titulo || '').trim(),
    horario: campos.horario || '',
    obs: String(campos.obs || '').trim(),
    tags: limparTags(campos.tags), // ids das categorias
    dias,
  };
}

// Lista ordenada por horário (sem horário no fim) e depois por título.
export function listarRecorrentes() {
  return [...obterDados().recorrentes].sort((a, b) => {
    if (a.horario !== b.horario) {
      if (!a.horario) return 1;
      if (!b.horario) return -1;
      return a.horario < b.horario ? -1 : 1;
    }
    return a.titulo.localeCompare(b.titulo, 'pt-BR');
  });
}

export function buscarRecorrente(id) {
  return obterDados().recorrentes.find((r) => r.id === id);
}

export function criarRecorrente(campos) {
  const recorrente = {
    id: novoId(),
    ...normalizar(campos),
    inicio: hojeISO(), // só aparece de hoje em diante
    criadaEm: new Date().toISOString(),
  };
  obterDados().recorrentes.push(recorrente);
  salvar();
  return recorrente;
}

export function editarRecorrente(id, campos) {
  const recorrente = buscarRecorrente(id);
  if (!recorrente) return;
  Object.assign(recorrente, normalizar(campos));
  salvar();
}

export function excluirRecorrente(id) {
  const dados = obterDados();
  dados.recorrentes = dados.recorrentes.filter((r) => r.id !== id);
  // Limpa as marcações de "feita" dessa tarefa
  for (const dia of Object.keys(dados.conclusoes)) {
    dados.conclusoes[dia] = dados.conclusoes[dia].filter((x) => x !== id);
    if (dados.conclusoes[dia].length === 0) delete dados.conclusoes[dia];
  }
  salvar();
}

// Recorrentes que aparecem em um dia (pelo dia da semana).
export function recorrentesDoDia(dia) {
  const semana = diaDaSemana(dia);
  return obterDados().recorrentes.filter((r) => r.dias.includes(semana) && dia >= r.inicio);
}

export function recorrenteFeita(id, dia) {
  const lista = obterDados().conclusoes[dia];
  return Boolean(lista && lista.includes(id));
}

export function alternarRecorrente(id, dia) {
  const conclusoes = obterDados().conclusoes;
  const lista = conclusoes[dia] || [];
  conclusoes[dia] = lista.includes(id) ? lista.filter((x) => x !== id) : [...lista, id];
  if (conclusoes[dia].length === 0) delete conclusoes[dia];
  salvar();
}
