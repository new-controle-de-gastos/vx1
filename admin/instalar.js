// =====================================================================
//  A PRIMEIRA ENTRADA DO ADMINISTRADOR NO CELULAR (Android)
//  VX2.3: as mesmas regras do app das pessoas (app/instalar.js e app/permissoes.js):
//  - Fora do Chrome (outro navegador, dentro de outro app ou instalado por outro navegador): não dá para usar. Aparece só o caminho
//    para o Chrome.
//  - No Chrome, sem instalar: o quadro com o botão (ou o passo a passo) e, depois de entrar, o lembrete no Início.
//  No computador e no iPhone não muda nada.
// =====================================================================
const InstalarAdm = (() => {
  let prompt = null;   // o "Instalar" do Chrome (beforeinstallprompt)
  let ja = false;      // o Chrome diz que ele já está instalado neste celular
  let andando = false; // tocou em "Instalar": o Chrome está preparando
  let adiado = false;  // "Lembrar mais tarde" (até abrir de novo)
  let fechou = false;  // "Agora não", na tela de entrar
  const ouvintes = [];
  const avisar = () => ouvintes.forEach((fn) => { try { fn(); } catch (e) { /* segue */ } });
  const ua = () => navigator.userAgent || '';
  const esc = (t) => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function instalado() { try { return window.matchMedia('(display-mode: standalone)').matches; } catch (e) { return false; } }
  /** Dentro de outro app (Instagram, Facebook…). */
  function deDentro() {
    const u = ua();
    if (/Instagram/i.test(u)) return 'Instagram';
    if (/FBAN|FBAV|FB_IAB|FB4A/i.test(u)) return 'Facebook';
    if (/musical_ly|TikTok|BytedanceWebview/i.test(u)) return 'TikTok';
    if (/\bLine\//i.test(u)) return 'Line';
    return /; wv\)/.test(u) ? 'outro app' : '';
  }
  /** O nome do navegador que não é o Chrome ('' = é o Chrome). */
  function outroNavegador() {
    const u = ua();
    const nomes = [[/SamsungBrowser/i, 'Samsung Internet'], [/EdgA\//i, 'Microsoft Edge'], [/OPR\/|OPX\/|Opera/i, 'Opera'], [/Firefox\//i, 'Firefox'],
      [/YaBrowser/i, 'Yandex'], [/UCBrowser/i, 'UC Browser'], [/MiuiBrowser/i, 'navegador da Xiaomi'], [/HuaweiBrowser/i, 'navegador da Huawei'],
      [/HeyTapBrowser/i, 'navegador da Oppo'], [/VivoBrowser/i, 'navegador da Vivo'], [/DuckDuckGo/i, 'DuckDuckGo']];
    for (const [re, nome] of nomes) if (re.test(u)) return nome;
    // os que se apresentam como Chrome no texto, mas dizem o próprio nome nas "marcas" (ex.: Brave)
    const uad = navigator.userAgentData, marcas = (uad && Array.isArray(uad.brands)) ? uad.brands.map(b => b.brand).join(' | ') : '';
    const m = /Samsung|Edge|Opera|Brave|Yandex|DuckDuckGo|Vivaldi|Kiwi|Mi Browser|Huawei/i.exec(marcas);
    return m ? (m[0] === 'Samsung' ? 'Samsung Internet' : m[0]) : '';
  }
  /** 'nada' (instalado, computador ou iPhone), 'outro' (não é o Chrome), 'ja' (instalado, mas aberto no navegador), 'botao' (dá para instalar com um toque) ou 'menu'. */
  function situacao() {
    if (!/Android/i.test(ua())) return 'nada';
    if (deDentro() || outroNavegador()) return 'outro';
    if (instalado()) return 'nada';
    if (ja) return 'ja';
    return prompt ? 'botao' : 'menu';
  }
  // nesses navegadores, a página não se oferece para instalar (a ficha do app sai antes de o navegador ler)
  if (situacao() === 'outro') { const ficha = document.querySelector('link[rel="manifest"]'); if (ficha) ficha.remove(); }

  const endereco = () => new URL('./', location.href).href;
  function linkChrome() {
    const u = new URL(endereco()), reserva = 'https://play.google.com/store/apps/details?id=com.android.chrome';
    return `intent://${u.host}${u.pathname}#Intent;scheme=${u.protocol.replace(':', '')};package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(reserva)};end`;
  }
  const ico = (c) => `<span class="ico">${c}</span>`;
  const lista = (passos) => `<ol>${passos.map(p => `<li>${p}</li>`).join('')}</ol>`;
  const NO_ICONE = `Abra pelo ícone <b>${Base.icone}</b> na tela do celular`;
  const PASSOS = [
    `Toque em ${ico('⋮')} (no alto, à direita). Se aparecer <b>Abrir no Chrome</b>, toque nele e depois em ${ico('⋮')} de novo`,
    'Toque em <b>Instalar e criar atalho</b> (ou <b>Adicionar à tela inicial</b>) e escolha <b>Instalar</b>. Não escolha <b>Criar atalho</b>',
    NO_ICONE
  ];
  const TITULO = '<h3>📲 Instale o app no celular</h3><p class="sub">Fica com ícone na tela, abre sem a barra do navegador em cima e entra com a biometria.</p>';
  const AGORA_NAO = '<button class="depois" type="button" data-inst="agora-nao">Agora não</button>';

  /** A tela inteira de quem abriu fora do Chrome: só "Abrir no Chrome" e o que fazer sem o Chrome. */
  function telaSoChrome() {
    const app = deDentro();
    const onde = app ? (app === 'outro app' ? 'dentro de outro app' : `dentro do <b>${esc(app)}</b>`) : `no <b>${esc(outroNavegador())}</b>`;
    return '<div class="inst so-chrome"><h3>Abra pelo Google Chrome</h3>' +
      (instalado() ? `<p class="sub">Este ícone foi criado pelo <b>${esc(outroNavegador() || 'outro app')}</b>, e por ele o app não funciona direito. Abra no Chrome, instale por lá e depois apague este ícone.</p>`
        : `<p class="sub">O link abriu ${onde}, e por aqui o app não instala direito.</p>`) +
      `<a class="botao verde" href="${esc(linkChrome())}">Abrir no Chrome</a>` +
      '<div class="nao-abriu">Não abriu? <button type="button" data-inst="copiar">Copie o link</button>, abra o Chrome e cole na barra de endereço.</div>' +
      '<div class="sem-chrome"><h4>Não tem o Chrome?</h4>' +
      lista(['Abra a <b>Play Store</b>, procure por <b>Google Chrome</b> e instale. É grátis.', 'Quando terminar, volte a esta página e toque em <b>Abrir no Chrome</b>.']) + '</div></div>';
  }
  /** O cartão da tela de entrar. */
  function cartaoEntrar() {
    const s = situacao();
    if (s === 'outro') return telaSoChrome();
    if (s === 'nada' || fechou) return '';
    if (s === 'ja') return `<div class="inst ok"><h3>✅ O app já está no seu celular</h3><p class="sub">Feche esta página e abra pelo ícone <b>${Base.icone}</b> na tela do celular. Se um ícone abre com uma barra em cima, ele é só um atalho: apague e use o outro.</p></div>`;
    if (andando) return `<div class="inst ok"><h3>📲 Instalando…</h3><p class="sub">Leva alguns segundos. ${NO_ICONE}.</p></div>`;
    return `<div class="inst">${TITULO}` + (s === 'botao'
      ? lista(['Toque no botão verde <b>Instalar o app</b>', 'Na janelinha do Chrome, toque em <b>Instalar</b>', NO_ICONE]) + '<button class="botao verde" type="button" data-inst="instalar">📲 Instalar o app</button>'
      : lista(PASSOS)) + AGORA_NAO + '</div>';
  }
  /** O lembrete da tela Início, enquanto ele estiver aberto no navegador. */
  function lembrete() {
    const s = situacao();
    if (s === 'nada' || s === 'outro' || s === 'ja') return '';
    if (andando) return `<div class="faixa-inst"><i class="ponto" aria-hidden="true"></i><span>📲 Instalando… ${NO_ICONE}.</span></div>`;
    if (adiado) return '<div class="faixa-inst"><i class="ponto" aria-hidden="true"></i><span>📲 O app ainda não está instalado</span><button class="botao pequeno" type="button" data-inst="agora">Instalar</button></div>';
    return '<div class="lemb"><div class="lin"><div class="ic" aria-hidden="true"><span>📲</span></div><div><h4>Instale o app: leva 1 minuto</h4>' +
      '<p>Pelo navegador funciona, mas instalado ele abre sem a barra em cima, entra com a biometria e recebe os avisos.</p></div></div>' +
      '<button class="botao verde" type="button" data-inst="agora">📲 Instalar agora</button><button class="depois" type="button" data-inst="depois">Lembrar mais tarde</button></div>';
  }
  /** O corpo da janela "Como instalar" (quando o Chrome não oferece o botão). */
  const passoAPasso = () => `<div class="inst na-janela"><h3>📲 Como instalar</h3><p class="sub">No Chrome:</p>${lista(PASSOS)}</div>`;

  /** Abre a janelinha do Chrome. Devolve false se ele não ofereceu (aí vale o passo a passo). */
  async function instalar() {
    if (!prompt) return false;
    const p = prompt;
    prompt = null;
    try {
      await p.prompt();
      const r = await p.userChoice;
      andando = !!r && r.outcome === 'accepted';
    } catch (e) { /* o Chrome não abriu a janelinha: ficam os passos pelo menu */ }
    avisar();
    return true;
  }
  async function verInstalado() {
    try {
      if (!navigator.getInstalledRelatedApps || instalado()) return;
      const l = await navigator.getInstalledRelatedApps(), antes = ja;
      ja = Array.isArray(l) && l.some(a => a && a.platform === 'webapp');
      if (antes !== ja) avisar();
    } catch (e) { /* sem como saber */ }
  }
  window.addEventListener('beforeinstallprompt', (e) => {
    if (!/Android/i.test(ua())) return; // no computador, o Chrome mostra o ícone dele, como sempre
    e.preventDefault();
    prompt = e;
    avisar();
  });
  window.addEventListener('appinstalled', () => { prompt = null; andando = false; ja = true; avisar(); });
  verInstalado();

  return {
    situacao, cartaoEntrar, lembrete, passoAPasso, instalar, endereco,
    /** Aberto fora do Chrome: não dá para usar por aqui. */
    soChrome: () => situacao() === 'outro',
    /** Está instalado (ou num aparelho que não precisa instalar)? */
    noLugar: () => situacao() === 'nada',
    depois() { adiado = true; avisar(); },
    agoraNao() { fechou = true; avisar(); },
    aoMudar(fn) { ouvintes.push(fn); }
  };
})();
