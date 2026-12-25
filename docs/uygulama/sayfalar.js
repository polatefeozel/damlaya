/* Özet, Liste, Takvim ve Gelecek sayfaları; göl ve damlalar. */
'use strict';
/* Sayfadaki sabit yazılar bir kez toplanır, dil değişince yerinde çevrilir. */
const fixed = [];
{
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode());) { const x = n.data.trim(); if (Object.hasOwn(EN, x)) { const [a, b] = n.data.split(x); fixed.push(() => { n.data = a + say(x) + b; }); } }
  for (const name of ['aria-label', 'placeholder', 'title']) for (const e of document.querySelectorAll('[' + name + ']')) {
    const x = e.getAttribute(name); if (Object.hasOwn(EN, x)) fixed.push(() => e.setAttribute(name, say(x)));
  }
}
function applyLang() {
  readLang();
  document.documentElement.lang = LANG;
  for (const f of fixed) f();
  for (const b of document.querySelectorAll('#langs button')) b.setAttribute('aria-pressed', b.dataset.lang === LANG);
}

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
let view = 'all';
const shown = () => view === 'spend' ? [] : view === 'all' ? subs : subs.filter(s => isBill(s) === (view === 'bill'));
/* Düğme ödemeye bir hafta kala ve günü geçince görünür; öteki zamanlarda kaydın içindeki Ödemeler satırı kullanılır. */
function payable(li, s, d) {
  if (s.paused || !s.varies && !d && daysBetween(today(), dueNow(s, today())) > 7) return li;
  const b = el('button', 'paid', say('Ödedim'));
  b.setAttribute('aria-label', say('{x} ödendi', { x: s.name }));
  b.onclick = () => pay(s, d || dueNow(s, today()));
  li.className = 'payable'; li.append(b); return li;
}
function when(d, now) {
  const n = daysBetween(now, d);
  if (n === -1) return say('dün ödenecekti');
  if (n < 0) return say('{n} gün geçti', { n: -n });
  if (n === 0) return say('bugün');
  if (n === 1) return say('yarın');
  const opts = { day: 'numeric', month: 'long' };
  if (n > 300) opts.year = 'numeric';
  return say('{d} ({n} gün sonra)', { d: dayText(d, opts), n });
}
function renderAlerts(now) {
  const live = active();
  const items = [
    ...live.filter(s => isBill(s) && s.renew).map(s => ({ s, d: renewal(s, now), days: RENEW_DAYS, title: say('{x} sözleşmesi yenileniyor', { x: s.name }), text: say('Yeni tutarı öğrenince buradan güncelle.') })),
    ...live.filter(s => inTrial(s, now)).map(s => ({ s, d: parseDate(s.date), days: TRIAL_DAYS, title: say('{x} denemesi bitiyor', { x: s.name }), text: say('İptal etmezsen {m} ödeyeceksin.', { m: own(s) }) }))
  ].filter(x => daysBetween(now, x.d) <= x.days).sort((a, b) => a.d - b.d);
  $('alerts').hidden = items.length === 0;
  $('alerts').replaceChildren(...items.map(x => {
    const li = el('li'), b = el('button', 'alert'), text = el('span');
    text.append(el('strong', '', x.title), el('span', 'sub', when(x.d, now) + ' · ' + x.text));
    b.append(badge(x.s), text); b.onclick = () => openForm(x.s);
    li.append(b); return li;
  }));
}
/* Bugünden 7 gün sonrasına kadar, iki uç da dahil. */
function renderWeek(now) {
  const due = active().flatMap(s => [...overdue(s, now), ...paymentsWithin(s, now, 8)].map(d => ({ s, d }))).sort((a, b) => a.d - b.d);
  $('week').hidden = subs.length === 0;
  $('weekList').hidden = $('weekTotal').hidden = due.length === 0;
  $('weekNone').hidden = due.length > 0;
  $('weekTotal').textContent = multi(sums(due, priceOf));
  $('weekList').replaceChildren(...due.map(({ s, d }) => {
    const li = el('li'), row = el('div', 'row');
    row.append(badge(s), el('span', 'name', s.name), el('span', d < now ? 'sub overdue' : 'sub', when(d, now)), el('span', 'money', own(s)));
    li.append(row); return payable(li, s, d);
  }));
  /* Ayın her ödemesi bir damla; tamam olanlar dolu. */
  const month = monthPayments(now), done = month.filter(x => x.done).length, left = month.filter(x => !x.done);
  $('progress').hidden = month.length < 2;
  $('progressLeft').textContent = left.length ? say('kalan {m}', { m: multi(sums(left, priceOf)) }) : '';
  $('progressText').textContent = left.length ? say('{n} ödemeden {k} tanesi tamam.', { n: month.length, k: done }) : say('Bu ayın bütün ödemeleri tamam.');
  $('beads').replaceChildren(...month.slice(0, 40).map(x => { const b = el('span', x.done ? 'bead' : 'bead open'); b.title = x.s.name + ', ' + dayText(x.d, { day: 'numeric', month: 'long' }); return b; }));
}
/* Ay ay takvim: içinde bulunulan aydan 12 ay sonrasına kadar, haftalar pazartesiden başlar.
   Güne dokununca o günün ödemeleri takvimin altında açılır; seçilmemişse ayın sıradaki ödeme günü açıktır. */
