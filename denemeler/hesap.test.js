/* Tarih, para, yedek ve hatırlatma hesaplarının denemeleri. Çalıştırmak için:  node --test denemeler/hesap.test.js */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');

const kok = path.join(__dirname, '..');
const kod = [path.join(kok, 'uygulama'), path.join(kok, 'docs', 'uygulama')].find(d => fs.existsSync(d));

/* Uygulamanın kodu sayfasız çalıştırılır; her deneme temiz bir kopyayla başlar. */
function uygulama(dil = 'tr') {
  const kutu = {};
  const ortam = vm.createContext({
    Intl, crypto: globalThis.crypto, navigator: { language: dil },
    localStorage: { getItem: k => kutu[k] ?? null, setItem: (k, v) => { kutu[k] = String(v); }, removeItem: k => { delete kutu[k]; } },
    render() {}, toast() {}
  });
  for (const ad of ['ceviri.js', 'hesap.js', 'istatistik.js', 'eglence.js', 'gelecek.js']) vm.runInContext(fs.readFileSync(path.join(kod, ad), 'utf8'), ortam, { filename: ad });
  const calistir = metin => vm.runInContext(metin, ortam);
  calistir('readLang()');
  /* Sonuç JSON'dan geçer ki iki ortamın nesneleri karşılaştırılabilsin. */
  return (metin, veri) => { ortam.veri = veri; const s = calistir(metin); return s === undefined ? undefined : JSON.parse(JSON.stringify(s)); };
}
const kayit = ek => ({ id: 'a', name: 'Netflix', price: 10000, cycle: 'month', date: '2026-01-15', ...ek });
const gunler = (al, s, gun, sure) => al(`paymentsWithin(veri, parseDate('${gun}'), ${sure}).map(iso)`, s);

test('tutar Türkçe yazımdan kuruşa çevrilir', () => {
  const al = uygulama();
  for (const [yazi, kurus] of [['99,90', 9990], ['1.299,90', 129990], ['1.250', 125000], ['99.90', 9990], ['₺ 45', 4500], ['0,1', 10]])
    assert.equal(al('parsePrice(veri)', yazi), kurus, yazi);
  for (const yazi of ['', '0', '-5', 'abc', '1,2,3', '12,345'])
    assert.equal(al('parsePrice(veri)', yazi), null, yazi);
});

test('İngilizcede binlik ayırıcı virgüldür', () => {
  const al = uygulama('en-US');
  assert.equal(al('parsePrice(veri)', '1,299.90'), 129990);
  assert.equal(al('parsePrice(veri)', '1,250'), 125000);
});

test('olmayan tarih kabul edilmez', () => {
  const al = uygulama();
  for (const t of ['2026-02-29', '2026-13-01', '2026-04-31', '26-01-01', '']) assert.equal(al('parseDate(veri)', t), null, t);
  assert.equal(al('iso(parseDate(veri))', '2028-02-29'), '2028-02-29');
});

test('ayın 31\'i kısa ayda son güne çekilir, sonra 31\'ine döner', () => {
  assert.deepEqual(gunler(uygulama(), kayit({ date: '2026-01-31' }), '2026-01-31', 120), ['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30']);
});

test('29 Şubat yalnız artık yılda 29\'unda kalır', () => {
  assert.deepEqual(gunler(uygulama(), kayit({ date: '2024-02-29', cycle: 'year' }), '2026-01-01', 800), ['2026-02-28', '2027-02-28', '2028-02-29']);
});

test('ödenmiş ödeme yeniden beklenmez', () => {
  const s = kayit({ varies: true, kind: 'bill', paid: [{ due: '2026-02-15', price: 9000 }] });
  assert.deepEqual(gunler(uygulama(), s, '2026-02-10', 40), ['2026-03-15']);
  assert.equal(uygulama()(`iso(nextPayment(veri, parseDate('2026-02-10')))`, s), '2026-03-15');
});

test('yıllık tutar her ödeme sıklığında doğru', () => {
  const al = uygulama();
  for (const [cycle, kez] of [['week', 52], ['month', 12], ['two', 6], ['quarter', 4], ['half', 2], ['year', 1]])
    assert.equal(al('yearlyCost(veri)', kayit({ cycle })), 10000 * kez, cycle);
});

test('ortak ödemede yalnız kendi payın sayılır', () => {
  assert.equal(uygulama()('priceOf(veri)', kayit({ people: 3 })), 3333);
});

