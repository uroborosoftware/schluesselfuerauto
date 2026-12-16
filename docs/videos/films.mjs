/*
 * The six German explainer films: real photos, drawn parts and motion pinned to
 * the spoken word. The German edition of the Dutch docs/videos/films.mjs, with
 * the German shop's own facts: no mechanic at home, no partner addresses,
 * 6,99 € shipping, free from 49 €, repair 49,95 € plus the shell.
 *
 *   node films.mjs [id]  -> clips/<id>/ and ../../public/videos/<id>.vtt
 *   ./render.sh [id]     -> ../../public/videos/<id>.mp4 and .jpg
 *
 * audio/<id>.mp3 is one ElevenLabs recording per film (voice "Daniel - German
 * documentation", eleven_v4). It is not in git: the recordings are in the
 * ElevenLabs flow "Schlüssel für Auto – Erklärvideos (DE)". timing/<id>.json has
 * the moment each word is spoken; it belongs to exactly that recording.
 *
 * Never contradict: a Kennzeichen or Fahrzeugschein is not a Schlüsselcode;
 * cutting alone is not a working key. No speed promises, no struck-through prices.
 */
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const shop = join(here, '..', '..');
const TAIL = 2.8; /* seconds of end card after the last spoken word */

const prod = (id) => `public/images/products/${id}.webp`;
const seo = (name) => `public/images/seo/${name}.webp`;
const ASSETS = {
  'logo.webp': 'public/images/logo/schluesselfuerauto-logo.webp',
  'flip.webp': prod('p-0a3725ae2132'), /* flip key, 3 buttons */
  'fixed.webp': prod('p-c667de32f809'), /* fixed-blade key, 3 buttons */
  'smart.webp': prod('p-9d9cee1f49d5'), /* smart key */
  'smart2.webp': prod('p-c1b4c9c216ce'), /* smart key, 2 buttons */
  'card.webp': prod('p-a01b9836d932'), /* card-style smart key */
  'shell.webp': prod('p-df1b6316315e'), /* empty flip shell */
  'pcb.webp': prod('p-2ae297e343ad'), /* circuit board */
  'pcb4.webp': prod('p-10c75d92c77f'), /* circuit board, 4 buttons */
  'chip.webp': prod('p-2ae3ff55674d'), /* transponder chip */
  'chip2.webp': prod('p-da63bb933d2d'),
  'blade.webp': prod('p-82b2b99de1c8'),
  'machine.webp': seo('slotenmaker_voorraad_utrecht_sleutels'),
  'door.webp': seo('reserve_autosleutel_transponder_programmeren_utrecht'),
  'dash.webp': seo('smart-key-keyless-programmeren-autosleutel24-utrecht'),
  'press.webp': seo('autosleutel_bijmaken_utrecht_car_keys'),
  'bench.webp': seo('autosleutels-repareren-werkplaats-utrecht'),
  'tools.webp': 'public/images/diensten/autosleutel-specialist-uitrusting-utrecht-4.webp',
};
const r2 = (n) => Math.round(n * 100) / 100;
const norm = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const tick = '<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
const cross = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>';
const carSvg = '<svg viewBox="0 0 640 300"><path d="M40 205q0-50 60-56l70-10 78-66q18-14 44-14h150q30 0 50 20l62 62 46 10q30 8 30 40v48H40z" fill="#b93c20"/><path d="M212 138l58-50q10-8 26-8h44v58zM362 80h78q16 0 28 12l44 46H362z" fill="#dbeafe"/><rect x="372" y="158" width="46" height="10" rx="4" fill="#7c2713"/><circle cx="165" cy="238" r="46" fill="#0f172a"/><circle cx="165" cy="238" r="19" fill="#cbd5e1"/><circle cx="495" cy="238" r="46" fill="#0f172a"/><circle cx="495" cy="238" r="19" fill="#cbd5e1"/></svg>';

/* ---- animation plumbing: every call appends one GSAP line ---- */
let js = '';
const fx = (sel, from, to, t) => { js += `tl.fromTo(${JSON.stringify(sel)},${JSON.stringify(from)},${JSON.stringify(to)},${r2(t)});`; };
const to = (sel, vars, t) => { js += `tl.to(${JSON.stringify(sel)},${JSON.stringify(vars)},${r2(t)});`; };
const pop = (sel, t) => fx(sel, { opacity: 0, y: 40, scale: 0.9 }, { opacity: 1, y: 0, scale: 1, duration: 0.5, ease: 'back.out(1.5)' }, t);
const slide = (sel, t, dx = -90, dy = 0) => fx(sel, { opacity: 0, x: dx, y: dy }, { opacity: 1, x: 0, y: 0, duration: 0.55, ease: 'power3.out' }, t);