const CAL_AHEAD = 12;
let calDay = null, calShift = 0;
function renderCalendar(now) {
  const first = new Date(now.getFullYear(), now.getMonth() + calShift, 1), last = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const list = monthPayments(now, first), due = new Map();
  for (const x of list) due.set(x.d.getDate(), [...(due.get(x.d.getDate()) || []), x]);
  const days = [...due.keys()].sort((a, b) => a - b), dayOf = n => new Date(first.getFullYear(), first.getMonth(), n);
  const open = days.find(n => iso(dayOf(n)) === calDay) ?? days.find(n => dayOf(n) >= now) ?? days[0];
  const cells = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map(x => el('span', 'dow', say(x)));
  for (let i = 0; i < (first.getDay() + 6) % 7; i++) cells.push(el('span', 'day out'));
  for (let n = 1; n <= last; n++) {
    const d = dayOf(n), pays = due.get(n), done = pays && pays.every(x => x.done), late = pays && d < now && !done;
    const cell = el(pays ? 'button' : 'span', 'day' + (daysBetween(now, d) === 0 ? ' today' : d < now ? ' gone' : '') + (pays ? ' pay' : '') + (done ? ' done' : late ? ' late' : ''));
    cell.append(el('span', '', n + (done ? ' ✓' : '')));
    if (pays) {
      const sum = sums(pays, dayPrice);
      const logos = el('span', 'logos'), room = pays.length > 2 ? 1 : 2;
      logos.append(...pays.slice(0, room).map(x => badge(x.s)));
      if (pays.length > room) logos.append('+' + (pays.length - room));
      cell.append(logos, ...order(sum).map(c => el('span', 'amount', moneyIn(sum[c], c, c === 'TRY' || sum[c] % 100 === 0 ? 0 : 2))));
      cell.title = pays.map(x => x.s.name + ': ' + moneyIn(dayPrice(x.s, x.d), curOf(x.s))).join('\n');
      cell.setAttribute('aria-pressed', n === open);
      cell.onclick = () => { calDay = iso(d); renderCalendar(today()); $('cal').querySelector('[aria-pressed=true]').focus({ preventScroll: true }); };
      cell.setAttribute('aria-label', [dayText(d, { day: 'numeric', month: 'long' }), ...pays.map(x => x.s.name + ' ' + moneyIn(dayPrice(x.s, x.d), curOf(x.s))), ...(done ? [say('ödendi')] : late ? [when(d, now)] : [])].join(', '));
    }
    cells.push(cell);
  }
  $('cal').replaceChildren(...cells);
  $('calTitle').textContent = dayText(first, { month: 'long', year: 'numeric' });
  $('calTotal').textContent = list.length ? multi(sums(list, dayPrice)) : '';
  $('calPrev').disabled = calShift === 0; $('calNext').disabled = calShift === CAL_AHEAD;
  $('calNone').hidden = list.length > 0;
  $('dayPays').hidden = open === undefined;
  if (open === undefined) return;
  $('dayTitle').textContent = dayOf(open).toLocaleDateString(LOCALE, { day: 'numeric', month: 'long', weekday: 'long' });
  $('dayTotal').textContent = multi(sums(due.get(open), dayPrice));
  $('dayList').replaceChildren(...due.get(open).map(({ s, d, done }) => {
    const li = el('li'), row = el('button', 'row');
    row.append(badge(s), el('span', 'name', s.name), ...(done || d < now ? [el('span', done ? 'sub' : 'sub overdue', done ? say('ödendi') : when(d, now))] : []), el('span', 'money', moneyIn(dayPrice(s, d), curOf(s))));
    row.title = say('Düzenle'); row.onclick = () => openForm(s);
    li.append(row); return li;
  }));
}
const turnMonth = by => { calShift = Math.min(CAL_AHEAD, Math.max(0, calShift + by)); calDay = null; renderCalendar(today()); };
$('calPrev').onclick = () => turnMonth(-1);
$('calNext').onclick = () => turnMonth(1);
const SERIES = [['sub', 'Abonelikler', '#1fae9b'], ['bill', 'Faturalar', '#5a6fe0']];