test('değişen faturada son üç ödemenin ortalaması alınır', () => {
  const paid = [1000, 2000, 3000, 4000].map((price, i) => ({ due: `2026-0${i + 1}-15`, price }));
  assert.equal(uygulama()('priceOf(veri)', kayit({ varies: true, paid })), 3000);
});

test('para birimleri birbirine karışmaz', () => {
  const liste = [kayit(), kayit({ cur: 'USD', price: 500 }), kayit({ price: 200 })];
  assert.deepEqual(uygulama()('sums(veri, s => s.price)', liste), { TRY: 10200, USD: 500 });
});

test('bozuk kayıt yedekten alınmaz', () => {
  const al = uygulama();
  assert.ok(al('isValid(veri)', kayit()));
  for (const ek of [{ price: -5 }, { price: 1.5 }, { cycle: '__proto__' }, { date: '2026-02-31' }, { name: ' ' }, { logo: 'javascript:alert(1)' }, { cur: 'XYZ' }, { remind: 5 }])
    assert.ok(!al('isValid(veri)', kayit(ek)), JSON.stringify(ek));
});

test('tanınmayan alanlar kayda girmez', () => {
  assert.deepEqual(uygulama()('clean(veri)', kayit({ fazla: 1, remind: 1 })), kayit());
});

const hatirlat = (s, an) => uygulama()(`subs = [veri]; reminders(new Date(${an})).slice(0, 2).map(x => [x.title, iso(x.at), x.at.getHours()])`, s);

test('hatırlatma seçilen günde saat 10\'da gelir', () => {
  assert.deepEqual(hatirlat(kayit(), '2026, 0, 10, 12')[0], ['Netflix yarın ödenecek', '2026-01-14', 10]);
  assert.deepEqual(hatirlat(kayit({ remind: 0 }), '2026, 0, 10, 12')[0], ['Netflix bugün ödenecek', '2026-01-15', 10]);
  assert.deepEqual(hatirlat(kayit({ remind: 3 }), '2026, 0, 10, 12')[0], ['Netflix 3 gün sonra ödenecek', '2026-01-12', 10]);
  assert.deepEqual(hatirlat(kayit({ remind: -1 }), '2026, 0, 10, 12'), []);
  assert.deepEqual(hatirlat(kayit({ paused: true }), '2026, 0, 10, 12'), []);
});

test('vakti geçmiş hatırlatma kalan ilk sabaha kayar', () => {
  assert.deepEqual(hatirlat(kayit({ late: { due: '2026-01-15', lead: 0 } }), '2026, 0, 14, 21'),
    [['Netflix bugün ödenecek', '2026-01-15', 10], ['Netflix yarın ödenecek', '2026-02-14', 10]]);
});

test('ücretsiz deneme bitmeden iki gün önce uyarır', () => {
  assert.deepEqual(hatirlat(kayit({ trial: true }), '2026, 0, 10, 12')[0], ['Netflix denemesi bitiyor', '2026-01-13', 10]);
});

test('harcama kaydı denetlenir, bozuk olan alınmaz', () => {
  const al = uygulama(), x = ek => ({ id: 'h', price: 6450, cat: 'market', date: '2026-12-25', ...ek });
  assert.equal(al('isSpend(veri)', x()), true);
  assert.equal(al('isSpend(veri)', x({ cur: 'USD', note: 'Pazar' })), true);
  for (const ek of [{ price: 0 }, { price: 1.5 }, { date: '2026-02-30' }, { cat: '<b>' }, { cat: undefined }, { cur: 'GBP' }, { note: 'a'.repeat(61) }])
    assert.equal(al('isSpend(veri)', x(ek)), false, JSON.stringify(ek));
  assert.equal(al('isSpend(null)'), false);
});

test('harcamalar ayrı saklanır ve düzenli ödemelere karışmaz', () => {
  const al = uygulama();
  al('commit(cleanAll([veri]))', kayit());
  al('commitSpends(cleanAll(veri, cleanSpend))', [{ id: 'h', price: 5000, cat: 'market', date: '2026-12-25', fazla: 1 }, { id: 'h', price: 200, cat: 'kahve', date: '2026-12-25', cur: 'USD' }]);
  al('subs = []; spends = []; load()');
  assert.deepEqual(al('spends[0]'), { id: 'h', price: 5000, cat: 'market', date: '2026-12-25' });
  assert.notEqual(al('spends[1].id'), 'h');
  assert.deepEqual(al('sums(spends, x => x.price)'), { TRY: 5000, USD: 200 });
  assert.deepEqual(al('sums(active(), yearlyCost)'), { TRY: 120000 });
});

