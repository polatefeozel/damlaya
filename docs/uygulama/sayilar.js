/* Şaşırtan sayıların görünümü: her bilginin kendi rengi ve çizimi vardır. Hesapları istatistik.js yapar. */
'use strict';
/* Sıra karışık tutulur ki Özet'te art arda günlerde benzer bilgiler gelmesin. Değer: [zemin, vurgu]. */
const BLUE = ['#1d4a87', '#7cc4ff'], TEAL = ['#12433f', '#74dfcd'], VIOLET = ['#2f2d63', '#b9bcff'], PLUM = ['#4a2540', '#ffb3cd'], NIGHT = ['#17243f', '#7cc4ff'], SEA = ['#0d3b52', '#7fdcf5'];
const TONES = { kucukler: BLUE, hava: SEA, sayac: VIOLET, kasiyer: TEAL, tahmin: PLUM, agirlik: NIGHT, gun: TEAL, harf: BLUE, uguruz: VIOLET, kule: SEA, fatura: NIGHT, mola: PLUM, azinlik: BLUE, ocak: TEAL,
  ortanca: VIOLET, favori: PLUM, uyku: NIGHT, ozgur: SEA, seri: BLUE, sik: TEAL, kapisma: PLUM, ucuzlar: VIOLET, butcegun: BLUE, gecenay: SEA, yogun: PLUM, kahve: NIGHT, onyil: TEAL, benford: VIOLET, doksan: BLUE,
  yeniyil: PLUM, tek: SEA, tatil: TEAL, zam: PLUM, kahvegol: NIGHT, hafta: BLUE, bugun: VIOLET, bosuna: NIGHT, asal: SEA, kullanim: TEAL };
const arrange = list => { const at = Object.keys(TONES); return list.sort((a, b) => at.indexOf(a.id) - at.indexOf(b.id)); };