/* ---- parts: each is markup in the 1000x860 box plus the motion that brings it in at time t ---- */
let pid = 0;
const part = (html, play) => { const c = `q${pid++}`; return { c, html: html(c), play: (s) => play(`${s} .${c}`) }; };
const at2 = (x, y, w, h) => `left:${x}px;top:${y}px${w ? `;width:${w}px` : ''}${h ? `;height:${h}px` : ''}`;
const P = {
  photo: (file, x, y, w, h, t, o = {}) => part(
    (c) => `<div class="pc ${o.fit ? 'fit' : ''} ${c}" style="${at2(x, y, w, h)}${o.rot ? `;rotate:${o.rot}deg` : ''}"><img src="assets/${file}" alt="">${o.label ? `<small>${o.label}</small>` : ''}${o.num ? `<em class="num">${o.num}</em>` : ''}</div>`,
    (q) => {
      if (o.from === 'left') slide(q, t, -160); else if (o.from === 'right') slide(q, t, 160); else if (o.from === 'up') slide(q, t, 0, 160); else pop(q, t);
      if (!o.fit) fx(`${q} img`, { scale: 1.22 }, { scale: 1.03, duration: 9, ease: 'none' }, t);
    }),
  pill: (kind, big, x, y, t, o = {}) => part(
    (c) => `<div class="pill ${kind} ${c}" style="${at2(x, y)}"><em>${kind === 'ok' ? tick : cross}</em><span>${o.small ? `<small>${o.small}</small>` : ''}${big}</span></div>`,
    (q) => { pop(q, t); if (kind === 'no') fx(q, { x: 0 }, { x: 9, duration: 0.07, yoyo: true, repeat: 5 }, t + 0.55); }),
  row: (kind, text, x, y, w, t) => part(
    (c) => `<div class="rw ${kind} ${c}" style="${at2(x, y, w)}"><em>${kind === 'ok' ? tick : cross}</em><span>${text}</span></div>`,
    (q) => { slide(q, t); fx(`${q} em`, { scale: 0 }, { scale: 1, duration: 0.4, ease: 'back.out(2.5)' }, t + 0.25); }),
  price: (label, price, x, y, w, t) => part(
    (c) => `<div class="prc ${w < 600 ? 'sm' : ''} ${c}" style="${at2(x, y, w)}"><span>${label}</span><b>${price}</b></div>`,
    (q) => { slide(q, t, 120); fx(`${q} b`, { scale: 1.7, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.45, ease: 'back.out(1.8)' }, t + 0.2); }),
  step: (num, text, x, y, t) => part(
    (c) => `<div class="step ${c}" style="${at2(x, y)}"><b>${num}</b><span>${text}</span></div>`,
    (q) => { pop(q, t); fx(`${q} b`, { rotation: -180 }, { rotation: 0, duration: 0.6, ease: 'back.out(1.6)' }, t); }),
  big: (text, x, y, t, o = {}) => part(
    (c) => `<div class="bigs ${o.alt ? 'alt' : ''} ${c}" style="${at2(x, y, o.w)}">${text}</div>`,
    (q) => fx(q, { opacity: 0, scale: 1.5, rotation: o.rot ? o.rot * 2 : 0 }, { opacity: 1, scale: 1, rotation: o.rot || 0, duration: 0.4, ease: 'power4.in' }, t)),
  tag: (text, x, y, t) => part((c) => `<div class="tag ${c}" style="${at2(x, y)}">${text}</div>`, (q) => fx(q, { opacity: 0 }, { opacity: 1, duration: 0.3 }, t)),
  days: (x, y, w, t) => part(
    (c) => `<div class="cal ${c}" style="${at2(x, y, w)}">${[1, 2, 3, 4, 5].map((n) => `<div class="day${n >= 3 ? ' hit' : ''}"><span>Werktag</span><b>${n}</b></div>`).join('')}</div>`,
    (q) => { fx(`${q} .day`, { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, stagger: 0.12, ease: 'power3.out' }, t); fx(`${q} .hit`, { scale: 1 }, { scale: 1.1, duration: 0.35, yoyo: true, repeat: 5, stagger: 0.15 }, t + 0.9); }),
  ids: (x, y, t, t1, t2) => part(
    (c) => `<div class="idrow ${c}" style="${at2(x, y)}"><div class="doc"><small>Fahrzeugschein</small><u></u><u></u><u style="width:50%"></u><em class="bd ok">${tick}</em></div><div class="doc"><small>Ausweis</small><i></i><u></u><u style="width:50%"></u><em class="bd ok">${tick}</em></div></div>`,
    (q) => { fx(`${q} .doc`, { y: 80, opacity: 0, rotation: -6 }, { y: 0, opacity: 1, rotation: 0, duration: 0.5, stagger: 0.25, ease: 'back.out(1.4)' }, t); fx(`${q} .doc:nth-child(1) .bd`, { scale: 0 }, { scale: 1, duration: 0.4, ease: 'back.out(2.5)' }, t1); fx(`${q} .doc:nth-child(2) .bd`, { scale: 0 }, { scale: 1, duration: 0.4, ease: 'back.out(2.5)' }, t2); }),
  plate: (x, y, t) => part((c) => `<div class="plate ${c}" style="${at2(x, y)}"><span class="nl">D</span><b>XX YZ 123</b></div>`, (q) => slide(q, t, -200)),
  car: (x, y, w, t) => part(
    (c) => `<div class="carbox ${c}" style="${at2(x, y, w)}">${carSvg}<i></i></div>`,
    (q) => { fx(q, { opacity: 0 }, { opacity: 1, duration: 0.3 }, t); fx(`${q} svg`, { x: 60 }, { x: 0, duration: 0.6, ease: 'power2.out' }, t); }),
  code: (x, y, w, t) => part(
    (c) => `<div class="codechip ${c}" style="${at2(x, y, w)}"><small>Schlüsselcode (Beispiel)</small><div class="slots">${'<div class="slot"><div class="strip"><b>7</b><b>K</b><b>2</b><b>X</b></div></div>'.repeat(4)}</div></div>`,
    (q) => { pop(q, t); fx(`${q} .strip`, { y: 0 }, { y: -330, duration: 0.9, stagger: 0.14, ease: 'power3.out' }, t + 0.15); }),
  keycard: (x, y, w, t, tScratch) => part(
    (c) => `<div class="scard ${c}" style="${at2(x, y, w, 420)}"><div class="sh"><b>Schlüsselkarte</b><i></i></div><u></u><u style="width:52%"></u><div class="codef"><span>X X X X</span><div class="scr"></div></div></div>`,
    (q) => { fx(q, { y: 420, opacity: 0, rotation: -8 }, { y: 0, opacity: 1, rotation: -2, duration: 0.9, ease: 'power3.out' }, t); fx(`${q} .scr`, { clipPath: 'inset(0 0% 0 0)' }, { clipPath: 'inset(0 100% 0 0)', duration: 1.4, ease: 'power1.inOut' }, tScratch); }),
  vin: (x, y, w, t) => part(
    (c) => `<div class="vin ${c}" style="${at2(x, y, w)}"><small>Fahrgestellnummer (FIN)</small><b>•••••••••••••••••</b></div>`,
    (q) => slide(q, t, -200)),
  waves: (x, y, t, rep = 9) => part(
    (c) => `<span class="waves ${c}" style="${at2(x, y)}"><u></u><u></u><u></u></span>`,
    (q) => fx(`${q} u`, { opacity: 0 }, { opacity: 1, duration: 0.3, stagger: 0.2, repeat: rep, yoyo: true }, t)),
  phone: (file, x, y, h, t, tFlash) => part(
    (c) => `<div class="phone ${c}" style="${at2(x, y, Math.round(h * 0.52), h)}"><div class="screen"><img class="shot" src="assets/${file}" alt=""><svg class="brk" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M8 24V8h16M76 8h16v16M92 76v16H76M24 92H8V76"/></svg><i class="flash"></i></div></div>`,
    (q) => { fx(q, { y: 140, opacity: 0, rotation: -8 }, { y: 0, opacity: 1, rotation: -3, duration: 0.7, ease: 'power3.out' }, t); fx(`${q} .brk`, { scale: 1.3, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.35 }, tFlash - 0.35); fx(`${q} .flash`, { opacity: 0 }, { opacity: 0.95, duration: 0.07, yoyo: true, repeat: 1 }, tFlash); }),
  ring: (x, y, d, t) => part(
    (c) => `<i class="ring ${c}" style="${at2(x - d / 2, y - d / 2, d, d)}"></i>`,
    (q) => fx(q, { scale: 0.4, opacity: 0 }, { scale: 1.15, opacity: 1, duration: 0.8, repeat: 5, yoyo: true, ease: 'power1.inOut' }, t)),
  coin: (x, y, d, t) => part(
    (c) => `<div class="coin ${c}" style="${at2(x, y, d, d)}"><b>3V</b><span>Knopfzelle</span></div>`,
    (q) => fx(q, { scale: 0.5, opacity: 0, rotation: -120 }, { scale: 1, opacity: 1, rotation: 0, duration: 0.7, ease: 'back.out(1.5)' }, t)),
  seal: (glyph, x, y, d, t) => part(
    (c) => `<div class="seal ${c}" style="${at2(x, y, d, d)}"><b>${glyph}</b></div>`,
    (q) => { fx(q, { scale: 0.4, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, ease: 'back.out(1.8)' }, t); fx(`${q} b`, { rotation: -12 }, { rotation: 12, duration: 0.3, yoyo: true, repeat: 9, ease: 'sine.inOut' }, t + 0.4); }),
  box: (x, y, w, t) => part(
    (c) => `<svg class="abs ${c}" style="${at2(x, y, w)}" viewBox="0 0 300 280"><path d="M20 80 150 20l130 60v130l-130 60-130-60z" fill="#d9a066"/><path d="M20 80l130 60 130-60M150 140v130" fill="none" stroke="#8a5a2b" stroke-width="8"/></svg>`,
    (q) => fx(q, { x: -700, rotation: -30, opacity: 0 }, { x: 0, rotation: 0, opacity: 1, duration: 1.1, ease: 'power2.out' }, t)),
  cutblade: (x, y, w, t) => part(
    (c) => `<svg class="abs ${c}" style="${at2(x, y, w)}" viewBox="0 0 900 300"><rect x="0" y="90" width="210" height="120" rx="6" fill="#0f172a"/><rect x="210" y="115" width="640" height="70" fill="#cbd5e1"/><path d="M850 115l40 35-40 35z" fill="#cbd5e1"/><g class="cuts" fill="#f8fafc"><path d="M300 115l30 36 30-36z"/><path d="M420 115l24 24 24-24z"/><path d="M520 115l34 42 34-42z"/><path d="M650 115l24 26 24-26z"/><path d="M750 115l30 34 30-34z"/></g><circle class="cut2" cx="300" cy="84" r="38" fill="#b93c20"/></svg>`,
    (q) => { fx(q, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.4 }, t - 0.3); fx(`${q} .cuts path`, { opacity: 0 }, { opacity: 1, duration: 0.1, stagger: 0.32 }, t); fx(`${q} .cut2`, { x: 0 }, { x: 480, duration: 1.6, ease: 'none' }, t - 0.1); }),
};

/*
 * The films. `beats` has one entry per paragraph of the recording: the on-screen
 * title and extra lines, the first words of the paragraph (so a new recording
 * cannot silently shift the scenes), and the scene itself.
 * A scene gets a(word, n) = the moment that word is spoken, T = start of the beat.
 */
