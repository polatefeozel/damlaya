/* Şaşırtan sayılar: kullanıcının kendi kayıtlarından çıkan dikkat çekici bilgiler.
   Her bilginin bir alt sınırı vardır; kayıt azsa ya da fark küçükse o bilgi hiç gösterilmez.
   Oyunlu olanlar eglence.js içindedir. Dışarıdan fiyat kullanılmaz, kıyaslar da kendi kayıtlarıyla yapılır. Para birimleri karıştırılmaz.
   art, bilginin nasıl çizileceğini söyler; çizimler sayilar.js içindedir. */
'use strict';
const FACT_DAYS = 90; /* harcamalarda en çok son 90 güne bakılır */
const median = list => { const a = [...list].sort((x, y) => x - y), m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
const inYears = n => say('Hiçbir şey değişmezse {n} yılda ödeyeceğin, bugünkü fiyatlarla.', { n });
const addUp = list => list.reduce((t, v) => t + v, 0);

/* Bu ayın harcamasının geçen ayın aynı günlerine göre değişimi.
   Geçen ay baştan yazılmamışsa ya da iki tarafta da yeterli kayıt yoksa haksız olur, null döner. */
function spendTrend(now, cur = order(sums(spends, x => x.price))[0]) {
  const mine = spends.filter(x => curOf(x) === cur), before = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const n = Math.min(now.getDate(), new Date(now.getFullYear(), now.getMonth(), 0).getDate());
  const firstDays = d => mine.filter(x => x.date.startsWith(iso(d).slice(0, 7)) && +x.date.slice(8) <= n).map(x => x.price), a = firstDays(now), b = firstDays(before);
  if (n < 7 || a.length < 4 || b.length < 4 || !mine.some(x => x.date <= iso(before).slice(0, 8) + '03')) return null;
  return { change: (addUp(a) / addUp(b) - 1) * 100, n, a: addUp(a), b: addUp(b) };
}
function facts(now) {
  const found = [], add = (id, big, text, more) => found.push({ id, big, text, ...more });
  const near = (kurus, c) => moneyIn(kurus, c, kurus >= 10000 ? 0 : 2), pct = x => say('%{n}', { n: Math.round(x) });
  const times = x => say('{n} kat', { n: x.toLocaleString(LOCALE, { maximumFractionDigits: 1 }) });
  const ago = n => new Date(now.getFullYear(), now.getMonth(), now.getDate() - n);
  const face = s => ({ name: s.name, ...(s.logo && { logo: s.logo }) });
  const regular = active().filter(s => curOf(s) === MAIN).sort((a, b) => yearlyCost(b) - yearlyCost(a));

  /* Harcamalar */
  const cur = order(sums(spends, x => x.price))[0], mine = spends.filter(x => curOf(x) === cur && x.date <= iso(now));
  if (mine.length) {
    const start = mine.reduce((a, x) => x.date < a ? x.date : a, iso(now)), from = start > iso(ago(FACT_DAYS - 1)) ? start : iso(ago(FACT_DAYS - 1));
    const late = mine.filter(x => x.date >= from), prices = late.map(x => x.price), top = late.reduce((a, x) => !a || x.price > a.price ? x : a, null);

    /* Küçükler büyüğü geçti mi: harcamaların küçük yarısı ile tek en büyük harcama. */
    if (late.length >= 8) {
      const half = [...prices].sort((a, b) => a - b).slice(0, late.length >> 1), small = addUp(half);
      if (small > top.price) add('kucukler', near(small, cur), say('En küçük {n} harcamanın toplamı. Birlikte en büyük harcamanı geçiyorlar: {x}, {m}.', { n: half.length, x: spendName(top), m: near(top.price, cur) }), { art: { type: 'pile', small: half.reverse(), top: top.price } });
    }
    /* Haftanın en pahalı günü. Harcama yapılmayan günler de ortalamaya girer.
       Tek bir büyük alışveriş yüzünden çıkmasın diye o günün en yükseği çıkarılınca da önde kalması aranır. */
    const length = daysBetween(parseDate(from), now) + 1, perDate = new Map();
    for (const x of late) perDate.set(x.date, (perDate.get(x.date) || 0) + x.price);
    if (length >= 28 && perDate.size >= 12) {
      const week = Array.from({ length: 7 }, () => ({ days: 0, paid: [] }));
      for (let i = 0; i < length; i++) { const d = ago(i), w = week[(d.getDay() + 6) % 7]; w.days++; if (perDate.has(iso(d))) w.paid.push(perDate.get(iso(d))); }
      const mean = week.map(w => addUp(w.paid) / w.days), best = mean.indexOf(Math.max(...mean)), w = week[best];
      const rest = addUp(week.filter(x => x !== w).map(x => addUp(x.paid))) / (length - w.days);
      const without = (addUp(w.paid) - Math.max(...w.paid)) / (w.days - 1);
      if (w.paid.length >= 3 && mean[best] >= rest * 1.3 && without >= rest * 1.3 && mean.every((v, i) => i === best || without >= v))
        /* 5 Ocak 2026 pazartesidir. */
        add('gun', dayText(new Date(2026, 0, 5 + best), { weekday: 'long' }), say('Haftanın en pahalı günü. Ortalaması {a}, öteki günlerin ortalaması {b}.', { a: near(mean[best], cur), b: near(rest, cur) }), { art: { type: 'week', bars: mean.map(v => ({ v, label: near(v, cur) })), best } });
    }
    if (late.length >= 10) {
      const mid = median(prices), mean = addUp(prices) / prices.length;
      if (mean >= mid * 1.5) add('ortanca', near(mid, cur), say('Tipik harcaman bu. Ortalaman ise {m}, çünkü birkaç büyük harcama onu yukarı çekiyor.', { m: near(mean, cur) }), { art: { type: 'strip', values: prices, mid, mean } });
    }
    /* En sık harcanan tür, kendi aboneliklerinden biriyle kıyaslanır. */
    const lately = late.filter(x => x.date >= iso(ago(29)) && catOf(x) !== 'diger'), byCat = new Map();
    for (const x of lately) byCat.set(catOf(x), [...(byCat.get(catOf(x)) || []), x.price]);
    const [often, paid] = [...byCat].sort((a, b) => b[1].length - a[1].length || addUp(b[1]) - addUp(a[1]))[0] || [];
    if (often && paid.length >= 4) {
      const like = active().filter(s => !isBill(s) && curOf(s) === cur && addUp(paid) >= yearlyCost(s) / 6).sort((a, b) => yearlyCost(b) - yearlyCost(a))[0];
      add('sik', near(addUp(paid), cur), say('{x}, son 30 günde {n} kez.', { x: say(CATS[often][0]), n: paid.length }) +
        (like ? ' ' + say('Bu parayla {x} {n} ay ödenirdi.', { x: like.name, n: Math.floor(addUp(paid) / (yearlyCost(like) / 12)) }) : ''), { art: { type: 'icons', cat: often, count: paid.length } });
    }
    /* Soru: en çok para giden tür. Şıklar ada göre dizilir ki sıra cevabı ele vermesin. */
    const byTotal = new Map(); for (const x of late) byTotal.set(catOf(x), (byTotal.get(catOf(x)) || 0) + x.price);
    const rank = [...byTotal].sort((a, b) => b[1] - a[1]).slice(0, 3);
    if (length >= 7 && late.length >= 8 && rank.length === 3 && rank[0][1] >= rank[1][1] * 1.1)
      add('tahmin', say('Tahmin et'), say('Son {n} günde en çok neye para harcadın?', { n: length }), { guess: { options: rank.map(r => r[0]).sort(), right: rank[0][0], big: pct(rank[0][1] / addUp(prices) * 100), sum: near(rank[0][1], cur) } });
    const t = spendTrend(now);
    if (t && Math.abs(t.change) >= 15) add('gecenay', pct(Math.abs(t.change)), say(t.change > 0 ? 'Geçen ayın ilk {n} gününe göre bu kadar fazla harcadın. Bu ay {a}, geçen ay {b}.' : 'Geçen ayın ilk {n} gününe göre bu kadar az harcadın. Bu ay {a}, geçen ay {b}.', { n: t.n, a: near(t.a, cur), b: near(t.b, cur) }), { art: { type: 'pair', rows: [[say('Bu ay'), t.a, near(t.a, cur)], [say('Geçen ay'), t.b, near(t.b, cur)]] } });
    const month = mine.filter(x => x.date.startsWith(iso(now).slice(0, 7))), big = month.reduce((x, y) => !x || y.price > x.price ? y : x, null);
    if (month.length >= 5) {
      const share = big.price / addUp(month.map(x => x.price)) * 100;
      if (share >= 25) add('tek', pct(share), say('Bu ayki harcamalarının bu kadarı tek seferde gitti: {x}, {m}.', { x: spendName(big), m: near(big.price, cur) }), { art: { type: 'hundred', share } });
    }
  }

  /* Abonelikler ve faturalar */
  if (regular.length) {
    const year = addUp(regular.map(yearlyCost)), plain = regular.filter(s => !isBill(s)), bill = regular.find(s => isBill(s) && !s.count);
    if (regular.length >= 4) {
      let k = 0, part = 0; while (part < year * .6) part += yearlyCost(regular[k++]);
      if (k <= regular.length / 3) add('azinlik', pct(part / year * 100), say('{n} kaydının yalnız {k} tanesi toplamın bu kadarını tutuyor: {x}.', { n: regular.length, k, x: regular.slice(0, k).map(s => s.name).join(', ') }), { art: { type: 'logos', list: regular.map(face), k } });
    }
    if (plain.length >= 4) {
      const max = yearlyCost(plain[0]), cheap = plain.slice(1).reverse(); let k = 0, part = 0;
      while (k < cheap.length && part <= max) part += yearlyCost(cheap[k++]);
      if (part > max && k >= 3) add('ucuzlar', near(part / 12, MAIN), say('En ucuz {n} aboneliğinin aylık toplamı. Birlikte en pahalı aboneliğini geçiyorlar: {x}, {m}.', { n: k, x: plain[0].name, m: near(max / 12, MAIN) }), { art: { type: 'beats', list: cheap.slice(0, k).map(face), s: face(plain[0]) } });
    }
    if (plain.length >= 2 && bill) {
      const many = addUp(plain.map(yearlyCost)) / (yearlyCost(bill) / 12);
      if (many >= 1) add('fatura', times(many), say('Aboneliklerinin yıllık tutarı, {x} kaydının bir aylık tutarının bu kadarı.', { x: bill.name }), { art: { type: 'icons', s: face(bill), count: many } });
    }
    add('uyku', near(year / 365 / 3, MAIN), say('Sen 8 saat uyurken ödemelerin bu kadar birikiyor.'), { art: { type: 'moon' } });
    add('sayac', '', say('Gece yarısından beri düzenli ödemelerine giden pay. Şu an da artıyor.'), { live: year / 365 / 86400, cur: MAIN });
    /* Kendi yazdığı kahvelerin ortalamasıyla. */
    const cups = mine.filter(x => catOf(x) === 'kahve' && x.date >= iso(ago(FACT_DAYS - 1))).map(x => x.price), daily = cups.length >= 3 && cur === MAIN ? year / 365 / (addUp(cups) / cups.length) : 0;
    if (daily >= 1.5) add('kahve', say('{n} kahve', { n: Math.round(daily) }), say('Düzenli ödemelerinin bir günü bu kadar kahve ediyor. Kahven ortalama {m}.', { m: near(addUp(cups) / cups.length, cur) }), { art: { type: 'icons', cat: 'kahve', count: Math.round(daily) } });
    /* Üst üste zamanında ödenenler: en yeniden geriye, gününde ya da önce işaretlenmiş olanlar. */
    const paidOn = active().flatMap(s => (s.paid || []).filter(p => p.on)).sort((a, b) => a.due < b.due ? 1 : -1), missed = paidOn.findIndex(p => p.on > p.due), row = missed < 0 ? paidOn.length : missed;
    if (row >= 5 && !active().some(s => overdue(s, now).length)) add('seri', say('{n} ödeme', { n: row }), say('Hepsini üst üste gününde ya da daha önce yaptın.'), { art: { type: 'chain', count: row } });
    const idle = plain.find(s => s.uses === 0), used = plain.filter(s => s.uses > 0).sort((a, b) => yearlyCost(b) / b.uses - yearlyCost(a) / a.uses)[0];
    if (idle) add('bosuna', near(yearlyCost(idle), MAIN), say('Hiç kullanmadığın bir aboneliğin yıllık tutarı: {x}.', { x: idle.name }), { art: { type: 'icons', s: face(idle), count: 1 } });
    else if (used) add('kullanim', near(yearlyCost(used) / 12 / used.uses, MAIN), say('Her kullanımda en pahalıya gelen aboneliğin: {x}.', { x: used.name }), { art: { type: 'icons', s: face(used), count: 1 } });
    const raised = regular.filter(s => !s.varies && s.prices && s.prices.length).map(s => ({ s, up: (s.price / s.prices[0].price - 1) * 100 })).sort((a, b) => b.up - a.up)[0];
    if (raised && raised.up >= 10) add('zam', pct(raised.up), say('İlk yazdığın fiyattan bu yana en çok zamlanan kaydın: {x}.', { x: raised.s.name }), { art: { type: 'steps', values: [...raised.s.prices.map(p => p.price), raised.s.price] } });
    /* Önümüzdeki 30 günün en yoğun 7 günü. */
    const due = regular.flatMap(s => paymentsWithin(s, now, 30).map(d => ({ n: daysBetween(now, d), price: priceOf(s) }))), total = addUp(due.map(x => x.price));
    if (due.length >= 4) {
      const weeks = Array.from({ length: 24 }, (_, i) => { const list = due.filter(x => x.n >= i && x.n < i + 7); return { i, count: list.length, price: addUp(list.map(x => x.price)) }; });
      const full = weeks.reduce((a, b) => b.price > a.price || b.price === a.price && b.count > a.count ? b : a), share = full.price / total * 100, day = i => dayText(ago(-i), { day: 'numeric', month: 'long' });
      if (full.count >= 3 && share >= 60) add('hafta', pct(share), say('Önümüzdeki 30 günün ödemelerinin bu kadarı tek haftaya denk geliyor: {a} - {b}.', { a: day(full.i), b: day(full.i + 6) }), { art: { type: 'days', days: Array.from({ length: 30 }, (_, i) => addUp(due.filter(x => x.n === i).map(x => x.price))), from: full.i } });
    }
    add('onyil', near(year * 10, MAIN), inYears(10), { years: year, cur: MAIN });
  }
  playful(now, { add, near, pct, times, ago, face, mine, cur, regular });
  return found;
}
