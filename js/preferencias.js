// ============================================================
// preferencias.js — nome do usuário e tema (modo dia/noite)
// ============================================================

import { obterDados, salvar } from './storage.js';

export function obterConfig() {
  return obterDados().config;
}

export function definirNome(nome) {
  obterConfig().nome = String(nome || '').trim().slice(0, 40);
  salvar();
}

// Botão "Separar por tags" — guardado por aba ('hoje', 'semana', 'mes', 'tarefas')
export function estaAgrupado(aba) {
  return Boolean(obterConfig().agruparTags[aba]);
}

export function alternarAgrupado(aba) {
  const config = obterConfig();
  config.agruparTags = { ...config.agruparTags, [aba]: !config.agruparTags[aba] };
  salvar();
}

// tema: 'dia', 'noite' ou 'auto' (segue o modo do celular)
export function definirTema(tema) {
  obterConfig().tema = tema;
  salvar();
  aplicarTema(tema);
}

// Aplica o tema na página. As cores ficam no CSS (procure por data-tema).
export function aplicarTema(tema = obterConfig().tema) {
  document.documentElement.dataset.tema = tema || 'auto';

  // Cor da barra do navegador/sistema acompanha o fundo
  const escuro = tema === 'noite' ||
    (tema !== 'dia' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = escuro ? '#12131a' : '#f4f5fa';
}

// No modo automático, acompanha quando o celular troca de claro/escuro
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => aplicarTema());
