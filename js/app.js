// ============================================================
// app.js — ponto de partida do app
//
// Carrega os dados, controla as abas e redesenha a aba ativa
// sempre que algo muda.
//
// Cada aba tem um arquivo em js/telas/ com uma função render(raiz, ctx):
//   raiz = a <section> da aba;  ctx = funções que as telas podem usar.
// ============================================================

import { carregar } from './storage.js';
import { hojeISO } from './datas.js';
import { iniciarDialogos, abrirDialogoTarefa, abrirDialogoRecorrente } from './dialogos.js';
import * as telaHome from './telas/home.js';
import * as telaHoje from './telas/hoje.js';
import * as telaSemana from './telas/semana.js';
import * as telaMes from './telas/mes.js';
import * as telaTarefas from './telas/tarefas.js';
import * as telaConfig from './telas/config.js';
import { aplicarTema } from './preferencias.js';
import { iniciarLembreteBackup, verificarLembreteBackup } from './lembrete-backup.js';

const TELAS = {
  home: telaHome,
  hoje: telaHoje,
  semana: telaSemana,
  mes: telaMes,
  tarefas: telaTarefas,
  config: telaConfig,
};

// Funções que as telas recebem para pedir coisas ao app
const ctx = {
  atualizar,
  abrirTarefa: (id) => abrirDialogoTarefa(id),
  abrirRecorrente: (id) => abrirDialogoRecorrente(id),
};

let diaExibido = null; // para saber quando o dia virou

// Aba atual, lida do endereço (#home, #hoje...). Padrão: home.
function abaAtual() {
  const aba = location.hash.slice(1);
  return aba in TELAS ? aba : 'home';
}

// Mostra a aba ativa, esconde as outras e redesenha o conteúdo.
function atualizar() {
  diaExibido = hojeISO();
  const aba = abaAtual();

  for (const secao of document.querySelectorAll('.tela')) {
    secao.hidden = secao.dataset.aba !== aba;
  }
  for (const link of document.querySelectorAll('.abas a')) {
    if (link.dataset.aba === aba) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }

  TELAS[aba].render(document.getElementById('tela-' + aba), ctx);

  // Botão "+": some em Configurações
  const botaoNova = document.getElementById('btn-nova');
  botaoNova.hidden = aba === 'config';
  botaoNova.setAttribute('aria-label', aba === 'tarefas' ? 'Nova tarefa recorrente' : 'Nova tarefa');
}

// Botão "+": na aba Tarefas cria recorrente; nas outras, tarefa avulsa.
document.getElementById('btn-nova').addEventListener('click', () => {
  const aba = abaAtual();
  if (aba === 'tarefas') abrirDialogoRecorrente();
  else if (aba === 'mes') abrirDialogoTarefa(null, telaMes.diaSelecionado());
  else abrirDialogoTarefa(null, hojeISO());
});

// Trocar de aba
window.addEventListener('hashchange', (evento) => {
  // Saindo de Configurações: limpa as mensagens de "Salvo ✓" etc.
  if (new URL(evento.oldURL).hash === '#config') telaConfig.aoSair();
  // O pop-up do clima pertence à Home: fecha ao trocar de aba
  const popupClima = document.getElementById('dialogo-clima');
  if (popupClima.open) popupClima.close();
  atualizar();
  window.scrollTo(0, 0);
});

// ---------- Virada do dia ----------
// Se o app ficar aberto de um dia para o outro, redesenha a tela
// (e, se virou segunda-feira, mostra o lembrete de backup).
function conferirVirada() {
  if (hojeISO() !== diaExibido) {
    atualizar();
    verificarLembreteBackup();
  }
}
setInterval(conferirVirada, 60 * 1000);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') conferirVirada();
});

// ---------- Funcionamento offline ----------
// O "service worker" guarda os arquivos do app para abrir sem internet.
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js');
}

// ---------- Início ----------
carregar();
aplicarTema();
iniciarDialogos(atualizar);
iniciarLembreteBackup(atualizar);
atualizar();
verificarLembreteBackup(); // só aparece às segundas
