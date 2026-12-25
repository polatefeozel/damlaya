/* Harcamalar: tek seferlik alışverişler. Türleri ve simgeleri, Liste sayfasındaki bölümü, ekleme formu.
   Düzenli ödemelerin ortalamasına ve takvimine karışmaz; aylık bütçeden düşer. */
'use strict';
/* Her tür: [adı, zemin, çizim]. Anahtarlar kayda yazılır, sonradan değiştirilmemeli. */
const dot = (x, y, r, color = CREAM) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
const CATS = {
  market:  ['Market', '#2f7d4f', line('M3.500 5h2.300l2 9.500h9.200l1.800-7H6.600', 1.8) + dot(9.300, 18, 1.5) + dot(15.800, 18, 1.5)],
  yemek:   ['Yeme içme', '#b4472e', line('M7 4v5.200M9.300 4v5.200M4.700 4v3.200c0 2 1 3 2.300 3s2.300-1 2.300-3V4M7 10v10', 1.6) + line('M16.800 20v-6.500h-2.300c0-5 .6-8.300 2.300-9.500z', 1.6)],
  kahve:   ['Kahve', '#7a4a2a', solid('M4.500 9.500h11.500v5a4.500 4.500 0 0 1-4.500 4.500H9a4.500 4.500 0 0 1-4.500-4.500z') + line('M16 11h1.500a2.200 2.200 0 0 1 0 4.400H16M8 6.500c-.8-1 .8-1.700 0-2.700M12 6.500c-.8-1 .8-1.700 0-2.700', 1.5)],
  mutfak:  ['Ev ve mutfak', '#a3641c', solid('M5.500 10.500h13V16a3 3 0 0 1-3 3h-7a3 3 0 0 1-3-3z') + line('M3.200 12.500h2M18.800 12.500h2M5 8.300h14M10.500 5.500h3', 1.7)],
  ulasim:  ['Ulaşım', '#0e7490', solid('M7.500 4h9A2.500 2.500 0 0 1 19 6.500V17a1 1 0 0 1-1 1h-.500v1.500a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1V18h-5v1.500a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1V18H6a1 1 0 0 1-1-1V6.500A2.500 2.500 0 0 1 7.500 4z') + solid('M7 7h10v5.500H7z', '#0e7490') + dot(8.200, 15.200, 1.1, '#0e7490') + dot(15.800, 15.200, 1.1, '#0e7490')],
  yakit:   ['Yakıt', '#5b6472', solid('M5 5.500A1.500 1.500 0 0 1 6.500 4h6A1.500 1.500 0 0 1 14 5.500V20H5z') + solid('M6.800 6.300h5.400v4H6.800z', '#5b6472') + line('M14 12h1.200a1.300 1.300 0 0 1 1.300 1.300v3a1.400 1.400 0 0 0 2.800 0V9.300L16.700 6.700', 1.5)],
  giyim:   ['Giyim', '#6d4bb5', solid('M9 4.500c.6 1.500 1.700 2.200 3 2.200s2.400-.7 3-2.200l5.500 3-1.900 4-2.100-.8V19.500h-9v-8.800l-2.100.8-1.900-4z')],
  saglik:  ['Sağlık', '#b83246', solid('M9.500 4.500h5v5h5v5h-5v5h-5v-5h-5v-5h5z')],
  bakim:   ['Kişisel bakım', '#b0457f', solid('M7.500 10.500h9V18a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2z') + solid('M10 7.500h4v2h-4z') + line('M12 7V4.500h4', 1.7) + line('M10 14.500h4', 1.5, '#b0457f')],
  eglence: ['Eğlence', '#4d5bb0', solid('M8 7.500h8a5 5 0 0 1 4.900 5.900l-.5 2.700a2.200 2.200 0 0 1-3.900.9L15 15H9l-1.500 2a2.200 2.200 0 0 1-3.900-.9l-.5-2.700A5 5 0 0 1 8 7.500z') + line('M8.500 9.700v3M7 11.200h3', 1.4, '#4d5bb0') + dot(14.300, 12.300, 1, '#4d5bb0') + dot(16.500, 10.300, 1, '#4d5bb0')],
  egitim:  ['Eğitim', '#1f5fa8', CAP],
  teknoloji: ['Teknoloji', '#38507a', LAPTOP],
  hediye:  ['Hediye', '#a83a5c', solid('M4 8.500h16v3.700H4zM5.200 13.400h13.600V20H5.200z') + solid('M10.900 8.500h2.200V20h-2.200z', '#a83a5c') + line('M12 8.300C9 8.300 7.700 7 8 5.500s3-1.500 4 2.800c1-4.300 3.700-4.300 4-2.800s-1 2.800-4 2.800z', 1.5)],
  evcil:   ['Evcil hayvan', '#8a5a2b', solid('M12 11.500c2.600 0 5 3 5 5.400 0 1.700-1.200 2.600-2.600 2.600-1 0-1.600-.4-2.400-.4s-1.400.4-2.400.4C8.200 19.500 7 18.600 7 16.900c0-2.400 2.400-5.400 5-5.400z') + '<g fill="' + CREAM + '"><ellipse cx="9.300" cy="7" rx="1.700" ry="2.400"/><ellipse cx="14.700" cy="7" rx="1.700" ry="2.400"/><ellipse cx="5.600" cy="11" rx="1.600" ry="2.100"/><ellipse cx="18.400" cy="11" rx="1.600" ry="2.100"/></g>'],
  seyahat: ['Seyahat', '#0f766e', solid('M11 3.800c.6-1 1.400-1 2 0 .3.600.4 1.300.4 2.200v3.300l7.100 4.200v2l-7.100-2.200v3.900l2 1.500v1.500L12 19.300l-3.400.9v-1.500l2-1.500v-3.900l-7.100 2.200v-2l7.100-4.200V6c0-.9.1-1.600.4-2.200z')],
  diger:   ['Diğer', '#46536f', dot(6.500, 12, 1.8) + dot(12, 12, 1.8) + dot(17.500, 12, 1.8)]
};
const catOf = x => Object.hasOwn(CATS, x.cat) ? x.cat : 'diger';
function catBadge(cat) {
  const e = el('span', 'badge'); e.setAttribute('aria-hidden', 'true');
  e.style.background = CATS[cat][1]; e.innerHTML = '<svg viewBox="0 0 24 24">' + CATS[cat][2] + '</svg>'; /* yalnız yukarıdaki sabit çizimler */
  return e;
}
const spendName = x => x.note || say(CATS[catOf(x)][0]);
const spendMoney = x => moneyIn(x.price, curOf(x));

