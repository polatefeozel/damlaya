/* Ekleme, ödeme, ayarlar, yedek ve bütçe pencereleri. */
'use strict';
let picked = null;
function showLogo() {
  const name = $('name').value;
  $('logoPreview').replaceChildren(badge({ name, ...picked }));
  $('logoClear').hidden = !picked;
}
const kindInput = v => document.querySelector('input[name=kind][value=' + v + ']');
function syncKind() {
  const part = kindInput('part').checked, bill = part || kindInput('bill').checked, varies = bill && !part && $('varies').checked;
  $('cycleField').hidden = part; $('countField').hidden = !part;
  $('priceLabel').textContent = say(part ? 'Aylık tutar' : 'Tutar');
  $('variesField').hidden = !bill || part;
  $('variesText').hidden = !varies;
  $('renewField').hidden = !bill || part;
  $('trialField').hidden = $('usesField').hidden = bill;
  $('autoField').hidden = !bill; $('autoText').hidden = !$('auto').checked;
  $('dateLabel').textContent = !bill && $('trial').checked ? say('Deneme bitişi') : say(part ? 'Sonraki taksit' : 'Sonraki ödeme');
  const price = parsePrice($('price').value);
  $('hikeField').hidden = !editing || part || !!editing.varies || varies || price === null || price === editing.price || $('cur').value !== curOf(editing);
}
$('cur').onchange = syncKind;
/* Hazır adlar: dokununca ad ve simge dolar, tutarla tarih kullanıcıya kalır. Eklenmiş olanlar gösterilmez. */
const QUICK = {
  sub: { tr: ['Netflix', 'YouTube Premium', 'Spotify', 'Disney+', 'Amazon Prime', 'HBO Max', 'Tabii', 'Exxen', 'TOD', 'iCloud', 'Google One', 'ChatGPT', 'Claude', 'PlayStation Plus', 'Xbox Game Pass', 'Apple Music', 'MUBI', 'Duolingo'],
    en: ['Netflix', 'YouTube Premium', 'Spotify', 'Disney+', 'Amazon Prime', 'HBO Max', 'Apple TV+', 'Apple Music', 'iCloud', 'Google One', 'ChatGPT', 'Claude', 'PlayStation Plus', 'Xbox Game Pass', 'Microsoft 365', 'Notion', 'Duolingo', 'Strava'] },
  bill: { tr: ['Kira', 'Elektrik', 'Su', 'Doğal gaz', 'İnternet', 'Telefon', 'Aidat', 'Sigorta', 'Ulaşım kartı'], en: ['Rent', 'Electricity', 'Water', 'Gas', 'Internet', 'Phone', 'Insurance', 'Transit pass'] },
  part: { tr: ['Banka kredisi', 'Kart taksidi', 'Telefon taksidi', 'Bilgisayar taksidi', 'Beyaz eşya', 'Mobilya', 'Konut kredisi', 'Taşıt kredisi', 'Öğrenim kredisi'], en: ['Bank loan', 'Card instalment', 'Phone instalment', 'Laptop instalment', 'Appliance', 'Furniture', 'Mortgage', 'Car loan', 'Student loan'] }
};
function markQuick() { const now = plain($('name').value.trim()); for (const b of $('quick').children) b.setAttribute('aria-pressed', plain(b.dataset.name) === now); }
function renderQuick() {
  const have = new Set(subs.map(s => plain(s.name)));
  $('quick').hidden = !!editing;
  $('quick').replaceChildren(...(editing ? [] : QUICK[kindInput('part').checked ? 'part' : kindInput('bill').checked ? 'bill' : 'sub'][LANG]).filter(n => !have.has(plain(n))).map(name => {
    const b = el('button'); b.type = 'button'; b.dataset.name = name;
    b.append(badge({ name }), el('span', '', name));
    b.onclick = () => { $('name').value = name; picked = null; showLogo(); markQuick(); $('price').focus(); };
    return b;
  }));
  $('quick').scrollLeft = 0; markQuick();
}
/* Taksitler çoğunlukla karttan ya da hesaptan kendiliğinden çekilir; yeni taksitte otomatik ödeme açık gelir. */
for (const k of ['sub', 'bill', 'part']) kindInput(k).addEventListener('change', () => { if (!editing) $('auto').checked = k === 'part'; syncKind(); renderQuick(); });
/* Kaydın içindeki Ödemeler satırı; geçmiş ödemesi olan kaydın para birimi de kilitlenir. */
function showPaid() {
  const s = editing, last = s && s.paid && s.paid[s.paid.length - 1];
  $('payGroup').hidden = !s || !!s.paused;
  $('payInfo').textContent = last ? say('son: {d}', { d: dayText(parseDate(last.due), { day: 'numeric', month: 'long' }) }) : '';
  $('cur').disabled = !!(s && (s.prices && s.prices.length || last));
  $('curLocked').hidden = !$('cur').disabled;
}
$('payOpen').onclick = () => openPay(editing);
function openForm(s) {
  editing = s || null;
  $('cur').value = s ? curOf(s) : BASE;
  showPaid();
  $('dialogTitle').textContent = s ? say('Düzenle') : say('Yeni ekle');
  $('detail').textContent = s ? notesFor(s) : '';
  kindInput(s ? s.count ? 'part' : isBill(s) ? 'bill' : 'sub' : view === 'all' ? 'sub' : view).checked = true;
  fillSpend(null); showForms();
  $('varies').checked = !!(s && s.varies);
  $('auto').checked = !!(s && s.auto);
  $('trial').checked = !!(s && inTrial(s, today()));
  $('isPaused').checked = !!(s && s.paused);
  $('isHike').checked = true;
  $('people').value = s && s.people ? s.people : '';
  $('uses').value = s && s.uses !== undefined ? s.uses : '';
  $('more').open = !!(s && (s.people || s.uses !== undefined || s.paused || s.prices || s.renew));
  const old = s && s.prices ? [...s.prices].reverse().slice(0, 6) : [];
  $('priceHistory').hidden = old.length === 0;
  $('priceList').replaceChildren(...old.map(p => {
    const li = el('li'); li.append(el('span', 'sub', say('{d} tarihine kadar', { d: parseDate(p.until).toLocaleDateString(LOCALE, { day: 'numeric', month: 'long', year: 'numeric' }) })), el('span', 'money', moneyIn(p.price, curOf(s)))); return li;
  }));
  $('renew').value = s && s.renew ? s.renew : '';
  $('name').value = s ? s.name : '';
  $('price').value = s ? typed(s.price) : '';
  $('cycle').value = s ? s.cycle : 'month';
  /* Taksitte ilk ödemenin değil, sıradakinin günü ve kalan sayı görünür. */
  $('date').value = s ? s.count ? iso(dueNow(s, today())) : s.date : '';
  $('count').value = s && s.count ? partsLeft(s, today()) : '';
  $('remove').hidden = !s;
  $('error').textContent = ''; clearWrong();
  picked = s && s.logo ? { logo: s.logo, color: s.color } : null;
  showLogo();
  syncKind(); showLead(s);
  $('dialog').showModal();
  renderQuick();
  /* Telefonda klavye hazır adların üstünü örtmesin. */
  if (matchMedia('(pointer: fine)').matches) $(kindInput('spend').checked ? 'spendPrice' : 'name').focus(); else $('dialog').scrollTop = 0;
}
function clearWrong() { for (const e of document.querySelectorAll('[data-wrong]')) e.removeAttribute('data-wrong'); }
function fail(id, text) {
  if ($('more').contains($(id))) $('more').open = true;
  clearWrong(); $(id).closest('.item').setAttribute('data-wrong', '');
  $('error').textContent = text; $(id).focus();
}
$('form').addEventListener('input', () => { clearWrong(); $('error').textContent = ''; });