/* "Ya şöyle olsa?": yalnız dener, kayıtlara dokunmaz. */
const dropped = new Set();
/* Taksit ve krediden vazgeçilmez, zam da gelmez; hesapta olduğu gibi kalırlar. */
function renderWhatif() {
  const live = active().filter(s => !s.count);
  $('whatif').hidden = live.length === 0;
  if (!live.length) return;
  $('chips').replaceChildren(...[...live].sort(byCost).map(s => {
    const b = el('button', 'chip'); b.setAttribute('aria-pressed', dropped.has(s.id));
    b.append(badge(s), el('span', '', s.name));
    b.onclick = () => { dropped.has(s.id) ? dropped.delete(s.id) : dropped.add(s.id); b.setAttribute('aria-pressed', dropped.has(s.id)); whatifResult(); };
    return b;
  }));
  whatifResult();
}
function whatifResult() {
  const live = active(), hike = Number($('hike').value), old = sums(live, yearlyCost), kept = sums(live.filter(s => s.count || !dropped.has(s.id)), s => yearlyCost(s) * (s.count ? 100 : 100 + hike) / 100);
  for (const c in kept) kept[c] = Math.round(kept[c]);
  const diffs = order(old).map(c => [c, (kept[c] || 0) - old[c]]).filter(([, d]) => d);
  $('hikeOut').textContent = say('%{n}', { n: hike });
  $('whatNew').textContent = say('{m} / ay', { m: multi(kept, 12) });
  $('whatText').textContent = diffs.length ? diffs.map(([c, d]) => say(d < 0 ? 'Yılda {m} cebinde kalır.' : 'Yılda {m} fazla ödersin.', { m: moneyIn(Math.abs(d), c) })).join(' ') :
    say('Şu anki ortalaman. Bir şeyden vazgeç ya da zammı kaydır, farkı gör.');
}
$('hike').oninput = whatifResult;

/* Kaydın ayrıntıları: listeyi kalabalıklaştırmasın diye kayda dokununca görünür. */
function notesFor(s) {
  const notes = [], n = recent(s).length, year = sums(active(), yearlyCost), c = curOf(s);
  if (s.varies) notes.push(n > 1 ? say('son {n} ödeme ortalaması', { n }) : n ? say('son ödemeye göre') : say('tahmini'));
  if (s.people) notes.push(say('{n} kişi ortak', { n: s.people }));
  const last = !s.varies && s.prices && s.prices[s.prices.length - 1];
  if (last && last.price !== s.price) { const p = Math.round((s.price / last.price - 1) * 100); notes.push(say(p < 0 ? 'indirim %{n}' : 'zam %{n}', { n: Math.abs(p) })); }
  if (!isBill(s) && s.uses !== undefined) notes.push(s.uses ? say('kullanım başı {m}', { m: moneyIn(yearlyCost(s) / 12 / s.uses, c) }) : say('hiç kullanmıyorsun'));
  const rest = s.count ? partsLeft(s, today()) : 0;
  if (rest && !s.paused) notes.push(say('{n} taksit kaldı, toplam {m}', { n: rest, m: moneyIn(priceOf(s) * rest, c) }));
  if (!s.paused && !ended(s)) { const share = yearlyCost(s) / year[c] * 100; notes.push(order(year).length > 1 ? say('{c} ödemelerinin %{n} kadarı', { c: SIGN[c], n: share < 1 ? '<1' : Math.round(share) }) : share < 1 ? say("payı %1'den az") : say('payı %{n}', { n: Math.round(share) })); }
  return notes.join(' · ');
}
function rowFor(s, listYear, now) {
  const over = ended(s), off = s.paused || over, li = el('li'), row = el('button', 'row' + (off ? ' off' : ''));
  if (!off) {
    const fill = el('span', 'fill'); fill.style.width = yearlyCost(s) / listYear[curOf(s)] * 100 + '%'; row.append(fill);
    if (tintOf(s)) row.style.setProperty('--tint', tintOf(s));
  }
  row.append(
    badge(s),
    el('span', 'name', s.name),
    el('span', 'money', say('{m} / ay', { m: moneyIn(yearlyCost(s) / 12, curOf(s)) })),
    el('span', 'sub', over ? say('Bitti') : s.paused ? say('Durduruldu') : (inTrial(s, now) ? say('Deneme bitiyor: ') : '') + when(dueNow(s, now), now)));
  if (!off && overdue(s, now).length) row.lastElementChild.classList.add('overdue');
  if (s.cycle !== 'month') row.append(el('span', 'sub right', say(CYCLES[s.cycle].text) + ' ' + own(s)));
  if (s.count && !off) { const n = partsLeft(s, now); row.append(el('span', 'sub right', n > 1 ? say('{n} taksit kaldı', { n }) : say('son taksit'))); }
  row.title = say('Düzenle');
  row.onclick = () => openForm(s);
  li.append(row); return off ? li : payable(li, s);
}
function renderBudget(perMonth) {
  $('budget').hidden = !budget;
  $('budgetInfo').textContent = budget ? moneyIn(budget, budgetCur) : say('Belirle');
  if (!budget) return;
  const left = budget - Math.round(perMonth), over = left < 0;
  const [before, after] = say(over ? 'Bütçeni {m} aştın' : 'Bütçenden {m} kaldı').split('{m}'), sum = el('strong', 'money', moneyIn(Math.abs(left), budgetCur));
  sum.id = 'budgetLeft'; $('budgetText').replaceChildren(before, sum, after);
  $('budget').classList.toggle('over', over);
  $('meter').setAttribute('aria-label', say('{m} bütçenin yüzde {n} kadarı dolu', { m: moneyIn(budget, budgetCur), n: Math.round(perMonth / budget * 100) }));
  $('meter').firstElementChild.style.width = Math.min(100, perMonth / budget * 100) + '%';
}
/* Önümüzdeki 30 günün ödemeleri göle doğru düşer: ödemesi yaklaşan suya daha yakındır, uzaktaki buluttan yeni çıkar.
   Damlanın alanı kendi para birimindeki en büyük ödemeye göredir, çok küçükler okunur boyda tutulur.
   Tutarlar çevrilmediği için öteki para birimleri küçük kalır; yoksa tek bir dolar ödemesi kira kadar görünürdü. */