/* Liste sayfasındaki bölüm bir ayı gösterir; ay seçilmemişse içinde bulunulan aydır. */
let spendMonth = null;
function openSpends() { spendMonth = null; view = 'spend'; if (pageNow() === 'liste') render(); else location.hash = 'liste'; }
function renderSpend(now) {
  const thisMonth = iso(now).slice(0, 7);
  $('spentAll').hidden = !spends.length || view !== 'all'; $('spentAll').lastElementChild.textContent = multi(sums(monthSpends(now), x => x.price));
  $('spend').hidden = view !== 'spend' || !spends.length;
  if ($('spend').hidden) return;
  const months = spends.map(x => x.date.slice(0, 7)), month = spendMonth || thisMonth;
  const first = months.reduce((a, b) => a < b ? a : b, thisMonth), last = months.reduce((a, b) => a > b ? a : b, thisMonth);
  const [y, m] = month.split('-').map(Number), step = n => iso(new Date(y, m - 1 + n, 1)).slice(0, 7);
  $('monthName').textContent = dayText(new Date(y, m - 1, 1), { month: 'long', year: 'numeric' });
  $('monthBack').disabled = month <= first; $('monthNext').disabled = month >= last;
  $('monthBack').onclick = () => { spendMonth = step(-1); renderSpend(today()); };
  $('monthNext').onclick = () => { spendMonth = step(1); renderSpend(today()); };

  const list = spends.filter(x => x.date.startsWith(month)), total = sums(list, x => x.price);
  $('spendTotal').textContent = multi(total); $('spendTotal').classList.toggle('long', $('spendTotal').textContent.length > 12);
  $('spendNone').hidden = list.length > 0; $('spendDays').hidden = $('spendCats').hidden = list.length === 0;
  /* Türlerin payı: para birimleri çevrilmediği için her satır kendi para biriminin toplamına oranlanır. */
  const groups = new Map();
  for (const x of list) { const k = catOf(x) + ' ' + curOf(x); groups.set(k, (groups.get(k) || 0) + x.price); }
  const rows = [...groups].map(([k, price]) => { const [cat, cur] = k.split(' '); return { cat, cur, price, share: price / total[cur] * 100 }; })
    .sort((a, b) => order(total).indexOf(a.cur) - order(total).indexOf(b.cur) || b.price - a.price);
  $('spendCats').replaceChildren(...rows.map(r => {
    const li = el('li', 'cat'), track = el('span', 'track'), fill = el('span'); fill.style.width = r.share + '%'; track.append(fill);
    li.append(catBadge(r.cat), el('span', 'name', say(CATS[r.cat][0])), el('span', 'sub', order(total).length > 1 ? '' : say('%{n}', { n: r.share < 1 ? '<1' : Math.round(r.share) })), el('span', 'money', moneyIn(r.price, r.cur)), track);
    return li;
  }));
  const days = new Map();
  for (const x of [...list].reverse()) days.set(x.date, [...(days.get(x.date) || []), x]);
  $('spendDays').replaceChildren(...[...days].sort((a, b) => a[0] < b[0] ? 1 : -1).map(([date, items]) => {
    const n = daysBetween(parseDate(date), now), box = el('div'), head = el('div', 'dayHead'), ul = el('ul');
    head.append(el('h3', '', n === 0 ? say('Bugün') : n === 1 ? say('Dün') : dayText(parseDate(date), { day: 'numeric', month: 'long', weekday: 'long' })), el('span', 'money', multi(sums(items, x => x.price))));
    ul.append(...items.map(x => {
      const li = el('li'), row = el('button', 'row');
      row.append(catBadge(catOf(x)), el('span', 'name', spendName(x)), el('span', 'money', spendMoney(x)));
      if (x.note) row.append(el('span', 'sub', say(CATS[catOf(x)][0])));
      row.title = say('Düzenle'); row.onclick = () => openSpend(x);
      li.append(row); return li;
    }));
    box.append(head, ul); return box;
  }));
}
/* Özet: sabit (abonelik ve faturaların aylık ortalaması) ile değişken (bu ayın harcaması) aynı halkada.
   Harcamalar çoktan düştüğü için damlaları gölün içindedir. Halka ana para birimini gösterir; onda hiç tutar yoksa harcamanınkini. */