const px = n => n.toFixed(1) + 'px';
function some(nodes, most) { return nodes.length > most ? [...nodes.slice(0, most), el('span', 'plus', '+' + (nodes.length - most))] : nodes; }
const picture = (cls, w, h, inside) => { const e = el('span', cls); e.innerHTML = `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${inside}</svg>`; return e; }; /* yalnız buradaki sabit çizimler */
const dropAt = (x, y, r, o = 1) => `<path opacity="${o}" d="M${x} ${y - r * 1.6}C${x + r * .8} ${y - r * .5} ${x + r} ${y - r * .1} ${x + r} ${y + r * .3}A${r} ${r} 0 1 1 ${x - r} ${y + r * .3}C${x - r} ${y - r * .1} ${x - r * .8} ${y - r * .5} ${x} ${y - r * 1.6}Z"/>`;
const CATSHAPE = '<path d="M9 35C5.500 26 7 19.500 11 16.500 7.600 14 7 9 8 2.500l5 3.800a10.500 10.500 0 0 1 6 0l5-3.800c1 6.500.4 11.500-3 14 4 3 5.500 9.500 2 18.500z"/><path d="M22 33c6 .5 8.500-3.500 6.500-9" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>';
const eyes = color => `<g fill="${color}"><circle cx="12.700" cy="11" r="1.400"/><circle cx="19.300" cy="11" r="1.400"/></g>`;
const WAVES = [0, 1, 2].map(i => `<path d="M4 ${22 + i * 17}q17-11 34 0t34 0 34 0 34 0 34 0 34 0 34 0 34 0" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" opacity="${1 - i * .3}"/>`).join('');
const DRAW = {
  /* Damlaların alanı tutarla orantılıdır. */
  pile(a) {
    const drop = v => { const e = el('span', 'bead'), size = Math.max(5, 58 * Math.sqrt(v / a.top)); e.style.width = e.style.height = px(size); e.style.margin = px(size * .16); return e; };
    const heap = el('span', 'heap'); heap.append(...some(a.small.map(drop), 30)); const big = drop(a.top); big.classList.add('dim');
    return [heap, el('span', 'versus', '>'), big];
  },
  week(a) {
    const max = Math.max(...a.bars.map(b => b.v)), names = a.names || ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map(x => say(x));
    return a.bars.map((b, i) => { const c = el('span', i === a.best ? 'col7 best' : 'col7'), bar = el('i'); bar.style.height = px(Math.max(2, b.v / max * 64)); c.title = names[i] + ': ' + b.label; c.append(bar, names[i]); return c; });
  },
  /* Her nokta bir harcama; soldan sağa ucuzdan pahalıya. */
  strip(a) {
    const max = Math.max(...a.values), at = v => v / max * 100 + '%', line = el('span', 'line');
    const mark = (cls, v, text) => { const e = el('span', cls, text); if (v / max > .6) { e.style.right = 100 - v / max * 100 + '%'; e.classList.add('flip'); } else e.style.left = at(v); return e; };
    line.append(...a.values.map(v => { const d = el('i'); d.style.left = at(v); return d; }), mark('mid', a.mid, say('tipik')), mark('mean', a.mean, say('ortalama')));
    return [line];
  },
  icons(a) { return some(Array.from({ length: Math.ceil(a.count) }, (_, i) => { const e = a.cat ? catBadge(a.cat) : badge(a.s), part = a.count - i; if (part < 1) e.style.clipPath = `inset(0 ${100 - part * 100}% 0 0)`; return e; }), 21); },
  logos(a) { return some(a.list.map((s, i) => { const e = badge(s); if (i >= a.k) e.classList.add('dim'); return e; }), 14); },
  beats(a) { const more = el('span', 'heap'); more.append(...some(a.list.map(badge), 8)); return [more, el('span', 'versus', '>'), badge(a.s)]; },
  pair(a) {
    const max = Math.max(...a.rows.map(r => r[1]));
    return a.rows.flatMap(([name, v, label], i) => { const bar = el('span', i ? 'bar dim' : 'bar'), wrap = el('span', 'lane'); bar.style.width = v / max * 100 + '%'; wrap.append(bar); return [el('span', 'side', name), wrap, el('span', 'money', label)]; });
  },
  chain(a) { return some(Array.from({ length: a.count }, (_, i) => { const e = el('span', i < (a.done ?? a.count) ? 'bead' : 'bead dim'); e.style.width = e.style.height = '18px'; return e; }), 24); },
  /* 100 damla: dolu olanlar yüzdeyi verir. */
  hundred(a) { return Array.from({ length: 100 }, (_, i) => el('span', i < Math.round(a.share) ? 'bead' : 'bead dim')); },
  thirty(a) { return Array.from({ length: 30 }, (_, i) => el('span', i < a.n ? 'bead' : 'bead dim')); },
  cats(a) { return some(a.list.map(catBadge), 14); },
  tries() { return [2, 3, 5, 7, 11, 13, 17].map(n => el('span', 'try', '÷' + n)); },
  days(a) {
    const max = Math.max(...a.days);
    return a.days.map((v, i) => { const c = el('span', i >= a.from && i < a.from + (a.len || 7) ? 'cell in' : 'cell'), b = el('span', 'bead'); if (v) { b.style.width = b.style.height = px(Math.max(6, 20 * Math.sqrt(v / max))); c.append(b); } return c; });
  },
  steps(a) {
    const max = Math.max(...a.values), w = 280 / a.values.length, y = v => (66 - v / max * 58).toFixed(1);
    const e = el('span', 'stairs'); /* yalnız sayılardan kurulur */
    e.innerHTML = `<svg viewBox="0 0 280 70" aria-hidden="true"><path d="M0 70${a.values.map((v, i) => `V${y(v)}H${((i + 1) * w).toFixed(1)}`).join('')}V70Z" fill="currentColor" opacity=".28"/><path d="M0 ${y(a.values[0])}${a.values.map((v, i) => `V${y(v)}H${((i + 1) * w).toFixed(1)}`).join('')}" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/></svg>`;
    return [e];
  },
  /* Harcama havası: her tür kendi yağışıyla. */
  weather(a) {
    const row = f => Array.from({ length: 7 }, (_, i) => f(26 + i * 38, i)).join('');
    const scene = {
      cise: () => Array.from({ length: 24 }, (_, i) => dropAt(14 + i % 12 * 23, (i < 12 ? 16 : 48) + i * 5 % 12, 4, .55 + i % 3 * .2)).join(''),
      saganak: () => dropAt(52, 40, 21) + dropAt(130, 38, 17, .85) + dropAt(196, 42, 13, .7) + [232, 250, 268].map((x, i) => dropAt(x, 34 + i * 9, 4, .5)).join(''),
      sel: () => row((x, i) => i < 5 ? dropAt(x, 36, 5, .4) : [14, 36, 58].map((y, k) => dropAt(x + k % 2 * 8 - 4, y, 8)).join('')),
      kurak: () => `<circle cx="46" cy="34" r="15"/><g stroke="currentColor" stroke-width="3.500" stroke-linecap="round">${Array.from({ length: 8 }, (_, i) => `<path d="M46 12V6" transform="rotate(${i * 45} 46 34)"/>`).join('')}</g><path d="M96 42h176M126 42l7 9-6 8 5 8M160 42l-5 7M182 42l-7 10 8 7-4 8M214 42l6 8M240 42l8 9-6 7 6 9" fill="none" stroke="currentColor" stroke-width="2.500" stroke-linejoin="round" stroke-linecap="round" opacity=".55"/>`,
      gol: () => WAVES
    }[a.kind];
    return [picture('wide', 280, 70, `<g fill="currentColor">${scene()}</g>`)];
  },
  wallet() {
    return [picture('wide', 280, 70, '<path d="M14 18h58a8 8 0 0 1 8 8v32a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8V26a8 8 0 0 1 8-8z" fill="currentColor"/><path d="M12 18l44-13a6 6 0 0 1 8 5v8z" fill="currentColor" opacity=".5"/><path d="M80 34H66a8 8 0 0 0 0 16h14z" fill="#0b1730" opacity=".55"/><g fill="none" stroke="#0b1730" stroke-width="3" stroke-linecap="round"><path d="M18 36q4.500 5 9 0M38 36q4.500 5 9 0M28 50q4 3 8 0"/></g><g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M98 42h12l-12 14h12" opacity=".9"/><path d="M122 24h14l-14 16h14" opacity=".7"/><path d="M150 5h16l-16 18h16" opacity=".5"/></g>')];
  },
  pond() { return [picture('wide', 280, 70, WAVES + '<path d="M118 8h34v13a11 11 0 0 1-11 11h-12a11 11 0 0 1-11-11z" fill="#dbe7f7"/><path d="M152 12h4a6 6 0 0 1 0 12h-5" fill="none" stroke="#dbe7f7" stroke-width="3"/>')]; },
  /* Para kulesinin yanında boyunu tutan zürafalar. */
  tower(a) {
    const coins = picture('coins', 44, 84, Array.from({ length: 14 }, (_, i) => `<rect x="${4 + i * 7 % 5}" y="${78 - i * 5.800}" width="34" height="5" rx="2.500" fill="currentColor" opacity="${i % 2 ? .65 : 1}"/>`).join(''));
    const giraffe = () => picture('giraffe', 40, 84, '<g fill="none" stroke="currentColor" stroke-linecap="round"><path d="M17 46L27 14" stroke-width="6.500"/><path d="M6 52L5 82M11 54v28M18 54v28M22 50l1 32" stroke-width="3.200"/><path d="M3 46L1.500 58M26 8l-1-5M29.500 7V2.500" stroke-width="1.800"/></g><g fill="currentColor"><ellipse cx="13.500" cy="48" rx="11" ry="8"/><ellipse cx="31" cy="10.500" rx="7" ry="3.600" transform="rotate(18 31 10.500)"/></g><g fill="#0b1730" opacity=".45"><circle cx="8" cy="46" r="2.200"/><circle cx="14" cy="51" r="2.400"/><circle cx="18" cy="44.500" r="2"/><circle cx="21" cy="34" r="1.700"/><circle cx="24" cy="24" r="1.500"/><circle cx="31" cy="9.500" r=".9"/></g>');
    return a.count ? [coins, el('span', 'versus', '='), ...some(Array.from({ length: a.count }, giraffe), 5)] : [coins];
  },
  herd(a) { return some(Array.from({ length: Math.min(a.count, 400) }, () => picture('cat', 32, 36, `<g fill="currentColor">${CATSHAPE}${eyes('#0b1730')}</g>`)), 12).map((e, i, all) => { if (i === all.length - 1 && a.count > 12) e.textContent = '+' + (a.count - 12).toLocaleString(LOCALE); return e; }); },
  blackcat() { return [picture('wide', 280, 70, `<circle cx="46" cy="35" r="30" fill="currentColor" opacity=".85"/><g transform="translate(24 6) scale(1.700)" fill="#0a0d1f" color="#0a0d1f">${CATSHAPE}${eyes('#dbe7f7')}</g><g fill="currentColor"><circle cx="120" cy="16" r="2"/><circle cx="158" cy="44" r="2.500"/><circle cx="204" cy="20" r="1.800"/><circle cx="246" cy="50" r="2"/></g>`)]; },
  fireworks() {
    const burst = (x, y, r, n, o) => Array.from({ length: n }, (_, i) => `<path d="M${x} ${y - r * .35}V${y - r}" transform="rotate(${i * 360 / n} ${x} ${y})" opacity="${o}"/>`).join('');
    return [picture('wide', 280, 70, `<g stroke="currentColor" stroke-width="3" stroke-linecap="round">${burst(44, 36, 28, 12, 1)}${burst(122, 28, 20, 10, .7)}${burst(186, 42, 25, 12, .9)}${burst(248, 24, 17, 10, .55)}</g>`)];
  },
  moon() {
    const e = el('span', 'moon');
    e.innerHTML = '<svg viewBox="0 0 280 64" aria-hidden="true"><path d="M44 8A25 25 0 1 0 62 46 21 21 0 0 1 44 8Z" fill="currentColor"/><g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M84 40H96L84 54H96" opacity=".9"/><path d="M106 24H120L106 40H120" opacity=".7"/><path d="M132 6H148L132 24H148" opacity=".5"/></g><g fill="currentColor"><circle cx="180" cy="18" r="2"/><circle cx="214" cy="42" r="2.500"/><circle cx="244" cy="14" r="1.800"/><circle cx="266" cy="34" r="2"/></g></svg>';
    return [e];
  }
};
/* Bilmecenin şıkkı bir harcama türü (anahtarı) ya da bir kayıttır (adı ve logosu). */
const keyOf = o => typeof o === 'string' ? o : o.name, nameOf = o => typeof o === 'string' ? say(CATS[o][0]) : o.name;
/* still: Özet'teki kart; dokununca pencere açıldığı için içindeki soru ve kaydırıcı burada çalışmaz. */
function factNode(tag, f, still) {
  const e = el(tag, 'fact'), big = el('strong', '', f.big), text = el('span', 'say', f.text), [ground, accent] = TONES[f.id];
  e.style.background = ground; e.style.setProperty('--accent', accent); e.dataset.fact = f.id;
  e.append(big, text);
  if (f.live) { big.dataset.live = f.live; big.dataset.cur = f.cur; tick(big); }
  if (f.art) { const box = el('span', 'art ' + f.art.type); box.setAttribute('aria-hidden', 'true'); box.append(...DRAW[f.art.type](f.art)); e.append(box); }
  if (f.guess && !still) {
    const box = el('span', 'guess'); text.setAttribute('role', 'status');
    box.append(...f.guess.options.map(cat => {
      const b = el('button'), key = keyOf(cat); b.type = 'button'; b.append(typeof cat === 'string' ? catBadge(cat) : badge(cat), el('span', '', nameOf(cat)));
      b.onclick = () => {
        for (const x of box.children) { x.disabled = true; x.classList.toggle('right', x.dataset.key === f.guess.right); x.classList.toggle('wrong', x === b && key !== f.guess.right); }
        big.textContent = f.guess.big; text.textContent = say(key === f.guess.right ? 'Bildin! {x}: {m}.' : 'Bilemedin. Doğrusu {x}: {m}.', { x: nameOf(f.guess.options.find(o => keyOf(o) === f.guess.right)), m: f.guess.sum });
      };
      b.dataset.key = key; return b;
    }));
    e.append(box);
  }
  if (f.years && !still) {
    const r = el('input'); r.type = 'range'; r.min = 2; r.max = 30; r.value = 10; r.setAttribute('aria-label', say('Kaç yıl'));
    r.oninput = () => { big.textContent = moneyIn(f.years * r.value, f.cur, 0); text.textContent = inYears(r.value); r.setAttribute('aria-valuetext', big.textContent); };
    e.append(r);
  }
  return e;
}
/* Gece yarısından bu yana, düzenli ödemelerin saniyeye düşen payı. */
function tick(e) {
  const t = new Date(), text = moneyIn(e.dataset.live * ((t - today()) / 1000), e.dataset.cur);
  if (e.textContent !== text) e.textContent = text;
}
setInterval(() => { if (!document.hidden) for (const e of document.querySelectorAll('[data-live]')) tick(e); }, 500);

