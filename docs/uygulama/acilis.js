/* Uygulama burada başlar: kayıtlar yüklenir, açılış animasyonu oynar. */
'use strict';
drawWave(0); applyLang(); load(); render();
/* Açılış oturumda bir kez oynar, dokununca geçilir; uzun hâli yalnız ilk açılıştadır. Sonra damlalar düşer.
   Damla düşer, çarpınca ezilip toparlanır, delikli d harfine döner; öteki harfler onun ardından tek tek çıkar.
   Kelime her an ortalıdır ve d'siz hiç görünmez. Zamanlar milisaniye, kısa hâlde hepsi aynı oranda sıkışır. */
function intro(done) {
  const box = $('intro'), logo = document.querySelector('header .wordmark').cloneNode(true), NS = 'http://www.w3.org/2000/svg', SEEN = KEY + '-acilis2';
  let seen = null; try { seen = sessionStorage.getItem('acilis'); sessionStorage.setItem('acilis', '1'); } catch {}
  let short = false; try { short = !!localStorage.getItem(SEEN); localStorage.setItem(SEEN, '1'); } catch {}
  if (seen || !moves()) { box.remove(); return done(true); }
  const K = short ? .47 : 1;
  const make = (tag, a, ...kids) => { const g = document.createElementNS(NS, tag); for (const k in a) g.setAttribute(k, a[k]); g.append(...kids); return g; };
  const at = (x, y, g) => make('g', { transform: `translate(${x} ${y})` }, g);
  const play = (e, frames, start, ms, easing = 'linear') => e.animate(frames, { delay: start * K, duration: ms * K, easing, fill: 'both' });
  /* d'nin gövdesi (X, Y) merkezli bir daire; aynı şekil ucu yukarı dönünce damla olur. FLOOR değdiği yer, MID kelimenin ortası. */
  const X = 25.3, Y = 64.1, FLOOR = 88.2, MID = 186.5, HIT = 520;
  const [d, letters] = logo.children;
  const plug = make('circle', { r: 14, class: 'bal' }), turn = make('g', {}, at(-X, -Y, d), plug), squash = make('g', {}, at(0, Y - FLOOR, turn)), fall = make('g', {}, at(X, FLOOR, squash));
  /* Yazının dış çizgileri harf harf ayrılır; ikinci sıradakiler harflerin içindeki boşluklardır. */
  const lines = letters.getAttribute('d').match(/M[^M]+/g);
  const parts = [[0, 1], [2], [3], [4, 5], [6], [7, 8]].map(ks => make('path', { d: ks.map(k => lines[k]).join('') }));
  const word = make('g', {}, make('g', { transform: letters.getAttribute('transform') }, ...[...parts].reverse()), fall);
  const rings = [0, 1].map(() => make('ellipse', { class: 'ring', rx: 62, ry: 15 })), glow = make('circle', { class: 'glow', r: 150 });
  const bits = [-1.25, -.75, -.3, .35, .8, 1.2].map((v, i) => ({ v, up: [.42, .62, .8, .74, .58, .4][i], e: make('circle', { class: 'bal', r: [4.5, 6, 4, 5.5, 4.5, 3.6][i] }) }));
  logo.replaceChildren(make('radialGradient', { id: 'dropGlow' }, make('stop', { offset: 0, 'stop-color': '#2d6fb8', 'stop-opacity': .55 }), make('stop', { offset: 1, 'stop-color': '#2d6fb8', 'stop-opacity': 0 })),
    at(MID, FLOOR, glow), ...rings.map(r => at(MID, FLOOR + 6, r)), ...bits.map(b => at(MID, FLOOR, b.e)), word);
  const rise = el('b'); rise.innerHTML = '<svg viewBox="0 0 400 26" preserveAspectRatio="none"><path d="M0 27V14C60 0 110 0 170 12S300 26 400 8V27Z"/></svg>';
  const line = el('p', '', 'Every drop counts');
  box.append(logo, line, rise);

  const high = innerHeight / 2 / (logo.getBoundingClientRect().width / 373) + 110;
  const T = (x, y) => `translate(${x}px, ${y}px)`, Z = (x, y) => `scale(${x}, ${y})`;
  play(fall, [{ transform: T(0, -high) }, { transform: T(0, 0) }], 0, HIT, 'cubic-bezier(.33, 0, .67, .33)');
  play(squash, [
    { transform: Z(.9, 1.14), offset: 0 }, { transform: Z(.86, 1.2), offset: .5, easing: 'ease-out' },
    { transform: Z(1.24, .74), offset: .59, easing: 'ease-in-out' }, { transform: Z(.91, 1.12), offset: .73, easing: 'ease-in-out' },
    { transform: Z(1.05, .95), offset: .86, easing: 'ease-in-out' }, { transform: Z(1, 1), offset: 1 }], 0, HIT * 2);
  /* Ucu yukarı bakan damla, d harfinin duruşuna döner; ortası bu sırada açılır. */
  play(turn, [{ transform: 'rotate(-26.6deg)' }, { transform: 'rotate(7deg)', offset: .62 }, { transform: 'rotate(0deg)' }], HIT + 170, 420, 'ease-in-out');
  play(plug, [{ transform: Z(1, 1) }, { transform: Z(0, 0) }], HIT + 230, 240, 'cubic-bezier(.4, 0, .2, 1)');
  play(glow, [{ transform: Z(.2, .12), opacity: 0 }, { transform: Z(.8, .4), opacity: 1, offset: .2 }, { transform: Z(1.5, .7), opacity: 0 }], HIT - 20, 900, 'ease-out');
  rings.forEach((r, i) => play(r, [{ transform: Z(.15, .15), opacity: 0 }, { transform: Z(.5, .5), opacity: .9, offset: .15 }, { transform: Z(2.3 - i * .5, 2.3 - i * .5), opacity: 0 }], HIT + i * 130, 820, 'cubic-bezier(.15, .6, .4, 1)'));
  for (const { v, up, e } of bits) play(e, Array.from({ length: 9 }, (_, i) => { const m = i / 8; return { transform: `${T(v * 78 * m, -up * 250 * m * (1 - m))} scale(${1 - m * .5})`, opacity: i && i < 8 ? 1 : 0 }; }), HIT, 260 + up * 420);
  /* Damla sola kayarken harfler ardından çıkar. */
  const WRITE = HIT + 480;
  play(word, [{ transform: T(MID - X, 0) }, { transform: T(0, 0) }], WRITE, 620, 'cubic-bezier(.45, 0, .15, 1)');
  parts.forEach((e, i) => play(e, [{ transform: T(-34, 16), opacity: 0 }, { transform: T(3, -5), opacity: 1, offset: .65 }, { transform: T(0, 0), opacity: 1 }], WRITE + 90 + i * 62, 330, 'cubic-bezier(.3, 0, .3, 1)'));
  play(line, [{ opacity: 0, transform: T(0, 6) }, { opacity: 1, transform: T(0, 0) }], WRITE + 520, 320, 'ease-out');
  play(rise, [{ transform: 'translateY(105%)' }, { transform: 'none' }], 1980, 560, 'cubic-bezier(.6, 0, .5, 1)');
  play(box, [{ opacity: 1 }, { opacity: 0 }], 2500, 300);
  let over = false;
  /* Gösteri, açılış silinmeye başlarken kurulur; yoksa göl önce dolu görünüp sonra alçalırdı. */
  const begin = () => { if (over) return; over = true; done(short); }, end = () => { begin(); box.remove(); };
  box.onclick = end; setTimeout(begin, 2500 * K); setTimeout(end, 2820 * K);
}
function opened() { intro(quick => { startShow(null, 0, false, quick); offerReminders(); }); }
/* Sayfa arka planda açıldıysa gösteri ilk bakışa kalır. */
if (document.hidden) document.addEventListener('visibilitychange', () => setTimeout(opened, 60), { once: true });
else opened();
