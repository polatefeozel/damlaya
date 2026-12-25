/* Kayıtlar, tarih ve para hesapları, hatırlatma listesi. Sayfaya dokunmaz; denemeleri denemeler/hesap.test.js içinde. */
'use strict';
const CYCLES = {
  week:    { days: 7,    perYear: 52, text: 'haftada bir' },
  month:   { months: 1,  perYear: 12, text: 'ayda bir' },
  two:     { months: 2,  perYear: 6,  text: '2 ayda bir' },
  quarter: { months: 3,  perYear: 4,  text: '3 ayda bir' },
  half:    { months: 6,  perYear: 2,  text: '6 ayda bir' },
  year:    { months: 12, perYear: 1,  text: 'yılda bir' }
};
const $ = id => document.getElementById(id);
/* Biçimleyici kurmak yavaştır; aynısı bir kez kurulup saklanır. */
const memo = make => { const kept = new Map(); return key => { if (!kept.has(key)) kept.set(key, make(key)); return kept.get(key); }; };
const moneyFormat = memo(key => { const [locale, cur, digits] = key.split('|'); return new Intl.NumberFormat(locale, { style: 'currency', currency: cur, currencyDisplay: 'narrowSymbol', minimumFractionDigits: +digits, maximumFractionDigits: +digits }); });
const moneyIn = (kurus, cur, digits = 2) => moneyFormat(LOCALE + '|' + cur + '|' + digits).format(kurus / 100);
const dayFormat = memo(key => { const [locale, opts] = JSON.parse(key); return new Intl.DateTimeFormat(locale, opts); });
const dayText = (d, opts) => dayFormat(JSON.stringify([LOCALE, opts])).format(d);
const money = kurus => moneyIn(kurus, MAIN);

/* Para birimi: kayıtta cur yoksa lira sayılır. Tutarlar birbirine çevrilmez, her para biriminin toplamı ayrıdır.
   BASE kullanıcının seçtiği para birimi, MAIN toplamda büyük yazılandır (BASE ile kayıt yoksa eldeki ilki). */
const CURS = ['TRY', 'USD', 'EUR'], SIGN = { TRY: '₺', USD: '$', EUR: '€' };
const PARA = KEY + '-para';
let BASE = 'TRY', MAIN = 'TRY', budgetCur = 'TRY', moneySaved = false;
const curOf = s => s.cur || 'TRY';
const cleanMoney = v => v && CURS.includes(v.base) ? { base: v.base, budget: CURS.includes(v.budget) ? v.budget : v.base } : null;
function setMoney(v) { BASE = v.base; budgetCur = v.budget; }
const moneyNow = () => ({ base: BASE, budget: budgetCur });
/* Seçilmemişse: eski kayıt varsa lira, yoksa cihazın bölgesine göre. */
const EURO = ['AT', 'BE', 'BG', 'CY', 'DE', 'EE', 'ES', 'FI', 'FR', 'GR', 'HR', 'IE', 'IT', 'LT', 'LU', 'LV', 'MT', 'NL', 'PT', 'SI', 'SK'];
function guessCur() {
  if (subs.length) return 'TRY';
  let region = ''; try { region = new Intl.Locale(navigator.language).maximize().region; } catch {}
  return region === 'TR' ? 'TRY' : EURO.includes(region) ? 'EUR' : 'USD';
}
function loadMoney() {
  let v = null; try { v = cleanMoney(JSON.parse(localStorage.getItem(PARA))); } catch {}
  moneySaved = !!v;
  setMoney(v || cleanMoney({ base: guessCur() }));
}
function saveMoney(v) {
  try { localStorage.setItem(PARA, JSON.stringify(v)); } catch { return false; }
  moneySaved = true; setMoney(v); return true;
}
/* Kayıtları (ya da {s, d} taşıyanları) para birimine göre toplar: { TRY: 1000, USD: 20 }. */
function sums(list, value) {
  const t = {};
  for (const x of list) { const c = curOf(x.s || x); t[c] = (t[c] || 0) + value(x.s || x, x.d); }
  return t;
}
const order = t => [BASE, ...CURS.filter(c => c !== BASE)].filter(c => t[c]);
const multi = (t, by = 1) => order(t).map(c => moneyIn(t[c] / by, c)).join(' + ') || money(0);
const byCost = (a, b) => (curOf(b) === MAIN) - (curOf(a) === MAIN) || CURS.indexOf(curOf(a)) - CURS.indexOf(curOf(b)) || yearlyCost(b) - yearlyCost(a);
const longDay = day => parseDate(day).toLocaleDateString(LOCALE, { day: 'numeric', month: 'long', year: 'numeric' });

