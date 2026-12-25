// =====================================================================
//  SERVICE WORKER do "Controle de Gastos - Administrador".
//  VX1: cada versão fica guardada inteira no aparelho (abre na hora, também sem internet).
//  Ao publicar uma versão nova, aumente o número abaixo.
//  Só mexe nos caches que começam com "admin-" (os do app das pessoas ficam). VX1: os do teste começam com "vx1-admin-".
// =====================================================================
const NUMERO = 'x2.3';
// VX1: (se estes dois arquivos não carregarem, esta versão não entra: o navegador tenta de novo na próxima vez que o app abrir)
importScripts('./config.js', './base.js?v=' + NUMERO);
const COMECO = Base.cache;
const VERSAO = COMECO + NUMERO;
// v5: o pedido do 🐞 vai mesmo com o app fechado (quando a internet voltar) e os avisos no celular
try { importScripts('./admin-fundo.js?v=' + NUMERO); } catch (e) { /* sem o segundo plano */ }
const ARQUIVOS = [
  './',
  './index.html',
  './estilo.css',
  './admin.js',
  './config.js',
  './base.js', // VX1
  './instalar.js', // VX2.2
  './trava.js',
  './gravador.js',
  './admin-fundo.js',
  './rel-ponte.js', // v6: relatório do veículo (as telas do app)
  './rel/relatorio.js',
  './rel/pneus.js',
  './rel/exportar.js',
  './rel/rel-app.css',
  './vendor/html2canvas.min.js',
  './vendor/qrcode.js', // v10: QR Code do convite (qrcode-generator, MIT)
  './manifest.webmanifest',
  './icones/icone-192.png',
  './icones/badge-72.png',
  './icones/icone-512.png',
  './icones/icone-maskable-512.png'
];