$('form').onsubmit = e => {
  e.preventDefault();
  const name = $('name').value.trim(), price = parsePrice($('price').value), date = $('date').value;
  if (!name) return fail('name', say('Bir ad yaz.'));
  if (price === null) return fail('price', say('Tutarı 99,90 gibi yaz.'));
  if (!parseDate(date)) return fail('date', say('Bir sonraki ödeme tarihini seç.'));
  const cur = $('cur').value;
  const part = kindInput('part').checked, bill = part || kindInput('bill').checked, renew = bill && !part ? $('renew').value : '';
  if ($('renew').validity.badInput && bill && !part || renew && !parseDate(renew)) return fail('renew', say('Sözleşme tarihini tam yaz ya da boş bırak.'));
  const whole = (id, min, max) => { const e = $(id); if (e.validity.badInput) return null; if (e.value === '') return undefined; const v = Number(e.value); return Number.isInteger(v) && v >= min && v <= max ? v : null; };
  const people = whole('people', 1, 20), uses = bill ? undefined : whole('uses', 0, 999);
  /* Günü değişmediyse ilk taksitin tarihi korunur ki geçmiş aylar yerinde kalsın. */
  const kept = part && editing && editing.count && date === iso(dueNow(editing, today())), left = part ? whole('count', kept && ended(editing) ? 0 : 1, 360) : 0;
  const moved = part && !kept && editing && editing.count && !ended(editing) ? movePart(editing, date, today()) : null, goesOn = kept || !!moved;
  if (left === null || left === undefined) return fail('count', say('Kalan taksit sayısını 1 ile 360 arasında yaz.'));
  if (people === null) return fail('people', say('Kişi sayısını 1 ile 20 arasında yaz.'));
  if (uses === null) return fail('uses', say('Kullanım sayısını 0 ile 999 arasında yaz.'));
  /* Fiyat değiştiyse eskisini, bugüne kadar geçerliydi diye sakla. */
  let prices = editing && editing.prices ? editing.prices : [];
  if (!$('hikeField').hidden && $('isHike').checked && !(prices.length && prices[prices.length - 1].until === iso(today()))) prices = [...prices, { until: iso(today()), price: editing.price }];
  const paused = $('isPaused').checked, justPaused = paused && !(editing && editing.paused);
  /* Yeniden açılan kaydın durduğu aylar ödenmiş sayılmasın. */
  const gaps = [...(editing && editing.gaps || []), ...(editing && editing.paused && !paused && editing.off && editing.off < iso(today()) ? [{ from: editing.off, to: iso(today()) }] : [])];
  const lead = leadPicked ? Number($('lead').value) : editing ? leadOf(editing) : 1;
  const item = { id: editing ? editing.id : newId(), name, price, cycle: part ? 'month' : $('cycle').value, date: kept ? editing.date : moved ? moved.date : date, ...(cur !== 'TRY' && { cur }), ...picked,
    ...(bill && { kind: 'bill' }), ...(part && { count: goesOn ? editing.count - partsLeft(editing, today()) + left : left }),
    ...(renew && { renew }),
    ...(bill && !part && $('varies').checked && { varies: true }),
    ...(bill && $('auto').checked && { auto: true }),
    ...(editing && editing.paid && { paid: moved ? moved.paid : editing.paid }), ...(gaps.length && { gaps }),
    ...(!bill && $('trial').checked && { trial: true }), ...(paused && { paused: true, ...(justPaused ? { off: iso(today()) } : editing.off && { off: editing.off }) }),
    ...(lead !== 1 && { remind: lead }),
    ...(people > 1 && { people }), ...(uses !== undefined && { uses }), ...(prices.length && { prices }) };
  /* Yalnız ad ya da tutar değiştiyse aynı ödeme için ikinci kez haber verilmez. */
  const same = editing && !editing.paused && editing.date === item.date && editing.cycle === item.cycle && leadOf(editing) === lead && !editing.trial === !item.trial;
  const late = same ? editing.late : lateFor(item, new Date());
  if (late) item.late = late;
  if (view === 'spend' || view !== 'all' && isBill(item) !== (view === 'bill')) view = 'all';
  const first = editing, was = monthNow, wasMain = MAIN, ok = commit(editing ? subs.map(s => s.id === editing.id ? item : s) : [...subs, item]);
  if (ok) {
    hideToast(); $('dialog').close();
    if (!paused && (!first || first.paused || curOf(first) !== cur || yearlyCost(item) > yearlyCost(first))) startShow(item.id, wasMain === MAIN ? Math.min(was, monthNow) : 0);
    offerReminders();
    if (justPaused) toast(part ? say('{x} durduruldu.', { x: item.name }) : say('{x} durduruldu. Yılda {m} cebinde.', { x: item.name, m: moneyIn(yearlyCost(item), cur) }));
  }
  else $('error').textContent = say('Kaydedilemedi: tarayıcı bu sayfanın veri saklamasına izin vermiyor.');
};
$('remove').onclick = () => {
  const name = editing.name, old = subs;
  if (commit(subs.filter(s => s.id !== editing.id))) { $('dialog').close(); toast(say('{x} silindi.', { x: name }), old); }
};
$('name').oninput = () => { showLogo(); markQuick(); };
$('logoPick').onclick = () => $('logoFile').click();
$('logoClear').onclick = () => { picked = null; showLogo(); $('logoPick').focus(); };
$('logoFile').onchange = async e => {
  const f = e.target.files[0]; e.target.value = '';
  if (!f) return;
  $('error').textContent = '';
  try { picked = await readLogo(f); showLogo(); }
  catch { fail('logoPick', say('Bu resim açılamadı. PNG ya da JPG dene.')); }
};
$('varies').onchange = $('auto').onchange = $('trial').onchange = $('price').oninput = syncKind;
for (const b of $('views').children) b.onclick = () => { view = b.dataset.view; render(); };