/* Şaşırtan sayılar: 25 Aralık 2026 cumadır. Türlerin adı sayfaya bağlı dosyada durduğu için burada kısaca verilir. */
function sayilar(harcamalar, kayitlar = [], gun = '2026-12-25') {
  const al = uygulama();
  al(`const CATS = { market: ['Market'], kahve: ['Kahve'], giyim: ['Giyim'], diger: ['Diğer'] }, catOf = x => x.cat, spendName = x => x.note || CATS[x.cat][0]`);
  al('spends = veri[0]; subs = veri[1]', [harcamalar.map(([date, price, cat = 'market', ek], i) => ({ id: 'h' + i, date, price, cat, ...ek })), kayitlar.map((k, i) => kayit({ id: 'k' + i, name: 'K' + i, ...k }))]);
  const liste = al(`facts(parseDate('${gun}'))`);
  return id => liste.find(f => f.id === id);
}
const gunluk = (sayi, tutar) => Array.from({ length: sayi }, (_, i) => { const d = new Date(Date.UTC(2026, 11, 25 - i)); return [d.toISOString().slice(0, 10), tutar(d.getUTCDay(), i)]; });

test('ortanca, birkaç büyük harcamadan etkilenmez', () => {
  const f = sayilar([...gunluk(10, () => 10000), ['2026-12-20', 1000000]])('ortanca');
  assert.equal(f.big, '₺100');
  assert.match(f.text, /₺1\.000/);
  assert.equal(sayilar(gunluk(12, () => 10000))('ortanca'), undefined);
});

test('en pahalı gün yalnız düzenli bir farksa söylenir', () => {
  const f = sayilar(gunluk(56, g => g === 5 ? 50000 : 10000))('gun');
  assert.equal(f.big, 'Cuma');
  assert.equal(f.art.best, 4);
  /* Tek bir büyük alışveriş o günü en pahalı yapmaz; dört haftadan az kayıt da yetmez. */
  assert.equal(sayilar(gunluk(56, (g, i) => i === 7 ? 900000 : 10000))('gun'), undefined);
  assert.equal(sayilar(gunluk(20, g => g === 5 ? 50000 : 10000))('gun'), undefined);
});

test('geçen ayla kıyas aynı gün sayısıyla yapılır', () => {
  const kasim = ['01', '05', '10', '20'].map(g => ['2026-11-' + g, 10000]), aralik = ['01', '05', '10', '20'].map(g => ['2026-12-' + g, 15000]);
  assert.equal(sayilar([...kasim, ['2026-11-29', 900000], ...aralik])('gecenay').big, '%50');
  /* Geçen ay ortasından başlanmışsa kıyas haksız olur. */
  assert.equal(sayilar([...['15', '16', '17', '18'].map(g => ['2026-11-' + g, 10000]), ...aralik])('gecenay'), undefined);
});

test('kıyas kullanıcının kendi aboneliğiyle ve aynı para birimiyle yapılır', () => {
  const kahve = ['20', '21', '22', '23'].map(g => ['2026-12-' + g, 20000, 'kahve']);
  assert.match(sayilar(kahve, [{ name: 'Netflix', price: 23000 }])('sik').text, /Netflix 3 ay/);
  assert.doesNotMatch(sayilar(kahve, [{ name: 'Netflix', price: 1000, cur: 'USD' }])('sik').text, /Netflix/);
  assert.equal(sayilar(kahve.slice(1))('sik'), undefined);
});

test('az sayıda kaydın payı ve on yıllık tutar doğru', () => {
  const al = sayilar([], [{ name: 'Kira', price: 900000, kind: 'bill' }, { price: 40000 }, { price: 30000 }, { price: 30000 }]);
  assert.equal(al('azinlik').big, '%90');
  assert.match(al('azinlik').text, /4 kaydının yalnız 1 tanesi .*Kira/);
  assert.equal(al('onyil').big, '₺1.200.000');
  assert.equal(al('uyku').big, '₺110');
  assert.equal(sayilar([])('onyil'), undefined);
});

