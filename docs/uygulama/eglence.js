/* Şaşırtan sayıların oyunlu olanları: madeni paradan kule, kedi ağırlığı, harcama havası, bilmece… facts() bunları ötekilerin yanına ekler.
   Fiyatlar yine yalnız kullanıcının kayıtlarından gelir; dışarıdan alınan tek şey aşağıdaki fiziksel ölçülerdir. */
'use strict';
/* 1'lik madeni paranın kalınlığı (mm) ve ağırlığı (g): Numista (₺), Wikipedia (Sacagawea doları), Avrupa Komisyonu (€). */
const COIN = { TRY: [1.9, 8.2, '1 liralık'], USD: [2, 8.1, '1 dolarlık'], EUR: [2.33, 7.5, '1 euroluk'] };
const GIRAFFE = 5, CAT = 4.5; /* bir zürafanın boyu (m) ve bir kedinin ağırlığı (kg), yaklaşık */
const isPrime = n => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };

/* mine: MAIN para birimindeki harcamalar (cur), regular: düzenli ödemeler, pahalıdan ucuza. Ötekiler facts() içindeki yardımcılardır. */
function playful(now, { add, near, pct, times, ago, face, mine, cur, regular }) {
  const num = (x, digits = 0) => x.toLocaleString(LOCALE, { maximumFractionDigits: digits }), date = d => dayText(d, { day: 'numeric', month: 'long' });
  const priceSum = list => addUp(list.map(x => x.price));

  if (mine.length) {
    const start = mine.reduce((a, x) => x.date < a ? x.date : a, iso(now)), from = start > iso(ago(FACT_DAYS - 1)) ? start : iso(ago(FACT_DAYS - 1));
    const late = mine.filter(x => x.date >= from), length = daysBetween(parseDate(from), now) + 1, total = priceSum(late), perDate = new Map(), of = cat => late.filter(x => catOf(x) === cat);
    for (const x of late) perDate.set(x.date, [...(perDate.get(x.date) || []), x]);
    const days = [...perDate.keys()].sort();

    /* Harcama havası: belirgin olan ilk özellik adını verir. */
    if (length >= 28 && late.length >= 15) {
      const weekend = priceSum(late.filter(x => [0, 6].includes(parseDate(x.date).getDay()))) / total * 100, k = Math.ceil(late.length / 10);
      const heavy = addUp(late.map(x => x.price).sort((a, b) => b - a).slice(0, k)) / total * 100, open = days.length;
      const [kind, name, text] = weekend >= 50 ? ['sel', 'Hafta sonu seli', say('Harcama havan böyle: paranın {p} kadarı cumartesi ve pazar akıyor.', { p: pct(weekend) })] :
        heavy >= 50 ? ['saganak', 'Sağanak', say('Harcama havan böyle: gölü birkaç iri damla dolduruyor. En büyük {k} harcaman, paranın {p} kadarı.', { k, p: pct(heavy) })] :
        open <= length * .4 ? ['kurak', 'Kurak mevsim', say('Harcama havan böyle: son {n} günün {k} tanesinde cüzdanından damla düşmemiş.', { n: length, k: length - open })] :
        open >= length * .7 ? ['cise', 'Çiseleyen yağmur', say('Harcama havan böyle: son {n} günün {k} tanesinde cüzdanından en az bir damla düşmüş.', { n: length, k: open })] :
        ['gol', 'Dingin göl', say('Harcama havan böyle: ne sel var ne kuraklık.')];
      add('hava', say(name), text, { art: { type: 'weather', kind } });
    }
    /* En uzun harcamasız dönem; son harcamadan bugüne kadarki de sayılır. */
    if (length >= 14) {
      const gaps = days.map((d, i) => { const next = days[i + 1]; return { a: parseDate(d), n: next ? daysBetween(parseDate(d), parseDate(next)) - 1 : daysBetween(parseDate(d), now) }; }), nap = gaps.reduce((x, y) => y.n > x.n ? y : x);
      const at = n => new Date(nap.a.getFullYear(), nap.a.getMonth(), nap.a.getDate() + n);
      if (nap.n >= 3) add('mola', say('{n} gün', { n: nap.n }), say('Cüzdanının en uzun uykusu: {a} - {b} arasına hiç harcama yazmamışsın.', { a: date(at(1)), b: date(at(nap.n)) }), { art: { type: 'wallet' } });
    }
    const [busy, list] = [...perDate].sort((a, b) => b[1].length - a[1].length || priceSum(b[1]) - priceSum(a[1]))[0];
    if (list.length >= 3 && list.length >= late.length / days.length * 2)
      add('yogun', date(parseDate(busy)), say('Cüzdanının en yorucu günü: tek günde {n} harcama, toplam {m}.', { n: list.length, m: near(priceSum(list), cur) }), { art: { type: 'cats', list: list.map(catOf) } });
    const same = new Map(); for (const x of late) same.set(x.price, [...(same.get(x.price) || []), x]);
    const [price, twins] = [...same].sort((a, b) => b[1].length - a[1].length || b[0] - a[0])[0];
    if (twins.length >= 4) add('favori', near(price, cur), say('En sevdiğin tutar galiba bu: son {n} günde tam {k} kez aynısını ödemişsin.', { n: length, k: twins.length }), { art: { type: 'cats', list: twins.map(catOf) } });

    const visits = [...new Set(of('market').map(x => x.date))].sort(), every = visits.length >= 5 ? Math.round(daysBetween(parseDate(visits[0]), parseDate(visits[visits.length - 1])) / (visits.length - 1)) : 99;
    if (every <= 7) add('kasiyer', every < 2 ? say('Neredeyse her gün') : say('{n} günde bir', { n: every }), say('Markete bu sıklıkta uğruyorsun. Kasiyer adını öğrenmiş olabilir.'), { art: { type: 'icons', cat: 'market', count: visits.length } });
    const out = [...of('yemek'), ...of('kahve')], home = of('market');
    if (out.length >= 3 && home.length >= 3) {
      const a = priceSum(out), b = priceSum(home), away = a >= b;
      add('ocak', pct((away ? a : b) / (a + b) * 100), say(away ? 'Market ve yeme içme paranın bu kadarı dışarıda bitti. Ocağın seni özlemiş olabilir.' : 'Market ve yeme içme paranın bu kadarı markete gitti. Ocağın fazla mesaide.'),
        { art: { type: 'pair', rows: [[say('Dışarıda'), a, near(a, cur)], [say('Market'), b, near(b, cur)]] } });
    }
    const cups = of('kahve').length;
    if (cups >= 8) add('kahvegol', say('{n} litre', { n: num(cups / 4, 1) }), say('Son {n} günün kahvesi, bardağı çeyrek litreden. Damlaya damlaya göl olmuş.', { n: length }), { art: { type: 'pond' } });

    const month = priceSum(mine.filter(x => x.date.startsWith(iso(now).slice(0, 7)))), height = month / 100 * COIN[cur][0] / 1000;
    if (height >= .5) add('kule', say('{n} metre', { n: num(height, height < 10 ? 1 : 0) }), say('Bu ayki harcamanı {c} madeni paralarla üst üste dizsen bu kadar yükselirdi.', { c: say(COIN[cur][2]) }) +
      (height >= GIRAFFE * 1.5 ? ' ' + say('Yaklaşık {n} zürafa.', { n: num(height / GIRAFFE) }) : ''), { art: { type: 'tower', count: height >= GIRAFFE * 1.5 ? Math.round(height / GIRAFFE) : 0 } });

    /* Benford yasası: çok basamaklı gerçek verilerde ilk rakam, log10(2) = %30 ihtimalle 1'dir. */
    if (late.length >= 40) {
      const digits = Array(9).fill(0); for (const x of late) digits[String(x.price)[0] - 1]++;
      const one = digits[0] / late.length * 100;
      add('benford', pct(one), say(Math.abs(one - 30.1) <= 8 ? 'Harcamalarının bu kadarı 1 rakamıyla başlıyor. Benford yasası gerçek hayattaki sayılarda %30 bekler; cüzdanın yasaya uyuyor.' : 'Harcamalarının bu kadarı 1 rakamıyla başlıyor. Benford yasası gerçek hayattaki sayılarda %30 bekler; cüzdanın kendi yasasını yazmış.'),
        { art: { type: 'week', names: digits.map((_, i) => String(i + 1)), bars: digits.map(v => ({ v, label: pct(v / late.length * 100) })), best: 0 } });
    }
    const then = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate()), back = then.getDate() === now.getDate() ? mine.filter(x => x.date === iso(then)) : [];
    if (back.length) add('bugun', near(priceSum(back), cur), say('Geçen ay bugün bu kadar harcamışsın: {x}.', { x: [...new Set(back.map(spendName))].slice(0, 3).join(', ') }), { art: { type: 'cats', list: back.map(catOf) } });

    /* Bilmece: bir harcama türünün son 30 günü ile tutarı ona en yakın düzenli ödeme. */
    const lately = late.filter(x => x.date >= iso(ago(29)) && catOf(x) !== 'diger'), sum = new Map();
    for (const x of lately) sum.set(catOf(x), [...(sum.get(catOf(x)) || []), x.price]);
    const duel = cur !== MAIN || length < 30 ? undefined : [...sum].filter(([, p]) => p.length >= 3).flatMap(([cat, p]) => regular.map(s => { const a = addUp(p), b = yearlyCost(s) / 12; return { cat, s, a, b, ratio: Math.max(a, b) / Math.min(a, b) }; })).filter(x => x.ratio >= 1.1 && x.ratio <= 3).sort((x, y) => x.ratio - y.ratio)[0];
    if (duel) add('kapisma', say('Hangisi?'), say('Son 30 günde {a} harcaman mı, {b} kaydının bir ayı mı daha çok tuttu?', { a: say(CATS[duel.cat][0]), b: duel.s.name }),
      { guess: { options: [duel.cat, face(duel.s)], right: duel.a > duel.b ? duel.cat : duel.s.name, big: times(duel.ratio), sum: near(Math.max(duel.a, duel.b), cur) } });
  }

  if (!regular.length) return;
  const perMonth = addUp(regular.map(yearlyCost)) / 12, ahead = addUp(regular.map(yearAhead)), kilos = ahead / 100 * COIN[MAIN][1] / 1000;
  if (kilos >= CAT * 2) add('agirlik', kilos < 1000 ? say('{n} kilo', { n: num(kilos) }) : say('{n} ton', { n: num(kilos / 1000, 1) }), say('Bir yıllık düzenli ödemelerini {c} madeni parayla versen taşıyacağın yük. Yaklaşık {n} kedi.', { c: say(COIN[MAIN][2]), n: num(kilos / CAT) }), { art: { type: 'herd', count: Math.round(kilos / CAT) } });

  if (regular.length >= 4) {
    const letters = new Map();
    for (const s of regular) { const l = [...s.name.trim()][0].toLocaleUpperCase(LOCALE); if (/\p{L}/u.test(l)) letters.set(l, [...(letters.get(l) || []), s]); }
    const [letter, own] = [...letters].map(([l, list]) => [l, list, addUp(list.map(yearlyCost))]).sort((a, b) => b[2] - a[2])[0] || [];
    if (letter) add('harf', letter, say('Alfabede sana en pahalıya gelen harf. Bu harfle başlayanlar ayda {m}: {x}.', { m: near(addUp(own.map(yearlyCost)) / 12, MAIN), x: own.slice(0, 3).map(s => s.name).join(', ') }), { art: { type: 'logos', list: own.map(face), k: own.length } });
  }
  const until = budget && budgetCur === MAIN ? Math.ceil(perMonth / budget * 30) : 0;
  if (until >= 3 && until <= 29) add('butcegun', say('{n}. gün', { n: until }), say('Bütçeni 30 güne eşit bölsen, ayın bu gününe kadarı düzenli ödemelerine gidiyor. Sonrası senin.'), { art: { type: 'thirty', n: until } });

  const pays = regular.flatMap(s => paymentsWithin(s, now, 366).map(d => ({ s, d }))).sort((a, b) => a.d - b.d), friday = pays.find(x => x.d.getDate() === 13 && x.d.getDay() === 5);
  if (friday) add('uguruz', dayText(friday.d, { weekday: 'long', day: 'numeric', month: 'long' }), say("Ayın 13'ü ve cuma. Uğursuz derler, üstelik o gün {x} ödemen var.", { x: pays.filter(x => +x.d === +friday.d).slice(0, 2).map(x => x.s.name).join(', ') }), { art: { type: 'blackcat' } });
  if (now.getMonth() === 11) {
    const left = daysBetween(now, new Date(now.getFullYear() + 1, 0, 1)), due = pays.filter(x => daysBetween(now, x.d) < left);
    add('yeniyil', say('{n} gün', { n: left }), due.length ? say('Yeni yıla bu kadar kaldı. O güne kadar {n} ödemen var, toplam {m}.', { n: due.length, m: near(addUp(due.map(x => priceOf(x.s))), MAIN) }) : say('Yeni yıla bu kadar kaldı ve o güne kadar hiç ödemen yok.'), { art: { type: 'fireworks' } });
  }
  /* En yakında bitecek taksit ya da kredi. */
  const last = s => occurrence(s, s.count - 1), free = regular.filter(s => s.count && last(s) > now).sort((a, b) => last(a) - last(b))[0];
  if (free) {
    const done = free.count - partsLeft(free, now);
    add('ozgur', say('{n} gün', { n: daysBetween(now, last(free)) }), say('{x} bu kadar sonra bitiyor. Ondan sonra her ay {m} cebinde kalır.', { x: free.name, m: near(priceOf(free), MAIN) }), { art: free.count <= 24 ? { type: 'chain', count: free.count, done } : { type: 'hundred', share: done / free.count * 100 } });
  }
  const tricks = regular.filter(s => !s.varies && !s.people && s.price % 100 >= 90);
  if (tricks.length >= 2) add('doksan', near(addUp(tricks.map(s => (100 - s.price % 100) * CYCLES[s.cycle].perYear)), MAIN), say('{n} kaydının fiyatı ,90 ile ,99 arasında bitiyor, ucuz görünsün diye. Yukarı yuvarlansalar yılda yalnız bu kadar fark ederdi.', { n: tricks.length }), { art: { type: 'logos', list: tricks.map(face), k: tricks.length } });

  /* Önümüzdeki 30 günde iki ödeme arasındaki en uzun boşluk. */
  const busyDays = [...new Set(pays.map(x => daysBetween(now, x.d)).filter(n => n < 30))];
  if (busyDays.length >= 3) {
    const edges = [-1, ...busyDays, 30], rest = edges.slice(1).map((b, i) => ({ from: edges[i] + 1, len: b - edges[i] - 1 })).reduce((x, y) => y.len > x.len ? y : x);
    if (rest.len >= 5) add('tatil', say('{n} gün', { n: rest.len }), say('Önümüzdeki 30 günde ödemesiz geçen en uzun ara: {a} - {b}. Cüzdanın tatile çıkabilir.', { a: date(ago(-rest.from)), b: date(ago(-(rest.from + rest.len - 1))) }),
      { art: { type: 'days', days: Array.from({ length: 30 }, (_, i) => addUp(pays.filter(x => daysBetween(now, x.d) === i).map(x => priceOf(x.s)))), from: rest.from, len: rest.len } });
  }
  const whole = Math.floor(Math.round(perMonth) / 100);
  if (whole >= 100 && isPrime(whole)) add('asal', moneyIn(whole * 100, MAIN, 0), say('Aylık toplamın kuruşsuz hâliyle asal sayı: 1 ile kendisinden başka hiçbir sayıya bölünmüyor. Bu büyüklükte yaklaşık {k} sayıdan biri böyle.', { k: Math.round(Math.log(whole)) }), { art: { type: 'tries' } });
}
