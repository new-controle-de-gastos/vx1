// =====================================================================
//  SERVICE WORKER — permite abrir o app sem internet.
//  Ao publicar uma versão nova dos arquivos, aumente o número abaixo.
// =====================================================================
const NUMERO = 'x1.2';
// VX1: o app de teste mora no mesmo site do app de hoje: o que ele guarda tem outro começo de nome ('vx1-app-'), e um não apaga o do
// outro. (Se estes dois arquivos não carregarem, esta versão não entra: o navegador tenta de novo na próxima vez que o app abrir.)
importScripts('./config.js', './base.js?v=' + NUMERO);
const COMECO = Base.cache;
const VERSAO = COMECO + NUMERO;
// V12: o envio dos pedidos de melhoria continua aqui, mesmo com o app fechado (quando a internet voltar)
try { importScripts('./pedidos-fundo.js?v=' + NUMERO); } catch (e) { /* sem o envio em segundo plano */ }
const ARQUIVOS = [
  './',
  './index.html',
  './estilo.css',
  './config.js',
  './base.js', // VX1
  './trava.js',
  './banco.js',
  './rascunho.js', // v17
  './api.js',
  './instalar.js', // v17
  './gravador.js',
  './fotos.js',
  './qr.js',
  './qr-worker.js',
  './vendor/jsQR.js',
  './camera.js',
  './visor.js',
  './recorte.js',
  './sincronizacao.js',
  './veiculos.js',
  './grupos.js',
  './relatorio.js',
  './pneus.js',
  './lugares.js',
  './radar.js',
  './contas-fixas.js', // v20
  './calendario.js', // v20
  './vendor/leaflet.js',
  './vendor/leaflet.css',
  './exportar.js',
  './relatorio-lanc.js', // v19
  './melhorias.js',
  './video.js', // v26 (o vídeo em si NÃO entra aqui: só é baixado quando a pessoa quer assistir)
  './historico.js', // v26
  './pedidos-fundo.js',
  './vendor/html2canvas.min.js',
  './app.js',
  './manifest.webmanifest',
  './icones/icone-192.png',
  './icones/icone-512.png',
  './icones/icone-maskable-512.png'
];

const MARCA = './esta-versao-ja-vale'; // VX1: guardada quando esta versão começa a valer
// VX1: a primeira publicação (x1) não sabe trocar de versão sozinha para quem só abriu o link e ainda não entrou na conta (o aviso "Há uma nova
// versão" fica na tela inicial). Nesse caso esta versão entra e abre a página de novo. Com a conta aberta nada muda: aparece o aviso, como sempre.
let abrirDeNovo = false;
function ninguemEntrou() {
  const ler = new Promise((ok) => {
    try {
      const r = indexedDB.open(Base.banco);
      r.onupgradeneeded = () => { try { r.transaction.abort(); } catch (e) { /* segue */ } }; // o banco não existe: quem cria é o app
      r.onerror = r.onblocked = () => ok(false);
      r.onsuccess = () => {
        const db = r.result;
        try {
          const q = db.transaction('config').objectStore('config').get('perfil');
          q.onsuccess = () => { ok(!(q.result && q.result.valor && q.result.valor.token)); db.close(); };
          q.onerror = () => { ok(false); db.close(); };
        } catch (e) { ok(false); db.close(); }
      };
    } catch (e) { ok(false); }
  });
  return Promise.race([ler, new Promise(ok => setTimeout(() => ok(false), 3000))]);
}
async function abrirPaginasDeNovo() {
  for (const c of await self.clients.matchAll({ type: 'window' })) { try { c.navigate(c.url).catch(() => { /* na próxima vez que abrir */ }); } catch (e) { /* idem */ } }
}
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
    abrirDeNovo = !!self.registration.active && await caches.has(COMECO + 'x1') && await ninguemEntrou();
    if (soEndereco || abrirDeNovo) self.skipWaiting(); // entra sozinha, sem pedir para atualizar
  }));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      // V8: apaga só as versões antigas deste app (o app do administrador tem o cache dele, 'admin-...')
      .then(chaves => Promise.all(chaves.filter(k => k !== VERSAO && k.indexOf(COMECO) === 0).map(k => caches.delete(k))))
      .then(() => caches.open(VERSAO)).then(c => c.put(MARCA, new Response('sim')))
      .then(() => self.clients.claim())
      .then(() => { if (abrirDeNovo) return abrirPaginasDeNovo(); })
  );
});

self.addEventListener('sync', (e) => {
  if (typeof PedidosFundo === 'undefined' || e.tag !== PedidosFundo.ETIQUETA) return;
  e.waitUntil(PedidosFundo.enviarTodos().then(async (r) => {
    if (r.enviados) {
      for (const c of await self.clients.matchAll({ includeUncontrolled: true })) c.postMessage({ tipo: 'pedidosEnviados', enviados: r.enviados });
    }
    if (r.semRede) throw new Error('sem internet: o Android tenta de novo mais tarde');
  }));
});

self.addEventListener('message', (e) => {
  if (e.data === 'atualizar') self.skipWaiting();
});

// VX1: o navegador não pode ficar 10 minutos com o endereço antigo na memória: ele pergunta aqui toda vez que o app abre
const semMemoria = async (r) => (r && r.ok ? new Response(await r.blob(), { headers: { 'Content-Type': 'application/javascript; charset=utf-8', 'Cache-Control': 'no-store' } }) : r);
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // o servidor nunca passa pelo cache

  // config.js: sempre tenta a versão da internet primeiro (para o endereço do servidor valer na hora).
  // v17: com sinal fraco a internet pode demorar muito; depois de 2,5 s usa a cópia guardada (e a da internet,
  // quando chegar, fica guardada para a próxima vez). Sem cópia guardada, espera a internet.
  if (url.pathname.endsWith('/config.js')) {
    const daRede = fetch(req, { cache: 'no-cache' }).then(resp => { // VX1: confere com a internet (o navegador guardava por 10 minutos)
      if (resp && resp.ok) {
        const copia = resp.clone();
        caches.open(VERSAO).then(c => c.put('./config.js', copia));
      }
      return resp;
    });
    e.waitUntil(daRede.catch(() => {}));
    e.respondWith(caches.match(req, { ignoreSearch: true }).then((guardada) => {
      if (!guardada) return daRede;
      const espera = new Promise(ok => setTimeout(() => ok(guardada), 2500));
      return Promise.race([daRede.then(r => (r && r.ok ? r : guardada)).catch(() => guardada), espera]);
    }).then(semMemoria));
    return;
  }

  // demais arquivos: primeiro do aparelho (funciona sem internet)
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(r => r || fetch(req).catch(() => {
      if (req.mode === 'navigate') return caches.match('./index.html');
      return Response.error();
    }))
  );
});