const ETA = 20, STEPS = 24, CLOUD = 84;
/* Gece bulutları: altı düz, tepesi üç kabarık. Sıra: sol kenar, genişlik, taban, öndeki mi. */
const SKY_S = [[-.05, 170, 66, 0], [.56, 175, 60, 0], [.13, 250, 80, 1]];
const SKY_L = [[.02, 190, 62, 0], [.36, 210, 58, 0], [.8, 180, 64, 0], [.1, 250, 80, 1], [.55, 270, 76, 1]];
function cloud(W) {
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'cloud'); svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('width', W); svg.setAttribute('height', CLOUD); svg.style.left = 0;
  for (const [at, w, base, front] of W < 500 ? SKY_S : SKY_L) {
    const h = w * .29, x = at * W, g = document.createElementNS(NS, 'g');
    g.setAttribute('fill', front ? '#22325a' : '#141f3a');
    const add = (tag, a) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); g.append(e); };
    add('rect', { x, y: base - h * .46, width: w, height: h * .46, rx: h * .23 });
    for (const [cx, r, up] of [[.25, .3, .42], [.47, .46, .54], [.73, .34, .44]]) add('circle', { cx: x + cx * w, cy: base - up * h, r: r * h });
    svg.append(g);
  }
  return svg;
}
function renderDrops(now) {
  stopShow(); hung = [];
  const sky = $('sky'), W = sky.clientWidth;
  if (!W) return;
  const due = active().flatMap(s => paymentsWithin(s, now, 30).map(d => ({ s, n: daysBetween(now, d), d })));
  const top = {}; for (const { s } of due) top[curOf(s)] = Math.max(top[curOf(s)] || 1, priceOf(s));
  for (const x of due) x.weight = priceOf(x.s) / top[curOf(x.s)] * (curOf(x.s) === MAIN ? 1 : .25);
  const big = W < 500 ? 78 : 100, span = W < 500 ? 190 : 150, placed = [];
  let floor = 0;
  for (const x of due.sort((a, b) => a.n - b.n || b.weight - a.weight)) {
    const size = x.size = Math.max(W < 500 ? 34 : 40, Math.round(big * Math.sqrt(x.weight)));
    const half = Math.max(size * .6, 24), tall = size * 1.21 + ETA;
    /* Yükseklik gün sayısından gelir; yer yoksa yukarı kayar, sıra hiç bozulmaz. */
    for (x.up = Math.max(floor, 8 + x.n / 30 * span); ; x.up += 6) {
      let best = -1;
      for (let i = 0; i <= STEPS; i++) {
        const cx = half + (W - 2 * half) * ((i * 7 + 8) % (STEPS + 1)) / STEPS;
        if (placed.some(p => Math.abs(p.x - cx) < p.half + half + 4 && x.up < p.up + p.tall + 4 && p.up < x.up + tall + 4)) continue;
        const room = Math.min(W * .3, 40 + Math.min(cx - half, W - half - cx), ...placed.map(p => Math.hypot(p.x - cx, p.up + p.tall / 2 - x.up - tall / 2) - p.half - half));
        if (room > best) { best = room; x.x = cx; }
      }
      if (best >= 0) break;
    }
    floor = x.up; x.half = half; x.tall = tall;
    placed.push(x);
  }
  const H = Math.max(110, ...placed.map(x => x.up + x.tall)) + CLOUD - 14, nodes = [];
  sky.style.height = H + 'px';
  hung = placed;
  for (const x of placed) {
    const b = el('button', 'drop'), eta = el('span', 'eta', x.n === 0 ? say('bugün') : x.n === 1 ? say('yarın') : say('{n} gün', { n: x.n }));
    x.y = H - x.up - x.tall;
    b.style.cssText = `left:${x.x - x.size / 2}px;top:${x.y + x.size * .207}px;width:${x.size}px;height:${x.size}px`;
    eta.style.cssText = `left:${x.x}px;top:${H - x.up - ETA + 4}px`; eta.setAttribute('aria-hidden', 'true');
    x.drop = b;
    b.style.setProperty('--c', x.s.logo ? 'var(--raised)' : (lookOf(x.s) || [])[1] || SERIES[isBill(x.s) ? 1 : 0][2]);
    b.title = x.s.name + '\n' + own(x.s) + '\n' + when(x.d, now);
    b.setAttribute('aria-label', x.s.name + ', ' + own(x.s) + ', ' + when(x.d, now));
    b.onclick = () => openForm(x.s);
    b.append(badge(x.s)); nodes.push(b, eta);
  }
  sky.replaceChildren(...nodes, cloud(W));
}