/* Tutarı belli ödeme tek dokunuşla işaretlenir, geri alınabilir; tutarı değişen fatura için pencere açılır. */
function pay(s, d) {
  if (s.varies) return openPay(s, d);
  const old = subs, next = markPaid(s, d, s.price, today());
  if (commit(subs.map(x => x.id === s.id ? next : x))) toast(ended(next) ? say('{x} bitti, bu son taksitti.', { x: s.name }) : say('{x}: {d} ödemesi tamam.', { x: s.name, d: dayText(d, { day: 'numeric', month: 'long' }) }), old);
}
let paying = null;
function openPay(s, want) {
  paying = s;
  const now = today(), options = [];
  /* Son 60 günün girilmemiş ödemeleri ve sıradaki ödeme. */
  for (let k = 0; ; k++) {
    if (k >= times(s)) break;
    const d = occurrence(s, k), left = daysBetween(now, d);
    if (left < -60 || isPaid(s, d) || away(s, d)) continue;
    options.push({ d, left });
    if (left >= 0) break;
  }
  /* Biten taksitte yeni ödeme girilmez, yalnız geçmiş görünür. */
  for (const id of ['payWhen', 'payPrice']) $(id).closest('.field').hidden = !options.length;
  $('payForm').querySelector('[type=submit]').hidden = !options.length;
  const near = options.find(o => want && iso(o.d) === iso(want)) || options.reduce((x, y) => !x || Math.abs(y.left) < Math.abs(x.left) ? y : x, null);
  $('payWhen').replaceChildren(...options.map(o => {
    const e = el('option', '', dayText(o.d, { day: 'numeric', month: 'long', year: 'numeric' }));
    e.value = iso(o.d); e.selected = o === near; return e;
  }));
  $('payTitle').textContent = say('{x} ödemesi', { x: s.name });
  $('payPrice').value = s.varies ? '' : typed(s.price);
  $('payLabel').textContent = say(s.people ? 'Faturanın tamamı ({c})' : 'Ödediğin tutar ({c})', { c: SIGN[curOf(s)] });
  $('payError').textContent = '';
  renderHistory();
  if (!$('payDialog').open) $('payDialog').showModal();
  if (options.length) $('payPrice').focus();
}
function renderHistory() {
  const last = [...(paying.paid || [])].reverse().slice(0, 6);
  $('payHistory').hidden = last.length === 0;
  $('payList').replaceChildren(...last.map(p => {
    const li = el('li'), b = el('button', 'link danger', say('Sil'));
    const label = parseDate(p.due).toLocaleDateString(LOCALE, { day: 'numeric', month: 'long', year: 'numeric' });
    b.type = 'button'; b.setAttribute('aria-label', say('{d} ödemesini sil', { d: label }));
    b.onclick = () => { if (savePaid(paying.paid.filter(x => x !== p))) openPay(paying); };
    li.append(el('span', 'sub', label), el('span', 'money', moneyIn(p.price, curOf(paying))), b); return li;
  }));
}
function savePaid(paid) {
  const item = { ...paying, paid: [...paid].sort((a, b) => a.due < b.due ? -1 : 1) };
  if (!commit(subs.map(s => s.id === paying.id ? item : s))) { $('payError').textContent = say('Kaydedilemedi: tarayıcı bu sayfanın veri saklamasına izin vermiyor.'); return false; }
  paying = item; if (editing && editing.id === item.id) { editing = item; showPaid(); }
  return true;
}
$('payForm').onsubmit = e => {
  e.preventDefault();
  const price = parsePrice($('payPrice').value), old = subs;
  if (price === null) { $('payError').textContent = say('Tutarı 412,50 gibi yaz.'); $('payPrice').focus(); return; }
  if (savePaid([...(paying.paid || []), { due: $('payWhen').value, price, on: iso(today()) }])) {
    $('payDialog').close();
    /* Kayıt penceresi hâlâ açıksa geri alma, pencerenin elindeki kopyayı eskitir; orada geçmişten silinir. */
    if (!$('dialog').open) toast(say('{x}: {m} kaydedildi.', { x: paying.name, m: moneyIn(price, curOf(paying)) }), old);
  }
};
$('payCancel').onclick = () => $('payDialog').close();
$('cancel').onclick = () => $('dialog').close();
$('add').onclick = () => openForm();
for (const b of $('langs').children) b.onclick = () => {
  try { localStorage.setItem(DIL, b.dataset.lang); } catch {}
  hideToast(); applyLang(); render();
};
$('gear').onclick = () => { $('base').value = BASE; $('remindNote').textContent = ''; $('wipeGroup').hidden = !subs.length && !spends.length; renderInfo(); $('settings').showModal(); };
$('settingsClose').onclick = () => $('settings').close();
$('backupOpen').onclick = () => { renderInfo(); $('backupDialog').showModal(); };
$('backupClose').onclick = () => $('backupDialog').close();
/* Pencerenin dışına dokununca da kapanır. */
for (const d of [$('settings'), $('backupDialog'), $('factsDialog')]) d.addEventListener('click', e => { const r = d.getBoundingClientRect(); if (e.target === d && (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right)) d.close(); });
const closeSettings = () => { $('wipeDialog').close(); $('backupDialog').close(); $('settings').close(); };
$('emptyAdd').onclick = () => openForm();