/* Özet'e her gelişte başka bir bilgi durur, hepsi gösterilmeden aynısına dönülmez; dokununca o bilgi başta olmak üzere hepsi, sekizer sekizer açılır. */
const FACT_BATCH = 8;
const SAYI = KEY + '-sayi';
let factTurn = true, factNow = null; /* factTurn: sıradaki bilgiye geçilecek; sayfa yalnız yeniden çizilirken aynısı kalır */
const gcd = (a, b) => b ? gcd(b, a % b) : a;
/* Sayıyla ortak böleni olmayan adımlarla dolaşınca her bilgi bir kez gelir, ardışık ikisi de listede uzak durur. */
function nextFact(at, count) {
  if (at < 0) return Math.floor(Math.random() * count);
  let step = 5; while (gcd(step, count) > 1) step++;
  return (at + step) % count;
}
function renderFacts(now) {
  const list = arrange(facts(now)), find = () => list.findIndex(f => f.id === factNow);
  if (!factNow) try { factNow = localStorage.getItem(SAYI); } catch {}
  let first = find();
  if (list.length && (factTurn || first < 0)) { first = nextFact(first, list.length); factNow = list[first].id; factTurn = false; try { localStorage.setItem(SAYI, factNow); } catch {} }
  $('fact').hidden = !list.length;
  if (!list.length) return;
  $('factToday').replaceChildren(factNode('span', list[first], true));
  $('factOpen').onclick = () => {
    const rest = [...list.slice(first), ...list.slice(0, first)], more = () => { $('factList').append(...rest.splice(0, FACT_BATCH).map(f => factNode('li', f))); $('factMore').hidden = !rest.length; };
    $('factList').replaceChildren(); more(); $('factMore').onclick = more;
    $('factsDialog').showModal(); $('factsDialog').scrollTop = 0;
  };
}
$('factsClose').onclick = () => $('factsDialog').close();
$('factsDialog').addEventListener('close', () => $('factList').replaceChildren());