const PAGES = ['ozet', 'liste', 'takvim', 'gelecek'];
const pageNow = () => PAGES.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'ozet';
/* Boş sayfaya da girilir; ne işe yaradığını kısaca anlatır. */
const EMPTY = {
  liste: ['Listen boş', 'Eklediğin abonelikler, faturalar ve harcamalar burada sıralanır.'],
  takvim: ['Takvimin boş', 'Ödeme günlerin bu takvimde görünür.'],
  gelecek: ['Gelecek henüz boş', 'Geçmiş ayların ve önümüzdeki ayların tahmini burada görünür. Bir şeyden vazgeçersen ne kadar tasarruf edeceğini de burada görebilirsin.']
};
function showPage() {
  const page = pageNow();
  for (const p of document.querySelectorAll('.page')) p.hidden = p.dataset.page !== page;
  for (const a of document.querySelectorAll('nav a')) a.getAttribute('href') === '#' + page ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  const [title, text] = EMPTY[page] || [];
  $('listHead').hidden = !subs.length && !spends.length;
  $('empty').hidden = !title || (page === 'gelecek' ? [...active(), ...spends] : page === 'liste' ? [...subs, ...spends] : subs).length > 0;
  if (title) { $('emptyTitle').textContent = say(title); $('emptyText').textContent = say(text); }
  document.body.classList.toggle('bare', !subs.length);
}

/* Damlalar tek tek göle düşer, su yükselir, toplam onlarla birlikte artar. Her kare yalnız geçen süreden hesaplanır. */
let hung = [], monthNow = 0, show = null, ripples = [], rippleLoop = 0;
/* Sistemde animasyon kapalıysa kendiliğinden oynamaz; göle ya da logoya dokununca yine de oynar. */
const MOTION = KEY + '-hareket';
function moves() {
  let v = null; try { v = localStorage.getItem(MOTION); } catch {}
  return v === '1' || !matchMedia('(prefers-reduced-motion: reduce)').matches;
}
const GRAVITY = .0026, REGROW = 420;
const ease = p => 1 - (1 - Math.min(1, Math.max(0, p))) ** 3;

function drawWave(now) {
  ripples = ripples.filter(r => now - r.at < 2200);
  let d = 'M0 26';
  for (let i = 0; i <= 80; i++) {
    const x = i / 80;
    let y = 12 - 5 * Math.sin(x * 11 + .6);
    for (const r of ripples) {
      const age = now - r.at, far = Math.abs(x - r.x);
      if (age > 0) y += r.power * Math.exp(-age / 550 - far * 5) * Math.cos(far * 34 - age * .013);
    }
    d += 'L' + (x * 400).toFixed(1) + ' ' + y.toFixed(2);
  }
  $('wave').setAttribute('d', d + 'V27H0Z');
}
function ripple(x, power) {
  if (!moves()) return;
  ripples.push({ x, power, at: performance.now() });
  if (rippleLoop || show) return;
  const step = now => { drawWave(now); rippleLoop = ripples.length && !show ? requestAnimationFrame(step) : 0; };
  rippleLoop = requestAnimationFrame(step);
}