test('küçük harcamalar büyüğü ancak gerçekten geçince söylenir', () => {
  const f = sayilar([...gunluk(12, () => 10000), ['2026-12-20', 50000]])('kucukler');
  assert.equal(f.big, '₺600');
  assert.equal(sayilar([...gunluk(12, () => 10000), ['2026-12-20', 90000]])('kucukler'), undefined);
});

test('soru ve kahve kıyası kendi kayıtlarından kurulur', () => {
  const al = sayilar([...gunluk(8, () => 10000), ...gunluk(4, () => 5000).map(([g, t]) => [g, t, 'kahve']), ['2026-12-20', 30000, 'giyim']], [{ price: 600000 }]);
  assert.deepEqual(al('tahmin').guess, { options: ['giyim', 'kahve', 'market'], right: 'market', big: '%62', sum: '₺800' });
  /* Günde ₺197, kahve ₺50. */
  assert.equal(al('kahve').big, '4 kahve');
});

test('oyunlu sayılar: madeni para kulesi, ağırlık ve asal toplam', () => {
  const al = sayilar([['2026-12-20', 1334900], ['2026-11-20', 900000]], [{ price: 10700 }]);
  /* 13.349 tane 1,9 mm; 107 lira × 12 tane 8,2 gram. */
  assert.equal(al('kule').big, '25 metre');
  assert.match(al('kule').text, /1 liralık .*5 zürafa/);
  assert.equal(al('agirlik').big, '11 kilo');
  assert.equal(al('asal').big, '₺107');
  assert.equal(sayilar([], [{ price: 10800 }])('asal'), undefined);
});

test('harcama havası en belirgin özelliği söyler', () => {
  const hava = (...a) => sayilar(...a)('hava').art.kind;
  assert.equal(hava(gunluk(56, g => g === 0 || g === 6 ? 50000 : 10000)), 'sel');
  assert.equal(hava(gunluk(56, () => 10000)), 'cise');
  assert.equal(hava([...gunluk(56, () => 10000).filter((x, i) => i % 2), ['2026-12-01', 900000]]), 'saganak');
  assert.equal(hava(gunluk(56, () => 10000).filter((x, i) => i % 3 === 0)), 'kurak');
  assert.equal(hava(gunluk(56, () => 10000).filter((x, i) => i % 2)), 'gol');
  assert.equal(sayilar(gunluk(20, () => 10000))('hava'), undefined);
});

test('en uzun harcamasız dönem ve favori tutar kayıtlardan çıkar', () => {
  const al = sayilar([['2026-12-01', 9500], ['2026-12-08', 9500], ['2026-12-10', 9500], ['2026-12-12', 9500], ['2026-12-24', 700]]);
  assert.equal(al('mola').big, '11 gün');
  assert.match(al('mola').text, /13 Aralık - 23 Aralık/);
  assert.equal(al('favori').big, '₺95,00');
  assert.match(al('favori').text, /tam 4 kez/);
});

test('13\'üncü cuma, yılbaşı, biten taksit ve ödemesiz ara doğru günü bulur', () => {
  const al = sayilar([], [{ name: 'Kira', price: 100000, kind: 'bill', date: '2027-01-13' }, { name: 'Telefon', price: 50000, kind: 'bill', auto: true, date: '2026-11-28', count: 4 }, { name: 'Su', price: 999, date: '2027-01-02' }, { name: 'Spor', price: 1990, date: '2027-01-05' }]);
  assert.equal(al('uguruz').big, '13 Ağustos Cuma');
  assert.match(al('uguruz').text, /Kira/);
  assert.equal(al('yeniyil').big, '7 gün');
  assert.match(al('yeniyil').text, /1 ödemen var, toplam ₺500/);
  assert.equal(al('ozgur').big, '65 gün');
  assert.deepEqual([al('ozgur').art.count, al('ozgur').art.done], [4, 1]);
  assert.equal(al('tatil').big, '10 gün');
  assert.match(al('tatil').text, /14 Ocak - 23 Ocak/);
  /* ,99 ve ,90: yılda (1 + 10) × 12 kuruş. */
  assert.equal(al('doksan').big, '₺1,32');
  assert.equal(al('harf').big, 'K');
});

test('Benford kıyası ilk rakamı sayar, bilmece en yakın kaydı sorar', () => {
  const f = sayilar(gunluk(50, (g, i) => i % 5 === 0 ? 19000 : 2500))('benford');
  assert.equal(f.big, '%20');
  assert.match(f.text, /kendi yasasını/);
  const k = sayilar(gunluk(40, () => 1000), [{ name: 'Uzak', price: 900000 }, { name: 'Yakın', price: 40000 }])('kapisma');
  assert.deepEqual([k.guess.options.map(o => o.name || o), k.guess.right, k.guess.sum], [['market', 'Yakın'], 'Yakın', '₺400']);
});