function hideToast() { clearTimeout(toastTimer); $('toast').hidden = true; before = null; }
function toast(text, undoTo) {
  hideToast();
  before = undoTo || null;
  $('toastText').textContent = text;
  $('undo').hidden = !before;
  $('toast').hidden = false;
  toastTimer = setTimeout(hideToast, 10000);
}
$('undo').onclick = () => { const old = before; hideToast(); if (typeof old === 'function') old(); else if (old) commit(old); };

/* Telefonda indirme, nereye kaydedileceğini soran pencereyi açar; gönderme paylaşma menüsünü. */
async function giveBackup(give) {
  if (!subs.length && !spends.length) { closeSettings(); return toast(say('Yedeklenecek kayıt yok.')); }
  const text = JSON.stringify({ surum: 4, kayitlar: subs, harcamalar: spends, butce: budget, para: moneyNow() }, null, 2);
  let given; try { given = await give(`${say('abonelik-yedek')}-${iso(today())}.json`, text, 'application/json'); }
  catch { for (const id of ['moneyInfo', 'wipeNote']) $(id).textContent = say('Yedek kaydedilemedi. Yeniden dene ya da gönder.'); return; }
  if (!given) return;
  try { localStorage.setItem(YEDEK, iso(today())); } catch {}
  renderInfo();
  if (give === saveFile) for (const id of ['moneyInfo', 'wipeNote']) $(id).textContent = say('Yedek kaydedildi.');
}
$('backup').onclick = $('wipeBackup').onclick = () => giveBackup(phone() && phone().FileSave ? saveFile : giveFile);
/* Hepsini silmek onay ister, önce yedek önerir; silince kısa süre geri alınabilir. Bütçe, dil ve öteki ayarlar kalır. */
$('wipeOpen').onclick = () => {
  $('wipeText').textContent = say('{n} kayıt, ödeme geçmişiyle birlikte silinir. Yedeğin yoksa sonradan geri getiremezsin.', { n: subs.length + spends.length });
  $('wipeNote').textContent = '';
  $('wipeDialog').showModal(); $('wipeCancel').focus();
};
$('wipeCancel').onclick = () => $('wipeDialog').close();
$('wipe').onclick = () => {
  const old = subs, oldSpends = spends;
  if (commit([]) && commitSpends([])) { closeSettings(); toast(say('Tüm kayıtlar silindi.'), () => { if (commit(old)) commitSpends(oldSpends); }); }
  else $('wipeNote').textContent = say('Kaydedilemedi: tarayıcı bu sayfanın veri saklamasına izin vermiyor.');
};
$('backupSend').onclick = () => giveBackup(giveFile);