/* only verilirse yalnız o kaydın damlası düşer; from, toplamın başlangıç değeridir.
   quick, sayfaya her dönüşte oynayan kısa gösteridir; toplam bekletmeden görünsün diye. */
function startShow(only, from, force, quick) {
  stopShow();
  const ours = hung.filter(x => !only || x.s.id === only).sort((a, b) => a.n - b.n || a.y - b.y);
  if (!ours.length && !monthSpends(today()).length || !(force || moves()) || document.hidden || pageNow() !== 'ozet') return;
  const sky = $('sky'), H = sky.offsetHeight, W = sky.clientWidth, pool = $('pool').offsetHeight;
  /* Harcamalar toplamı değiştirmez: damlaları aralara serpilir, su yalnız düzenli ödemelerle yükselir. */
  const pinks = pinkDrops(only, W), falling = [...ours]; pinks.forEach((x, i) => { falling.splice(Math.round((i + 1) * ours.length / (pinks.length + 1)) + i, 0, x); sky.insertBefore(x.drop, sky.lastChild); });
  if (!falling.length) return;
  if (!ours.length) from = monthNow;
  /* Göl hiç boşalmaz: ekranda görünen kısmının üçte biri kadar aşağıdan başlar, damlalar indikçe yerine yükselir. */
  const low = !ours.length ? 0 : only ? 16 : Math.max(40, Math.min(110, pool * .4, (innerHeight - $('pool').getBoundingClientRect().top) * .3)), sum = ours.reduce((t, x) => t + x.weight, 0) || 1, top = Math.max(1e-9, ...ours.map(x => x.weight));
  const gap = quick ? Math.min(90, 600 / falling.length) : Math.min(300, 2200 / falling.length);
  let part = 0;
  const drops = falling.map((x, i) => {
    const share = x.weight / sum, dist = H + low * (1 - part) + 10 - (x.y + x.size * 1.2);
    part += share;
    const start = (quick ? 120 : only ? 350 : 500) + i * gap, land = start + Math.sqrt(2 * Math.max(20, dist) / GRAVITY);
    const bits = Array.from({ length: 5 }, (_, k) => { const e = el('span', x.pink ? 'splash pink' : 'splash'), size = 4 + (k * 3 + i) % 4; e.style.cssText = `width:${size}px;height:${size}px;left:${x.x - size / 2}px;top:0;opacity:0`; sky.append(e); return { e, vx: (k - 2) * .055 + .012 * (i % 3 - 1), vy: -.24 - (k * 7 + i * 3) % 5 * .035 }; });
    return { ...x, share, start, land, bits, power: x.pink ? 3 + x.size / 8 : 5 + 9 * Math.sqrt(x.weight / top), hit: false };
  });
  const last = Math.max(...drops.map(x => x.land)), back = last + 450, end = back + REGROW + drops.length * 35;
  sky.classList.add('playing');
  show = { film: [only ? filmWas : 0, film, pinks.length], drops, low, from, back, end, W, H, began: performance.now(), raf: 0 };
  const run = now => { if (!show) return; frame(now - show.began); if (show) show.raf = requestAnimationFrame(run); };
  frame(0); show.raf = requestAnimationFrame(run);
}
function frame(t) {
  const { drops, low, from, back, end, W, H, began } = show;
  if (t >= end) return stopShow();
  let filled = 0;
  for (const x of drops) filled += x.share * ease((t - x.land) / 450);
  const level = low * (1 - filled), [was, goal, count] = show.film;
  if (count) setFilm(was + (goal - was) * drops.reduce((a, x) => a + (x.pink ? ease((t - x.land) / 900) : 0), 0) / count);
  drops.forEach((x, i) => {
    const s = t - x.start, r = (t - back - i * 35) / REGROW;
    if (t >= x.land && !x.hit) { x.hit = true; ripples.push({ x: x.x / W, power: x.power, at: began + x.land }); if (x.pink) spread(x); }
    if (x.pink && (s < 0 || t > x.land + 260)) x.drop.style.opacity = 0;
    else if (r > 0) {
      const p = Math.min(1, r), k = 1 + 2.2 * (p - 1) ** 3 + 1.2 * (p - 1) ** 2; /* hafifçe taşıp yerine oturur */
      x.drop.style.opacity = ease(p); x.drop.style.transform = `translateY(${-x.y * (1 - ease(p))}px) rotate(45deg) scale(${Math.max(0, k)})`;
    } else if (s < 0) {
      const pull = Math.max(0, 1 + s / 220); /* düşmeden önce hafifçe yükselir */
      x.drop.style.transform = `translateY(${-pull * 6}px) rotate(45deg)`;
    } else {
      const y = -6 + GRAVITY * s * s / 2;
      x.drop.style.opacity = t > x.land + 260 ? 0 : 1;
      x.drop.style.transform = `translateY(${Math.min(y, H + level + 30 - x.y)}px) rotate(45deg) scale(${(1 - ease((t - x.land) / 260)) * (x.pink ? Math.min(1, .3 + s / 280) : 1)})`; /* pembe damla buluttan çıkarken büyür */
    }
    const b = Math.min(520, Math.max(0, t - x.land));
    for (const { e, vx, vy } of x.bits) {
      e.style.opacity = b > 0 && b < 520 ? 1 : 0;
      e.style.transform = `translate(${vx * b}px, ${H + level + 8 + vy * b + .0009 * b * b}px)`;
    }
  });
  $('water').style.transform = `translateY(${level}px)`;
  $('total').textContent = money(Math.round(from + (monthNow - from) * filled));
  drawWave(began + t);
}
/* Pembe damla suya değince yüzeyde halka halka yayılır. */
function spread(x) {
  const e = el('span', 'spread'); e.style.left = x.x + $('sky').offsetLeft - $('pool').offsetLeft + 'px'; $('water').append(e);
  e.animate([{ transform: 'translate(-50%, -50%) scale(.15)', opacity: .75 }, { transform: 'translate(-50%, -50%) scale(1)', opacity: 0 }], { duration: 1500, easing: 'cubic-bezier(.15, .6, .4, 1)' }).onfinish = () => e.remove();
}
function stopShow() {
  if (!show) return;
  const old = show; show = null;
  cancelAnimationFrame(old.raf);
  for (const x of old.drops) { x.drop.style.transform = x.drop.style.opacity = ''; for (const b of x.bits) b.e.remove(); if (x.pink) x.drop.remove(); }
  setFilm(film);
  $('sky').classList.remove('playing');
  $('water').style.transform = '';
  $('total').textContent = money(monthNow);
  if (moves() && ripples.length) ripple(0, 0); else { ripples = []; drawWave(0); }
}
$('home').onclick = () => setTimeout(() => startShow(null, 0, true), 60);
/* Göle dokununca damlalar yeniden düşer; oynarken dokunmak yalnız suyu dalgalandırır. */
$('pool').addEventListener('click', e => { if (!show && !e.target.closest('button, #spent')) startShow(null, 0, true); });
$('pool').addEventListener('pointerdown', e => { if (!e.target.closest('button')) { const r = $('pool').getBoundingClientRect(); ripple((e.clientX - r.left) / r.width, 9); } });
addEventListener('hashchange', () => { stopShow(); calShift = 0; calDay = null; mixPick = null; factTurn = pageNow() === 'ozet'; showPage(); render(); scrollTo(0, 0); if (!$('intro')) startShow(null, 0, false, true); });
/* Yana kaydırınca komşu sayfaya geçilir. Sayfa parmağı izler, yeterince çekilmezse geri döner. */
{
  const main = document.querySelector('main'), EDGE = 24;
  let g = null;
  const slide = (from, to, ms) => moves() && main.animate([{ transform: `translateX(${from}px)`, opacity: from ? .4 : 1 }, { transform: `translateX(${to}px)`, opacity: 1 }], { duration: ms, easing: 'cubic-bezier(.2, .7, .3, 1)' });
  const drop = () => { const x = g && g.shift; g = null; main.style.transform = ''; return x || 0; };
  main.addEventListener('touchstart', e => {
    const p = e.touches[0];
    /* Kenardan başlayan hareket Android'in geri hareketidir. */
    if (e.touches.length > 1) { drop(); return; }
    g = $('intro') || e.target.closest('input') || p.clientX < EDGE || p.clientX > innerWidth - EDGE ? null : { x: p.clientX, y: p.clientY, at: e.timeStamp, side: false, shift: 0 };
  }, { passive: true });
  main.addEventListener('touchmove', e => {
    if (!g) return;
    const dx = e.touches[0].clientX - g.x, dy = e.touches[0].clientY - g.y;
    if (!g.side) {
      if (Math.hypot(dx, dy) < 12) return;
      if (Math.abs(dx) < Math.abs(dy) * 1.4) { g = null; return; }
      g.side = true;
    }
    const next = PAGES[PAGES.indexOf(pageNow()) + (dx < 0 ? 1 : -1)];
    g.dx = dx; g.shift = dx * (next ? .55 : .15);
    if (moves()) main.style.transform = `translateX(${g.shift}px)`;
  }, { passive: true });
  main.addEventListener('touchend', e => {
    if (!g || !g.side) { g = null; return; }
    const { dx, at } = g, next = PAGES[PAGES.indexOf(pageNow()) + (dx < 0 ? 1 : -1)], shift = drop();
    const far = Math.abs(dx) > innerWidth * .28 || Math.abs(dx) > 45 && Math.abs(dx) / (e.timeStamp - at) > .4;
    if (!next || !far) { slide(shift, 0, 180); return; }
    location.hash = next;
    slide((dx < 0 ? 1 : -1) * innerWidth * .45, 0, 240);
  });
  main.addEventListener('touchcancel', drop);
}
let lastWidth = innerWidth;
addEventListener('resize', () => { if (innerWidth !== lastWidth) { lastWidth = innerWidth; renderDrops(today()); } });