test('"Ödedim" denen ödeme sıradan çıkar, hatırlatması da susar', () => {
  const al = uygulama(), simdi = "new Date(2026, 11, 25, 9)";
  al('commit([veri])', kayit({ date: '2026-12-28' }));
  assert.match(al(`reminders(${simdi})[0].key`), /2026-12-28/);
  al("commit([markPaid(subs[0], parseDate('2026-12-28'), subs[0].price, parseDate('2026-12-25'))])");
  assert.equal(al("iso(nextPayment(subs[0], parseDate('2026-12-25')))"), '2027-01-28');
  assert.match(al(`reminders(${simdi})[0].key`), /2027-01-28/);
  al('load()');
  assert.deepEqual(al('subs[0].paid'), [{ due: '2026-12-28', price: 10000, on: '2026-12-25' }]);
});

test('günü geçen fatura bekler; abonelik ve otomatik ödenen fatura beklemez', () => {
  const al = uygulama(), gecen = s => al("overdue(veri, parseDate('2026-12-25')).map(iso)", kayit({ date: '2026-12-22', ...s }));
  assert.deepEqual(gecen({ kind: 'bill' }), ['2026-12-22']);
  assert.deepEqual(gecen({}), []);
  assert.deepEqual(gecen({ kind: 'bill', auto: true }), []);
  assert.deepEqual(gecen({ kind: 'bill', paused: true }), []);
  assert.deepEqual(gecen({ kind: 'bill', paid: [{ due: '2026-12-22', price: 1 }] }), []);
  assert.deepEqual(gecen({ kind: 'bill', date: '2026-10-01', cycle: 'year' }), []);
});

test('ayın ilerlemesi yalnız o ayın ödemelerini sayar', () => {
  const al = uygulama();
  al('subs = veri', [kayit({ id: '1', date: '2026-12-10' }), kayit({ id: '2', date: '2026-12-10', kind: 'bill' }), kayit({ id: '3', date: '2026-12-28', kind: 'bill', paid: [{ due: '2026-12-28', price: 1 }] }), kayit({ id: '4', date: '2027-01-02' }), kayit({ id: '5', date: '2026-12-25' })]);
  assert.deepEqual(al("monthPayments(parseDate('2026-12-25')).map(x => [x.s.id, x.done])"), [['1', true], ['2', false], ['5', false], ['3', true]]);
});

/* Gelecek sayfası; bugün 25 Aralık 2026. */
function gorunum(harcamalar, kayitlar) {
  const al = uygulama();
  al('spends = veri[0]; subs = veri[1]', [harcamalar.map(([date, price], i) => ({ id: 'h' + i, date, price, cat: 'market' })), kayitlar.map((k, i) => kayit({ id: 'k' + i, ...k }))]);
  return al("(o => ({ ...o, months: o.months.map(m => ({ ...m, ay: iso(m.from).slice(0, 7) })) }))(outlook(parseDate('2026-12-25'), 'TRY'))");
}

test('yeni başlayanda geçmiş ay çizilmez, önündeki aylar bellidir', () => {
  const o = gorunum([], [{ date: '2027-01-05' }]);
  assert.deepEqual(o.months.map(m => m.ay), ['2026-12', '2027-01', '2027-02', '2027-03', '2027-04', '2027-05', '2027-06']);
  assert.deepEqual(o.months.map(m => m.fixedPlan), [0, 10000, 10000, 10000, 10000, 10000, 10000]);
  assert.equal(o.guess, 0);
  assert.equal(o.year, 2027);
  assert.equal(o.fixedLeft, 120000);
});

test('harcama tahmini yalnız tam yazılmış ayların ortancasıdır', () => {
  /* Temmuz ortasında başlamış: temmuz eksik sayılır. */
  const o = gorunum([['2026-07-15', 1000], ['2026-08-10', 30000], ['2026-09-10', 20000], ['2026-10-10', 90000], ['2026-11-10', 40000], ['2026-12-10', 5000]], []);
  assert.equal(o.guess, 35000);
  assert.deepEqual(o.range, [20000, 90000]);
  assert.equal(o.months.at(-1).spentPlan, 35000);
  const aralik = o.months.find(m => m.when === 0);
  assert.equal(aralik.spent, 5000);
  assert.equal(aralik.spentPlan, Math.round(35000 * 6 / 31));
});