const typed = kurus => { const x = (kurus / 100).toFixed(2); return LANG === 'en' ? x : x.replace('.', ','); };

/* Tutarlar kuruş olarak tam sayı tutulur. */
function parsePrice(text) {
  let t = text.replace(/[\s₺$€]|TL|TRY|USD|EUR/gi, '');
  /* Binlik ayırıcı dile göre değişir: 1.250,50 ya da 1,250.50. */
  if (LANG === 'en') { if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(t)) t = t.replace(/,/g, ''); }
  else if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(t)) t = t.replace(/\./g, '');
  t = t.replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  const kurus = Math.round(Number(t) * 100);
  return kurus > 0 && kurus <= 1e10 ? kurus : null;
}
function parseDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m || +m[1] < 2000 || +m[1] > 2100) return null;
  const d = new Date(+m[1], m[2] - 1, +m[3]);
  return d.getMonth() === m[2] - 1 && d.getDate() === +m[3] ? d : null;
}
const today = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
const daysBetween = (a, b) => Math.round((b - a) / 864e5);
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const isBill = s => s.kind === 'bill';
const isPaid = (s, d) => !!s.paid && s.paid.some(p => p.due === iso(d));
/* Durdurulup yeniden açılan kaydın ödenmeyen araları: from dahil, to hariç. */
const away = (s, d) => !!s.gaps && s.gaps.some(g => iso(d) >= g.from && iso(d) < g.to);
/* Tutarı değişen faturada tahmin, gerçek ödeme girildikçe son 3 ödemenin ortalamasına döner. */
const recent = s => s.varies && s.paid ? s.paid.slice(-3) : [];
const fullPrice = s => { const r = recent(s); return r.length ? Math.round(r.reduce((t, p) => t + p.price, 0) / r.length) : s.price; };
/* Ortak ödenenlerde yalnızca kullanıcının payı hesaba girer. */
const priceOf = s => Math.round(fullPrice(s) / (s.people || 1));
const own = s => moneyIn(priceOf(s), curOf(s));
/* O günün tutarı: girilmişse gerçekten ödenen, yoksa ödenecek olan. */
function dayPrice(s, d) {
  const p = s.paid && s.paid.find(p => p.due === iso(d));
  return p ? Math.round(p.price / (s.people || 1)) : priceOf(s);
}
/* Aylık payı bir yıla yayılmış hâli; sıralama, paylar ve aylık toplam bundan çıkar. */
const yearlyCost = s => priceOf(s) * CYCLES[s.cycle].perYear;

/* Taksit ve kredi: her ay ödenen, sayısı belli fatura. date ilk ödemenin günü, count toplam ödeme sayısı.
   Sonuncusu da ödenince kayıt biter: toplamdan, takvimden ve hatırlatmalardan kendiliğinden çıkar. */
const times = s => s.count || Infinity;
const partsLeft = (s, now) => overdue(s, now).length + paymentsWithin(s, now, Infinity).length;
function ended(s, now = today()) {
  for (let k = (s.count || 0) - 1; k >= 0; k--) {
    const d = occurrence(s, k);
    if (daysBetween(now, d) < (settles(s) ? 0 : -30)) return true;
    if (!isPaid(s, d) && !away(s, d)) return false;
  }
  return !!s.count;
}
/* Önündeki 12 ayda gerçekten ödenecek olan; taksit daha önce biterse kalanı kadar. */
const yearAhead = s => s.count ? priceOf(s) * Math.min(12, partsLeft(s, today())) : yearlyCost(s);

