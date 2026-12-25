/* Gelecek sayfası: gerçekleşen aylar, önümüzdeki 6 ayın tahmini ve her ay olmayan ödemeler.
   Sabit ödemelerin günü ve tutarı bellidir; harcama tahmini kullanıcının tam yazılmış geçmiş aylarından çıkar. */
'use strict';
const AHEAD = 6, BEHIND = 5;
const monthFrom = (d, n = 0) => new Date(d.getFullYear(), d.getMonth() + n, 1);
const monthEnd = d => new Date(d.getFullYear(), d.getMonth() + 1, 0);
/* O günkü tutar: girilen gerçek ödeme, yoksa o tarihte geçerli olan eski fiyat, yoksa bugünkü. Ortaksa kullanıcının payı. */
function priceAt(s, d) {
  const day = iso(d), paid = (s.paid || []).find(p => p.due === day), old = !s.varies && (s.prices || []).find(p => day < p.until);
  return paid || old ? Math.round((paid || old).price / (s.people || 1)) : priceOf(s);
}
/* Kaydın iki tarih arasındaki bütün ödemeleri. Durdurulmuş kayıtta yalnız durdurulana kadarkiler sayılır, yeniden açılanda aradakiler atlanır. */
function paymentsIn(s, from, to) {
  const days = new Set((s.paid || []).map(p => p.due));
  for (let k = 0; k < times(s); k++) { const d = occurrence(s, k); if (d > to) break; if (d >= from && (!s.paused || s.off && iso(d) < s.off) && !away(s, d)) days.add(iso(d)); }
  return [...days].filter(x => x >= iso(from) && x <= iso(to)).map(x => { const d = parseDate(x); return { d, price: priceAt(s, d) }; });
}
function outlook(now, cur) {
  const list = subs.filter(s => curOf(s) === cur), mine = spends.filter(x => curOf(x) === cur && x.date <= iso(now));
  const spendStart = mine.reduce((a, x) => !a || x.date < a ? x.date : a, ''), spentIn = d => addUp(mine.filter(x => x.date.startsWith(iso(d).slice(0, 7))).map(x => x.price));
  const wholeMonth = d => !!spendStart && spendStart <= iso(d).slice(0, 8) + '03';

  /* Harcama tahmini: tam yazılmış son 6 ayın ortancası. Öyle bir ay yoksa en az 14 günlük kaydın günlük ortalaması. */
  const past = []; for (let i = 1; i <= 6; i++) { const m = monthFrom(now, -i); if (wholeMonth(m)) past.push(spentIn(m)); }
  const days = spendStart ? daysBetween(parseDate(spendStart), now) + 1 : 0;
  const guess = past.length ? Math.round(median(past)) : days >= 14 ? Math.round(addUp(mine.map(x => x.price)) / days * 30.4) : 0;
  const range = past.length >= 3 ? [Math.min(...past), Math.max(...past)] : null;

  const months = [];
  for (let i = -BEHIND; i <= AHEAD; i++) {
    const from = monthFrom(now, i), to = monthEnd(from), m = { from, fixed: 0, spent: 0, fixedPlan: 0, spentPlan: 0, when: Math.sign(i), partial: i <= 0 && !!spendStart && !wholeMonth(from) };
    for (const s of list) for (const { d, price } of paymentsIn(s, from, to)) m[i < 0 || i === 0 && (isPaid(s, d) || settles(s) && d < now) ? 'fixed' : 'fixedPlan'] += price;
    if (i <= 0) m.spent = spentIn(from);
    if (i === 0) m.spentPlan = Math.round(guess * daysBetween(now, to) / to.getDate());
    if (i > 0) m.spentPlan = guess;
    m.total = m.fixed + m.spent + m.fixedPlan + m.spentPlan;
    if (i >= 0 || m.total || months.length) months.push(m); /* ilk kaydın öncesindeki boş aylar çizilmez */
  }
  /* Yıl sonuna az kaldıysa bir sonraki yılın sonuna bakılır. */
  const year = now.getFullYear() + (now.getMonth() >= 9 ? 1 : 0), left = daysBetween(now, new Date(year, 11, 31)) + 1;
  const fixedLeft = addUp(active().filter(s => curOf(s) === cur).map(s => priceOf(s) * paymentsWithin(s, now, left).length));
  return { months, guess, range, days, spendStart, year, fixedLeft, spentLeft: Math.round(guess * left / 30.4) };
}
/* Önümüzdeki bir yılda her ay olmayan ödemeler, sözleşme yenilemeleri ve biten taksitler. */
function rareAhead(now) {
  return active().flatMap(s => [
    ...(CYCLES[s.cycle].months > 1 ? paymentsWithin(s, now, 366).map(d => ({ s, d, price: own(s) })) : []),
    ...(isBill(s) && s.renew ? [{ s, d: renewal(s, now), renew: true }] : []),
    ...(s.count ? paymentsWithin(s, now, 366).filter(d => +d === +occurrence(s, s.count - 1)).map(d => ({ s, d, price: own(s), last: true })) : [])
  ]).sort((a, b) => a.d - b.d);
}