const FIXED = '#5a6fe0', SPENT = '#d9739a';
/* Tutarlar yukarıda zaten yazdığı için yanında yüzdeler durur. Halkada ya da listede dokunulan kısım öne çıkar: ortada adı ve tutarı,
   altta onu en çok büyüten üç kalem yazar; yeniden dokununca toplama döner. */
let mixPick = null, mixParts = {}, mixShare = 0, mixOnly = ''; /* mixOnly: birden çok para birimi varsa halkanınki */
function renderMix(year, now) {
  const fixedPart = {}, used = sums(monthSpends(now), x => x.price);
  for (const c in year) fixedPart[c] = Math.round(year[c] / 12);
  $('spent').hidden = !spends.length;
  if (!spends.length) return;
  const cur = fixedPart[MAIN] || used[MAIN] ? MAIN : order(used)[0] || MAIN, a = fixedPart[cur] || 0, b = used[cur] || 0, R = 44, round = 2 * Math.PI * R, both = a > 0 && b > 0, gap = both ? 3 : 0;
  const arc = (color, from, part, name = '') => part ? `<circle data-part="${name}" cx="56" cy="56" r="${R}" fill="none" stroke="${color}" stroke-width="13" stroke-dasharray="${Math.max(1, part * round - gap).toFixed(1)} ${round.toFixed(1)}" stroke-dashoffset="${(-from * round).toFixed(1)}" transform="rotate(-90 56 56)"/>` : '';
  $('ring').innerHTML = '<svg viewBox="0 0 112 112">' + (a + b ? arc(FIXED, 0, a / (a + b), 'fixed') + arc(SPENT, a / (a + b), b / (a + b), 'spent') : arc('#24345a', 0, 1)) + '</svg>'; /* yalnız sayılardan kurulur */
  $('ring').append(el('strong', 'money'), el('span'));
  mixParts = { fixed: [say('Sabit'), fixedPart], spent: [say('Değişken'), used], all: [say('toplam'), { [cur]: a + b }] }; mixShare = a + b ? a / (a + b) : 0;
  const share = part => {
    if (!(a + b) || !part[cur] && order(part).length) return multi(part); /* tutarı başka para biriminde: yüzdesi olmaz */
    const n = Math.round((part[cur] || 0) / (a + b) * 100);
    return say('%{n}', { n: both && n === 0 ? '<1' : both && n === 100 ? '>99' : n });
  };
  const row = (id, color, name, part, note, cls) => {
    const e = el('button'), key = el('span', 'key', name), text = share(part), sum = multi(part); e.type = 'button'; e.dataset.part = id; e.onclick = () => pickMix(id);
    key.style.setProperty('--c', color); e.append(key, el('span', 'money', text)); if (note) e.append(el('span', 'trend ' + (cls || ''), note));
    e.setAttribute('aria-label', [name, sum, ...(text === sum ? [] : [text]), ...(note ? [note] : [])].join(', ')); return e;
  };
  const t = spendTrend(now, cur), pct = t && Math.round(Math.abs(t.change)), flat = t && pct < 5;
  const trend = !t ? '' : flat ? say('geçen ayla aynı düzeyde') : say(t.change > 0 ? '▲ geçen ay bu zamana göre %{n} fazla' : '▼ geçen ay bu zamana göre %{n} az', { n: pct });
  $('mixList').replaceChildren(...(order(fixedPart).length ? [row('fixed', FIXED, say('Sabit'), fixedPart)] : []), row('spent', SPENT, say('Değişken'), used, trend, !t || flat ? '' : t.change > 0 ? 'up' : 'down'));
  mixOnly = new Set([...order(fixedPart), ...order(used)]).size > 1 ? cur : '';
  if (mixPick === 'fixed' && !order(fixedPart).length) mixPick = null;
  showMix();
}
function showMix() {
  const [name, part] = mixParts[mixPick || 'all'], cur = part[MAIN] ? MAIN : order(part)[0] || MAIN, sum = $('ring').querySelector('strong');
  sum.textContent = moneyIn(part[cur] || 0, cur, 0); sum.style.fontSize = Math.min(19, 138 / sum.textContent.length) / 16 + 'rem'; /* uzun tutar ortadaki deliğe sığsın */ sum.nextElementSibling.textContent = name;
  for (const c of $('ring').querySelectorAll('circle')) { c.classList.toggle('on', c.dataset.part === mixPick); c.classList.toggle('dim', !!mixPick && c.dataset.part !== mixPick); }
  for (const b of $('mixList').children) b.setAttribute('aria-pressed', b.dataset.part === mixPick);
  $('mixMore').replaceChildren(...mixMore(cur), ...(mixOnly ? [el('span', 'mixNote', say('Halka yalnız {c} tutarlarını gösterir.', { c: SIGN[mixOnly] }))] : []));
}
/* Halkanın altı: bir kısım seçiliyse en büyük üç kalemi, değilse kalan bütçenin güne düşen payı. */
function mixMore(cur) {
  const now = today(), d = dayShare(now), part = mixPick || (mixShare ? null : 'spent');
  if (!mixPick && d) return [el('span', '', d.days === 1 ? say('Bugün ayın son günü, bütçende {m} kaldı.', { m: moneyIn(d.left, budgetCur, 0) }) : say('Ay sonuna {n} gün var. Günde {m} harcarsan bütçende kalırsın.', { n: d.days, m: moneyIn(d.each, budgetCur, 0) }))];
  if (!part) return [el('span', 'mixNote', say('Sabit kısım aylık ortalaman, değişken kısım bu ay harcadığın.'))];
  const cats = {}; for (const x of monthSpends(now)) if (curOf(x) === cur) cats[catOf(x)] = (cats[catOf(x)] || 0) + x.price;
  const items = part === 'fixed' ? active().filter(s => curOf(s) === cur).map(s => [() => badge(s), s.name, yearlyCost(s) / 12]) : Object.entries(cats).map(([k, v]) => [() => catBadge(k), say(CATS[k][0]), v]);
  if (!items.length) return [el('span', 'mixNote', say('Bu ay harcama yazmadın.'))];
  return [el('span', 'mixNote', say(part === 'fixed' ? 'Aylık ortalaması en yüksek olanlar' : 'Bu ay en çok harcadıkların')),
    ...items.sort((x, y) => y[2] - x[2]).slice(0, 3).map(([icon, name, v]) => { const e = el('span', 'mixItem'); e.append(icon(), el('span', '', name), el('span', 'money', moneyIn(v, cur, 0))); return e; })];
}
function pickMix(part) { mixPick = part === mixPick ? null : part; showMix(); }
/* İnce dilimi parmakla tutturmak zor; ortanın dışında kalan her yer, yönüne göre bir dilime sayılır. */
$('ring').onclick = e => {
  const r = $('ring').getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
  pickMix(Math.hypot(x, y) < r.width * .26 ? null : (Math.atan2(x, -y) / (2 * Math.PI) + 1) % 1 < mixShare ? 'fixed' : 'spent');
};
/* Harcamalar göle karışır: suyun yüzeyinde hafif, dibe doğru kaybolan bir pembelik kalır. Payı büyüdükçe koyulaşır ama göl hep mavi kalır;
   yeni ayda kendiliğinden temizlenir. film rengin gücü, filmWas bir önceki; damla düşerken renk ikisinin arasında yürür. */