const FILMS = {
  reparatie: {
    title: 'Autoschlüssel defekt? Wir reparieren ihn',
    url: 'schluesselfuerauto.de',
    beats: [
      { from: 'Ihr Schlüssel macht', cards: ['Autoschlüssel defekt?', 'Oft lässt er sich reparieren'], scene: (a, T) => ({ theme: 'dark', parts: [
        P.photo('press.webp', 40, 90, 400, 460, T + 0.2, { from: 'left', label: 'Funktioniert nicht richtig' }),
        P.row('no', 'Taste reagiert nicht', 470, 90, 500, a('Taste') - 0.2),
        P.row('no', 'Gehäuse gebrochen', 470, 190, 500, a('gebrochen') - 0.3),
        P.row('no', 'Bart klappt nicht aus', 470, 290, 500, a('Bart') - 0.2),
        P.big('Reparieren', 500, 520, a('reparieren') - 0.2, { rot: -4 }),
      ], subs: [a('reparieren')] }) },
      { from: 'Was wir am', cards: ['Was wir reparieren', 'Tasten · Gehäuse · Klappmechanik'], scene: (a) => ({ theme: 'light', parts: [
        P.photo('pcb.webp', 30, 60, 300, 340, a('Tasten') - 0.3, { fit: true, label: 'Tasten' }),
        P.photo('shell.webp', 350, 60, 300, 340, a('Gehäuse') - 0.4, { fit: true, label: 'Gehäuse' }),
        P.photo('flip.webp', 670, 60, 300, 340, a('Klappmechanik') - 0.4, { fit: true, label: 'Klappmechanik' }),
        P.photo('bench.webp', 30, 450, 300, 360, a('setzen') - 0.3, { from: 'left' }),
        P.pill('ok', 'Elektronik ins neue Gehäuse', 370, 500, a('Elektronik') - 0.2),
        P.pill('ok', 'Tasten werden repariert', 370, 640, a('lose') - 0.3),
      ], subs: [a('Tasten')] }) },
      { from: 'Der große Vorteil', cards: ['Ihr Chip bleibt', 'Hat er vorher funktioniert: nichts anlernen'], scene: (a, T) => ({ theme: 'dark', parts: [
        P.photo('chip.webp', 40, 90, 360, 440, T + 0.3, { fit: true, from: 'left', label: 'Ihr eigener Chip' }),
        P.ring(220, 290, 230, a('Chip') - 0.1),
        P.pill('ok', 'Nichts anlernen', 470, 110, a('nichts') - 0.2),
        P.car(470, 290, 480, a('Auto') - 0.5),
        P.waves(420, 380, a('startet') - 0.4, 7),
        P.pill('ok', 'Startet wie vorher', 470, 660, a('startet') - 0.1),
      ], subs: [a('vorher')] }) },
      { from: 'So geht es', cards: ['So geht es', 'Gehäuse kommt dazu'], scene: (a) => ({ theme: 'photo', bg: 'bench.webp', parts: [
        P.step('1', 'Gehäuse + Reparatur bestellen', 40, 20, a('bestellen') - 0.3),
        P.step('2', 'Schlüssel einsenden', 40, 120, a('senden') - 0.3),
        P.box(60, 190, 190, a('senden')),
        P.tag('Porto zahlen Sie', 290, 280, a('Porto') - 0.2),
        P.step('3', 'In zwei Werktagen zurück', 40, 420, a('Innerhalb') - 0.2),
        P.tag('nach Eingang bei uns', 130, 500, a('Eingang') - 0.2),
        P.price('Reparatur', '49,95 €', 40, 600, 920, a('neunundvierzig') - 0.2),
      ], subs: [a('dazu')] }) },
      { from: 'Achtung: Ist', cards: ['Der einzige Schlüssel?'], scene: (a) => ({ theme: 'light', parts: [
        P.photo('flip.webp', 40, 110, 360, 440, a('einziger') - 0.4, { fit: true, from: 'left', label: 'Ihr einziger Schlüssel' }),
        P.pill('no', 'Solange nicht fahren', 440, 180, a('fahren') - 0.4),
        P.big('Gut planen', 440, 420, a('Planen') - 0.1, { rot: -3 }),
      ] }) },
      { from: 'Und wenn alle', cards: ['Alle Schlüssel weg?', 'Neuer Schlüssel: am Auto anlernen'], scene: (a, T) => ({ theme: 'dark', parts: [
        P.seal('?', 60, 190, 360, T + 0.2),
        P.pill('no', 'Reparatur hilft nicht', 480, 200, a('hilft') - 0.1),
        P.pill('ok', 'Vertragshändler', 480, 360, a('Vertragshändler') - 0.2),
        P.pill('ok', 'Werkstatt', 480, 480, a('Vertragshändler') + 0.5),
      ], subs: [a('angelernt')] }) },
    ],
  },
  sleutelcode: {
    title: 'Was ist ein Schlüsselcode und wo steht er?',
    url: 'schluesselfuerauto.de',
    beats: [
      { from: 'Der Schlüsselcode ist', cards: ['Schlüsselcode = der Code Ihres Schlosses'], scene: (a, T) => ({ theme: 'light', parts: [
        P.photo('blade.webp', 40, 60, 300, 330, T + 0.2, { fit: true, from: 'left', label: 'Schlüsselbart' }),
        P.code(390, 90, 560, a('Code') - 0.15),
        P.cutblade(60, 450, 880, a('gefräst') - 0.3),
        P.tag('Rillen', 250, 760, a('Rillen') - 0.1),
        P.tag('Tiefe', 560, 760, a('Tiefe') - 0.1),
      ] }) },
      { from: 'Das wichtigste Missverständnis', cards: ['Vom Foto nicht ablesbar'], scene: (a, T) => ({ theme: 'dark', parts: [
        P.phone('flip.webp', 40, 60, 700, T + 0.2, a('Foto') + 0.1),
        P.tag('Was ein Foto zeigt', 480, 200, a('Auch') - 0.2),
        P.pill('no', 'Nicht den Code', 480, 420, a('Code', 2) - 0.3),
        P.pill('ok', 'Nur die Bauart', 480, 280, a('Bauart') - 0.2),
        P.big('Kein Code', 60, 400, a('nicht') - 0.2, { rot: -10 }),
      ] }) },
      { from: 'Wo steht er', cards: ['1. Schlüsselkarte', 'Auch „Security Card“ genannt', 'Getrennt von den Schlüsseln aufbewahren'], scene: (a) => ({ theme: 'photo', bg: 'dash.webp', parts: [
        P.keycard(170, 60, 660, a('Schlüsselkarte') - 0.4, a('Freirubbeln') - 0.9),
        P.pill('ok', 'Handschuhfach', 40, 560, a('Handschuhfach') - 0.2),
        P.pill('ok', 'Bordmappe', 480, 560, a('Bordmappe') - 0.2),
        P.pill('no', 'Nicht am Schlüsselbund', 230, 690, a('getrennt') - 0.2),
      ], subs: [a('Security'), a('getrennt')] }) },
      { from: 'Keine Karte mehr', cards: ['2. Vertragshändler', 'Sucht den Code anhand der Fahrgestellnummer', 'Kennzeichen oder Fahrzeugschein ≠ Schlüsselcode'], scene: (a) => ({ theme: 'light', parts: [
        P.row('ok', 'Vertragshändler: darf nachsehen', 40, 60, 900, a('Vertragshändler') - 0.2),
        P.vin(40, 180, 620, a('Fahrgestellnummer') - 0.3),
        P.row('no', 'Wir: können das nicht', 40, 340, 900, a('Wir') - 0.1),
        P.plate(40, 450, a('Kennzeichen') - 0.2),
        P.pill('no', 'Kein Schlüsselcode', 520, 465, a('kein') - 0.2),
        P.ids(40, 650, a('nachweisen') - 0.3, a('Fahrzeugschein', 2), a('Ausweis')),
      ], subs: [a('heraussuchen') - 0.3, a('Kennzeichen')] }) },
      { from: 'Und der dritte', cards: ['3. Fachbetrieb in Ihrer Nähe', 'Liest den Code am Schloss aus', 'Ohne Code fräsen wir nicht'], scene: (a) => ({ theme: 'dark', parts: [
        P.photo('tools.webp', 40, 90, 420, 500, a('Fachbetrieb') - 0.3, { from: 'left', label: 'Mit Fachwerkzeug' }),
        P.car(510, 120, 440, a('Schloss') - 0.6),
        P.pill('ok', 'Code aus dem Schloss', 500, 440, a('aus') - 0.3),
        P.big('Ohne Code kein Fräsen', 70, 670, a('Ohne') - 0.1, { rot: -2 }),
      ], subs: [a('Code'), a('Ohne')] }) },
      { from: 'Noch eins, denn', cards: ['Fräsen ≠ fahrbereiter Schlüssel', 'Fräsen öffnet die Tür · Anlernen startet den Motor'], scene: (a) => ({ theme: 'light', parts: [
        P.step('1', 'Fräsen', 40, 14, a('fräsen') - 0.3),
        P.photo('machine.webp', 40, 95, 280, 290, a('fräsen') - 0.1, { from: 'left' }),
        P.photo('door.webp', 360, 95, 280, 290, a('Tür') - 0.4, { from: 'up' }),
        P.pill('ok', 'Tür geht auf', 670, 120, a('Tür') - 0.1),
        P.pill('no', 'Motor aus', 670, 250, a('Motor') - 0.1),
        P.step('2', 'Anlernen', 40, 430, a('Chip') - 0.3),
        P.photo('chip.webp', 40, 515, 280, 300, a('Chip') - 0.1, { fit: true, from: 'left', label: 'Chip im Schlüssel' }),
        P.photo('dash.webp', 360, 515, 280, 300, a('angelernt') - 0.3, { from: 'up', label: 'Am Auto selbst' }),
        P.pill('ok', 'Motor startet', 670, 600, a('selbst') - 0.1),
      ], subs: [a('zwei') - 0.3] }) },
    ],
  },
  'welke-sleutel': {
    title: 'Welchen Autoschlüssel habe ich?',
    url: 'schluesselfuerauto.de',
    beats: [
      { from: 'Bevor Sie einen', cards: ['Welchen Schlüssel habe ich?'], scene: (a, T) => ({ theme: 'dark', parts: [
        P.photo('fixed.webp', 40, 30, 440, 380, T + 0.2, { fit: true, from: 'left' }),
        P.photo('flip.webp', 520, 30, 440, 380, T + 0.4, { fit: true, from: 'right' }),
        P.photo('smart.webp', 40, 440, 440, 380, T + 0.6, { fit: true, from: 'left' }),
        P.photo('card.webp', 520, 440, 440, 380, T + 0.8, { fit: true, from: 'right' }),
        P.big('4 Bauarten', 300, 360, a('vier') - 0.2, { rot: -5 }),
        P.pill('ok', '30 Sekunden', 340, 520, a('dreißig') - 0.1),
      ] }) },
      { from: 'Erste Frage', cards: ['1. Tasten zählen', '3 Tasten passen nicht zu einem Auto mit 2'], scene: (a) => ({ theme: 'light', parts: [
        P.photo('smart2.webp', 30, 130, 300, 360, a('Zwei') - 0.3, { fit: true, num: 2 }),
        P.photo('flip.webp', 350, 130, 300, 360, a('drei') - 0.3, { fit: true, num: 3 }),
        P.photo('pcb4.webp', 670, 130, 300, 360, a('vier') - 0.3, { fit: true, num: 4 }),
        P.tag('Zahl der Tasten', 30, 70, a('Tasten') - 0.2),
        P.pill('no', '3 Tasten passen nicht zu 2', 190, 580, a('passt') - 0.2, { small: 'Auch wenn er genauso aussieht' }),
      ], subs: [a('passt')] }) },
      { from: 'Zweite Frage', cards: ['2. Wie sitzt der Bart?'], scene: (a) => ({ theme: 'dark', parts: [
        P.photo('flip.webp', 30, 110, 300, 400, a('Klappt') - 0.2, { fit: true, label: 'Klappschlüssel' }),
        P.tag('Klappt aus', 30, 540, a('Klappschlüssel')),
        P.photo('fixed.webp', 350, 110, 300, 400, a('Sitzt') - 0.2, { fit: true, label: 'Starrer Schlüssel' }),
        P.tag('Sitzt fest', 350, 540, a('fest')),
        P.photo('smart.webp', 670, 110, 300, 400, a('keinen') - 0.3, { fit: true, label: 'Smart Key' }),
        P.tag('Kein Bart', 670, 540, a('Smart')),
        P.photo('dash.webp', 700, 610, 260, 210, a('Startknopf') - 0.4, { from: 'up' }),
        P.pill('ok', 'Start per Startknopf', 60, 680, a('Startknopf') - 0.1),
      ] }) },
      { from: 'Dritte Frage', cards: ['3. Der Chip', 'Ohne passenden Chip startet der Motor nicht'], scene: (a) => ({ theme: 'light', parts: [
        P.photo('flip.webp', 40, 90, 380, 460, a('Chip') - 0.4, { fit: true, from: 'left' }),
        P.ring(230, 230, 190, a('steckt') - 0.1),
        P.photo('chip2.webp', 520, 60, 210, 240, a('Transponder') - 0.3, { fit: true }),
        P.photo('chip.webp', 750, 60, 210, 240, a('Transponder') - 0.1, { fit: true }),
        P.tag('Transponder', 520, 320, a('Transponder')),
        P.pill('ok', 'Auto erkennt ihn', 500, 380, a('erkennt') - 0.2),
        P.tag('Ohne den richtigen Chip', 60, 575, a('Ohne') - 0.2),
        P.pill('ok', 'Tür geht vielleicht auf', 60, 620, a('Tür') - 0.2),
        P.pill('no', 'Motor startet nicht', 60, 730, a('Motor') - 0.1),
      ], subs: [a('Ohne')] }) },
      { from: 'Dazu kommt die', cards: ['Und die Frequenz', 'Steht in unseren Artikeldaten'], scene: (a) => ({ theme: 'dark', parts: [
        P.photo('pcb.webp', 40, 70, 340, 420, a('Frequenz') - 0.4, { fit: true, from: 'left' }),
        P.big('433 MHz', 430, 70, a('Megahertz') - 1.6),
        P.big('868 MHz', 430, 200, a('seltener') + 0.3, { alt: true }),
        P.big('315 MHz', 430, 330, a('oder') + 0.1, { alt: true }),
        P.row('ok', 'Tastenzahl', 430, 500, 520, a('Tastenzahl') - 0.2),
        P.row('ok', 'Chip', 430, 600, 520, a('Chip') - 0.2),
        P.row('ok', 'Schlüsselbart', 430, 700, 520, a('Schlüsselbart') - 0.2),
      ], subs: [a('Angaben')] }) },
      { from: 'Sie sind unsicher', cards: ['Unsicher? Foto senden', 'Dazu Marke, Modell und Baujahr'], scene: (a) => ({ theme: 'light', parts: [
        P.phone('flip.webp', 50, 60, 700, a('Foto') - 0.6, a('Foto') + 0.1),
        P.tag('Beide Seiten des Schlüssels', 470, 100, a('beiden') - 0.1),
        P.row('ok', 'Marke', 470, 160, 480, a('Marke') - 0.2),
        P.row('ok', 'Modell', 470, 255, 480, a('Modell') - 0.2),
        P.row('ok', 'Baujahr', 470, 350, 480, a('Baujahr') - 0.2),
        P.pill('ok', 'Wir suchen mit', 470, 490, a('suchen') - 0.2),
        P.pill('no', 'Foto ≠ Schlüsselcode', 470, 620, a('reicht') - 0.1),
      ], subs: [a('Marke')] }) },
    ],
  },
  inleren: {
    title: 'Was ist Anlernen, und wann ist es nötig?',
    url: 'schluesselfuerauto.de',
    beats: [
      { from: 'Sie haben einen', cards: ['Neuer Schlüssel tut nichts?', 'Anlernen = mit Ihrem Auto verbinden'], scene: (a, T) => ({ theme: 'dark', parts: [
        P.photo('flip.webp', 40, 150, 360, 430, T + 0.2, { fit: true, from: 'left' }),
        P.car(540, 250, 440, T + 0.4),
        P.pill('no', 'Auto reagiert nicht', 520, 110, a('nichts') - 0.1),
        P.big('Leer', 110, 90, a('leer') - 0.1, { rot: -8 }),
        P.waves(425, 330, a('verbunden') - 0.3, 13),
        P.pill('ok', 'Mit Ihrem Auto verbinden', 260, 690, a('Anlernen') - 0.2, { small: 'Anlernen = Programmieren' }),
      ], subs: [a('verbunden')] }) },
      { from: 'Im Schlüssel stecken', cards: ['2 Teile: Fernbedienung + Transponder'], scene: (a) => ({ theme: 'light', parts: [
        P.photo('pcb.webp', 40, 60, 400, 420, a('Fernbedienung') - 0.3, { fit: true, from: 'left', label: 'Fernbedienung' }),
        P.pill('ok', 'Öffnen, schließen', 40, 500, a('Öffnen') - 0.1),
        P.photo('chip.webp', 540, 60, 400, 420, a('Transponder') - 0.3, { fit: true, from: 'right', label: 'Transponder (Chip)' }),
        P.pill('ok', 'Motor startet', 540, 500, a('startet') - 0.2),
        P.tag('Kann also vorkommen', 40, 625, a('Türen') - 0.5),
        P.pill('ok', 'Türen gehen auf', 40, 670, a('Türen') - 0.1),
        P.pill('no', 'Motor bleibt aus', 540, 670, a('Motor', 2) - 0.1),
      ] }) },
      { from: 'Wann ist das', cards: ['Wann ist Anlernen nötig?', 'Batterie gewechselt → nein', 'Gehäuse getauscht, Chip umgesetzt → nein', 'Neuer Schlüssel oder Chip → immer'], scene: (a) => ({ theme: 'dark', parts: [
        P.coin(60, 120, 260, a('Batterie') - 0.3),
        P.tag('Batterie', 110, 400, a('Batterie')),
        P.pill('ok', 'Nein', 90, 450, a('nein') - 0.1),
        P.photo('shell.webp', 370, 110, 270, 280, a('Gehäuse') - 0.3, { fit: true, label: 'Gehäuse' }),
        P.pill('ok', 'Nein', 410, 450, a('nein', 2) - 0.1),
        P.photo('flip.webp', 690, 110, 270, 280, a('komplett') - 0.3, { fit: true, label: 'Neu oder neuer Chip' }),
        P.pill('no', 'Immer', 730, 450, a('dann') - 0.1),
        P.big('Anlernen nötig?', 220, 620, a('nötig') - 0.2),
      ], subs: [a('nein') + 0.3, a('nein', 2) + 0.3, a('komplett')] }) },
      { from: 'Und wie geht', cards: ['Wer lernt den Schlüssel an?', 'Ein Betrieb in Ihrer Nähe'], scene: (a) => ({ theme: 'photo', bg: 'tools.webp', parts: [
        P.pill('ok', 'Manchmal selbst möglich', 40, 40, a('selbst') - 0.2, { small: 'Bei einem Teil der Modelle' }),
        P.photo('tools.webp', 40, 200, 400, 480, a('Diagnosegerät') - 0.5, { from: 'left', label: 'Meist: Diagnosegerät' }),
        P.row('ok', 'Werkstatt', 480, 220, 480, a('Werkstatt') - 0.2),
        P.row('ok', 'Auto-Schlüsseldienst', 480, 320, 480, a('Schlüsseldienst') - 0.2),
        P.row('ok', 'Vertragshändler', 480, 420, 480, a('Vertragshändler') - 0.2),
        P.pill('no', 'Wir schicken keinen Monteur', 400, 720, a('Monteur') - 0.2),
      ], subs: [a('Nähe')] }) },
      { from: 'Wichtig: Zum', cards: ['Eigentum nachweisen', 'Mit einem zweiten Schlüssel geht es oft einfacher'], scene: (a) => ({ theme: 'light', parts: [
        P.ids(40, 70, a('nachweisen') - 0.3, a('Auto') - 0.1, a('gehört') - 0.1),
        P.photo('door.webp', 610, 60, 360, 420, a('funktionierenden') - 0.3, { from: 'right', label: 'Noch ein Schlüssel da' }),
        P.pill('ok', 'Oft einfacher', 610, 510, a('einfacher') - 0.2),
        P.big('Nicht aufschieben', 130, 650, a('lieber') - 0.1, { rot: -4 }),
      ], subs: [a('funktionierenden')] }) },
    ],
  },
  behuizing: {
    title: 'Schlüsselgehäuse wechseln: Kann ich das selbst?',
    url: 'schluesselfuerauto.de',
    beats: [
      { from: 'Ihr Schlüssel funktioniert', cards: ['Gehäuse kaputt, Schlüssel geht noch?', 'Dann genügt ein neues Gehäuse'], scene: (a, T) => ({ theme: 'dark', parts: [
        P.photo('press.webp', 40, 90, 400, 460, T + 0.2, { from: 'left', label: 'Funktioniert noch' }),
        P.row('no', 'Gehäuse gebrochen', 470, 90, 500, a('gebrochen') - 0.2),
        P.row('no', 'Tasten abgenutzt', 470, 190, 500, a('abgenutzt') - 0.2),
        P.row('no', 'Gummi löst sich', 470, 290, 500, a('Gummi') - 0.2),
        P.photo('shell.webp', 520, 430, 260, 280, a('Gehäuse', 2) - 0.7, { fit: true, rot: 5 }),
        P.pill('ok', 'Nur ein neues Gehäuse', 400, 740, a('Gehäuse', 2) - 0.3),
      ], subs: [a('sondern')] }) },
      { from: 'Die Idee ist', cards: ['Elektronik umsetzen', 'Nichts anlernen: Der Chip bleibt derselbe'], scene: (a) => ({ theme: 'light', parts: [
        P.photo('flip.webp', 30, 120, 280, 340, a('Elektronik') - 0.5, { fit: true, from: 'left', label: 'Altes Gehäuse' }),
        P.photo('shell.webp', 690, 120, 280, 340, a('Platine') - 0.6, { fit: true, from: 'right', label: 'Neues Gehäuse' }),
        P.photo('pcb.webp', 60, 500, 200, 220, a('Platine') - 0.3, { fit: true, label: 'Platine' }),
        P.photo('chip.webp', 280, 500, 200, 220, a('Transponder') - 0.3, { fit: true, label: 'Transponder' }),
        P.pill('ok', 'Nichts anlernen', 320, 760, a('nichts') - 0.2),
        P.tag('Elektronik bleibt dieselbe', 300, 60, a('Elektronik')),
      ], subs: [a('nichts')], extra: (s) => { to(`${s} .q2`, { x: 510, duration: 0.9, ease: 'power3.inOut' }, a('neue') - 0.5); to(`${s} .q3`, { x: 500, duration: 0.9, ease: 'power3.inOut' }, a('neue') - 0.3); } }) },
      { from: 'Können Sie das', cards: ['Was Sie brauchen', 'Erst ein Foto, dann lösen'], scene: (a, T) => ({ theme: 'photo', bg: 'bench.webp', parts: [
        P.photo('bench.webp', 40, 60, 430, 480, T + 0.3, { from: 'left', label: 'Meistens geht es selbst' }),
        P.row('ok', 'Schraubendreher', 500, 50, 480, a('Schraubendreher') - 0.3),
        P.row('ok', 'Kunststoffhebel', 500, 190, 480, a('Kunststoffhebel') - 0.2),
        P.row('ok', 'Tisch mit gutem Licht', 500, 290, 480, a('Tisch') - 0.2),
        P.phone('flip.webp', 640, 420, 400, a('Foto') - 0.7, a('Foto') + 0.1),
        P.pill('ok', 'Zuerst ein Foto', 40, 620, a('Foto') - 0.1, { small: 'Ihre Vorlage' }),
      ], subs: [a('Foto')] }) },
      { from: 'An zwei Stellen', cards: ['Hier geht es schief', '1. Der Bart muss gefräst sein', '2. Den Transponder nicht vergessen'], scene: (a) => ({ theme: 'light', parts: [
        P.step('1', 'Bart fräsen', 40, 10, a('Erstens') - 0.1),
        P.photo('blade.webp', 40, 90, 240, 250, a('Schlüsselbart') - 0.2, { fit: true, from: 'left' }),
        P.cutblade(310, 130, 330, a('gefräst') - 0.4),
        P.price('Fräsen', '19,95 €', 650, 120, 365, a('neunzehn') - 0.2),
        P.tag('nach Schlüsselcode', 660, 260, a('Schlüsselcode') - 0.1),
        P.step('2', 'Transponder mitnehmen', 40, 440, a('Zweitens') - 0.1),
        P.photo('chip.webp', 40, 520, 250, 290, a('Transponder') - 0.2, { fit: true, from: 'left', label: 'Kleines, loses Teil' }),
        P.ring(165, 640, 200, a('kleines') - 0.1),
        P.pill('no', 'Vergessen? Kein Start', 340, 620, a('startet') - 0.3),
      ], subs: [a('Schlüsselbart'), a('Transponder')] }) },
      { from: 'Und wenn das', cards: ['Gleich mitmachen: Batterie', 'Oder wir setzen die Elektronik um'], scene: (a) => ({ theme: 'dark', parts: [
        P.coin(60, 110, 330, a('Batterie') - 0.6),
        P.pill('ok', 'Neue Batterie einsetzen', 420, 180, a('Batterie') - 0.1, { small: 'Wenn es schon offen ist' }),
        P.photo('bench.webp', 40, 520, 320, 290, a('selbst') - 0.3, { from: 'left' }),
        P.price('Wir setzen um', '29,95 €', 400, 560, 560, a('neunundzwanzig') - 0.2),
      ], subs: [a('senden')] }) },
    ],
  },
  levertijd: {
    title: 'Lieferzeit und Versandkosten',
    url: 'schluesselfuerauto.de',
    beats: [
      { from: 'Zwei Fragen hören', cards: ['Lieferzeit und Versandkosten'], scene: (a, T) => ({ theme: 'dark', parts: [
        P.box(330, 40, 330, T + 0.2),
        P.big('Wann ist es da?', 100, 430, a('Wann') - 0.1, { rot: -3 }),
        P.big('Was kostet der Versand?', 60, 590, a('kostet') - 0.2, { rot: 2, alt: true }),
        P.pill('ok', 'Ohne Kleingedrucktes', 270, 760, a('ehrliche') - 0.2),
      ] }) },
      { from: 'Die Lieferzeit beträgt', cards: ['3–5 Werktage', 'Vor der Bestellung prüfen: passt er zum Auto?'], scene: (a) => ({ theme: 'light', parts: [
        P.days(40, 60, 920, a('drei') - 0.3),
        P.pill('no', 'Nicht am selben Tag', 40, 300, a('selben') - 0.3),
        P.photo('flip.webp', 40, 430, 320, 380, a('Prüfen') - 0.2, { fit: true, from: 'left', label: 'Vorher prüfen' }),
        P.row('ok', 'Bauart', 400, 430, 560, a('Bauart') - 0.2),
        P.row('ok', 'Frequenz', 400, 525, 560, a('Frequenz') - 0.2),
        P.row('ok', 'Chip', 400, 620, 560, a('Chip') - 0.2),
        P.pill('ok', 'Wir prüfen kostenlos', 400, 735, a('kostenlos') - 0.4),
      ], subs: [a('Prüfen')] }) },
      { from: 'Der Versand innerhalb', cards: ['Versandkosten', 'Versand nur innerhalb Deutschlands'], scene: (a) => ({ theme: 'dark', parts: [
        P.price('Versand', '6,99 €', 40, 100, 920, a('sechs') - 0.2),
        P.price('Ab 49 €', 'kostenlos', 40, 280, 920, a('neunundvierzig') - 0.2),
        P.box(60, 500, 260, a('liefern') - 0.2),
        P.pill('ok', 'Lieferung nach Deutschland', 360, 590, a('Deutschland') - 0.5),
      ], subs: [a('versenden') - 0.1] }) },
      { from: 'Sie haben vierzehn', cards: ['Widerruf und Garantie', 'Garantie zusätzlich zur gesetzlichen Gewährleistung', 'Nach Ihren Angaben gefräst: kein Widerruf'], scene: (a) => ({ theme: 'light', parts: [
        P.big('14 Tage Widerruf', 40, 60, a('vierzehn') - 0.2),
        P.big('12 Monate Garantie', 40, 200, a('zwölf') - 0.2, { alt: true }),
        P.tag('auf die Elektronik', 40, 320, a('Elektronik') - 0.2),
        P.photo('blade.webp', 40, 400, 240, 260, a('fräsen') - 0.4, { fit: true, label: 'Gefräst' }),
        P.cutblade(320, 420, 560, a('fräsen') - 0.1),
        P.pill('no', 'Extra angefertigt: kein Widerruf', 40, 710, a('extra') - 0.2),
      ], subs: [a('zusätzlich'), a('kein') - 0.2] }) },
      { from: 'Bei einer Reparatur', cards: ['Und bei einer Reparatur?', 'Zurück innerhalb von zwei Werktagen nach Eingang'], scene: (a) => ({ theme: 'photo', bg: 'bench.webp', parts: [
        P.step('1', 'Schlüssel einsenden', 40, 40, a('senden') - 0.2),
        P.box(60, 120, 230, a('Schlüssel') - 0.2),
        P.step('2', 'In zwei Werktagen zurück', 40, 400, a('Innerhalb') - 0.1),
        P.photo('bench.webp', 660, 90, 300, 280, a('Reparatur') - 0.1, { from: 'right', label: 'Reparatur' }),
        P.pill('ok', 'Anrufen', 40, 600, a('rufen') - 0.1),
        P.pill('ok', 'Schreiben', 360, 600, a('schreiben') - 0.1),
      ], subs: [a('Innerhalb')] }) },
    ],
  },
};

