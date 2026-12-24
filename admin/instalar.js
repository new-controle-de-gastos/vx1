// =====================================================================
//  VX2.2: INSTALAR O ADMINISTRADOR NO CELULAR (Android)
//  Aberto por um link, ele fica dentro de um navegador: com a barra do navegador em cima, e a biometria pode não ligar. Instalado pelo
//  Chrome, abre como o Administrador de sempre. Este arquivo percebe onde ele abriu e mostra o botão certo (é o mesmo jeito do app das
//  pessoas: app/instalar.js). Instalado, no computador e no iPhone, não aparece nada.
// =====================================================================
const InstalarAdm = (() => {
  let prompt = null;   // o "Instalar" do Chrome (beforeinstallprompt)
  let ja = false;      // o Chrome diz que ele já está instalado neste celular
  let andando = false; // tocou em "Instalar": o Chrome está preparando
  let adiado = false;  // "Lembrar mais tarde" (até abrir de novo)
  let porAqui = false; // "Continuar por aqui mesmo" (até abrir de novo)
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

  const endereco = () => new URL('./', location.href).href;
  function linkChrome() {
    const u = new URL(endereco());
    return `intent://${u.host}${u.pathname}#Intent;scheme=${u.protocol.replace(':', '')};package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(LOJA)};end`;
  }
  const LOJA = 'https://play.google.com/store/apps/details?id=com.android.chrome';
  const linkLoja = () => `intent://details?id=com.android.chrome#Intent;scheme=market;package=com.android.vending;S.browser_fallback_url=${encodeURIComponent(LOJA)};end`;
  const ico = (c) => `<span class="ico">${c}</span>`;
  const lista = (passos) => `<ol>${passos.map(p => `<li>${p}</li>`).join('')}</ol>`;
  const NO_ICONE = `Abra pelo ícone <b>${Base.icone}</b> na tela do celular`;
  const PASSOS = [
    `Toque em ${ico('⋮')} (no alto, à direita). Se aparecer <b>Abrir no Chrome</b>, toque nele e depois em ${ico('⋮')} de novo`,
    'Toque em <b>Instalar e criar atalho</b> (ou <b>Adicionar à tela inicial</b>) e escolha <b>Instalar</b>. Não escolha <b>Criar atalho</b>',
    NO_ICONE
  ];
  const PARA_QUE = 'Instalado, ele abre sem a barra do navegador em cima, com a biometria e os avisos.';
  const JA = `<h3>✅ Ele já está instalado neste celular</h3><p class="sub">Feche esta página e abra pelo ícone <b>${Base.icone}</b>. Se um ícone abre com uma barra em cima, ele é só um atalho: apague e use o outro.</p>`;

  /** O cartão da tela de entrar. conectado: este aparelho já entrou antes. */
  function cartaoEntrar(conectado) {
    const s = situacao();
    if (s === 'nada' || (s === 'outro' && porAqui)) return '';
    if (s === 'outro') {
      const app = deDentro(), onde = app ? (app === 'outro app' ? 'dentro de outro app' : `dentro do <b>${esc(app)}</b>`) : `no <b>${esc(outroNavegador())}</b>`;
      return `<div class="inst so-chrome"><h3>Abra pelo Google Chrome</h3><p class="sub">Ele abriu ${onde}. Por aqui, fica uma barra em cima e a biometria pode não ligar.</p>` +
        `<a class="botao verde" href="${esc(linkChrome())}">Abrir no Chrome</a>` +
        '<div class="nao-abriu">Não abriu? <button type="button" data-inst="copiar">Copie o link</button>, abra o Chrome e cole na barra de endereço.</div>' +
        '<div class="sem-chrome"><h4>Não tem o Chrome?</h4>' + lista(['Toque em <b>Instalar o Chrome</b>. A Play Store abre direto nele, e é grátis.', 'Quando terminar, volte a esta página e toque em <b>Abrir no Chrome</b>.']) +
        `<a class="botao" href="${esc(linkLoja())}">Instalar o Chrome</a></div>` + (conectado ? '<button class="depois" type="button" data-inst="aqui">Continuar por aqui mesmo</button>' : '') + '</div>';
    }
    if (s === 'ja') return `<div class="inst ok">${JA}</div>`;
    if (andando) return `<div class="inst ok"><h3>📲 Instalando…</h3><p class="sub">Leva alguns segundos. ${NO_ICONE}.</p></div>`;
    return `<div class="inst"><h3>📲 Instale o Administrador</h3><p class="sub">${PARA_QUE}</p>` + (s === 'botao'
      ? `<button class="botao verde" type="button" data-inst="instalar">📲 Instalar</button><p class="nota">Na janelinha do Chrome, toque em <b>Instalar</b>. Depois, abra pelo ícone <b>${Base.icone}</b> na tela do celular.</p>`
      : lista(PASSOS)) + '</div>';
  }
  /** O lembrete da tela Início, enquanto ele estiver aberto no navegador. */
  function lembrete() {
    const s = situacao();
    if (s === 'nada' || adiado) return '';
    const caixa = (texto, botao) => `<div class="alerta-caixa azul coluna"><span>${texto}</span><div class="linha-botoes">${botao}<button class="botao pequeno" type="button" data-inst="depois">Lembrar mais tarde</button></div></div>`;
    if (s === 'ja') return caixa(`✅ O Administrador já está instalado neste celular. ${NO_ICONE}.`, '');
    if (andando) return caixa(`📲 Instalando… leva alguns segundos. ${NO_ICONE}.`, '');
    if (s === 'outro') return caixa('⚠️ Ele abriu em outro navegador: fica uma barra em cima, e a biometria pode não ligar.', `<a class="botao pequeno primario" href="${esc(linkChrome())}">Abrir no Chrome</a>`);
    return caixa(`📲 <b>Falta instalar o Administrador.</b> ${PARA_QUE}`, `<button class="botao pequeno primario" type="button" data-inst="${s === 'botao' ? 'instalar' : 'como'}">${s === 'botao' ? 'Instalar' : 'Ver como'}</button>`);
  }
  /** O corpo da janela "Como instalar" (quando o Chrome não oferece o botão). */
  const passoAPasso = () => `<div class="inst na-janela"><h3>📲 Como instalar</h3>${lista(PASSOS)}</div>`;

  async function instalar() {
    if (!prompt) return;
    const p = prompt;
    prompt = null;
    try {
      await p.prompt();
      const r = await p.userChoice;
      andando = !!r && r.outcome === 'accepted';
    } catch (e) { /* o Chrome não abriu a janelinha: ficam os passos pelo menu */ }
    avisar();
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
    soChrome: () => situacao() === 'outro' && !porAqui,
    /** Está instalado (ou num aparelho que não precisa instalar)? */
    noLugar: () => situacao() === 'nada',
    depois() { adiado = true; avisar(); },
    aqui() { porAqui = true; avisar(); },
    aoMudar(fn) { ouvintes.push(fn); }
  };
})();