test('iki haftadan az harcama kaydıyla tahmin yapılmaz', () => {
  assert.equal(gorunum([['2026-12-20', 50000]], []).guess, 0);
  assert.equal(gorunum([['2026-12-12', 14000]], []).guess, Math.round(14000 / 14 * 30.4));
});

test('geçmiş aylar o günkü fiyatla ve gerçek ödemeyle hesaplanır', () => {
  const ay = (o, x) => o.months.find(m => m.ay === x).fixed;
  const zamli = gorunum([], [{ date: '2026-09-15', price: 20000, prices: [{ until: '2026-11-01', price: 10000 }] }]);
  assert.deepEqual(['2026-09', '2026-10', '2026-11', '2026-12'].map(x => ay(zamli, x)), [10000, 10000, 20000, 20000]);
  const fatura = gorunum([], [{ date: '2026-11-15', kind: 'bill', varies: true, people: 2, paid: [{ due: '2026-11-15', price: 50000 }] }]);
  assert.equal(ay(fatura, '2026-11'), 25000);
});

test('durdurulan kayıt durdurulduğu güne kadar sayılır', () => {
  const o = gorunum([], [{ date: '2026-09-15', paused: true, off: '2026-11-01' }]);
  assert.deepEqual(o.months.map(m => m.total), [10000, 10000, 0, 0, 0, 0, 0, 0, 0, 0]);
});

/* Taksit ve kredi: sayısı belli, her ay ödenen fatura. gelecekAy(n) n ay sonrasının 5'i; ekstre günü gibi. */
const gelecekAy = n => { const b = new Date(); return new Date(b.getFullYear(), b.getMonth() + n, 5); };
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const taksit = ek => kayit({ id: 't', name: 'Telefon', kind: 'bill', auto: true, price: 150000, date: iso(gelecekAy(1)), count: 3, ...ek });

test('taksit sayısı kadar ödenir, sonra kendiliğinden biter', () => {
  const al = uygulama(), s = taksit({ date: '2026-01-31' });
  assert.equal(al('isValid(veri)', s), true);
  assert.deepEqual(gunler(al, s, '2026-01-01', 9999), ['2026-01-31', '2026-02-28', '2026-03-31']);
  assert.deepEqual(['2026-01-31', '2026-02-01', '2026-03-31', '2026-04-01'].map(g => al(`[partsLeft(veri, parseDate('${g}')), ended(veri, parseDate('${g}'))]`, s)), [[3, false], [2, false], [1, false], [0, true]]);
});

test('elle ödenen taksit "Ödedim" denince ya da 30 gün geçince biter', () => {
  const al = uygulama(), s = taksit({ date: '2026-01-05', count: 2, auto: undefined });
  const bak = (g, k) => al(`[partsLeft(veri, parseDate('${g}')), ended(veri, parseDate('${g}')), iso(dueNow(veri, parseDate('${g}')))]`, k);
  assert.deepEqual(bak('2026-02-10', s), [1, false, '2026-02-05']);
  assert.deepEqual(bak('2026-02-10', { ...s, paid: [{ due: '2026-02-05', price: 150000 }] }), [0, true, '2026-02-05']);
  assert.deepEqual(bak('2026-03-08', s), [0, true, '2026-02-05']);
  /* Erken ödenen taksit kalan sayıdan düşer. */
  assert.deepEqual(bak('2026-01-02', { ...s, paid: [{ due: '2026-01-05', price: 150000 }] }), [1, false, '2026-02-05']);
});

test('taksit aylık toplama tam, yıllık tutara kalanı kadar girer', () => {
  const al = uygulama();
  assert.deepEqual(al('[yearlyCost(veri) / 12, yearAhead(veri)]', taksit()), [150000, 450000]);
  assert.equal(al('yearAhead(veri)', taksit({ count: 36 })), 150000 * 12);
  assert.equal(al('yearAhead(veri)', taksit({ people: 2 })), 225000);
  al('subs = veri', [taksit(), taksit({ id: 'b', date: iso(gelecekAy(-3)), count: 2 })]);
  assert.deepEqual(al('active().map(s => s.id)'), ['t']);
});