const LAKE = [20, 58, 110], PINK = [217, 115, 154];
let film = 0, filmWas = 0;
function renderFilm(year, now) {
  const spent = sums(monthSpends(now), x => x.price)[MAIN] || 0, share = spent ? spent / (spent + (year[MAIN] || 0) / 12) : 0;
  filmWas = film; film = share ? .08 + .09 * share : 0; setFilm(film);
}
function setFilm(k) {
  $('pool').style.setProperty('--film', 'rgb(' + LAKE.map((v, i) => Math.round(v + (PINK[i] - v) * k)).join(' ') + ')');
  $('pool').style.setProperty('--deep', Math.round(60 + 420 * k) + 'px');
}
/* Bulutun arkasından çıkacak harcama damlaları: yeni eklenen, ya da ayın en büyükleri. */
function pinkDrops(only, W) {
  const month = monthSpends(today()), mine = (only ? month.filter(x => x.id === only) : month.filter(x => curOf(x) === MAIN).sort((a, b) => b.price - a.price).slice(0, 6));
  const top = Math.max(1, ...month.filter(x => mine.length && curOf(x) === curOf(mine[0])).map(x => x.price)), clouds = (W < 500 ? SKY_S : SKY_L).filter(c => c[3]);
  return mine.map((x, i) => {
    const size = Math.max(28, 42 * Math.sqrt(x.price / top)), [at, w] = clouds[i % clouds.length], e = el('span', 'drop pink'), cx = at * W + w * (.14 + .72 * ((i * .618 + .3) % 1));
    e.style.cssText = `left:${cx - size / 2}px;top:${CLOUD - 16 - size / 2}px;width:${size}px;height:${size}px;opacity:0`;
    e.append(catBadge(catOf(x)));
    return { pink: true, drop: e, x: cx, y: CLOUD - 16 - size * .707, size, weight: 0, n: 0 };
  });
}
$('spentAll').onclick = openSpends;