$('budget').onclick = $('budgetEdit').onclick = () => {
  const c = budget ? budgetCur : BASE;
  $('budgetLabel').textContent = say('Ayda en çok ({c})', { c: SIGN[c] });
  $('budgetOther').textContent = [...active(), ...spends].some(s => curOf(s) !== c) ? say('Bütçe yalnız {c} ödemelerini sayar.', { c: SIGN[c] }) : '';
  $('budgetPrice').value = budget ? typed(budget) : '';
  $('budgetError').textContent = ''; $('budgetDialog').showModal(); $('budgetPrice').focus();
};
$('base').onchange = () => { if (saveMoney({ base: $('base').value, budget: budgetCur })) render(); else $('base').value = BASE; };
const YEDEK = KEY + '-yedek';
function renderInfo() {
  let last = null; try { last = localStorage.getItem(YEDEK); } catch {}
  $('moneyInfo').textContent = !subs.length && !spends.length ? '' : last && parseDate(last) ? say('Son yedek: {d}.', { d: longDay(last) }) : say('Henüz yedek almadın.');
}
/* Tarayıcı yüklemeye izin verince düğme görünür (yalnız internetteki sürümde). */
let installer = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installer = e; $('install').hidden = false; });
addEventListener('appinstalled', () => { installer = null; $('install').hidden = true; });
$('install').onclick = async () => { if (!installer) return; const p = installer; installer = null; $('install').hidden = true; await p.prompt(); };