test('gelecekte taksit biten aydan sonra görünmez, son taksiti bildirilir', () => {
  const al = uygulama();
  al('subs = [veri]', taksit());
  assert.deepEqual(al("outlook(today(), 'TRY').months.filter(m => m.when > 0).map(m => m.fixedPlan)"), [150000, 150000, 150000, 0, 0, 0]);
  assert.deepEqual(al('rareAhead(today()).map(x => [x.last, iso(x.d)])'), [[true, iso(gelecekAy(3))]]);
  assert.equal(al('reminders(new Date()).length'), 3);
});

test('biten taksit geçmiş aylarda kalır', () => {
  const al = uygulama();
  al('subs = [veri]', taksit({ date: iso(gelecekAy(-4)), count: 2 }));
  assert.deepEqual(al("outlook(today(), 'TRY').months.filter(m => m.when < 0).map(m => m.fixed)"), [150000, 150000, 0, 0]);
});

test('taksit yedekten aynen döner, bozuğu kabul edilmez', () => {
  const al = uygulama();
  assert.deepEqual(al('clean(veri)', taksit()), al('veri', taksit()));
  for (const ek of [{ count: 0 }, { count: 2.5 }, { count: '3' }, { count: 1001 }, { cycle: 'year' }, { varies: true }, { kind: undefined }]) assert.equal(al('isValid(veri)', taksit(ek)), false, JSON.stringify(ek));
});

test('eski kredi kartı kaydı taksitlerine ayrılır, para iki kez sayılmaz', () => {
  const al = uygulama(), kart = ek => kayit({ id: 'k', name: 'Kart', kind: 'bill', varies: true, card: true, price: 800000, loose: 650000, date: '2026-01-05', parts: [{ name: 'Telefon', price: 150000, first: '2026-02-05', count: 3 }], ...ek });
  const ayir = k => al('cleanAll([veri].flatMap(splitCard).filter(isValid))', k);
  assert.deepEqual(ayir(kart({ paid: [{ due: '2026-02-05', price: 900000 }] })), [
    { id: 'k', name: 'Kart', price: 650000, cycle: 'month', date: '2026-01-05', kind: 'bill', varies: true, paid: [{ due: '2026-02-05', price: 750000 }] },
    { id: 'k-0', name: 'Telefon', price: 150000, cycle: 'month', date: '2026-02-05', kind: 'bill', auto: true, count: 3 }]);
  assert.deepEqual(ayir(kart({ apart: true, cur: 'USD' })).map(s => [s.name, !!s.paused, s.cur]), [['Kart', true, 'USD'], ['Telefon', false, 'USD']]);
  assert.deepEqual(ayir(kart({ loose: 0, parts: undefined })), []);
  assert.deepEqual(ayir(kayit()), [al('clean(veri)', kayit())]);
});

test('takvimde sonraki ayın ödemeleri doğru güne düşer', () => {
  const al = uygulama();
  al('subs = veri', [kayit({ id: '1', date: '2026-12-31' }), kayit({ id: '2', date: '2026-12-10', kind: 'bill', people: 2, paid: [{ due: '2026-12-10', price: 5000 }] }), kayit({ id: '3', date: '2027-02-05', cycle: 'year' })]);
  const ay = m => al(`monthPayments(parseDate('2026-12-25'), parseDate('${m}-01')).map(x => [x.s.id, iso(x.d), x.done, dayPrice(x.s, x.d)])`);
  assert.deepEqual(ay('2026-12'), [['2', '2026-12-10', true, 2500], ['1', '2026-12-31', false, 10000]]);
  /* 31'indeki ödeme şubatta son güne çekilir. */
  assert.deepEqual(ay('2027-02'), [['3', '2027-02-05', false, 10000], ['2', '2027-02-10', false, 5000], ['1', '2027-02-28', false, 10000]]);
  assert.deepEqual(ay('2027-03').map(x => x[1]), ['2027-03-10', '2027-03-31']);
});