/* Form: ekleme penceresinde "Harcama" seçilince abonelik formunun yerine geçer. */
let spending = null, pickedCat = null;
$('catGrid').append(...Object.keys(CATS).map(cat => {
  const b = el('button'); b.type = 'button'; b.dataset.cat = cat;
  b.append(catBadge(cat), el('span', '', CATS[cat][0]));
  b.onclick = () => { pickedCat = cat; $('spendError').textContent = ''; markCat(); };
  return b;
}));
function markCat() { for (const b of $('catGrid').children) { b.lastElementChild.textContent = say(CATS[b.dataset.cat][0]); b.setAttribute('aria-pressed', b.dataset.cat === pickedCat); } }
/* Hangi formun görüneceği; kayıt düzenlenirken harcama aboneliğe, abonelik harcamaya çevrilemez. */
function showForms() {
  const on = kindInput('spend').checked;
  $('form').hidden = on; $('spendForm').hidden = !on;
  $('kinds').hidden = !!spending; kindInput('spend').parentElement.hidden = !!editing;
}
for (const k of ['sub', 'bill', 'part', 'spend']) kindInput(k).addEventListener('change', () => { showForms(); $('dialog').scrollTop = 0; });
function fillSpend(x) {
  spending = x; pickedCat = x ? catOf(x) : null; markCat();
  $('spendPrice').value = x ? typed(x.price) : ''; $('spendCur').value = x ? curOf(x) : BASE;
  $('spendDate').value = x ? x.date : iso(today()); $('spendDate').max = iso(today());
  $('spendNote').value = x && x.note || '';
  $('spendRemove').hidden = !x; $('spendError').textContent = '';
}
function openSpend(x) {
  openForm(); fillSpend(x); kindInput('spend').checked = true; showForms();
  $('dialogTitle').textContent = say('Düzenle');
}
function failSpend(id, text) { clearWrong(); const e = $(id); if (e.closest('.item')) e.closest('.item').setAttribute('data-wrong', ''); $('spendError').textContent = text; (id === 'catGrid' ? e.firstElementChild : e).focus({ preventScroll: true }); e.scrollIntoView({ block: 'center' }); }
$('spendForm').addEventListener('input', () => { clearWrong(); $('spendError').textContent = ''; });
$('spendForm').onsubmit = e => {
  e.preventDefault();
  const price = parsePrice($('spendPrice').value), date = $('spendDate').value, note = $('spendNote').value.trim(), cur = $('spendCur').value;
  if (price === null) return failSpend('spendPrice', say('Tutarı 99,90 gibi yaz.'));
  if (!pickedCat) return failSpend('catGrid', say('Bir tür seç.'));
  if (!parseDate(date)) return failSpend('spendDate', say('Harcamanın tarihini seç.'));
  if (date > iso(today()) && !(spending && spending.date === date)) return failSpend('spendDate', say('Harcamanın tarihi ileride olamaz.'));
  const item = { id: spending ? spending.id : newId(), price, cat: pickedCat, date, ...(cur !== 'TRY' && { cur }), ...(note && { note }) };
  const old = spends, isNew = !spending;
  if (!commitSpends(isNew ? [...spends, item] : spends.map(x => x.id === item.id ? item : x))) { $('spendError').textContent = say('Kaydedilemedi: tarayıcı bu sayfanın veri saklamasına izin vermiyor.'); return; }
  $('dialog').close(); hideToast();
  if (pageNow() === 'liste') { view = 'spend'; spendMonth = date.slice(0, 7); render(); }
  if (isNew) { startShow(item.id, monthNow); toast(say('{x}: {m} kaydedildi.', { x: spendName(item), m: spendMoney(item) }), () => commitSpends(old)); }
};
$('spendRemove').onclick = () => {
  const old = spends, name = spendName(spending);
  if (commitSpends(spends.filter(x => x.id !== spending.id))) { $('dialog').close(); toast(say('{x} silindi.', { x: name }), () => commitSpends(old)); }
};