const MARCA = './esta-versao-ja-vale'; // VX1: guardada quando esta versão começa a valer
self.addEventListener('install', (e) => {
  // cache: 'reload' busca direto da internet (sem cópias velhas guardadas pelo navegador). VX1: com o número da versão no endereço, também
  // não vem uma cópia velha de algum computador da internet no caminho: ou entram todos os arquivos novos, ou a versão não entra.
  e.waitUntil(caches.open(VERSAO).then(async (c) => {
    const soEndereco = !!(await c.match(MARCA)); // VX1: esta mesma versão já vale aqui: o que mudou foi só o config.js (o endereço do servidor)
    await Promise.all(ARQUIVOS.map(async (u) => {
      const r = await fetch(u + '?v=' + NUMERO, { cache: 'reload' });
      if (!r.ok) throw new Error(u + ': ' + r.status);
      await c.put(u, r);
    }));
    if (soEndereco) self.skipWaiting(); // entra sozinha, sem pedir para atualizar
  }));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then(chaves => Promise.all(chaves.filter(k => k.startsWith(COMECO) && k !== VERSAO).map(k => caches.delete(k))))
      .then(() => caches.open(VERSAO)).then(c => c.put(MARCA, new Response('sim')))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('sync', (e) => {
  if (typeof AdminFundo === 'undefined' || e.tag !== AdminFundo.ETIQUETA) return;
  e.waitUntil(AdminFundo.enviarTodos().then(async (r) => {
    if (r.enviados) for (const c of await self.clients.matchAll({ includeUncontrolled: true })) c.postMessage({ tipo: 'pedidosEnviados', enviados: r.enviados });
    if (r.semRede) throw new Error('sem internet: o Android tenta de novo mais tarde');
  }));
});

// v5: chegou um aviso (sem conteúdo): busca o texto no servidor e mostra a notificação
// v7: avisa a página (o teste passo a passo) quando o aviso chega e quando a notificação aparece
async function contarParaPagina(msg, chave) {
  try { if (typeof AdminFundo !== 'undefined') await AdminFundo.gravarConfig(chave, chave === 'ultimoPush' ? msg.em : msg); } catch (x) { /* sem banco */ }
  try { for (const c of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) c.postMessage(msg); } catch (x) { /* sem página aberta */ }
}
self.addEventListener('push', (e) => {
  e.waitUntil((async () => {
    await contarParaPagina({ tipo: 'aviso-chegou', em: Date.now() }, 'ultimoPush');
    let avisos = [];
    try { avisos = (await AdminFundo.buscarAvisos()).avisos || []; } catch (x) { avisos = []; }
    const base = { icon: './icones/icone-192.png', badge: './icones/badge-72.png', vibrate: [120, 60, 120] };
    let titulo = '';
    try {
      if (!avisos.length) {
        // o Chrome sempre mostra alguma notificação para cada aviso recebido
        titulo = '🔔 Controle de Gastos';
        await self.registration.showNotification(titulo, Object.assign({ body: 'Você tem um aviso novo. Toque para abrir.', tag: 'aviso', data: { abrir: '' } }, base));
      } else {
        for (const a of avisos.slice(-5)) {
          titulo = a.titulo || '🔔 Controle de Gastos';
          await self.registration.showNotification(titulo, Object.assign({ body: a.texto || '', tag: (a.tipo || 'aviso') + ':' + (a.em || ''), data: { abrir: a.abrir || '' } }, base));
        }
      }
      await contarParaPagina({ tipo: 'aviso-mostrado', ok: true, titulo, em: Date.now() }, 'ultimaNotificacao');
    } catch (x) {
      await contarParaPagina({ tipo: 'aviso-mostrado', ok: false, erro: String((x && x.message) || x).slice(0, 120), em: Date.now() }, 'ultimaNotificacao');
    }
  })());
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const abrir = (e.notification.data && e.notification.data.abrir) || '';
  e.waitUntil((async () => {
    const lista = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of lista) {
      if (c.url.indexOf(self.registration.scope) === 0) { c.postMessage({ tipo: 'abrir', abrir }); return c.focus(); }
    }
    return self.clients.openWindow('./' + (abrir ? '?abrir=' + encodeURIComponent(abrir) : ''));
  })());
});

self.addEventListener('message', (e) => {
  if (e.data === 'atualizar') self.skipWaiting();
});

// VX1: o navegador não pode ficar 10 minutos com o endereço antigo na memória: ele pergunta aqui toda vez que o app abre
const semMemoria = async (r) => (r && r.ok ? new Response(await r.blob(), { headers: { 'Content-Type': 'application/javascript; charset=utf-8', 'Cache-Control': 'no-store' } }) : r);
// VX1: os arquivos vêm do aparelho (a versão entra inteira na instalação, sem misturar arquivo novo com antigo, e o app abre na hora, mesmo
// com a internet lenta). A versão nova aparece no aviso "Há uma nova versão", como no app das pessoas.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // o servidor nunca passa pelo cache
  const guardada = () => caches.open(VERSAO).then(c => c.match(req, { ignoreSearch: true })).catch(() => null);

  // config.js: sempre tenta o da internet primeiro (para o endereço do servidor valer na hora). Se demorar mais de 2,5 s, usa a cópia guardada.
  if (url.pathname.endsWith('/config.js')) {
    const daRede = fetch(req, { cache: 'no-cache' }).then((resp) => { // (confere com a internet: o navegador guarda por 10 minutos)
      if (resp && resp.ok) { const copia = resp.clone(); e.waitUntil(caches.open(VERSAO).then(c => c.put('./config.js', copia)).catch(() => { /* sem espaço */ })); }
      return resp;
    });
    e.waitUntil(daRede.catch(() => { /* sem internet */ }));
    e.respondWith(guardada().then((g) => {
      if (!g) return daRede;
      return Promise.race([daRede.then(r => (r && r.ok ? r : g)).catch(() => g), new Promise(ok => setTimeout(() => ok(g), 2500))]);
    }).then(semMemoria));
    return;
  }

  e.respondWith(guardada().then(r => r || fetch(req).catch(() => (req.mode === 'navigate' ? caches.open(VERSAO).then(c => c.match('./index.html')).then(x => x || Response.error()) : Response.error()))));
});
