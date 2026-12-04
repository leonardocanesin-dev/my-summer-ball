// ============================================================
// backup.js — salvar e restaurar todos os dados em um arquivo
//
// O arquivo é um JSON assim:
//   { app: 'meu-dia', formato: 1, exportadoEm: '...', dados: { ...tudo... } }
//
// Lembrete semanal: toda SEGUNDA-FEIRA, ao abrir o app, pergunta se
// quer salvar. Respondendo "Salvar" ou "Agora não", só pergunta de
// novo na segunda seguinte.
// ============================================================

import { obterDados, salvar, substituirDados } from './storage.js';
import { hojeISO, diaDaSemana, paraISO } from './datas.js';

// ---------- Salvar ----------

// Gera o arquivo e entrega para o usuário guardar.
//   - celular (iPhone): abre a folha de compartilhar → "Salvar em Arquivos"
//   - computador: baixa o arquivo na pasta Downloads
// Retorna false se o usuário cancelou.
export async function salvarBackup() {
  const conteudo = JSON.stringify(
    { app: 'meu-dia', formato: 1, exportadoEm: new Date().toISOString(), dados: obterDados() },
    null,
    2,
  );
  const nome = `meu-dia-backup-${hojeISO()}.json`;
  const arquivo = new File([conteudo], nome, { type: 'application/json' });

  const eCelular = window.matchMedia('(pointer: coarse)').matches;
  if (eCelular && navigator.canShare && navigator.canShare({ files: [arquivo] })) {
    try {
      await navigator.share({ files: [arquivo], title: 'Backup My Summer Ball' });
    } catch (erro) {
      if (erro.name === 'AbortError') return false; // fechou sem salvar
      throw erro;
    }
  } else {
    const url = URL.createObjectURL(arquivo);
    const link = document.createElement('a');
    link.href = url;
    link.download = nome;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  obterDados().config.ultimoBackup = new Date().toISOString();
  salvar();
  return true;
}

// ---------- Restaurar ----------

// Lê o texto de um arquivo de backup e confere se é válido.
// Não altera nada ainda: devolve um resumo para o usuário confirmar.
export function lerBackup(texto) {
  let json;
  try {
    json = JSON.parse(texto);
  } catch {
    throw new Error('Este arquivo não é um backup válido.');
  }
  const dados = json && json.app === 'meu-dia' ? json.dados : json;
  if (!dados || !Array.isArray(dados.tarefas)) {
    throw new Error('Este arquivo não é um backup do My Summer Ball.');
  }
  return {
    dados,
    exportadoEm: json.exportadoEm || null,
    tarefas: dados.tarefas.length,
    recorrentes: Array.isArray(dados.recorrentes) ? dados.recorrentes.length : 0,
  };
}

// Substitui os dados atuais pelos do backup.
export function restaurarBackup(dadosDoBackup) {
  substituirDados(dadosDoBackup);
}

// ---------- Lembrete semanal ----------

export function deveLembrarBackup(hoje = hojeISO()) {
  if (diaDaSemana(hoje) !== 1) return false; // só às segundas
  const config = obterDados().config;
  if (config.lembreteBackupSemana === hoje) return false; // já respondeu hoje
  // Já salvou hoje por conta própria? Não precisa lembrar.
  if (config.ultimoBackup && paraISO(new Date(config.ultimoBackup)) >= hoje) return false;
  return true;
}

// Guarda que o lembrete desta segunda já foi respondido.
export function registrarRespostaLembrete(hoje = hojeISO()) {
  obterDados().config.lembreteBackupSemana = hoje;
  salvar();
}