function niceStep(max) {
  const raw = max / 4, base = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 2.5, 5, 10].map(k => k * base).find(v => v >= raw);
}
let chartCur = null;
function renderFuture(now) {
  const curs = order(sums([...active(), ...spends], () => 1));
  if (!curs.includes(chartCur)) chartCur = curs[0] || BASE;
  $('chart').hidden = !curs.length;
  renderRare(now);
  if (!curs.length) return;
  $('chartCurs').hidden = curs.length < 2;
  $('chartCurs').replaceChildren(...curs.map(c => {
    const b = el('button', '', c + ' ' + SIGN[c]); b.setAttribute('aria-pressed', c === chartCur);
    b.onclick = () => { chartCur = c; renderFuture(today()); $('chartCurs').querySelector('[aria-pressed=true]').focus(); }; return b;
  }));
  const money = kurus => moneyIn(kurus, chartCur), round = kurus => moneyIn(kurus, chartCur, 0), o = outlook(now, chartCur);
  const hasPlan = o.months.some(m => m.when > 0 && m.total), data = hasPlan ? o.months : o.months.filter(m => m.when <= 0);
  $('yearEnd').hidden = !(o.fixedLeft + o.spentLeft);
  $('yearSum').textContent = round(o.fixedLeft + o.spentLeft);
  $('yearText').textContent = say('Bu gidişle {y} sonuna kadar ödeyeceğin.', { y: o.year }) + (o.spentLeft && o.fixedLeft ? ' ' + say('{a} sabit, yaklaşık {b} harcama.', { a: round(o.fixedLeft), b: round(o.spentLeft) }) : '');

  /* Harcama yazılmıyorsa ve her ay aynıysa grafik bir şey söylemez; cümle yeter. */
  const ahead = data.filter(m => m.when > 0), flat = !o.spendStart && ahead.length > 0 && ahead.every(m => m.total === ahead[0].total) && !data.some(m => m.when < 0 && m.total !== ahead[0].total);
  $('chartPanel').hidden = flat;
  const notes = [];
  if (flat) notes.push(say('Önümüzdeki ayların hepsi aynı: {m}. Harcamalarını da yazarsan aylarını burada karşılaştırabilirsin.', { m: money(ahead[0].total) }));
  else if (o.range) notes.push(say('Harcama tahmini tam aylarının ortancası: {m}. Bugüne kadar {a} ile {b} arasında oynadı.', { m: round(o.guess), a: round(o.range[0]), b: round(o.range[1]) }));
  else if (o.guess) notes.push(say('Harcama tahmini ayda {m}. Kayıtların arttıkça isabeti artar.', { m: round(o.guess) }));
  else if (o.spendStart) notes.push(say('Harcama tahmini için iki haftalık kayıt gerekiyor.'));
  if (!flat && data.some(m => m.partial && m.spent)) notes.push(say('Harcamalarını yazmaya {d} günü başladın, o ay eksik görünür.', { d: dayText(parseDate(o.spendStart), { day: 'numeric', month: 'long' }) }));
  $('chartNote').textContent = notes.join(' ');
  if (flat) return;

  const top = Math.max(...data.map(m => m.total));
  if (!top) { $('chartPanel').hidden = true; return; }
  const name = d => dayText(d, { month: 'long', year: 'numeric' }), key = (label, cls, c) => { const e = el('span', cls, label); if (c) e.style.setProperty('--c', c); return e; };
  $('legend').replaceChildren(key(say('Sabit'), '', FIXED), ...(o.spendStart ? [key(say('Değişken'), '', SPENT)] : []), ...(hasPlan ? [key(say('tahmin'), 'plan')] : []));
  const step = niceStep(top / 100), count = Math.ceil(top / 100 / step - 1e-9), max = step * count;
  const tick = v => max >= 10000 ? (v ? say('{n} bin', { n: (v / 1000).toLocaleString(LOCALE) }) : '0') : v.toLocaleString(LOCALE);
  const ticks = Array.from({ length: count + 1 }, (_, i) => i * step);
  $('axis').replaceChildren(...ticks.flatMap(v => {
    const b = el('b', '', tick(v)), ghost = el('span'); ghost.append(el('i', '', tick(v)));
    b.style.top = (1 - v / max) * 100 + '%'; b.style.transform = 'translateY(-50%)'; return [b, ghost];
  }));
  const lines = m => [say('Sabit {m}', { m: money(m.fixed + m.fixedPlan) }), ...(o.spendStart ? [say(m.spentPlan ? 'Değişken yaklaşık {m}' : 'Değişken {m}', { m: money(m.spent + m.spentPlan) })] : [])];
  const title = m => name(m.from) + (m.when < 0 ? '' : ' · ' + (m.when ? say('tahmin') : say('ay sonu tahmini')));
  const cols = data.map(m => {
    const c = el('div', 'col' + (m.when ? '' : ' now'));
    c.tabIndex = 0; c.setAttribute('role', 'img');
    c.setAttribute('aria-label', [title(m), say('Toplam {m}', { m: money(m.total) }), ...lines(m)].join(', '));
    const parts = [['spentPlan', SPENT], ['spent', SPENT], ['fixedPlan', FIXED], ['fixed', FIXED]].filter(([k]) => m[k] > 0);
    for (const [k, color] of parts) {
      const bar = el('i', k.endsWith('Plan') ? 'plan' : ''); bar.style.setProperty('--c', color);
      bar.style.height = `calc(${m[k] / 100 / max * 100}% - ${parts.length > 1 ? 2 * (parts.length - 1) / parts.length : 0}px)`; c.append(bar);
    }
    const show = () => {
      const tip = $('tip');
      tip.replaceChildren(el('strong', '', title(m)), el('span', '', say('Toplam {m}', { m: money(m.total) })), ...(m.when === 0 ? [el('span', 'sub', say('Şimdiye kadar {m}', { m: money(m.fixed + m.spent) }))] : []), ...lines(m).map(x => el('span', 'sub', x)));
      tip.hidden = false;
      const x = $('plot').offsetLeft + c.offsetLeft + c.offsetWidth / 2 - tip.offsetWidth / 2;
      tip.style.left = Math.max(0, Math.min(x, $('plotWrap').clientWidth - tip.offsetWidth)) + 'px';
    };
    c.onmouseenter = c.onfocus = show; c.onmouseleave = c.onblur = () => { $('tip').hidden = true; };
    return c;
  });
  /* Yeni başlayanda geçmişin yeri boş durur; her ay bir çubuk eklenir. */
  const young = data.filter(m => m.when < 0).length < 2, space = () => { const e = el('div', 'soon'); return e; };
  const waiting = space(); if (young) waiting.append(el('span', '', say('Geçmiş ayların burada birikecek')));
  $('plot').replaceChildren(...ticks.map(v => { const h = el('hr'); h.style.bottom = v / max * 100 + '%'; return h; }), ...(young ? [waiting] : []), ...cols);
  $('months').classList.toggle('tight', data.length > 8);
  $('months').replaceChildren(...(young ? [space()] : []), ...data.map(m => el('span', m.when ? '' : 'now', dayText(m.from, { month: 'short' }))));
}
function renderRare(now) {
  const list = rareAhead(now);
  $('rare').hidden = !list.length;
  $('rareList').replaceChildren(...list.slice(0, 8).map(({ s, d, price, renew, last }) => {
    const li = el('li'), row = el('button', 'row');
    row.append(badge(s), el('span', 'name', s.name), el('span', 'money', renew ? '' : price), el('span', 'sub', (renew ? say('Sözleşme yenileniyor: ') : last ? say('Son taksit: ') : '') + when(d, now)));
    row.title = say('Düzenle'); row.onclick = () => openForm(s); li.append(row); return li;
  }));
}
