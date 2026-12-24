// =====================================================================
//  VX1: O QUE A PÁGINA E O SERVICE WORKER TÊM EM COMUM
//  1) Os nomes do que o Administrador guarda neste aparelho. Enquanto é
//     teste, ele mora no mesmo site do de hoje (github.io), e o navegador
//     separa o que é guardado por SITE: com nomes próprios, um nunca mexe
//     no que é do outro. No oficial (config.js sem "TESTE") os nomes são
//     os de sempre: ninguém entra de novo.
//  2) O endereço do servidor (config.js) e se ele é o novo (Supabase) ou
//     o de antes (Apps Script). O Administrador fala com os dois.
// =====================================================================
const Base = (() => {
  const C = typeof CONFIG !== 'undefined' ? CONFIG : {};
  const teste = String(C.TESTE || '').trim(); // ex.: 'VX1'; vazio = o oficial
  const p = teste ? teste.toLowerCase().replace(/[^a-z0-9]/g, '') + '-' : '';

  /** Aceita o endereço inteiro, só o do projeto ("https://abc.supabase.co") ou o da página do painel do Supabase. */
  function servidor() {
    const u = String(C.URL_SERVIDOR || '').trim();
    const m = /^https:\/\/([a-z0-9]{15,})\.supabase\.co\/?$/i.exec(u) || /^https:\/\/supabase\.com\/dashboard\/project\/([a-z0-9]{15,})/i.exec(u);
    if (m) return 'https://' + m[1].toLowerCase() + '.supabase.co/functions/v1/gastos';
    return (/^https:\/\//.test(u) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(u)) ? u : '';
  }
  /** O endereço do servidor mudou no site (config.js) depois que esta página abriu? (no dia da troca, quem está com ele aberto precisa saber) */
  async function mudouEndereco() {
    try {
      const r = await fetch('./config.js', { cache: 'no-cache' });
      const m = r.ok && /^\s*URL_SERVIDOR\s*:\s*(['"])(.*?)\1/m.exec(await r.text());
      return !!m && !!m[2].trim() && m[2].trim() !== String(C.URL_SERVIDOR || '').trim();
    } catch (e) { return false; }
  }

  // o de teste é roxo: ninguém confunde com o de sempre
  if (teste && typeof document !== 'undefined') {
    document.documentElement.classList.add('app-teste');
    const cor = document.querySelector('meta[name="theme-color"]');
    if (cor) cor.content = '#46286b'; // VX2.2: a barra de cima do celular fica da cor do app
  }

  return {
    teste,
    icone: teste ? 'Admin ' + teste : 'Gastos Admin', // o nome embaixo do ícone (manifest.webmanifest)
    banco: p + 'gastos-admin',                        // IndexedDB
    cache: p + 'admin-',                              // as versões guardadas para abrir sem internet (sw.js)
    trava: p + 'admin-envio-pedidos',                 // um envio de pedidos do 🐞 por vez
    chave: (k) => (k === 'adm_tamanho' ? k : p + k),  // localStorage ("Tamanho de tudo" é do computador: vale para os dois)
    servidor, mudouEndereco,
    /** O servidor é o novo (Supabase)? */
    novo: () => /\/functions\/v1\//.test(servidor())
  };
})();
