// ============================================================
// sw.js — service worker: deixa o app abrir mesmo sem internet
//
// Estratégia "rede primeiro": com internet, sempre baixa a versão mais
// nova (e guarda uma cópia). Sem internet, usa a cópia guardada.
// Assim, quando você publicar uma atualização, ela aparece na hora.
//
// Ao criar um arquivo novo no app, adicione-o à lista ARQUIVOS e
// aumente o número da versão em CACHE.
// ============================================================

const CACHE = 'meu-dia-v8';

const ARQUIVOS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/style.css',
  './js/app.js',
  './js/agenda.js',
  './js/backup.js',
  './js/clima.js',
  './js/clima-ui.js',
  './js/componentes.js',
  './js/datas.js',
  './js/dialogos.js',
  './js/exemplos.js',
  './js/lembrete-backup.js',
  './js/preferencias.js',
  './js/recorrentes.js',
  './js/storage.js',
  './js/tags.js',
  './js/tarefas.js',
  './js/telas/config.js',
  './js/telas/home.js',
  './js/telas/hoje.js',
  './js/telas/semana.js',
  './js/telas/mes.js',
  './js/telas/tarefas.js',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

// Instalação: guarda todos os arquivos
self.addEventListener('install', (evento) => {
  evento.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ARQUIVOS)));
  self.skipWaiting();
});

// Ativação: apaga cópias de versões antigas
self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches.keys().then((nomes) =>
      Promise.all(nomes.filter((n) => n !== CACHE).map((n) => caches.delete(n)))
    )
  );
  self.clients.claim();
});

// Cada pedido de arquivo: tenta a rede; se falhar, usa a cópia
self.addEventListener('fetch', (evento) => {
  const pedido = evento.request;
  if (pedido.method !== 'GET' || new URL(pedido.url).origin !== self.location.origin) return;

  evento.respondWith(
    // cache: 'no-cache' = sempre confere no servidor se o arquivo mudou
    fetch(pedido, { cache: 'no-cache' })
      .then((resposta) => {
        const copia = resposta.clone();
        caches.open(CACHE).then((cache) => cache.put(pedido, copia));
        return resposta;
      })
      .catch(() =>
        caches.match(pedido, { ignoreSearch: true }).then((r) => r || caches.match('./index.html'))
      )
  );
});