function render() {
  waiting = false;
  showPage();
  const now = today(), live = active();
  const year = sums(live, yearlyCost), bills = sums(live.filter(isBill), yearlyCost), plain = sums(live.filter(s => !isBill(s)), yearlyCost);
  MAIN = order(year)[0] || BASE;
  monthNow = Math.round((year[MAIN] || 0) / 12);
  $('total').textContent = money(monthNow);
  $('totalMore').textContent = order(year).slice(1).map(c => '+ ' + moneyIn(year[c] / 12, c)).join(' ');
  $('subsMonthly').textContent = multi(plain, 12);
  $('billsMonthly').textContent = multi(bills, 12);
  $('lakeEmpty').hidden = spends.length > 0;
  $('spentMonth').textContent = multi(sums(monthSpends(now), x => x.price));
  /* Tek tür varsa toplamın aynısı olurdu; o yüzden en az iki tür olunca yazılır. */
  const kinds = [['subsMonthly', order(plain).length > 0], ['billsMonthly', order(bills).length > 0], ['spentMonth', spends.length > 0]], some = kinds.filter(k => k[1]).length;
  for (const [id, on] of kinds) $(id).parentElement.hidden = !on || some < 2;
  $('lakeFacts').dataset.kinds = some;
  renderMix(year, now); renderFilm(year, now);
  const list = shown().filter(s => live.includes(s)), off = shown().filter(s => !live.includes(s)), stopped = off.filter(s => s.paused && !ended(s)), listYear = sums(list, yearlyCost);
  for (const b of $('views').children) b.setAttribute('aria-pressed', b.dataset.view === view);
  $('list').hidden = view === 'spend';
  $('none').hidden = shown().length > 0 || view === 'all' || view === 'spend' && spends.length > 0;
  $('none').textContent = view === 'spend' ? say('Henüz harcama yok. Market, yemek ya da ulaşım ekleyebilirsin.') : view === 'bill' ? say('Henüz fatura yok. Kira, elektrik ya da internet ekleyebilirsin.') : say('Henüz abonelik yok. Dizi, müzik ya da spor salonu ekleyebilirsin.');
  $('soon').textContent = multi(sums(live, s => priceOf(s) * paymentsWithin(s, now, 30).length));
  $('total').classList.toggle('long', $('total').textContent.length > 10);
  renderDrops(now);
  renderAlerts(now);
  renderWeek(now);
  renderCalendar(now);
  renderFuture(now);
  renderWhatif();
  renderSpend(now);
  renderFacts(now);
  renderBudget(budgetUsed(now));
  renderInfo();
  syncReminders();
  $('list').replaceChildren(...[...list].sort(byCost).map(s => rowFor(s, listYear, now)));
  $('paused').hidden = off.length === 0;
  $('pausedTitle').textContent = say(!stopped.length ? 'Bitenler' : stopped.length < off.length ? 'Durdurulan ve bitenler' : 'Durdurulanlar');
  const saved = stopped.filter(s => !s.count); /* durdurulan taksit tasarruf sayılmaz */
  $('pausedTotal').textContent = saved.length ? say('yılda {m} cebinde', { m: multi(sums(saved, yearlyCost)) }) : '';
  $('pausedList').replaceChildren(...[...off].sort(byCost).map(s => rowFor(s, {}, now)));
}