test('günlük pay, kalan bütçeyi bugün dahil ay sonuna böler', () => {
  const al = uygulama(), pay = (g, butce, harcama = 1193900) => al('(subs = veri.s, spends = veri.h, budget = veri.b, dayShare(parseDate(veri.g)))',
    { s: [kayit({ price: 2309888 })], h: [{ id: 'h', price: harcama, cat: 'market', date: g.slice(0, 8) + '01' }], b: butce, g });
  /* 40.000 - 23.098,88 - 11.939 = 4.962,12; yedi güne 708,87. */
  assert.deepEqual(pay('2026-12-25', 4000000), { days: 7, left: 496212, each: 70800 });
  assert.deepEqual(pay('2026-12-31', 4000000), { days: 1, left: 496212, each: 496200 });
  assert.equal(pay('2027-02-01', 4000000).days, 28);
  /* Bütçe yoksa, aşıldıysa ya da güne bir lira bile düşmüyorsa söylenmez. */
  for (const b of [null, 3000000, 2309888 + 1193900 + 600]) assert.equal(pay('2026-12-25', b), null);
});

test('durdurulup açılan kaydın ara ayları ödenmiş ya da gecikmiş sayılmaz', () => {
  const al = uygulama(), ara = [{ from: '2026-01-20', to: '2026-06-10' }];
  const odenen = s => al("paymentsIn(veri, parseDate('2026-01-01'), parseDate('2026-07-31')).map(x => iso(x.d))", s);
  assert.deepEqual(odenen(kayit({ gaps: ara })), ['2026-01-15', '2026-06-15', '2026-07-15']);
  assert.equal(odenen(kayit()).length, 7);
  const fatura = kayit({ kind: 'bill', gaps: ara });
  assert.deepEqual(al("overdue(veri, parseDate('2026-06-12')).map(iso)", fatura), []);
  assert.deepEqual(al("overdue(veri, parseDate('2026-06-20')).map(iso)", fatura), ['2026-06-15']);
  assert.deepEqual(al("(subs = [veri], monthPayments(parseDate('2026-06-12'), parseDate('2026-05-01')))", fatura), []);
  assert.deepEqual(al('clean(veri).gaps', fatura), ara);
  for (const gaps of [1, [null], [{ from: '2026-06-10', to: '2026-01-20' }], [{ from: 'x', to: '2026-01-20' }]]) assert.ok(!al('isValid(veri)', kayit({ gaps })));
});

test('taksitin günü ay içinde değişince geçmişi korunur', () => {
  const al = uygulama(), tasi = (s, gun, bugun) => al(`movePart(veri, '${gun}', parseDate('${bugun}'))`, s);
  const taksit = kayit({ kind: 'bill', auto: true, count: 12, date: '2026-07-15' });
  assert.deepEqual(tasi(taksit, '2026-12-17', '2026-12-10'), { date: '2026-07-17' });
  assert.equal(al("partsLeft(veri, parseDate('2026-12-10'))", { ...taksit, date: '2026-07-17' }), 7);
  /* Elle ödenende işaretler de taşınır, eski ödemeler gecikmiş görünmez. */
  const elle = { ...taksit, auto: undefined, paid: ['2026-10-15', '2026-11-15'].map(due => ({ due, price: 10000 })) };
  assert.deepEqual(tasi(elle, '2026-12-17', '2026-12-10').paid.map(p => p.due), ['2026-10-17', '2026-11-17']);
  /* Başka aya alınırsa ya da ilk ay o günü taşımıyorsa kayıt yeni günden başlar. */
  assert.equal(tasi(taksit, '2027-01-02', '2026-12-10'), null);
  assert.equal(tasi(kayit({ ...taksit, date: '2026-02-10' }), '2026-12-31', '2026-12-05'), null);
});

test('geçen ayla kıyas, istenen para biriminde yapılır', () => {
  const al = uygulama(), h = [];
  for (let i = 1; i <= 5; i++) for (const [ay, tl, dolar] of [['11', 100000, 10000], ['12', 200000, 1000]])
    h.push({ price: tl, cat: 'market', date: `2026-${ay}-0${i}` }, { price: dolar, cat: 'market', cur: 'USD', date: `2026-${ay}-0${i}` });
  const fark = c => al(`(spends = veri, Math.round(spendTrend(parseDate('2026-12-25'), ${c}).change))`, h);
  assert.equal(fark("'TRY'"), 100);
  assert.equal(fark("'USD'"), -90);
});

test('bozuk bir eski kart kaydı öteki kayıtları götürmez', () => {
  const al = uygulama(), kart = { ...kayit({ id: 'k', kind: 'bill' }), card: true, loose: 100, paid: 1 };
  assert.equal(al("(localStorage.setItem(KEY, JSON.stringify(veri)), load(), subs.some(s => s.id === 'a'))", [kayit(), kart, { ...kart, paid: [null, 3] }]), true);
});
