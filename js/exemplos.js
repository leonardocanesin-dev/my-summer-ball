// ============================================================
// exemplos.js — dados genéricos criados na primeira vez que o app abre
//
// Servem de base para testar. Pode editar ou excluir à vontade:
// depois que os dados existem no navegador, este arquivo não é mais usado.
// ============================================================

import { hojeISO, somarDias } from './datas.js';

// Tarefas avulsas (acontecem uma vez)
export function criarExemplos() {
  const hoje = hojeISO();

  // [titulo, data, horario, observação, já feita?]
  const modelos = [
    ['Revisar a agenda do dia', hoje, '08:00', '', true],
    ['Responder e-mails pendentes', hoje, '09:30', 'Prioridade para os de clientes', false],
    ['Reunião com a equipe', hoje, '14:00', 'Levar os números da semana', false],
    ['Pagar conta de luz', hoje, '17:00', 'Vence hoje', false],
    ['Ir ao mercado', hoje, '19:00', 'Leite, pão, frutas, café', false],
    ['Ligar para marcar consulta', hoje, '', '', false],
    ['Devolver livro emprestado', somarDias(hoje, -1), '', 'Exemplo de tarefa atrasada (era de ontem)', false],
    ['Levar o carro na revisão', somarDias(hoje, 2), '10:00', '', false],
    ['Aniversário da Ana', somarDias(hoje, 5), '', 'Comprar presente antes', false],
    ['Renovar documento', somarDias(hoje, 12), '', '', false],
  ];

  return modelos.map(([titulo, data, horario, obs, feita], i) => ({
    id: 'exemplo-' + (i + 1),
    titulo,
    data,
    horario,
    obs,
    feita,
    feitaNoDia: feita ? hoje : null,
    criadaEm: new Date().toISOString(),
  }));
}

// Tags (categorias) de exemplo
export function criarExemplosTags() {
  return [
    { id: 'tag-trabalho', nome: 'Trabalho', cor: '#4f6df5' },
    { id: 'tag-casa', nome: 'Casa', cor: '#2e9d5b' },
    { id: 'tag-saude', nome: 'Saúde', cor: '#d64545' },
    { id: 'tag-pessoal', nome: 'Pessoal', cor: '#8b5cf6' },
    { id: 'tag-financas', nome: 'Finanças', cor: '#c98a00' },
  ];
}

// Qual tag de exemplo vai em cada tarefa de exemplo (pelo id)
const TAGS_DOS_EXEMPLOS = {
  'exemplo-1': ['tag-trabalho'],          // Revisar a agenda do dia
  'exemplo-2': ['tag-trabalho'],          // Responder e-mails
  'exemplo-3': ['tag-trabalho'],          // Reunião com a equipe
  'exemplo-4': ['tag-financas', 'tag-casa'], // Pagar conta de luz (2 tags)
  'exemplo-5': ['tag-casa'],              // Ir ao mercado
  'exemplo-6': ['tag-saude'],             // Ligar para marcar consulta
  'exemplo-7': ['tag-pessoal'],           // Devolver livro
  'exemplo-8': ['tag-pessoal'],           // Levar o carro na revisão
  'exemplo-9': ['tag-pessoal'],           // Aniversário
  'exemplo-10': ['tag-pessoal'],          // Renovar documento
  'exemplo-rec-1': ['tag-saude'],         // Beber água
  'exemplo-rec-2': ['tag-saude'],         // Caminhada
  'exemplo-rec-3': ['tag-trabalho'],      // Conferir metas
  'exemplo-rec-4': ['tag-casa'],          // Faxina
  'exemplo-rec-5': ['tag-pessoal'],       // Planejar a semana
  'exemplo-rec-6': ['tag-pessoal'],       // Leitura
};

// Coloca as tags de exemplo nas tarefas de exemplo que ainda não têm tag
export function aplicarTagsDeExemplo(dados) {
  for (const tarefa of [...dados.tarefas, ...dados.recorrentes]) {
    if ((!tarefa.tags || !tarefa.tags.length) && TAGS_DOS_EXEMPLOS[tarefa.id]) {
      tarefa.tags = [...TAGS_DOS_EXEMPLOS[tarefa.id]];
    }
  }
}

// Tarefas recorrentes (repetem nos dias da semana escolhidos)
// Dias: 0 = domingo, 1 = segunda ... 6 = sábado
export function criarExemplosRecorrentes() {
  // Começam hoje: dias anteriores não aparecem como "não feitos".
  const inicio = hojeISO();

  // [titulo, horario, dias, observação]
  const modelos = [
    ['Beber água ao acordar', '06:30', [0, 1, 2, 3, 4, 5, 6], ''],
    ['Caminhada', '07:00', [1, 3, 5], '30 minutos'],
    ['Conferir metas da semana', '08:30', [1], ''],
    ['Faxina rápida da casa', '', [6], ''],
    ['Planejar a semana', '19:00', [0], 'Olhar a aba Semana e ajustar'],
    ['Leitura', '21:30', [0, 1, 2, 3, 4, 5, 6], '20 minutos antes de dormir'],
  ];

  return modelos.map(([titulo, horario, dias, obs], i) => ({
    id: 'exemplo-rec-' + (i + 1),
    titulo,
    horario,
    obs,
    dias,
    inicio,
    criadaEm: new Date().toISOString(),
  }));
}