$('budgetCancel').onclick = () => $('budgetDialog').close();
$('budgetForm').onsubmit = e => {
  e.preventDefault();
  const text = $('budgetPrice').value.trim(), value = text ? parsePrice(text) : null;
  if (text && value === null) { $('budgetError').textContent = say('Tutarı 5.000 gibi yaz.'); $('budgetPrice').focus(); return; }
  if ((budget || saveMoney({ base: BASE, budget: BASE })) && saveBudget(value)) $('budgetDialog').close();
  else $('budgetError').textContent = say('Kaydedilemedi: tarayıcı bu sayfanın veri saklamasına izin vermiyor.');
};

/* Önümüzdeki 12 ayın ödemeleri. Ayın 31'i kısa aylarda kaymasın diye her ödeme ayrı olay yazılır. */
function buildIcs(now) {
  const esc = x => x.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n'), day = d => iso(d).replace(/-/g, '');
  const bytes = new TextEncoder();
  /* Satırlar en çok 75 bayt olmalı; Türkçe harfler bölünmeden katlanır. */
  const fold = l => { let out = '', size = 0; for (const ch of l) { const n = bytes.encode(ch).length; if (size + n > 74) { out += '\r\n '; size = 1; } out += ch; size += n; } return out; };
  const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  /* UID kayıt kimliğinden gelir ki fiyat değişince yeniden aktarım ikinci olay açmasın. */
  const event = (s, d, type, title, text, trigger) => {
    const end = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
    return ['BEGIN:VEVENT', 'UID:' + type + '-' + day(d) + '-' + s.id.replace(/[^\w.-]/g, '') + '@abonelik-takipcisi', 'DTSTAMP:' + stamp, 'DTSTART;VALUE=DATE:' + day(d), 'DTEND;VALUE=DATE:' + day(end),
      'SUMMARY:' + esc(title), 'DESCRIPTION:' + esc(text), 'TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(title), 'TRIGGER:' + trigger, 'END:VALARM', 'END:VEVENT'];
  };
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Abonelik Takipcisi//TR', 'CALSCALE:GREGORIAN'];
  for (const s of active()) {
    paymentsWithin(s, now, 365).forEach((d, i) => {
      const trial = i === 0 && inTrial(s, now);
      lines.push(...event(s, d, 'odeme', trial ? say('{x} denemesi bitiyor', { x: s.name }) : s.name + ': ' + (s.varies ? say('yaklaşık {m}', { m: own(s) }) : own(s)), trial ? say('İptal etmezsen {m} ödeyeceksin.', { m: own(s) }) : say('Damlaya ödeme hatırlatması'), trial ? '-P2DT15H' : '-PT15H'));
    });
    if (isBill(s) && s.renew) lines.push(...event(s, renewal(s, now), 'sozlesme', say('{x} sözleşmesi yenileniyor', { x: s.name }), say('Yeni tutarı öğrenince uygulamada güncelle.'), '-P30D'));
  }
  return [...lines, 'END:VCALENDAR', ''].map(fold).join('\r\n');
}
$('ics').onclick = async () => {
  if (!active().length) return toast(say('Takvime aktarılacak ödeme yok.'));
  if (await giveFile(say('odemelerim.ics'), buildIcs(today()), 'text/calendar')) toast(say('12 aylık ödemelerin indi. Dosyayı takvim uygulamana aktar.'));
};
$('restore').onclick = () => $('file').click();
function restoreFrom(text) {
  let data; try { data = JSON.parse(text); } catch { data = null; }
  /* Eski yedekler düz listeydi, onlar da okunur. */
  const wrapped = data && !Array.isArray(data) && Array.isArray(data.kayitlar);
  const newBudget = wrapped && Number.isInteger(data.butce) && data.butce > 0 && data.butce <= 1e10 ? data.butce : null, oldBudget = budget;
  const para = wrapped ? cleanMoney(data.para) : null;
  /* Harcamalar eklenmeden önceki yedeklerde bu alan yoktur; o zaman eldeki harcamalar kalır. */
  const newSpends = wrapped && data.harcamalar !== undefined ? data.harcamalar : null, count = Array.isArray(newSpends) ? newSpends.length : 0;
  if (wrapped) data = data.kayitlar;
  if (Array.isArray(data)) data = data.flatMap(splitCard);
  if (!Array.isArray(data) || !data.length && !count || !data.every(isValid) || newSpends && !(Array.isArray(newSpends) && newSpends.every(isSpend))) return toast(say('Bu dosya geçerli bir yedek değil. Kayıtların değişmedi.'));
  /* Para birimi eklenmeden önceki yedeklerde her şey liraydı. */
  const old = subs, oldSpends = spends, oldMoney = moneyNow(), newMoney = para || { base: 'TRY', budget: wrapped ? 'TRY' : budgetCur };
  if (newSpends && !commitSpends(cleanAll(newSpends, cleanSpend))) return;
  if (!commit(cleanAll(data))) { if (newSpends) commitSpends(oldSpends); return; }
  saveMoney(newMoney); if (wrapped) saveBudget(newBudget); else render();
  toast(say('{n} kayıt yüklendi, öncekilerin yerine geçti.', { n: data.length + count }), () => { if (commit(old)) { commitSpends(oldSpends); saveMoney(oldMoney); saveBudget(oldBudget); } });
}
$('file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (f) { const text = await f.text(); closeSettings(); restoreFrom(text); offerReminders(); } };

/* Başka sekmedeki değişikliği ve gün dönümünü yakala. */
/* Kayıtlar hemen okunur ki açık pencereden kaydedince öteki sekmede eklenen silinmesin; görünüm pencere kapanınca yenilenir. */
function reread() { load(); waiting = !!document.querySelector('dialog[open]'); if (!waiting) { applyLang(); render(); } }
addEventListener('storage', e => { if ([KEY, HARCAMA, DIL, PARA, KEY + '-butce'].includes(e.key)) reread(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { factTurn = true; reread(); } });
document.addEventListener('close', () => { if (waiting && !document.querySelector('dialog[open]')) { applyLang(); render(); } }, true);
