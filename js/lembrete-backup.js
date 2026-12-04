// ============================================================
// lembrete-backup.js — pergunta de backup toda segunda-feira
//
// Ao abrir o app numa segunda (ou se ele ficar aberto e o dia virar
// para segunda), mostra a janela #dialogo-backup.
// "Salvar agora" ou "Agora não": só pergunta de novo na próxima segunda.
// ============================================================

import { deveLembrarBackup, registrarRespostaLembrete, salvarBackup } from './backup.js';
import { hojeISO } from './datas.js';

const dlg = document.getElementById('dialogo-backup');
let aoMudar = () => {};
let diaDoLembrete = null; // a segunda-feira em que a pergunta apareceu

export function iniciarLembreteBackup(callback) {
  aoMudar = callback;

  dlg.querySelector('[data-sim]').addEventListener('click', async () => {
    registrarRespostaLembrete(diaDoLembrete);
    dlg.close();
    try {
      await salvarBackup();
    } catch {
      // Se falhar, o usuário ainda pode salvar pela aba Configurações
    }
    aoMudar();
  });

  dlg.querySelector('[data-nao]').addEventListener('click', () => {
    registrarRespostaLembrete(diaDoLembrete);
    dlg.close();
  });

  // Tecla Esc (computador) conta como "Agora não"
  dlg.addEventListener('cancel', () => registrarRespostaLembrete(diaDoLembrete));
}

// Mostra a pergunta se for o caso. "hoje" pode ser trocado para testar.
export function verificarLembreteBackup(hoje = hojeISO()) {
  if (document.querySelector('dialog[open]')) return; // já tem uma janela aberta
  if (deveLembrarBackup(hoje)) {
    diaDoLembrete = hoje;
    dlg.showModal();
  }
}
