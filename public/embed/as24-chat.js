/*
 * The chat window of the German shop. It is the Dutch shop's window (same file
 * name, so a later merge finds it) in German, and it talks to this shop only.
 * Loaded by src/components/ChatAgent/ChatSlot.tsx when the chat is switched on:
 *
 *   <script src="/embed/as24-chat.js" data-config="{...}" data-teaser></script>
 *   data-config   phone number, prices and page addresses (src/lib/chat/embed.ts)
 *   data-teaser   one short invitation per browser session, after 8 seconds
 *
 * Questions go to the assistant (POST /api/chat). Make and model start the
 * request form (as24-funnel.js): car, service, price, contact details, sent to
 * POST /api/chat/contact. Without that file they go to the assistant.
 *
 * Shadow DOM, so the page cannot restyle it. The conversation lives in
 * sessionStorage only. Text from the server is set with textContent, never as
 * HTML; only **bold** becomes <strong>, and only the shop's own pages in
 * data-config become links.
 */
(function () {
  if (window.__as24Chat) return;

  var script = document.currentScript || document.querySelector('script[src*="as24-chat.js"]');
  var CFG = null;
  try { CFG = JSON.parse(script.getAttribute('data-config')); } catch (e) { /* not ours */ }
  if (!CFG) return;
  window.__as24Chat = true;

  var BASE = script.src.replace(/\/embed\/as24-chat\.js.*$/, ''); // origin, plus the base path if the shop has one
  var STORE = 'as24-chat-v2';
  var MAX_TURNS = 12;
  var PHONE = CFG.phone;
  var PHONE_TEL = CFG.phoneTel;

  /** ChatSlot.tsx hands these to the shop's track(): only on the real domain, only after consent. */
  function track(name, params) {
    window.dispatchEvent(new CustomEvent('as24:track', { detail: { name: name, params: params || {} } }));
  }

  var state = load() || fresh();
  var busy = false;
  var failed = '';
  var expanded = {};

  function fresh() { return { id: newId(), messages: [], extras: {}, car: null }; }
  function newId() {
    var u = window.crypto && crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, function () { return ((Math.random() * 16) | 0).toString(16); });
    return 'web-' + u.toLowerCase();
  }
  function load() {
    try {
      var s = JSON.parse(sessionStorage.getItem(STORE) || 'null');
      return s && Array.isArray(s.messages) && typeof s.id === 'string' ? { id: s.id, messages: s.messages, extras: s.extras || {}, car: s.car || null } : null;
    } catch (e) { return null; }
  }
  function save() { try { sessionStorage.setItem(STORE, JSON.stringify(state)); } catch (e) { /* private mode */ } }

  /* \u2500\u2500 icons (inline SVG, stroke = currentColor) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

  var I = {
    chat: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>',
    key: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="7.5" cy="15.5" r="4.5"/><path d="M10.7 12.3 20 3m-3 3 2 2m-5 1 2 2"/></svg>',
    close: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    reset: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
    send: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    check: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg>',
    help: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M9.2 9a3 3 0 1 1 4.3 2.7c-.9.4-1.5 1.1-1.5 2.1V15"/><path d="M12 18.5v.01"/></svg>',
    chevron: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
    phone: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
  };

  /* \u2500\u2500 host and styles \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

  var host = document.createElement('div');
  host.setAttribute('data-as24-chat', '');
  var pageFont = '';
  try { pageFont = getComputedStyle(document.body).fontFamily || ''; } catch (e) { /* ignore */ }
  host.style.setProperty('--as24-font', pageFont ? pageFont + ', system-ui, sans-serif' : 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif');
  // Custom properties pass through "all: initial", so the accent is the one in globals.css.
  host.style.setProperty('--as24-accent', 'var(--shop-accent, #b93c20)');
  document.body.appendChild(host);
  var root = host.attachShadow({ mode: 'open' });

  var css = [
    ':host{all:initial;--ink:#0d2137;--ink-2:#3f434a;--muted:#6b7079;--line:#e6e7ea;--soft:#f5f5f6;--ok:#1f7a3a;--ok-bg:#e8f5ec;--warn:#8a5200;--warn-bg:#fff3e0;--lift:24px}',
    '*,*::before,*::after{box-sizing:border-box}',
    '.root{font-family:var(--as24-font);color:var(--ink);font-size:15px;line-height:1.45;-webkit-font-smoothing:antialiased}',
    'button,input{font:inherit;color:inherit}',
    'button{cursor:pointer}',
    ':focus-visible{outline:2px solid var(--as24-accent);outline-offset:2px}',

    /* launcher */
    '.launch{position:fixed;right:20px;bottom:var(--lift);z-index:400;display:flex;align-items:center;gap:10px;height:48px;padding:0 18px 0 14px;border:0;border-radius:999px;background:var(--ink);color:#fff;font-weight:600;font-size:15px;letter-spacing:.1px;box-shadow:0 8px 24px rgba(17,18,20,.28),0 2px 6px rgba(17,18,20,.18);transition:transform .15s ease,box-shadow .15s ease}',
    '.launch:hover{transform:translateY(-1px);box-shadow:0 12px 28px rgba(17,18,20,.32),0 2px 6px rgba(17,18,20,.2)}',
    '.launch .dot{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:var(--as24-accent);color:#fff}',
    '.launch[hidden]{display:none}',
    '.tease{position:fixed;right:20px;z-index:400;display:flex;align-items:flex-start;max-width:270px;padding:4px;border:1px solid var(--line);border-radius:14px 14px 4px 14px;background:#fff;box-shadow:0 8px 24px rgba(17,18,20,.18)}.tease button{border:0;background:transparent;text-align:left;font-size:14px;line-height:1.4;padding:8px 10px;color:var(--ink)}.tease .tx{padding:8px;color:var(--muted)}.tease[hidden]{display:none}',
    '.launch .m{display:none;place-items:center}.launch .m svg{width:26px;height:26px}',

    /* panel */
    '.panel{position:fixed;right:20px;bottom:20px;z-index:2147483001;width:392px;height:min(640px,calc(100vh - 40px));display:flex;flex-direction:column;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 24px 64px rgba(17,18,20,.28),0 4px 12px rgba(17,18,20,.12);opacity:0;transform:translateY(12px) scale(.98);transform-origin:bottom right;pointer-events:none;visibility:hidden;transition:opacity .18s ease,transform .18s ease,visibility 0s .18s}',
    '.panel.open{opacity:1;transform:none;pointer-events:auto;visibility:visible;transition:opacity .18s ease,transform .18s ease}',
    '.head{display:flex;align-items:center;gap:12px;padding:14px 12px 14px 16px;background:var(--ink);color:#fff}',
    '.avatar{flex:none;display:grid;place-items:center;width:38px;height:38px;border-radius:50%;background:var(--as24-accent);color:#fff}',
    '.who{flex:1;min-width:0}',
    '.who b{display:block;font-size:15.5px;font-weight:700;letter-spacing:.1px}',
    '.who span{display:flex;align-items:center;gap:6px;font-size:12.5px;color:rgba(255,255,255,.72);white-space:nowrap}',
    '.who span::before{content:"";width:7px;height:7px;border-radius:50%;background:#3ccf6e;box-shadow:0 0 0 3px rgba(60,207,110,.18)}',
    '.icon{display:grid;place-items:center;width:36px;height:36px;border:0;border-radius:10px;background:transparent;color:rgba(255,255,255,.8)}',
    '.icon:hover{background:rgba(255,255,255,.1);color:#fff}',

    '.log{position:relative;flex:1;overflow-y:auto;overscroll-behavior:contain;padding:18px 16px 8px;display:flex;flex-direction:column;gap:10px;scroll-behavior:smooth}',
    '.msg{max-width:88%;padding:10px 13px;border-radius:14px;font-size:14.5px;white-space:pre-wrap;overflow-wrap:anywhere}',
    '.msg.bot{align-self:flex-start;background:var(--soft);color:var(--ink);border-bottom-left-radius:4px}',
    '.msg.me{align-self:flex-end;background:var(--ink);color:#fff;border-bottom-right-radius:4px}',
    '.msg strong{font-weight:700}',

    /* empty state */
    '.hero{padding:6px 2px 4px}',
    '.hero h2{margin:0 0 4px;font-size:19px;line-height:1.25;font-weight:700;letter-spacing:-.1px}',
    '.hero p{margin:0 0 14px;color:var(--muted);font-size:14px}',
    '.auto{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:12px;border-radius:12px;background:var(--soft)}',
    '.auto label{display:flex;flex-direction:column;gap:4px;min-width:0;font-size:13px;font-weight:600}',
    '.auto input{width:100%;height:44px;border:1px solid #8b9099;border-radius:10px;padding:0 12px;background:#fff;font-size:16px;font-weight:400}',
    '.auto input:focus{outline:2px solid var(--as24-accent);outline-offset:1px}',
    '.auto input::placeholder{color:#6b7079}',
    '.auto button{align-self:end;height:44px;border:0;border-radius:10px;background:var(--as24-accent);color:#fff;font-size:15px;font-weight:700}',
    '.auto button:hover{filter:brightness(.92)}',
    '.or{margin:16px 0 8px;font-size:12.5px;color:var(--muted);text-transform:uppercase;letter-spacing:.6px;font-weight:600}',
    '.chips{display:flex;flex-wrap:wrap;gap:8px}',
    '.chip{border:1px solid var(--line);background:#fff;border-radius:999px;padding:7px 12px;font-size:13.5px;color:var(--ink-2);transition:border-color .12s ease,color .12s ease}',
    '.chip:hover{border-color:var(--as24-accent);color:var(--ink)}',

    /* product cards */
    '.cards{display:flex;flex-direction:column;gap:8px;align-self:stretch}',
    '.card{display:flex;align-items:center;gap:12px;padding:10px;border:1px solid var(--line);border-radius:12px;background:#fff;color:inherit;text-decoration:none;transition:border-color .12s ease,box-shadow .12s ease}',
    'a.card:hover{border-color:#cfd1d6;box-shadow:0 4px 14px rgba(17,18,20,.07)}',
    '.thumb{flex:none;width:60px;height:60px;border-radius:8px;background:var(--soft);display:grid;place-items:center;overflow:hidden;color:#b4b7bd}',
    '.thumb img{width:100%;height:100%;object-fit:contain;mix-blend-mode:multiply}',
    '.info{flex:1;min-width:0}',
    '.title{font-size:13.5px;font-weight:600;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
    '.meta{display:flex;align-items:center;flex-wrap:wrap;gap:6px 8px;margin-top:6px}',
    '.price{font-size:15px;font-weight:700}',
    '.fit{display:inline-flex;align-items:center;gap:4px;padding:2px 8px 2px 6px;border-radius:999px;font-size:11.5px;font-weight:600}',
    '.fit.ok{background:var(--ok-bg);color:var(--ok)}.fit.chk{background:var(--warn-bg);color:var(--warn)}',
    '.go{flex:none;color:#9ba0a8}',
    '.more{align-self:flex-start;border:0;background:transparent;padding:2px 2px;font-size:13px;font-weight:600;color:var(--ink-2);text-decoration:underline;text-underline-offset:3px}',

    /* contact boxes */
    '.box{align-self:stretch;border:1px solid var(--line);border-radius:12px;padding:12px;background:#fff;font-size:14px}',
    '.box p{margin:0 0 10px;color:var(--ink-2)}',
    '.row{display:flex;gap:8px;flex-wrap:wrap}',
    '.btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;height:40px;padding:0 14px;border-radius:10px;border:1px solid var(--ink);background:var(--ink);color:#fff;font-size:14px;font-weight:600;text-decoration:none}',
    '.btn.sos{background:#b42318;border-color:#b42318}',
    '.btn.ghost{background:#fff;color:var(--ink);border-color:var(--line)}',
    '.btn:disabled{opacity:.55;cursor:default}',
    '.done{display:flex;align-items:center;gap:8px;color:var(--ok);font-weight:600}',

    /* typing */
    '.typing{align-self:flex-start;display:flex;gap:4px;padding:12px 14px;background:var(--soft);border-radius:14px;border-bottom-left-radius:4px}',
    '.typing i{width:7px;height:7px;border-radius:50%;background:#9ba0a8;animation:b 1s infinite ease-in-out}',
    '.typing i:nth-child(2){animation-delay:.15s}.typing i:nth-child(3){animation-delay:.3s}',
    '@keyframes b{0%,80%,100%{transform:translateY(0);opacity:.5}40%{transform:translateY(-4px);opacity:1}}',

    /* composer */
    '.foot{padding:10px 12px 8px;border-top:1px solid var(--line);background:#fff}',
    '.compose{display:flex;align-items:center;gap:8px;padding:4px 4px 4px 14px;border:1px solid #cfd1d6;border-radius:14px;background:#fff}',
    '.compose:focus-within{border-color:var(--ink)}',
    '.compose input{flex:1;min-width:0;border:0;outline:none;background:transparent;height:38px;font-size:16px}',
    '.compose input::placeholder{color:#6b7079}',
    '.compose button{flex:none;display:grid;place-items:center;width:38px;height:38px;border:0;border-radius:10px;background:var(--as24-accent);color:#fff}',
    '.compose button:disabled{background:var(--soft);color:#b4b7bd;cursor:default}',
    '.note{margin:7px 2px 0;font-size:11.5px;color:var(--muted);line-height:1.35}.note a{color:inherit}',
    '.msg a{color:inherit;font-weight:600}',
    '.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}',

    '.panel.asking .log,.panel.asking .foot{display:none}',

    /* phones: full-screen sheet, icon-only launcher */
    '@media (max-width:640px){',
    '.launch{right:14px;width:54px;height:54px;padding:0;justify-content:center}',
    '.launch{background:var(--as24-accent);color:#fff;box-shadow:0 8px 22px rgba(17,18,20,.3)}.launch .label,.launch .dot{display:none}.launch .m{display:grid}',
    '.panel{inset:0;right:0;bottom:0;width:100%;height:100%;height:100dvh;border-radius:0;transform:translateY(24px)}',
    '.head{padding-top:max(14px,env(safe-area-inset-top))}',
    '.foot{padding-bottom:max(10px,env(safe-area-inset-bottom))}',
    '.msg{max-width:92%}',
    '}',
    '@media (prefers-reduced-motion:reduce){.panel,.panel.open,.launch,.card{transition:none}.typing i{animation:none}}',
  ].join('');

  root.innerHTML =
    '<style>' + css + '</style>' +
    '<div class="root">' +
    '<div class="tease" role="status" hidden><button class="tt" type="button">Suchen Sie den passenden Schlüssel? Der KI-Assistent hilft Ihnen.</button><button class="tx" type="button" aria-label="Hinweis schließen">' + I.close + '</button></div>' +
    '<button class="launch" type="button" aria-haspopup="dialog" aria-label="Hilfe nötig? Chat öffnen"><span class="dot">' + I.key + '</span><span class="label">Hilfe nötig?</span><span class="m">' + I.chat + '</span></button>' +
    '<section class="panel" role="dialog" aria-modal="false" aria-label="Chat mit dem KI-Assistenten" aria-hidden="true">' +
    '<header class="head"><div class="avatar">' + I.key + '</div><div class="who"><b></b><span>KI-Assistent \u00B7 antwortet sofort</span></div>' +
    '<button class="icon reset" type="button" aria-label="Neues Gespräch beginnen" title="Neues Gespräch">' + I.reset + '</button>' +
    '<button class="icon x" type="button" aria-label="Chat schließen" title="Schließen">' + I.close + '</button></header>' +
    '<div class="funnel" hidden></div>' +
    '<div class="log"></div><div class="sr" role="status"></div>' +
    '<form class="foot"><div class="compose"><input maxlength="500" placeholder="Ihre Frage\u2026" aria-label="Ihre Nachricht" autocomplete="off" enterkeyhint="send"><button type="submit" aria-label="Nachricht senden">' + I.send + '</button></div>' +
    '<p class="note">KI-Assistent, Antworten können Fehler enthalten. Das Gespräch wird bis zu <span class="days"></span> Tage gespeichert. Bitte keine Zahlungsdaten eingeben. <a class="privacy" target="_blank" rel="noopener">Datenschutz</a></p></form>' +
    '</section></div>';

  var launch = root.querySelector('.launch');
  var panel = root.querySelector('.panel');
  var log = root.querySelector('.log');
  var said = root.querySelector('.sr');
  root.querySelector('.who b').textContent = CFG.brand;
  root.querySelector('.days').textContent = CFG.retentionDays;
  root.querySelector('.privacy').href = BASE + CFG.privacyPage;
  var form = root.querySelector('.foot');
  var input = form.querySelector('input');
  var sendBtn = form.querySelector('button');
  var OPEN = STORE + ':open';
  function remember(key, value) { try { sessionStorage.setItem(key, value); } catch (e) { /* private mode */ } }
  function recall(key) { try { return sessionStorage.getItem(key); } catch (e) { return null; } }
  var mobile = window.matchMedia('(max-width: 640px)');
  var savedOverflow = null;

  function open(quiet) {
    if (panel.classList.contains('open')) return;
    panel.classList.add('open');
    panel.setAttribute('aria-hidden', 'false');
    launch.hidden = true;
    hideTeaser();
    if (quiet !== 'again') track('chat_open');
    remember(OPEN, '1');
    if (mobile.matches) { savedOverflow = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden'; }
    render();
    if (quiet === true) return; // the funnel takes the focus itself
    if (funnel && !funnel.active() && funnel.resume()) showFunnel();
    if (asking() || quiet === 'again') return; // a page that opens by itself keeps the focus where it was
    setTimeout(function () { if (!asking()) (state.messages.length ? input : root.querySelector('.auto input') || input).focus({ preventScroll: true }); }, 60);
  }
  function close() {
    panel.classList.remove('open');
    panel.setAttribute('aria-hidden', 'true');
    launch.hidden = false;
    remember(OPEN, '0');
    if (savedOverflow !== null) { document.documentElement.style.overflow = savedOverflow; savedOverflow = null; }
    launch.focus({ preventScroll: true });
  }
  launch.addEventListener('click', function () { open(); });

  var teaser = root.querySelector('.tease');
  function hideTeaser() { teaser.hidden = true; remember(STORE + ':teaser', '1'); }
  teaser.querySelector('.tt').addEventListener('click', function () { open(); });
  teaser.querySelector('.tx').addEventListener('click', hideTeaser);
  if (script.hasAttribute('data-teaser')) setTimeout(function () {
    try { if (sessionStorage.getItem(STORE + ':teaser') === '1') return; } catch (e) { return; }
    if (!panel.classList.contains('open')) { placeLauncher(); teaser.hidden = false; }
  }, 8000);
  root.querySelector('.x').addEventListener('click', close);
  root.querySelector('.reset').addEventListener('click', function () {
    if (busy) return;
    if (funnel) funnel.reset();
    hideFunnel();
    state = fresh(); failed = ''; expanded = {}; said.textContent = ''; save(); render();
    (root.querySelector('.auto input') || input).focus({ preventScroll: true });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel.classList.contains('open')) close(); });
  form.addEventListener('submit', function (e) { e.preventDefault(); send(input.value); });
  input.addEventListener('input', function () { sendBtn.disabled = busy || !input.value.trim(); });

  /*
   * Stack above whatever is fixed in the bottom-right corner: the WhatsApp
   * pill (desktop), the buy bar of a product page (phone) and the "to top"
   * button.
   */
  var FLOATERS = '#floating-wa-btn, .shop-sticky-buy, .shop-to-top';
  function fixedish(e) {
    for (var n = e; n && n !== document.body; n = n.parentElement) {
      var pos = getComputedStyle(n).position;
      if (pos === 'fixed' || pos === 'sticky') return true;
    }
    return false;
  }
  function placeLauncher() {
    var lift = 24;
    var vw = window.innerWidth, vh = window.innerHeight;
    var list = document.querySelectorAll(FLOATERS);
    for (var i = 0; i < list.length; i++) {
      var e = list[i];
      if (host.contains(e)) continue;
      var r = e.getBoundingClientRect();
      if (!r.width || !r.height || r.right < vw - 160 || r.top < vh / 2 || r.top > vh) continue;
      if (!fixedish(e)) continue;
      lift = Math.max(lift, Math.round(vh - r.top + 12));
    }
    launch.style.bottom = lift + 'px';
    root.querySelector('.tease').style.bottom = lift + 62 + 'px';
  }
  placeLauncher();
  window.addEventListener('resize', placeLauncher);
  var tries = 0;
  var t = setInterval(function () { placeLauncher(); if (++tries > 20) clearInterval(t); }, 500);
  // Once more when the scrolling stops: the buy bar slides in and is measured halfway at first.
  var settle = 0;
  window.addEventListener('scroll', function () {
    if (tries <= 20) return;
    placeLauncher();
    clearTimeout(settle);
    settle = setTimeout(placeLauncher, 300);
  }, { passive: true });

  /* -- the request funnel (as24-funnel.js) ------------------------------- */

  var funnel = null;
  var funnelLoad = new Promise(function (resolve) {
    var tag = document.createElement('script');
    tag.src = BASE + '/embed/as24-funnel.js';
    tag.async = true;
    tag.onload = function () {
      try {
        funnel = window.As24Funnel.create({
          el: root.querySelector('.funnel'), root: root, base: BASE, config: CFG, track: track,
          icon: function (name) { return svg(I[name]); },
          conversationId: function () { return state.messages.length ? state.id : null; },
          onLeave: function () { funnel.reset(); hideFunnel(); render(); input.focus({ preventScroll: true }); },
          onProducts: function (car) {
            funnel.reset();
            hideFunnel();
            if (full()) { state = fresh(); expanded = {}; }
            state.car = car;
            send(searchFor(car));
          },
          onSent: function () {
            Object.keys(state.extras).forEach(function (k) { if (state.extras[k].lead) state.extras[k].sent = true; });
            save();
          },
        });
      } catch (e) { funnel = null; }
      resolve();
      if (!funnel || busy || !panel.classList.contains('open')) return;
      if (!asking() && funnel.resume()) showFunnel();
      else if (state.messages.length) render(true); // the buttons that lead to the funnel
    };
    tag.onerror = function () { resolve(); };
    document.head.appendChild(tag);
  });
  function asking() { return panel.classList.contains('asking'); }
  function showFunnel() { panel.classList.add('asking'); }
  function hideFunnel() { panel.classList.remove('asking'); }
  function full() { return state.messages.filter(function (m) { return m.role === 'user'; }).length >= MAX_TURNS; }

  /** Open the panel on the funnel. Without the funnel the question goes to the chat, as it always did. */
  function ask(given, question) {
    open(true);
    Promise.race([funnelLoad, new Promise(function (r) { setTimeout(r, 4000); })]).then(function () {
      if (funnel) { showFunnel(); funnel.start(given); } else if (question) send(question);
    });
  }
  /** The question the assistant gets for a car; it looks up the parts for it. */
  function searchFor(car) { return 'Ich suche einen Schlüssel für: ' + [car.make, car.model].filter(Boolean).join(' ') + (car.year ? ', Baujahr ' + car.year : ''); }

  /* \u2500\u2500 rendering \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function svg(markup) { var s = document.createElement('span'); s.innerHTML = markup; return s.firstChild; }
  var PART = /(\*\*[^*]+\*\*|\/[a-z][a-z-]*)/;
  function rich(node, text) {
    String(text).split(PART).forEach(function (part) {
      if (/^\*\*[^*]+\*\*$/.test(part)) node.appendChild(el('strong', null, part.slice(2, -2)));
      else if (CFG.pages.indexOf(part) > -1) { var a = el('a', null, part); a.href = BASE + part; node.appendChild(a); }
      else if (part) node.appendChild(document.createTextNode(part));
    });
    return node;
  }
  function safeUrl(u) {
    try { var x = new URL(u, location.origin); return x.origin === location.origin ? x.href : null; } catch (e) { return null; }
  }
  /** Pages come without the base path the shop may be served under, photos with it. */
  function shopUrl(path) {
    var base = new URL(BASE).pathname.replace(/\/$/, '');
    return safeUrl(base && path.indexOf(base + '/') === 0 ? path : BASE + path);
  }

  function hero() {
    var wrap = el('div', 'hero');
    wrap.appendChild(el('h2', null, 'Welcher Schlüssel passt zu Ihrem Auto?'));
    wrap.appendChild(el('p', null, 'Ich bin der KI-Assistent von ' + CFG.brand + ', kein Mensch. Geben Sie Ihr Auto ein und wählen Sie, was Sie brauchen.'));
    var f = el('form', 'auto');
    function field(label, attrs) {
      var l = el('label', null, label);
      var i = el('input');
      i.autocomplete = 'off';
      Object.keys(attrs).forEach(function (k) { i.setAttribute(k, attrs[k]); });
      l.appendChild(i);
      f.appendChild(l);
      return i;
    }
    var make = field('Marke', { maxlength: 40, placeholder: 'Volkswagen', required: '', pattern: '.*\\S.*' });
    var model = field('Modell', { maxlength: 60, placeholder: 'Golf', required: '', pattern: '.*\\S.*' });
    var year = field('Baujahr (optional)', { maxlength: 4, placeholder: '2016', inputmode: 'numeric', pattern: '(19[5-9]|20[0-9])[0-9]', title: 'Vier Ziffern, zum Beispiel 2016' });
    var go = el('button', null, 'Weiter');
    go.type = 'submit';
    f.appendChild(go);
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var car = { make: make.value.trim(), model: model.value.trim(), year: year.value.trim() || null };
      track('form_step', { form_name: 'chat_form', step_number: 1, step_name: 'auto' });
      ask({ car: car }, searchFor(car));
    });
    wrap.appendChild(f);
    wrap.appendChild(el('div', 'or', 'Oder wählen Sie ein Thema'));
    var chips = el('div', 'chips');
    [
      ['Schlüssel verloren', 'Ich habe meinen Autoschlüssel verloren. Was kann ich tun?', 'verloren'],
      ['Ersatzschlüssel', 'Ich möchte einen Ersatzschlüssel für mein Auto.', 'ersatz'],
      ['Gehäuse kaputt', 'Das Gehäuse von meinem Schlüssel ist kaputt. Ich suche ein neues Gehäuse.', 'reparatur'],
      ['Versand und Rückgabe', 'Wie funktionieren Versand und Rückgabe?'],
    ].forEach(function (c) {
      var b = el('button', 'chip', c[0]);
      b.type = 'button';
      b.addEventListener('click', function () { if (c[2]) ask({ service: c[2] }, c[1]); else send(c[1]); });
      chips.appendChild(b);
    });
    wrap.appendChild(chips);
    return wrap;
  }

  function card(p) {
    var href = p.path ? shopUrl(p.path) : null;
    var a = el(href ? 'a' : 'div', 'card');
    if (href) { a.href = href; a.addEventListener('click', function () { track('chat_product_click', { item_id: p.slug }); }); }
    var th = el('div', 'thumb');
    var photo = p.image ? shopUrl(p.image) : null;
    if (photo) { var img = el('img'); img.src = photo; img.alt = ''; img.loading = 'lazy'; th.appendChild(img); }
    else th.appendChild(svg(I.key));
    a.appendChild(th);
    var info = el('div', 'info');
    info.appendChild(el('div', 'title', p.title));
    var meta = el('div', 'meta');
    meta.appendChild(el('span', 'price', p.price));
    var ok = p.fit === 'fits';
    var badge = el('span', 'fit ' + (ok ? 'ok' : 'chk'));
    badge.appendChild(svg(ok ? I.check : I.help));
    badge.appendChild(document.createTextNode(ok ? 'Passt laut Lieferant' : 'Passung prüfen'));
    meta.appendChild(badge);
    info.appendChild(meta);
    a.appendChild(info);
    if (href) { var go = el('span', 'go'); go.appendChild(svg(I.chevron)); a.appendChild(go); }
    return a;
  }

  function cards(list, index) {
    var wrap = el('div', 'cards');
    wrap.setAttribute('data-cards', index);
    var show = expanded[index] ? list : list.slice(0, 3);
    show.forEach(function (p) { wrap.appendChild(card(p)); });
    if (list.length > show.length) {
      var more = el('button', 'more', (list.length - show.length) + ' weitere anzeigen');
      more.type = 'button';
      more.addEventListener('click', function () { expanded[index] = true; render(true); var next = log.querySelectorAll('[data-cards="' + index + '"] .card')[3]; if (next) next.focus({ preventScroll: true }); });
      wrap.appendChild(more);
    }
    return wrap;
  }

  function contactBox(h, text) {
    var box = el('div', 'box');
    var urgent = h && h.reason === 'emergency';
    box.appendChild(el('p', null, text || (urgent ? 'Bei Gefahr: sofort 112 anrufen. Für alles andere erreichen Sie uns hier:' : 'Ein Kollege hilft Ihnen weiter.')));
    var row = el('div', 'row');
    function button(cls, label, href, icon) {
      var a = el('a', cls);
      a.href = href;
      if (icon) a.appendChild(svg(icon));
      a.appendChild(document.createTextNode(label));
      row.appendChild(a);
      return a;
    }
    if (urgent) button('btn sos', 'Notruf 112', 'tel:112', I.phone);
    // click_to_...: the shop counts these for links in the page, but cannot see inside this window.
    button(urgent ? 'btn ghost' : 'btn', PHONE, 'tel:' + PHONE_TEL, I.phone)
      .addEventListener('click', function () { track('chat_contact', { via: 'phone' }); track('click_to_call', { page_location: location.pathname }); });
    var wa = button('btn ghost', 'WhatsApp', CFG.whatsapp);
    wa.target = '_blank'; wa.rel = 'noopener noreferrer';
    wa.addEventListener('click', function () { track('chat_contact', { via: 'whatsapp' }); track('click_to_whatsapp', { link_url: CFG.whatsapp, page_location: location.pathname }); });
    box.appendChild(row);
    return box;
  }

  /** Under the products: the same car, looked at by a person. */
  function helpBox() {
    var box = el('div', 'box');
    box.appendChild(el('p', null, 'Nicht sicher, welches Teil passt? Ein Kollege prüft es für Sie.'));
    var b = el('button', 'btn', 'Anfrage stellen');
    b.type = 'button';
    b.addEventListener('click', function () { ask({ car: state.car }); });
    box.appendChild(b);
    return box;
  }

  function leadBox(index) {
    var box = el('form', 'box');
    if (state.extras[index] && state.extras[index].sent) {
      var d = el('div', 'done');
      d.appendChild(svg(I.check));
      d.appendChild(document.createTextNode('Abgeschickt. Ein Kollege meldet sich bei Ihnen.'));
      box.appendChild(d);
      return box;
    }
    if (funnel) {
      var d2 = state.extras[index].lead;
      box.appendChild(el('p', null, 'Ein Kollege ruft Sie gern zurück. Hinterlassen Sie dafür Ihre Telefonnummer.'));
      var start = el('button', 'btn', 'Rückruf anfordern');
      start.type = 'button';
      start.addEventListener('click', function () {
        ask({ car: { make: d2.brand || '', model: d2.model || '', year: d2.year || null }, service: d2.reason === 'lost_keys' ? 'verloren' : null, message: d2.problem, postcode: d2.postcode });
      });
      box.appendChild(start);
      return box;
    }
    return contactBox(null); // the form did not load: call or WhatsApp
  }

  function render(keepScroll) {
    var top = log.scrollTop;
    log.textContent = '';
    if (!state.messages.length) log.appendChild(hero());
    state.messages.forEach(function (m, i) {
      log.appendChild(rich(el('div', 'msg ' + (m.role === 'user' ? 'me' : 'bot')), m.content));
      var x = state.extras[i];
      if (x && x.products && x.products.length) { log.appendChild(cards(x.products, i)); if (funnel && !x.lead) log.appendChild(helpBox()); }
      if (x && x.handover && !x.sent) log.appendChild(contactBox(x.handover));
      if (x && x.lead) log.appendChild(leadBox(i));
    });
    if (failed) log.appendChild(el('div', 'msg bot', failed));
    if (full() && !busy) log.appendChild(contactBox(null, 'Dieses Gespräch ist voll. Ein Kollege hilft Ihnen gern weiter, oder Sie beginnen oben ein neues Gespräch.'));
    if (busy) { var ty = el('div', 'typing'); ty.appendChild(el('i')); ty.appendChild(el('i')); ty.appendChild(el('i')); log.appendChild(ty); }
    input.disabled = busy || full();
    input.placeholder = full() ? 'Das Gespräch ist voll' : 'Ihre Frage\u2026';
    sendBtn.disabled = busy || full() || !input.value.trim();
    if (keepScroll) log.scrollTop = top;
    else if (!busy && state.messages.length && state.messages[state.messages.length - 1].role === 'assistant') {
      // A new answer: show it from its first line (the question just above it), not scrolled past to the last card.
      var mine = log.querySelectorAll('.msg.me');
      var q = mine[mine.length - 1];
      log.scrollTop = q ? q.offsetTop - 12 : log.scrollHeight;
    } else log.scrollTop = log.scrollHeight;
  }

  /* \u2500\u2500 talking to the assistant \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

  var ERRORS = {
    413: 'Das Gespräch ist zu lang geworden. Bitte beginnen Sie oben ein neues Gespräch.',
    429: 'Zu viele Nachrichten in kurzer Zeit. Bitte versuchen Sie es später noch einmal oder rufen Sie uns an: ' + PHONE + '.',
  };

  function send(text) {
    text = String(text || '').trim().slice(0, 500);
    if (!text || busy) return;
    input.value = '';
    failed = '';
    said.textContent = 'Der Assistent schreibt\u2026';
    state.messages.push({ role: 'user', content: text });
    track('chat_message', { turn: state.messages.filter(function (m) { return m.role === 'user'; }).length });
    busy = true;
    save();
    render();
    fetch(BASE + '/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: state.messages.map(function (m) { return { role: m.role, content: m.content }; }), conversationId: state.id, page: location.pathname }),
    })
      .then(function (r) { return r.json().catch(function () { return null; }).then(function (b) { return { status: r.status, ok: r.ok, body: b }; }); })
      .then(function (res) {
        if (!res.ok || !res.body || typeof res.body.reply !== 'string') throw res;
        state.messages.push({ role: 'assistant', content: res.body.reply });
        state.extras[state.messages.length - 1] = {
          products: Array.isArray(res.body.products) ? res.body.products.slice(0, 6) : [],
          handover: res.body.handover || null,
          lead: res.body.lead || null,
        };
        said.textContent = res.body.reply.replace(/\*\*/g, '');
      })
      .catch(function (why) {
        // Take the unanswered question back out, so the history stays user/assistant in turn.
        state.messages.pop();
        input.value = text;
        failed = (why && ERRORS[why.status]) || 'Die Antwort ist nicht angekommen. Bitte versuchen Sie es noch einmal oder rufen Sie uns an: ' + PHONE + '.';
        said.textContent = failed;
      })
      .then(function () {
        busy = false;
        save();
        render();
        if (!mobile.matches && !asking()) input.focus({ preventScroll: true });
      });
  }

  // Stay open across page views on a desktop; on a phone the full-screen sheet would hide the page the customer just opened.
  if (!mobile.matches && recall(OPEN) === '1') open('again');
})();