const css = ({ W, H }) => `
:root{--ink:#0f172a;--sec:#334155;--muted:#475569;--accent:#b93c20;--ground:#f8fafc;--ok:#15803d}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${W}px;height:${H}px;overflow:hidden;background:var(--ink)}
#root{position:relative;width:${W}px;height:${H}px;overflow:hidden;font-family:'IBM Plex Sans',Arial,sans-serif;color:var(--ink)}
.scene{position:absolute;inset:0;background:var(--ground);overflow:hidden}
.scene.dark,.scene.photo{background:var(--ink);color:#fff}
.bg{position:absolute;inset:0}.bg img{width:100%;height:100%;object-fit:cover;filter:blur(12px) brightness(.3)}
.grid{position:absolute;inset:0;background-image:radial-gradient(circle,rgba(148,163,184,.28) 2px,transparent 2.5px);background-size:44px 44px}
.dark .grid{background-image:radial-gradient(circle,rgba(148,163,184,.14) 2px,transparent 2.5px)}
.v{position:absolute;width:1000px;height:860px;left:70px;top:120px}
.v > *,.abs{position:absolute}
.txt{position:absolute;left:1140px;right:80px;top:120px;height:860px;display:flex;flex-direction:column;justify-content:center}
h2{font-family:'IBM Plex Serif',Georgia,serif;font-size:74px;line-height:1.1;font-weight:600}
h2 .w{display:inline-block;overflow:hidden;vertical-align:top;padding-bottom:.12em}h2 .w i{display:inline-block;font-style:normal}
.txt p{font-size:40px;line-height:1.28;margin-top:26px;padding-left:22px;border-left:6px solid var(--accent);color:var(--sec)}
.dark .txt p,.photo .txt p{color:#cbd5e1}
#brand{position:absolute;z-index:6;left:70px;top:34px;background:#fff;border-radius:4px;padding:10px 16px;box-shadow:0 10px 30px -12px rgba(15,23,42,.5)}
#brand img{display:block;height:44px}
#bar{position:absolute;left:0;bottom:0;width:100%;height:12px;background:var(--accent);transform-origin:left center;z-index:7}
#wipe,#wipe2{position:absolute;inset:0;z-index:8;background:var(--accent)}#wipe2{background:var(--ink);z-index:9}
.pc{background:#fff;border-radius:4px;overflow:hidden;box-shadow:0 34px 70px -24px rgba(15,23,42,.55)}
.pc img{width:100%;height:100%;object-fit:cover;display:block}
.pc.fit img{object-fit:contain;padding:22px 22px 58px}
.pc small{position:absolute;left:0;right:0;bottom:0;background:var(--ink);color:#fff;font-size:26px;font-weight:600;padding:10px 12px;text-align:center}
.num{position:absolute;left:14px;top:14px;width:74px;height:74px;border-radius:4px;background:var(--accent);color:#fff;display:flex;align-items:center;justify-content:center;font-style:normal;font-family:'IBM Plex Serif',Georgia,serif;font-size:52px;font-weight:600}
.pill{display:flex;align-items:center;gap:16px;background:#fff;color:var(--ink);border-radius:4px;padding:14px 24px 14px 14px;font-size:34px;font-weight:700;white-space:nowrap;box-shadow:0 24px 50px -20px rgba(15,23,42,.6)}
.pill em,.rw em{width:56px;height:56px;border-radius:4px;display:flex;flex:none;background:var(--ok);color:#fff}
.pill.no em,.rw.no em{background:var(--accent)}
.pill em svg,.rw em svg,.bd svg{width:100%;height:100%;padding:10px;fill:none;stroke:currentColor;stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round}
.pill small{display:block;font-size:21px;font-weight:600;color:var(--muted);text-transform:uppercase;letter-spacing:.06em}
.rw{display:flex;align-items:center;gap:18px;background:#fff;color:var(--ink);border-radius:4px;border-left:10px solid var(--ok);padding:14px 20px;font-size:32px;font-weight:700;line-height:1.15;box-shadow:0 24px 50px -22px rgba(15,23,42,.55)}
.rw.no{border-left-color:var(--accent)}
.prc{display:flex;align-items:center;justify-content:space-between;gap:20px;background:#fff;color:var(--ink);border-radius:4px;border-left:14px solid var(--accent);padding:22px 30px;box-shadow:0 30px 60px -24px rgba(15,23,42,.6)}
.prc span{font-size:38px;font-weight:700;line-height:1.1}
.prc b{font-family:'IBM Plex Serif',Georgia,serif;font-size:78px;font-weight:600;color:var(--accent);white-space:nowrap}
.prc.sm{padding:18px 22px;gap:14px}.prc.sm span{font-size:30px}.prc.sm b{font-size:54px}
.step{display:flex;align-items:center;gap:16px;font-family:'IBM Plex Serif',Georgia,serif;font-size:46px;font-weight:600;white-space:nowrap}
.step b{min-width:62px;height:62px;padding:0 12px;border-radius:4px;background:var(--accent);color:#fff;display:flex;align-items:center;justify-content:center;font-size:38px}
.bigs{font-family:'IBM Plex Serif',Georgia,serif;font-size:74px;line-height:1.05;font-weight:600;background:var(--accent);color:#fff;border-radius:4px;padding:16px 30px;white-space:nowrap;box-shadow:0 34px 70px -24px rgba(15,23,42,.7)}
.bigs.alt{background:#fff;color:var(--ink)}
.light .bigs.alt{background:var(--ink);color:#fff}
.tag{font-size:27px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);white-space:nowrap}
.dark .tag,.photo .tag{color:#94a3b8}
.cal{display:flex;gap:14px}
.day{flex:1;background:#fff;color:var(--ink);border:3px solid #cbd5e1;border-radius:4px;padding:24px 0;text-align:center;box-shadow:0 24px 50px -24px rgba(15,23,42,.5)}
.day span{display:block;font-size:26px;color:var(--muted)}.day b{font-family:'IBM Plex Serif',Georgia,serif;font-size:100px;line-height:1.1}
.day.hit{background:var(--accent);border-color:var(--accent);color:#fff}.day.hit span{color:#fff}
.idrow{display:flex;gap:22px}
.doc{position:relative;width:250px;height:180px;background:#fff;color:var(--ink);border:3px solid #cbd5e1;border-radius:4px;padding:18px;box-shadow:0 24px 50px -22px rgba(15,23,42,.45)}
.doc small{display:block;font-size:20px;font-weight:600;color:var(--muted)}
.doc u{display:block;height:14px;background:#cbd5e1;border-radius:4px;margin-top:14px}
.doc i{float:left;width:58px;height:74px;background:#94a3b8;border-radius:4px;margin:12px 14px 0 0}
.bd{position:absolute;right:-22px;top:-22px;width:58px;height:58px;border-radius:50%;background:var(--ok);color:#fff;display:flex;box-shadow:0 10px 20px -6px rgba(15,23,42,.6)}
.plate{display:flex;align-items:stretch;height:120px;white-space:nowrap;border:6px solid var(--ink);border-radius:4px;background:#fff;color:var(--ink);overflow:hidden;box-shadow:0 24px 50px -20px rgba(15,23,42,.5)}
.plate .nl{background:#1d4ed8;color:#fff;width:54px;display:flex;align-items:flex-end;justify-content:center;font-size:24px;font-weight:700;padding-bottom:10px}
.plate b{display:flex;align-items:center;padding:0 24px;font-size:66px;letter-spacing:2px}
.carbox{overflow:hidden;padding-bottom:16px}.carbox svg{display:block;width:100%}
.carbox i{position:absolute;left:0;right:0;bottom:6px;height:8px;background:#94a3b8;border-radius:4px}
.waves{display:flex;gap:8px;align-items:center}.waves u{width:12px;height:80px;background:var(--accent);border-radius:4px}.waves u:nth-child(2){height:130px}
.phone{background:#020617;border:6px solid #475569;border-radius:54px;padding:20px;box-shadow:0 50px 90px -30px #000}
.screen{position:relative;width:100%;height:100%;background:#fff;border-radius:34px;overflow:hidden}
.shot{width:100%;height:100%;object-fit:contain;padding:18px;transform:scale(1.45)}
.brk{position:absolute;inset:0;width:100%;height:100%;fill:none;stroke:var(--accent);stroke-width:2.2}
.flash{position:absolute;inset:0;background:#fff;opacity:0}
.ring{border:9px solid var(--accent);border-radius:50%;box-shadow:0 0 0 10px rgba(185,60,32,.22)}
.coin{border-radius:50%;background:radial-gradient(circle at 35% 30%,#f1f5f9,#94a3b8);border:10px solid #64748b;color:var(--ink);display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 40px 70px -24px #000}
.coin b{font-family:'IBM Plex Serif',Georgia,serif;font-size:84px;line-height:1}.coin span{font-size:28px;font-weight:600;color:var(--muted)}
.seal{border-radius:50%;background:var(--accent);color:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 40px 80px -24px #000}
.seal b{font-family:'IBM Plex Serif',Georgia,serif;font-size:260px;line-height:1}
.outro{position:absolute;inset:0;z-index:5;background:var(--ink);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px;text-align:center;padding:0 80px}
.outro .olog{background:#fff;border-radius:4px;padding:18px 26px;box-sizing:content-box;height:96px}
.outro h3{font-family:'IBM Plex Serif',Georgia,serif;font-size:88px;line-height:1.1;font-weight:600}
.outro p{font-size:46px;font-weight:600;color:#fff;background:var(--accent);padding:12px 26px;border-radius:4px}
.codechip{background:var(--ink);color:#fff;border-radius:4px;padding:22px 26px;box-shadow:0 30px 60px -24px rgba(15,23,42,.6)}
.codechip small{display:block;font-size:24px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:#cbd5e1;margin-bottom:14px}
.slots{display:flex;gap:14px}.slot{width:112px;height:110px;overflow:hidden;background:#1e293b;border-radius:4px}
.strip b{display:flex;height:110px;align-items:center;justify-content:center;font-family:'IBM Plex Serif',Georgia,serif;font-size:76px}
.scard{background:#f8fafc;color:var(--ink);border-radius:14px;padding:34px 40px;box-shadow:0 50px 90px -30px #000;border:3px solid #cbd5e1}
.sh{display:flex;justify-content:space-between;align-items:center;margin-bottom:26px}.sh b{font-family:'IBM Plex Serif',Georgia,serif;font-size:52px}.sh i{width:70px;height:52px;background:var(--accent);border-radius:6px}
.scard u{display:block;height:16px;background:#cbd5e1;border-radius:4px;margin-bottom:16px}
.codef{position:relative;margin-top:34px;height:120px;border:4px solid var(--accent);border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:62px;font-weight:700;letter-spacing:8px}
.codef .scr{position:absolute;inset:6px;background:repeating-linear-gradient(45deg,#94a3b8 0 14px,#a8b4c4 14px 28px)}
.vin{background:#fff;border:3px solid #cbd5e1;border-radius:4px;padding:16px 24px;box-shadow:0 24px 50px -22px rgba(15,23,42,.45)}
.vin small{display:block;font-size:24px;font-weight:600;color:var(--muted)}.vin b{font-size:48px;letter-spacing:5px}
`;

