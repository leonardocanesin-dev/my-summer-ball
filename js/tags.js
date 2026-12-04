// ============================================================
// tags.js — categorias (tags) das tarefas
//
// Cada tag: { id, nome, cor }. Ficam em dados.tags.
// Tarefas avulsas e recorrentes guardam uma lista de ids em "tags".
// Uma tarefa pode ter várias tags (ou nenhuma).
// ============================================================

import { obterDados, salvar } from './storage.js';

// Cores disponíveis (funcionam no modo dia e no modo noite)
export const CORES_TAGS = [
  '#4f6df5', // azul
  '#2e9d5b', // verde
  '#d64545', // vermelho
  '#8b5cf6', // roxo
  '#c98a00', // amarelo-escuro
  '#e8720c', // laranja
  '#0e9f9e', // turquesa
  '#db2777', // rosa
];
export const NOMES_CORES = ['azul', 'verde', 'vermelho', 'roxo', 'amarelo', 'laranja', 'turquesa', 'rosa'];

function novoId() {
  return 'tag-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

export function listarTags() {
  return obterDados().tags;
}

export function buscarTag(id) {
  return obterDados().tags.find((t) => t.id === id);
}

// Primeira cor ainda não usada (ou vai repetindo em ciclo)
function proximaCor() {
  const usadas = listarTags().map((t) => t.cor);
  return CORES_TAGS.find((c) => !usadas.includes(c)) || CORES_TAGS[listarTags().length % CORES_TAGS.length];
}

// Cria uma tag. Se já existir uma com o mesmo nome, devolve a existente.
export function criarTag(nome) {
  const limpo = String(nome || '').trim().slice(0, 24);
  if (!limpo) return null;
  const existente = listarTags().find((t) => t.nome.toLowerCase() === limpo.toLowerCase());
  if (existente) return existente;
  const tag = { id: novoId(), nome: limpo, cor: proximaCor() };
  obterDados().tags.push(tag);
  salvar();
  return tag;
}

export function editarTag(id, { nome, cor }) {
  const tag = buscarTag(id);
  if (!tag) return;
  const limpo = String(nome ?? '').trim().slice(0, 24);
  if (limpo) tag.nome = limpo;
  if (cor) tag.cor = cor;
  salvar();
}

// Exclui a tag e tira ela de todas as tarefas (as tarefas continuam).
export function excluirTag(id) {
  const dados = obterDados();
  dados.tags = dados.tags.filter((t) => t.id !== id);
  for (const tarefa of [...dados.tarefas, ...dados.recorrentes]) {
    tarefa.tags = (tarefa.tags || []).filter((x) => x !== id);
  }
  salvar();
}

// Quantas tarefas (avulsas + recorrentes) usam a tag
export function contarUsoDaTag(id) {
  const dados = obterDados();
  return [...dados.tarefas, ...dados.recorrentes].filter((t) => (t.tags || []).includes(id)).length;
}

// Remove ids repetidos ou de tags que não existem mais
export function limparTags(ids) {
  const validos = new Set(listarTags().map((t) => t.id));
  return [...new Set(ids || [])].filter((id) => validos.has(id));
}

// Separa uma lista em grupos por tag, na ordem das tags.
// Uma tarefa com 2 tags aparece nos 2 grupos. Sem tag → grupo "Sem tag" no fim.
// Devolve: [ { tag: {id,nome,cor} | null, itens: [...] } ]
export function agruparPorTags(lista) {
  const grupos = listarTags()
    .map((tag) => ({ tag, itens: lista.filter((i) => (i.tags || []).includes(tag.id)) }))
    .filter((g) => g.itens.length);

  const semTag = lista.filter((i) => !(i.tags || []).some((id) => buscarTag(id)));
  if (semTag.length) grupos.push({ tag: null, itens: semTag });

  return grupos;
}