/* Ayın 31'i gibi günler, kısa aylarda ayın son gününe çekilir. */
function occurrence(s, k) {
  const a = parseDate(s.date), c = CYCLES[s.cycle];
  if (c.days) return new Date(a.getFullYear(), a.getMonth(), a.getDate() + c.days * k);
  const month = a.getMonth() + c.months * k;
  const last = new Date(a.getFullYear(), month + 1, 0).getDate();
  return new Date(a.getFullYear(), month, Math.min(a.getDate(), last));
}
function paymentsWithin(s, from, days) {
  const found = [];
  for (let k = 0; k < times(s); k++) {
    const d = occurrence(s, k), left = daysBetween(from, d);
    if (left >= days) break;
    if (left >= 0 && !isPaid(s, d)) found.push(d);
  }
  return found;
}
function nextPayment(s, from) {
  let k = 0;
  while (k < times(s) - 1 && (occurrence(s, k) < from || isPaid(s, occurrence(s, k)))) k++; /* hepsi geçtiyse sonuncusunda kalır */
  return occurrence(s, k);
}
/* Abonelikler karttan kendiliğinden çekilir, günü geçince ödenmiş sayılır. Faturalar "Ödedim" denene kadar bekler,
   otomatik ödeme talimatı olanlar (auto) dışında. */
const settles = s => !isBill(s) || !!s.auto;
/* Son 30 günde günü geçmiş, işaretlenmemiş fatura ödemeleri; eskiden yeniye. */
function overdue(s, now) {
  const found = [];
  if (s.paused || settles(s)) return found;
  for (let k = 0; k < times(s); k++) {
    const d = occurrence(s, k), left = daysBetween(now, d);
    if (left >= 0) break;
    if (left >= -30 && !isPaid(s, d) && !away(s, d)) found.push(d);
  }
  return found;
}
/* "Ödedim" denince işaretlenecek ödeme: önce geciken, yoksa sıradaki. */
const dueNow = (s, now) => overdue(s, now)[0] || nextPayment(s, now);
/* Taksitin sıradaki günü aynı ay içinde değişirse ilk ödeme ve işaretli olanlar da o güne kayar; geçmiş aylar ve ödenen sayısı korunur.
   Ay değişirse ya da kısa ay yüzünden gün tutmazsa null döner, kayıt yeni günden başlar. */
function movePart(s, to, now) {
  const due = dueNow(s, now), day = parseDate(to);
  if (!day || to.slice(0, 7) !== iso(due).slice(0, 7)) return null;
  let k = 0; while (k < times(s) - 1 && +occurrence(s, k) !== +due) k++;
  const first = new Date(day.getFullYear(), day.getMonth() - k, 1), last = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const moved = { ...s, date: iso(new Date(first.getFullYear(), first.getMonth(), Math.min(day.getDate(), last))) };
  if (iso(occurrence(moved, k)) !== to) return null;
  const shift = new Map(); for (let i = 0; i < s.count; i++) shift.set(iso(occurrence(s, i)), iso(occurrence(moved, i)));
  return { date: moved.date, ...(s.paid && { paid: s.paid.map(p => ({ ...p, due: shift.get(p.due) || p.due })) }) };
}
const markPaid = (s, d, price, now) => ({ ...s, paid: [...(s.paid || []), { due: iso(d), price, on: iso(now) }].sort((a, b) => a.due < b.due ? -1 : 1) });
/* Bir ayın bilinen ödemeleri ve hangilerinin tamam olduğu; ay verilmezse içinde bulunulan ay. */
function monthPayments(now, month = now) {
  const from = new Date(month.getFullYear(), month.getMonth(), 1), to = new Date(month.getFullYear(), month.getMonth() + 1, 0), found = [];
  for (const s of subs.filter(s => !s.paused)) for (let k = 0; k < times(s); k++) {
    const d = occurrence(s, k); if (d > to) break;
    if (d >= from && (isPaid(s, d) || !away(s, d))) found.push({ s, d, done: isPaid(s, d) || settles(s) && d < now });
  }
  return found.sort((a, b) => a.d - b.d);
}

