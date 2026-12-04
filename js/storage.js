// ============================================================
// storage.js — salvar e ler os dados do navegador
//
// Este é o ÚNICO arquivo que mexe no localStorage. Os outros arquivos
// pedem os dados com obterDados() e mandam gravar com salvar().
//
// Formato salvo (versão 3):
// {
//   versao: 3,
//   tarefas:     [ { id, titulo, data, horario, obs, tags, feita, feitaNoDia, criadaEm } ],  // avulsas
//   recorrentes: [ { id, titulo, horario, obs, tags, dias: [0..6], inicio, criadaEm } ],
//   tags:        [ { id, nome, cor } ],  // ver tags.js
//   conclusoes:  { 'AAAA-MM-DD': [ idDaRecorrente, ... ] }  // recorrentes feitas em cada dia
//   config:      { nome, tema: 'dia'|'noite'|'auto', ultimoBackup, lembreteBackupSemana },
//   clima:       { local, previsao, buscadoEm }  // ver clima.js
// }
//
// Exceção: o <head> do index.html lê só o "tema" direto do localStorage,
// para pintar a tela com a cor certa antes do app carregar (sem piscar).
// ============================================================

import { criarExemplos, criarExemplosRecorrentes, criarExemplosTags, aplicarTagsDeExemplo } from './exemplos.js';

const CHAVE = 'meu-dia:dados';
const VERSAO = 3;

// Os dados ficam em memória nesta variável enquanto o app está aberto.
let dados = null;

// Lê os dados do navegador. Na primeira vez, cria os exemplos.
export function carregar() {
  const texto = localStorage.getItem(CHAVE);

  if (texto) {
    try {
      dados = JSON.parse(texto);
    } catch (erro) {
      // Se o texto salvo estiver corrompido, guardamos uma cópia dele
      // em outra chave (para não perder nada) e começamos do zero.
      localStorage.setItem(CHAVE + ':corrompido', texto);
      dados = null;
    }
  }

  if (!dados) {
    dados = {
      versao: VERSAO,
      tarefas: criarExemplos(),
      recorrentes: criarExemplosRecorrentes(),
      conclusoes: {},
      tags: criarExemplosTags(),
    };
    aplicarTagsDeExemplo(dados);
  }

  migrar();
  salvar();
  return dados;
}

// Atualiza dados salvos por versões antigas do app para o formato atual.
function migrar() {
  if (!Array.isArray(dados.tarefas)) dados.tarefas = [];

  // Versão 1 -> 2: surgem as tarefas recorrentes
  if ((dados.versao || 1) < 2) {
    dados.recorrentes = criarExemplosRecorrentes();
    dados.conclusoes = {};
    dados.versao = 2;
  }

  if (!Array.isArray(dados.recorrentes)) dados.recorrentes = [];
  if (!dados.conclusoes || typeof dados.conclusoes !== 'object') dados.conclusoes = {};

  // Versão 2 -> 3: surgem as tags (com exemplos nas tarefas de exemplo)
  if (dados.versao < 3) {
    if (!Array.isArray(dados.tags)) dados.tags = criarExemplosTags();
    aplicarTagsDeExemplo(dados);
    dados.versao = 3;
  }
  if (!Array.isArray(dados.tags)) dados.tags = [];
  for (const tarefa of [...dados.tarefas, ...dados.recorrentes]) {
    if (!Array.isArray(tarefa.tags)) tarefa.tags = [];
  }

  // Configurações (aba Configurações). Valores padrão para o que faltar.
  dados.config = {
    nome: '',
    tema: 'auto',
    agruparTags: {},             // { hoje: true, semana: false, ... } botão "Separar por tags"
    ultimoBackup: null,          // data ISO do último "Salvar dados"
    lembreteBackupSemana: null,  // segunda-feira em que o lembrete já foi respondido
    ...(dados.config || {}),
  };
}

// Troca TODOS os dados pelos de um backup (aba Configurações → Restaurar).
export function substituirDados(novos) {
  dados = novos;
  migrar();
  salvar();
}

// Grava os dados atuais no navegador.
export function salvar() {
  localStorage.setItem(CHAVE, JSON.stringify(dados));
}

// Devolve os dados em memória (carregados por carregar()).
export function obterDados() {
  return dados;
}