/* Amounts and frequencies are spoken as words and read as figures. */
const FIGURES = [
  ['vierhundertdreiunddreißig', '433'], ['achthundertachtundsechzig', '868'], ['dreihundertfünfzehn', '315'],
  ['neunzehn Euro fünfundneunzig', '19,95 €'], ['neunundzwanzig Euro fünfundneunzig', '29,95 €'],
  ['neunundvierzig Euro fünfundneunzig', '49,95 €'], ['sechs Euro neunundneunzig', '6,99 €'], ['neunundvierzig Euro', '49 €'],
];
const readable = (words) => {
  const out = [];
  for (let i = 0; i < words.length;) {
    const hit = FIGURES.map(([say, fig]) => [say.split(' '), fig]).find(([say]) => say.every((w, k) => words[i + k] && norm(words[i + k].t) === norm(w)));
    if (!hit) { out.push(words[i++]); continue; }
    const end = words[i + hit[0].length - 1];
    out.push({ t: hit[1] + (end.t.match(/[.,?!:]+$/)?.[0] ?? ''), s: words[i].s, e: end.e });
    i += hit[0].length;
  }
  return out;
};
const stamp = (s) => { const ms = Math.round(s * 1000); const p = (n, l = 2) => String(n).padStart(l, '0'); return `${p(Math.floor(ms / 60000))}:${p(Math.floor(ms / 1000) % 60)}.${p(ms % 1000, 3)}`; };
const head = (text) => `<h2>${text.split(' ').map((w) => `<span class="w"><i>${w}</i></span>`).join(' ')}</h2>`;

