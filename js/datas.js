// ============================================================
// datas.js — funções de data
//
// Guardamos datas como texto no formato 'AAAA-MM-DD' (ex.: '2026-12-03').
// Assim fica fácil comparar ('2026-12-02' < '2026-12-03') e não temos
// problemas de fuso horário.
// ============================================================

// Hora em que o "dia vira". 0 = meia-noite.
// Se um dia você dormir depois da meia-noite e quiser que o dia só vire
// às 4h, basta trocar para 4.
export const HORA_VIRADA_DO_DIA = 0;

// Índices iguais aos de Date.getDay(): 0 = domingo ... 6 = sábado
export const NOMES_DIAS_CURTOS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

// Ordem de exibição da semana (começando na segunda)
export const ORDEM_SEMANA = [1, 2, 3, 4, 5, 6, 0];

function doisDigitos(n) {
  return String(n).padStart(2, '0');
}

// Converte um objeto Date em 'AAAA-MM-DD' (usando o horário local).
export function paraISO(data) {
  return `${data.getFullYear()}-${doisDigitos(data.getMonth() + 1)}-${doisDigitos(data.getDate())}`;
}

// Converte 'AAAA-MM-DD' em Date (meia-noite, horário local).
export function deISO(iso) {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(a, m - 1, d);
}

// Retorna a data de "hoje", já considerando HORA_VIRADA_DO_DIA.
export function hojeISO(agora = new Date()) {
  const ajustada = new Date(agora.getTime() - HORA_VIRADA_DO_DIA * 60 * 60 * 1000);
  return paraISO(ajustada);
}

// Hora atual no formato 'HH:MM' (para comparar com o horário das tarefas).
export function horaAtual(agora = new Date()) {
  return `${doisDigitos(agora.getHours())}:${doisDigitos(agora.getMinutes())}`;
}

// Soma (ou subtrai) dias de uma data 'AAAA-MM-DD'.
export function somarDias(iso, dias) {
  const d = deISO(iso);
  d.setDate(d.getDate() + dias);
  return paraISO(d);
}

// 0 = domingo ... 6 = sábado
export function diaDaSemana(iso) {
  return deISO(iso).getDay();
}

// Segunda-feira da semana de uma data.
export function inicioDaSemana(iso) {
  const deslocamento = (diaDaSemana(iso) + 6) % 7; // segunda = 0
  return somarDias(iso, -deslocamento);
}

// Quantos dias tem um mês (mes de 0 a 11).
export function diasNoMes(ano, mes) {
  return new Date(ano, mes + 1, 0).getDate();
}

// 'Dezembro de 2026'
export function nomeDoMes(ano, mes) {
  const texto = new Date(ano, mes, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

// '2026-12-03' -> 'Quinta-feira, 3 de dezembro'
export function dataPorExtenso(iso) {
  const texto = deISO(iso).toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

// '2026-12-03' -> '03/12'
export function dataCurta(iso) {
  const [, m, d] = iso.split('-');
  return `${d}/${m}`;
}
