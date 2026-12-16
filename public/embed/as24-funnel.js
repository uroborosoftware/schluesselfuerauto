/*
 * The request form in the chat window (as24-chat.js), German shop: car ->
 * service -> kind of key -> price -> contact details -> call-back request.
 *
 *   As24Funnel.create({ el, root, base, config, icon, track, conversationId, onProducts, onLeave, onSent })
 *     -> { start({ car, service, message, postcode }), resume(), reset(), active() }
 *
 * One address only: POST /api/chat/contact, the call-back form the chat always
 * had (a row in the shop's own leads table and a mail to the office). Nothing
 * is sent before the visitor presses the button. There is no look-up by number
 * plate in Germany, and only work that goes by post is on offer. What the
 * visitor types is kept in memory; sessionStorage holds the car and the
 * choices, never a name, phone number or postcode.
 */
(function () {
  'use strict';
  if (window.As24Funnel) return;

  var STORE = 'as24-funnel-v2';
  // [id, label, does the kind of key matter, what the price covers]. The prices come from config.prices; without one a colleague names it.
  var LEARNING = 'Ein Kollege schaut zuerst, was Ihr Auto braucht. Angelernt wird der Schlüssel am Fahrzeug, zum Beispiel in einer Werkstatt; das ist nicht Teil unserer Lieferung.';
  var OWN_KEY = 'Sie senden uns Ihren alten Schlüssel in die Niederlande; dieses Porto tragen Sie selbst.';
  var SERVICES = [
    ['ersatz', 'Ersatz- oder Zusatzschlüssel', true, LEARNING],
    ['verloren', 'Alle Schlüssel verloren', true, LEARNING],
    ['reparatur', 'Schlüssel oder Gehäuse defekt', false, 'Zuzüglich neuem Gehäuse. Das Übertragen der Elektronik ist inbegriffen. ' + OWN_KEY],
    ['uebertragen', 'Elektronik in ein neues Gehäuse übertragen', false, 'Zuzüglich neuem Gehäuse. ' + OWN_KEY],
    ['fraesen', 'Schlüsselbart nach Schlüsselcode fräsen', false, 'Pro Schlüssel, zuzüglich Schlüssel. Den Schlüsselcode haben Sie auf der Schlüsselkarte oder erfahren ihn beim Vertragshändler.'],
    ['anders', 'Etwas anderes', false, 'Ein Kollege schaut zuerst, was Ihr Auto braucht.'],
  ];
  var KEYS = [
    ['mit_tasten', 'Schlüssel mit Tasten', 'Öffnen und Schließen per Funk'],
    ['ohne_tasten', 'Schlüssel ohne Tasten', 'Nur ein Schlüsselbart'],
    ['keyless', 'Startknopf (Keyless)', 'Der Schlüssel bleibt in der Tasche'],
    ['', 'Weiß ich nicht', 'Wir finden es für Sie heraus'],
  ];
  var CSS = [
    '.funnel{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:14px 16px 18px;display:flex;flex-direction:column;gap:14px}',
    '.funnel[hidden]{display:none}',
    '.f-top{display:flex;align-items:center;gap:10px;min-height:32px;font-size:12.5px;color:var(--muted);font-weight:600}',
    '.f-bar{flex:1;height:4px;border-radius:4px;background:var(--line);overflow:hidden}',
    '.f-bar i{display:block;height:100%;background:var(--as24-accent);transition:width .2s ease}',
    '.f-back{border:0;background:transparent;padding:6px 4px;margin:-6px -4px;font-size:13.5px;font-weight:600;color:var(--ink);text-decoration:underline;text-underline-offset:3px}',
    '.funnel h2{margin:0 0 4px;font-size:19px;line-height:1.25;font-weight:700;outline:none}',
    '.f-hint{margin:0;color:var(--muted);font-size:14px}',
    '.f-car{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:12px;background:var(--soft)}',
    '.f-car div{flex:1;min-width:0}',
    '.f-car b{display:block;font-size:15px;overflow-wrap:anywhere}',
    '.f-car span{font-size:13px;color:var(--muted)}',
    '.f-list{display:flex;flex-direction:column;gap:8px}',
    '.f-opt{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;min-height:50px;padding:9px 12px 9px 14px;border:1px solid #cfd1d6;border-radius:12px;background:#fff;text-align:left;font-size:15px;font-weight:600;transition:border-color .12s ease}',
    '.f-opt small{display:block;font-size:13px;font-weight:400;color:var(--muted)}',
    '.f-opt:hover{border-color:var(--ink)}',
    '.f-opt[aria-pressed="true"]{border-color:var(--ink);box-shadow:inset 0 0 0 1px var(--ink)}',
    '.f-opt svg{flex:none;color:#9ba0a8}',
    '.f-link{align-self:flex-start;border:0;background:transparent;padding:4px 0;font-size:14px;font-weight:600;color:var(--ink);text-decoration:underline;text-underline-offset:3px;text-align:left}',
    '.f-price{padding:12px 14px;border-radius:12px;background:var(--soft);border-left:4px solid var(--as24-accent)}',
    '.f-price small{display:block;font-size:13px;color:var(--muted)}',
    '.f-price b{display:block;font-size:22px;line-height:1.3}',
    '.f-price b.f-none{font-size:16px}',
    '.f-form{display:flex;flex-direction:column;gap:12px}',
    '.f-field{display:flex;flex-direction:column;gap:4px}',
    '.f-field label{font-size:13.5px;font-weight:600}',
    '.f-field label i{font-style:normal;font-weight:400;color:var(--muted)}',
    '.f-field input,.f-field textarea{width:100%;min-height:46px;border:1px solid #8b9099;border-radius:10px;padding:10px 12px;font-size:16px;font-family:inherit;color:inherit;background:#fff}',
    '.f-field textarea{min-height:72px;resize:vertical}',
    '.f-field input:focus,.f-field textarea:focus{outline:2px solid var(--as24-accent);outline-offset:1px;border-color:var(--ink)}',
    '.f-field [aria-invalid="true"]{border-color:#b42318;box-shadow:inset 0 0 0 1px #b42318}',
    '.f-err{font-size:13px;color:#b42318}',
    '.f-alert{padding:10px 12px;border-radius:10px;background:#fdecea;color:#8a1c12;font-size:14px}',
    '.f-alert a{color:inherit;font-weight:700}',
    '.f-go{min-height:50px;border:0;border-radius:12px;background:var(--as24-accent);color:#fff;font-size:16px;font-weight:700}',
    '.f-go:hover{filter:brightness(.92)}.f-go:disabled{opacity:.6;cursor:default}',
    '.f-priv{margin:0;font-size:12.5px;line-height:1.45;color:var(--muted)}.f-priv a{color:var(--ink)}',
    '.f-hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}',
    '.f-cta{display:block;padding:12px 14px;border:1px solid var(--ink);border-radius:12px;color:var(--ink);font-size:14px;text-decoration:none}.f-cta b{display:block;font-size:15px}.f-cta:hover{background:var(--soft)}',
    '.f-done{display:flex;align-items:center;gap:10px;color:var(--ok);font-weight:700}.f-done svg{width:22px;height:22px}',
    '.f-sum{margin:0;padding:12px 14px;border-radius:12px;background:var(--soft);font-size:14px}',
    '.f-sum div{display:flex;gap:10px;padding:2px 0}.f-sum dt{flex:0 0 84px;color:var(--muted)}.f-sum dd{margin:0;flex:1;min-width:0;overflow-wrap:anywhere}',
    '@media (max-width:640px){.funnel{padding-bottom:max(18px,env(safe-area-inset-bottom))}}',
  ].join('');

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function slug(v) { return String(v || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  /** What people type for a make, as the repair page calls it. */
  var MAKES = { vw: 'volkswagen', mercedes: 'mercedes-benz', alfa: 'alfa-romeo' };

  /** The same reading as toE164() on the server, so a typing mistake shows before anything is sent. */
  function phoneOk(v) {
    if (/[a-z]/i.test(v)) return false;
    var n = v.replace(/\(0\)/, '').replace(/[^\d+]/g, '').replace(/^00/, '+').replace(/^0/, '+49').replace(/^\+490/, '+49');
    return /^\+[1-9]\d{7,14}$/.test(n);
  }
  var RULES = {
    name: [function (v) { return v.length >= 2; }, 'Bitte geben Sie Ihren Namen ein.'],
    phone: [phoneOk, 'Bitte geben Sie die Telefonnummer mit Vorwahl ein, zum Beispiel 0151 23456789.'],
    postcode: [function (v) { return !v || /^\d{5}$/.test(v); }, 'Eine Postleitzahl hat fünf Ziffern. Sie können das Feld auch leer lassen.'],
  };

  function create(o) {
    var box = o.el;
    var style = document.createElement('style');
    style.textContent = CSS;
    o.root.insertBefore(style, o.root.firstChild);

    var s = fresh();
    var contact = {}; // never stored
    var run = 0; // every restart or step makes answers still on their way stale

    function fresh() { return { step: 'car', car: null, service: null, key: null, note: '', before: null, sent: null }; }
    function keep() {
      try {
        if (s.step === 'done') { sessionStorage.removeItem(STORE); return; }
        sessionStorage.setItem(STORE, JSON.stringify({ step: s.step, car: s.car, service: s.service, key: s.key }));
      } catch (e) { /* private mode */ }
    }

    function call(url, body) {
      var ctrl = window.AbortController ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 20000);
      return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctrl ? ctrl.signal : undefined })
        .then(function (r) { return r.status; }, function () { return 0; })
        .then(function (status) { clearTimeout(timer); return status; });
    }

    function find(list, id) { return list.filter(function (x) { return x[0] === id; })[0]; }
    function needsKey() { var f = find(SERVICES, s.service); return Boolean(f && f[2]); }
    function serviceLabel() { var f = find(SERVICES, s.service); return f ? f[1] : ''; }
    function keyLabel() { var f = s.key && find(KEYS, s.key); return f ? f[1] : ''; }
    function carName() { return s.car ? [s.car.make, s.car.model].filter(Boolean).join(' ') : ''; }
    function wanted() { return [serviceLabel(), keyLabel()].filter(Boolean).join(' · '); }
    function price() { return (o.config.prices && o.config.prices[s.service]) || ''; }
    function toProducts() { o.onProducts(s.car); }

    function go(step) { run++; s.step = step; keep(); render(true); }
    function afterCar() {
      if (!s.service) go('service');
      else if (needsKey() && s.key == null) go('key');
      else go('contact');
    }
    /** "Ändern" on the car: "Zurück" brings everything back as it was. */
    function change() {
      s.before = { step: s.step, car: s.car };
      go('car');
    }
    /** Another car: the kind of key was an answer about the old one. */
    function setCar(car) {
      var was = s.before ? s.before.car : s.car;
      if (JSON.stringify(was) !== JSON.stringify(car)) s.key = null;
      s.car = car;
      s.before = null;
      afterCar();
    }
    function back() {
      if (s.before && s.step === 'car') {
        var b = s.before;
        s.before = null;
        s.car = b.car;
        go(b.step);
        return;
      }
      if (s.step === 'contact') go(needsKey() ? 'key' : 'service');
      else if (s.step === 'key') go('service');
      else if (s.step === 'service') go('car');
      else o.onLeave();
    }

    /* -- steps --------------------------------------------------------- */

    function heading(title, hint) {
      var d = el('div');
      var h = el('h2', null, title);
      h.tabIndex = -1;
      d.appendChild(h);
      if (hint) d.appendChild(el('p', 'f-hint', hint));
      return d;
    }
    function link(text, fn) { var b = el('button', 'f-link', text); b.type = 'button'; b.addEventListener('click', fn); return b; }
    function alertBox(text, reach) {
      var a = el('div', 'f-alert', text);
      a.setAttribute('role', 'alert');
      if (reach) {
        a.appendChild(document.createTextNode(' Sie erreichen uns auch unter '));
        var t = el('a', null, o.config.phone);
        t.href = 'tel:' + o.config.phoneTel;
        a.appendChild(t);
        a.appendChild(document.createTextNode(' oder per '));
        var w = el('a', null, 'WhatsApp');
        // The car and the question only; name and number stay out of an address.
        w.href = o.config.whatsapp + '?text=' + encodeURIComponent('Guten Tag, ich habe eine Anfrage: ' + [carName(), s.car && s.car.year && 'Baujahr ' + s.car.year, wanted()].filter(Boolean).join(', '));
        w.target = '_blank'; w.rel = 'noopener noreferrer';
        a.appendChild(w);
        a.appendChild(document.createTextNode('.'));
      }
      return a;
    }
    function option(label, sub, pressed, fn) {
      var b = el('button', 'f-opt');
      b.type = 'button';
      if (pressed !== null) b.setAttribute('aria-pressed', pressed ? 'true' : 'false');
      var t = el('span', null, label);
      if (sub) t.appendChild(el('small', null, sub));
      b.appendChild(t);
      b.appendChild(o.icon('chevron'));
      b.addEventListener('click', fn);
      return b;
    }

    function field(name, label, attrs, optional) {
      var id = 'f-' + name;
      var d = el('div', 'f-field');
      var l = el('label', null, label);
      l.htmlFor = id;
      if (optional) l.appendChild(el('i', null, ' (optional)'));
      var i = el(attrs.area ? 'textarea' : 'input');
      i.id = id;
      i.name = name;
      Object.keys(attrs).forEach(function (k) { if (k !== 'area') i.setAttribute(k, attrs[k]); });
      if (!optional) i.setAttribute('aria-required', 'true');
      var er = el('div', 'f-err');
      er.id = id + '-e';
      d.appendChild(l); d.appendChild(i); d.appendChild(er);
      d.mark = function (text) {
        er.textContent = text || '';
        if (text) { i.setAttribute('aria-invalid', 'true'); i.setAttribute('aria-describedby', er.id); }
        else { i.removeAttribute('aria-invalid'); i.removeAttribute('aria-describedby'); }
      };
      d.input = i;
      return d;
    }

    function carStep() {
      var w = el('form', 'f-form');
      w.noValidate = true;
      w.appendChild(heading('Um welches Auto geht es?', 'Danach wählen Sie, was Sie brauchen.'));
      var make = field('make', 'Marke', { maxlength: 40, placeholder: 'Volkswagen', autocomplete: 'off' });
      var model = field('model', 'Modell', { maxlength: 60, placeholder: 'Golf', autocomplete: 'off' });
      var year = field('year', 'Baujahr', { maxlength: 4, inputmode: 'numeric', placeholder: '2016', autocomplete: 'off' }, true);
      if (s.car) { make.input.value = s.car.make || ''; model.input.value = s.car.model || ''; year.input.value = s.car.year || ''; }
      [make, model, year].forEach(function (x) { w.appendChild(x); });
      var b = el('button', 'f-go', 'Weiter');
      b.type = 'submit';
      w.appendChild(b);
      w.addEventListener('submit', function (e) {
        e.preventDefault();
        var m = make.input.value.trim(), d = model.input.value.trim(), y = year.input.value.trim(), n = Number(y);
        var yearBad = y && !(/^\d{4}$/.test(y) && n >= 1950 && n <= new Date().getFullYear() + 1);
        make.mark(m ? '' : 'Bitte geben Sie die Marke ein.');
        model.mark(d ? '' : 'Bitte geben Sie das Modell ein.');
        year.mark(yearBad ? 'Bitte geben Sie ein Baujahr ein, zum Beispiel 2016.' : '');
        var bad = !m ? make : !d ? model : yearBad ? year : null;
        if (bad) { bad.input.focus(); return; }
        o.track('form_step', { form_name: 'chat_form', step_number: 1, step_name: 'auto' });
        setCar({ make: m, model: d, year: y || null });
      });
      return w;
    }

    function carCard() {
      var c = el('div', 'f-car');
      var d = el('div');
      d.appendChild(el('b', null, carName()));
      var sub = s.car.year ? 'Baujahr ' + s.car.year : '';
      if (sub) d.appendChild(el('span', null, sub));
      c.appendChild(d);
      c.appendChild(link('Ändern', change));
      return c;
    }

    function serviceStep() {
      var w = el('div', 'f-form');
      w.appendChild(carCard());
      w.appendChild(heading('Was brauchen Sie?', 'Alle Arbeiten gehen per Post. Einen Monteur oder Einsatz vor Ort bieten wir in Deutschland nicht an.'));
      var list = el('div', 'f-list');
      list.appendChild(option('Passende Schlüssel und Teile ansehen', 'Im Shop suchen und selbst bestellen', null, toProducts));
      SERVICES.forEach(function (x) {
        list.appendChild(option(x[1], null, s.service === x[0], function () {
          o.track('form_step', { form_name: 'chat_form', step_number: 2, step_name: x[0] });
          if (s.service !== x[0]) { s.service = x[0]; s.key = null; }
          go(x[2] ? 'key' : 'contact');
        }));
      });
      w.appendChild(list);
      return w;
    }

    function keyStep() {
      var w = el('div', 'f-form');
      w.appendChild(heading('Welchen Schlüssel hat Ihr Auto?', 'Davon hängt der Preis ab.'));
      var list = el('div', 'f-list');
      KEYS.forEach(function (x) {
        list.appendChild(option(x[1], x[2], s.key === x[0], function () {
          s.key = x[0];
          go('contact');
        }));
      });
      w.appendChild(list);
      return w;
    }

    function priceBox() {
      var p = el('div', 'f-price');
      p.appendChild(el('small', null, wanted()));
      p.appendChild(price() ? el('b', null, price()) : el('b', 'f-none', 'Den Preis nennt Ihnen ein Kollege'));
      p.appendChild(el('small', null, (price() ? 'Inkl. MwSt., zzgl. Versand. ' : '') + find(SERVICES, s.service)[3]));
      return p;
    }

    function contactStep() {
      var w = el('form', 'f-form');
      w.noValidate = true;
      w.appendChild(carCard());
      w.appendChild(priceBox());
      if (s.service === 'reparatur') {
        var rep = el('a', 'f-cta');
        var mk = slug(s.car.make);
        rep.href = o.base + o.config.repairPage + '?marke=' + (MAKES[mk] || mk);
        rep.appendChild(el('b', null, 'Gleich online bestellen?'));
        rep.appendChild(document.createTextNode('Wählen Sie Ihr Gehäuse selbst aus, wir reparieren Ihren Schlüssel per Post.'));
        rep.addEventListener('click', function () { o.track('chat_repair_click', {}); });
        w.appendChild(rep);
      }
      w.appendChild(heading('Unter welcher Nummer erreichen wir Sie?', 'Ein Kollege prüft Ihre Anfrage und meldet sich bei Ihnen. Die Anfrage ist unverbindlich.'));
      var F = {
        name: field('name', 'Name', { maxlength: 80, autocomplete: 'name' }),
        phone: field('phone', 'Telefonnummer', { maxlength: 25, type: 'tel', inputmode: 'tel', autocomplete: 'tel', placeholder: '0151 23456789' }),
        postcode: field('postcode', 'Postleitzahl', { maxlength: 5, inputmode: 'numeric', autocomplete: 'postal-code', placeholder: '10115' }, true),
        message: field('message', 'Nachricht', { area: true, maxlength: 500 }, true),
      };
      Object.keys(F).forEach(function (k) { w.appendChild(F[k]); });
      Object.keys(F).forEach(function (k) {
        F[k].input.value = contact[k] != null ? contact[k] : k === 'message' ? s.note : '';
        F[k].input.addEventListener('input', function () {
          contact[k] = F[k].input.value;
          if (F[k].input.hasAttribute('aria-invalid')) F[k].mark('');
        });
      });
      var hp = el('div', 'f-hp');
      hp.setAttribute('aria-hidden', 'true');
      var trap = el('input');
      trap.name = 'hp'; trap.tabIndex = -1; trap.autocomplete = 'off';
      hp.appendChild(trap);
      w.appendChild(hp);
      var msg = el('div');
      w.appendChild(msg);
      var b = el('button', 'f-go', 'Anfrage senden');
      b.type = 'submit';
      w.appendChild(b);
      var pr = el('p', 'f-priv', 'Wir verwenden Ihre Angaben nur, um Sie zu kontaktieren. ');
      var a = el('a', null, 'Datenschutz');
      a.href = o.base + o.config.privacyPage;
      a.target = '_blank'; a.rel = 'noopener';
      pr.appendChild(a);
      w.appendChild(pr);

      function wrong(names) {
        var first = null;
        Object.keys(RULES).forEach(function (k) {
          var bad = names.indexOf(k) > -1;
          F[k].mark(bad ? RULES[k][1] : '');
          if (bad && !first) first = F[k].input;
        });
        if (first) first.focus();
        return Boolean(first);
      }
      function busy(on) {
        b.disabled = on;
        b.textContent = on ? 'Wird gesendet…' : 'Anfrage senden';
        Object.keys(F).forEach(function (k) { F[k].input.readOnly = on; });
      }

      w.addEventListener('submit', function (e) {
        e.preventDefault();
        if (b.disabled) return;
        msg.textContent = '';
        var v = {};
        Object.keys(F).forEach(function (k) { v[k] = F[k].input.value.trim(); contact[k] = F[k].input.value; });
        var bad = Object.keys(RULES).filter(function (k) { return !RULES[k][0](v[k]); });
        if (wrong(bad)) return;
        busy(true);
        var mine = run;
        call(o.base + '/api/chat/contact', {
          conversationId: o.conversationId(), name: v.name, phone: v.phone, postcode: v.postcode,
          brand: s.car.make, model: s.car.model, year: s.car.year, problem: wanted(), note: v.message, hp: trap.value,
        }).then(function (status) {
          if (status === 200) {
            o.track('chat_lead', { service: s.service });
            o.onSent();
            if (mine !== run) return;
            s.sent = { name: v.name, phone: v.phone };
            contact = {};
            go('done');
            return;
          }
          if (mine !== run) return;
          busy(false);
          if (status === 400) { wrong(['phone']); return; } // the server could not read the number
          msg.appendChild(status === 429
            ? alertBox('Sie haben bereits mehrere Anfragen gesendet. Bitte versuchen Sie es später noch einmal.', true)
            : alertBox('Das Senden hat nicht geklappt. Ihre Angaben stehen noch da, bitte versuchen Sie es noch einmal.', true));
          msg.scrollIntoView({ block: 'nearest' });
        });
      });
      return w;
    }

    function doneStep() {
      var w = el('div', 'f-form');
      var d = el('div', 'f-done');
      d.appendChild(o.icon('check'));
      d.appendChild(document.createTextNode('Anfrage gesendet'));
      w.appendChild(d);
      w.appendChild(heading('Vielen Dank, ' + s.sent.name + '.', 'Ein Kollege meldet sich unter ' + s.sent.phone + '. Wenn es eilt, rufen Sie uns an: ' + o.config.phone + '.'));
      var dl = el('dl', 'f-sum');
      [
        ['Auto', [carName(), s.car.year].filter(Boolean).join(' · ')],
        ['Anliegen', wanted()],
        ['Preis', price() ? price() + ' inkl. MwSt., zzgl. Versand. ' + find(SERVICES, s.service)[3] : 'nennt Ihnen ein Kollege'],
      ].forEach(function (x) {
        if (!x[1]) return;
        var r = el('div');
        r.appendChild(el('dt', null, x[0])); r.appendChild(el('dd', null, x[1]));
        dl.appendChild(r);
      });
      w.appendChild(dl);
      w.appendChild(link('Passende Schlüssel und Teile ansehen', toProducts));
      w.appendChild(link('Neue Anfrage', function () { api.start({}); }));
      w.appendChild(link('Zurück zum Chat', function () { o.onLeave(); }));
      return w;
    }

    var STEPS = { car: carStep, service: serviceStep, key: keyStep, contact: contactStep, done: doneStep };
    var NUMBER = { car: 1, service: 2, key: 3, contact: 4 };

    function render(focus) {
      box.textContent = '';
      box.hidden = false;
      var n = NUMBER[s.step];
      if (n) {
        var top = el('div', 'f-top');
        var b = el('button', 'f-back', 'Zurück');
        b.type = 'button';
        b.addEventListener('click', back);
        top.appendChild(b);
        var bar = el('div', 'f-bar');
        bar.setAttribute('aria-hidden', 'true');
        var i = el('i');
        i.style.width = n * 25 + '%';
        bar.appendChild(i);
        top.appendChild(bar);
        top.appendChild(el('span', null, 'Schritt ' + n + ' von 4'));
        box.appendChild(top);
      }
      var view = STEPS[s.step]();
      box.appendChild(view);
      box.scrollTop = 0;
      if (focus) {
        var t = s.step === 'car' ? box.querySelector('input') : box.querySelector('h2');
        if (t) t.focus({ preventScroll: true });
      }
      return view;
    }

    var api = {
      /** Begin a new request with whatever is already known. */
      start: function (given) {
        given = given || {};
        run++;
        s = fresh();
        s.service = find(SERVICES, given.service) ? given.service : null;
        s.note = given.message || '';
        if (given.postcode && !contact.postcode) contact.postcode = given.postcode;
        s.car = given.car && given.car.make ? given.car : null;
        if (s.car && s.car.model) afterCar();
        else go('car');
      },
      /** Back where the visitor was before opening another page. True when there was something to resume. */
      resume: function () {
        var old = null;
        try { old = JSON.parse(sessionStorage.getItem(STORE) || 'null'); } catch (e) { /* ignore */ }
        if (!old || !NUMBER[old.step]) return false;
        if (NUMBER[old.step] > 1 && !(old.car && old.car.make && old.car.model)) return false;
        if (NUMBER[old.step] > 2 && !find(SERVICES, old.service)) return false;
        s = fresh();
        ['step', 'car', 'service', 'key'].forEach(function (k) { if (old[k] != null) s[k] = old[k]; });
        render(false);
        return true;
      },
      reset: function () {
        run++;
        s = fresh();
        contact = {};
        box.textContent = '';
        box.hidden = true;
        try { sessionStorage.removeItem(STORE); } catch (e) { /* ignore */ }
      },
      active: function () { return !box.hidden; },
    };
    return api;
  }

  window.As24Funnel = { create: create };
})();