function build(id, film) {
  const words = JSON.parse(readFileSync(join(here, 'timing', `${id}.json`), 'utf8'));
  /* Each beat starts where its first words are spoken, looked up in order. */
  const starts = [];
  let cursor = 0;
  for (const b of film.beats) {
    const first = b.from.split(' ').map(norm);
    let i = cursor;
    while (i < words.length && !first.every((w, k) => words[i + k] && norm(words[i + k].t) === w)) i++;
    if (i >= words.length) throw new Error(`${id}: Absatz "${b.from}" nicht in der Aufnahme gefunden`);
    starts.push(i);
    cursor = i + 1;
  }
  const TOTAL = r2(words.at(-1).e + TAIL + 0.45);
  const beats = film.beats.map((b, i) => {
    const own = words.slice(starts[i], starts[i + 1]);
    const t = i ? r2((words[starts[i] - 1].e + words[starts[i]].s) / 2) : 0;
    const next = i + 1 < starts.length ? (words[starts[i + 1] - 1].e + words[starts[i + 1]].s) / 2 : TOTAL;
    return { ...b, words: own, t, d: r2(next - t), len: r2(own.at(-1).e - t) };
  });
  /* The moment the nth occurrence of a word is spoken. Fails loudly, so a script change cannot silently unpin a visual. */
  const atIn = (b) => (word, n = 1) => {
    const hit = b.words.filter((w) => norm(w.t) === norm(word))[n - 1];
    if (!hit) throw new Error(`${id}: Wort "${word}" (${n}) nicht gefunden in: ${b.words.map((w) => w.t).join(' ')}`);
    return hit.s;
  };

  js = '';
  let html = `<audio class="clip" id="vo" data-start="0" data-duration="${r2(words.at(-1).e + 0.3)}" src="assets/vo.mp3"></audio>`;
  beats.forEach((b, i) => {
    const s = `#s${i}`;
    pid = 0;
    const sc = b.scene(atIn(b), b.t);
    const [title, ...lines] = b.cards;
    const last = i === beats.length - 1;
    const outro = last ? `<div class="outro"><img class="olog" src="assets/logo.webp" alt=""><h3>Mehr dazu finden Sie auf</h3><p>${film.url}</p></div>` : '';
    html += `<section class="scene clip ${sc.theme}" id="s${i}" data-start="${b.t}" data-duration="${b.d}">${sc.bg ? `<div class="bg"><img src="assets/${sc.bg}" alt=""></div>` : '<div class="grid"></div>'}<div class="v">${sc.parts.map((p) => p.html).join('')}</div><div class="txt">${head(title)}${lines.map((x) => `<p>${x}</p>`).join('')}</div>${outro}</section>`;
    fx(`${s} .v`, { scale: 1 }, { scale: 1.035, duration: b.d, ease: 'none' }, b.t);
    if (sc.bg) fx(`${s} .bg img`, { scale: 1.15 }, { scale: 1.3, duration: b.d, ease: 'none' }, b.t);
    fx(`${s} h2 .w i`, { yPercent: 115 }, { yPercent: 0, duration: 0.55, stagger: 0.06, ease: 'power4.out' }, b.t + 0.2);
    /* extra lines: at the moment the scene names, else spread over the beat */
    lines.forEach((_, k) => fx(`${s} .txt p:nth-of-type(${k + 1})`, { x: 40, opacity: 0 }, { x: 0, opacity: 1, duration: 0.45, ease: 'power3.out' }, sc.subs?.[k] ? sc.subs[k] - 0.15 : b.t + ((k + 1) * b.len) / (lines.length + 1.5)));
    sc.parts.forEach((p) => p.play(s));
    if (sc.extra) sc.extra(s);
    if (last) {
      const end = b.t + b.len + 0.25;
      fx(`${s} .outro`, { yPercent: 100 }, { yPercent: 0, duration: 0.6, ease: 'power4.inOut' }, end);
      fx(`${s} .outro > *`, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, stagger: 0.14, ease: 'power3.out' }, end + 0.45);
    }
    if (i > 0) {
      fx('#wipe', { xPercent: -101 }, { xPercent: 0, duration: 0.3, ease: 'power3.in' }, b.t - 0.32);
      fx('#wipe2', { xPercent: -101 }, { xPercent: 0, duration: 0.24, ease: 'power3.in' }, b.t - 0.22);
      to('#wipe', { xPercent: 101, duration: 0.01 }, b.t + 0.02);
      to('#wipe2', { xPercent: 101, duration: 0.38, ease: 'power3.out' }, b.t + 0.03);
    }
  });

  /* captions from the real word timings: at most ~42 characters, never across a sentence end */
  const cues = [];
  for (const b of beats) {
    let cur = [];
    const flush = () => { if (cur.length) cues.push(cur); cur = []; };
    for (const w of readable(b.words)) {
      if (cur.length && cur.map((x) => x.t).join(' ').length + w.t.length + 1 > 42) flush();
      cur.push(w);
      if (/[.?!:]$/.test(w.t)) flush();
    }
    flush();
  }
  const out = join(shop, 'public', 'videos');
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, `${id}.vtt`), `WEBVTT\n\n${cues.map((l) => `${stamp(l[0].s)} --> ${stamp(l.at(-1).e)}\n${l.map((w) => w.t).join(' ')}\n`).join('\n')}`);

  const dir = join(here, 'clips', id);
  mkdirSync(join(dir, 'assets'), { recursive: true });
  for (const [name, src] of Object.entries(ASSETS)) cpSync(join(shop, src), join(dir, 'assets', name));
  cpSync(join(here, 'audio', `${id}.mp3`), join(dir, 'assets', 'vo.mp3'));
  writeFileSync(join(dir, 'hyperframes.json'), JSON.stringify({ paths: { assets: 'assets' } }, null, 2));
  writeFileSync(join(dir, 'meta.json'), JSON.stringify({ id, name: film.title }, null, 2));
  writeFileSync(join(dir, 'index.html'), `<!doctype html>
<html lang="de">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=1920, height=1080">
<title>${film.title}</title>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;600;700&family=IBM+Plex+Serif:wght@600&display=swap" rel="stylesheet">
<script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
<style>${css({ W: 1920, H: 1080 })}</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${TOTAL}" data-width="1920" data-height="1080">
${html}
<div id="brand"><img src="assets/logo.webp" alt="Schlüssel für Auto"></div>
<div id="wipe"></div><div id="wipe2"></div>
<div id="bar"></div>
</div>
<script>
const tl=gsap.timeline({paused:true});
gsap.set("#wipe,#wipe2",{xPercent:-101});
tl.fromTo("#bar",{scaleX:0},{scaleX:1,duration:${TOTAL},ease:"none"},0);
${js}
window.__timelines=window.__timelines||{};
window.__timelines["main"]=tl;
tl.seek(0);
</script>
</body>
</html>
`);
  console.log(id, `${TOTAL}s`, beats.map((b) => b.t).join(' '));
}

const only = process.argv[2];
for (const [id, film] of Object.entries(FILMS)) if (!only || id === only) build(id, film);