/* Sözleşme her yıl aynı gün yenilenir sayılır. */
const RENEW_DAYS = 60;
const TRIAL_DAYS = 7;
const inTrial = (s, now) => !!s.trial && parseDate(s.date) >= now && !isPaid(s, parseDate(s.date));
const renewal = (s, now) => nextPayment({ date: s.renew, cycle: 'year' }, now);

/* Kaç gün önce haber verilsin: -1 kapalı. Yazılmamışsa 1 gün öncedir. */
const LEADS = [-1, 0, 1, 3, 7], leadOf = s => s.remind ?? 1;
/* Saat kaçta haber verilir. Kayıt, seçilen vakit geçtikten sonra eklendiyse o ödeme için kalan ilk uygun vakit "late" alanında durur. */
const leadAt = (d, lead) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - lead, 10);
const firstLead = s => s.trial ? Math.max(2, leadOf(s)) : leadOf(s);
function lateFor(s, now) {
  const d = nextPayment(s, today()), lead = firstLead(s);
  if (leadOf(s) < 0 || leadAt(d, lead) > now) return undefined;
  const left = [3, 2, 1, 0].find(n => n < lead && leadAt(d, n) > now);
  return left === undefined ? undefined : { due: iso(d), lead: left };
}
function isValid(s) {
  return s && typeof s.name === 'string' && s.name.trim() && s.name.length <= 60 &&
    Number.isInteger(s.price) && s.price > 0 && s.price <= 1e10 &&
    Object.hasOwn(CYCLES, s.cycle) && typeof s.date === 'string' && parseDate(s.date) &&
    (s.logo === undefined || (typeof s.logo === 'string' && s.logo.length < 80000 && /^data:image\/(png|webp);base64,[A-Za-z0-9+/=]+$/.test(s.logo))) &&
    (s.renew === undefined || (typeof s.renew === 'string' && !!parseDate(s.renew))) &&
    (s.kind === undefined || s.kind === 'bill') && (s.varies === undefined || s.varies === true) &&
    (s.paid === undefined || (Array.isArray(s.paid) && s.paid.length <= 2000 && s.paid.every(p => p && typeof p.due === 'string' && parseDate(p.due) && Number.isInteger(p.price) && p.price > 0 && p.price <= 1e10 && (p.on === undefined || (typeof p.on === 'string' && !!parseDate(p.on)))))) &&
    (s.auto === undefined || s.auto === true) &&
    (s.count === undefined || (Number.isInteger(s.count) && s.count >= 1 && s.count <= 1000 && s.kind === 'bill' && s.cycle === 'month' && !s.varies)) &&
    (s.trial === undefined || s.trial === true) && (s.paused === undefined || s.paused === true) && (s.off === undefined || (typeof s.off === 'string' && !!parseDate(s.off))) &&
    (s.gaps === undefined || (Array.isArray(s.gaps) && s.gaps.length <= 500 && s.gaps.every(g => g && typeof g.from === 'string' && parseDate(g.from) && typeof g.to === 'string' && parseDate(g.to) && g.from < g.to))) &&
    (s.people === undefined || (Number.isInteger(s.people) && s.people >= 2 && s.people <= 20)) &&
    (s.uses === undefined || (Number.isInteger(s.uses) && s.uses >= 0 && s.uses <= 999)) &&
    (s.prices === undefined || (Array.isArray(s.prices) && s.prices.length <= 500 && s.prices.every(p => p && typeof p.until === 'string' && parseDate(p.until) && Number.isInteger(p.price) && p.price > 0 && p.price <= 1e10))) &&
    (s.cur === undefined || CURS.includes(s.cur)) &&
    (s.remind === undefined || LEADS.includes(s.remind)) &&
    (s.late === undefined || (s.late && typeof s.late.due === 'string' && !!parseDate(s.late.due) && [0, 1, 2, 3].includes(s.late.lead))) &&
    (s.color === undefined || /^#[0-9a-f]{6}$/.test(s.color));
}
const newId = () => crypto.randomUUID ? crypto.randomUUID() : String(Math.random());
const clean = s => ({ id: typeof s.id === 'string' && s.id && s.id.length <= 64 ? s.id : newId(), name: s.name.trim(), price: s.price, cycle: s.cycle, date: s.date, ...(s.logo && { logo: s.logo, color: s.color }),
  ...(s.cur && s.cur !== 'TRY' && { cur: s.cur }), ...(s.kind && { kind: s.kind }), ...(s.renew && { renew: s.renew }), ...(s.varies && { varies: true }), ...(s.auto && { auto: true }), ...(s.count && { count: s.count }), ...(s.paid && { paid: s.paid.map(p => ({ due: p.due, price: p.price, ...(p.on && { on: p.on }) })).sort((a, b) => a.due < b.due ? -1 : 1) }),
  ...(s.trial && { trial: true }), ...(s.paused && { paused: true, ...(s.off && { off: s.off }) }), ...(s.gaps && s.gaps.length && { gaps: s.gaps.map(g => ({ from: g.from, to: g.to })) }), ...(s.people && { people: s.people }), ...(s.uses !== undefined && { uses: s.uses }), ...(s.remind !== undefined && s.remind !== 1 && { remind: s.remind }), ...(s.late && { late: { due: s.late.due, lead: s.late.lead } }),
  ...(s.prices && s.prices.length && { prices: s.prices.map(p => ({ until: p.until, price: p.price })) }) });
/* 1.0.15 sürümünde kredi kartı, taksitleri içinde taşıyan tek kayıttı. Her taksit kendi kaydına ayrılır, ekstrenin kalanı sıradan fatura olur;
   harcamalarını ayrıca yazanda ekstre toplama girmiyordu, o yüzden durdurulmuş olarak kalır. */
function splitCard(s) {
  if (!s || !s.card) return [s];
  const { card, loose, apart, parts, paid, ...rest } = s, monthNo = day => day.slice(0, 4) * 12 + +day.slice(5, 7);
  const list = (Array.isArray(parts) ? parts : []).filter(p => p && typeof p.first === 'string');
  const inside = due => list.reduce((t, p) => { const n = monthNo(due) - monthNo(p.first); return t + (n >= 0 && n < p.count ? p.price : 0); }, 0);
  return [...(loose > 0 ? [{ ...rest, price: loose, ...(apart ? { paused: true } : Array.isArray(paid) && { paid: paid.filter(p => p && typeof p.due === 'string').map(p => ({ ...p, price: Math.max(1, p.price - inside(p.due)) })) }) }] : []),
    ...list.map((p, i) => ({ id: s.id + '-' + i, name: p.name, price: p.price, cycle: 'month', date: p.first, count: p.count, kind: 'bill', auto: true, ...(rest.cur && { cur: rest.cur }), ...(rest.paused && { paused: true }), ...(rest.remind !== undefined && { remind: rest.remind }) }))];
}
function cleanAll(list, one = clean) {
  const seen = new Set();
  return list.map(one).map(s => { if (seen.has(s.id)) s.id = newId(); seen.add(s.id); return s; });
}

/* Ayarlar kayıtlardan ayrı durur: aylık bütçe, kuruş. Düzenli ödemelerin ortalaması ile bu ayın harcamaları birlikte düşer. */
let budget = null;
function loadBudget() {
  try { const b = JSON.parse(localStorage.getItem(KEY + '-butce')); budget = Number.isInteger(b) && b > 0 && b <= 1e10 ? b : null; }
  catch { budget = null; }
}
function saveBudget(value) {
  try { if (value) localStorage.setItem(KEY + '-butce', JSON.stringify(value)); else localStorage.removeItem(KEY + '-butce'); }
  catch { return false; }
  budget = value; render(); return true;
}

/* Harcama: bir kez yapılan ödeme. Kayıtlardan ayrı yerde durur, düzenli ödemelerin hesabına karışmaz. */
const HARCAMA = KEY + '-harcama';
let spends = [];
const isSpend = x => !!x && Number.isInteger(x.price) && x.price > 0 && x.price <= 1e10 && typeof x.date === 'string' && !!parseDate(x.date) &&
  typeof x.cat === 'string' && /^[a-z]{1,20}$/.test(x.cat) && (x.cur === undefined || CURS.includes(x.cur)) && (x.note === undefined || (typeof x.note === 'string' && x.note.length <= 60));
const cleanSpend = x => ({ id: typeof x.id === 'string' && x.id && x.id.length <= 64 ? x.id : newId(), price: x.price, cat: x.cat, date: x.date, ...(x.cur && x.cur !== 'TRY' && { cur: x.cur }), ...(x.note && x.note.trim() && { note: x.note.trim() }) });

let subs = [], editing = null, before = null, toastTimer, waiting = false; /* waiting: başka sekmeden gelen değişiklik henüz çizilmedi */

function load() {
  loadBudget();
  try {
    const data = JSON.parse(localStorage.getItem(KEY) || '[]');
    subs = Array.isArray(data) ? cleanAll(data.flatMap(splitCard).filter(isValid)) : [];
  } catch { subs = []; }
  try {
    const data = JSON.parse(localStorage.getItem(HARCAMA) || '[]');
    spends = Array.isArray(data) ? cleanAll(data.filter(isSpend), cleanSpend) : [];
  } catch { spends = []; }
  loadMoney();
}
function commit(next) {
  try { localStorage.setItem(KEY, JSON.stringify(next)); }
  catch { toast(say('Kaydedilemedi: tarayıcı bu sayfanın veri saklamasına izin vermiyor.')); return false; }
  subs = next; if (!moneySaved) saveMoney(moneyNow()); render(); return true;
}
const monthSpends = now => spends.filter(x => x.date.startsWith(iso(now).slice(0, 7)));
function commitSpends(next) {
  try { localStorage.setItem(HARCAMA, JSON.stringify(next)); }
  catch { toast(say('Kaydedilemedi: tarayıcı bu sayfanın veri saklamasına izin vermiyor.')); return false; }
  spends = next; if (!moneySaved) saveMoney(moneyNow()); render(); return true;
}

const active = () => subs.filter(s => !s.paused && !ended(s)); /* süzgeç yalnız Liste sayfasını etkiler */

/* Kurulacak bildirimlerin listesi: en yakın 100 tanesi. */
function reminders(from) {
  const now = new Date(from.getFullYear(), from.getMonth(), from.getDate()), list = [];
  const add = (s, d, before, title, body) => { const at = leadAt(d, before); if (at > from) list.push({ key: s.id + iso(d) + before, at, title, body }); };
  for (const s of active()) {
    if (leadOf(s) < 0) continue;
    paymentsWithin(s, now, 400).forEach((d, i) => {
      const trial = i === 0 && inTrial(s, now), lead = s.late && s.late.due === iso(d) ? s.late.lead : trial ? firstLead(s) : leadOf(s);
      if (trial) add(s, d, lead, say('{x} denemesi bitiyor', { x: s.name }), say('İptal etmezsen {m} ödeyeceksin.', { m: own(s) }));
      else add(s, d, lead, lead > 1 ? say('{x} {n} gün sonra ödenecek', { x: s.name, n: lead }) : lead ? say('{x} yarın ödenecek', { x: s.name }) : say('{x} bugün ödenecek', { x: s.name }), s.varies ? say('yaklaşık {m}', { m: own(s) }) : own(s));
    });
    if (isBill(s) && s.renew) add(s, renewal(s, now), 30, say('{x} sözleşmesi 30 gün sonra yenileniyor', { x: s.name }), say('Yeni tutarı öğrenince uygulamada güncelle.'));
  }
  return list.sort((a, b) => a.at - b.at).slice(0, 100);
}
/* Bütçeden giden: düzenli ödemelerin aylık ortalaması ile bu ayın harcamaları, bütçenin para biriminde. */
const budgetUsed = now => Math.round((sums(active(), yearlyCost)[budgetCur] || 0) / 12 + (sums(monthSpends(now), x => x.price)[budgetCur] || 0));
/* Kalan bütçenin bugün dahil ay sonuna kadar güne düşen payı, kuruşsuz ve aşağı yuvarlanmış. Bütçe yoksa ya da bittiyse null. */
function dayShare(now) {
  const left = budget ? budget - budgetUsed(now) : 0, days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() + 1, each = Math.floor(left / days / 100) * 100;
  return each > 0 ? { days, left, each } : null;
}
