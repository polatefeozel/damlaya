/* Bilinen servislerin simgeleri ve kullanıcının seçtiği logo. */
'use strict';
/* Bilinen servisler: [ad kalıbı, zemin, çizim, vurgu rengi]. Çizimler sadeleştirilmiş, dosyanın içinde durur;
   hiçbir abonelik adı internete gönderilmez. Listede olmayanlara formdan logo eklenebilir. */
const CREAM = '#dbe7f7';
const word = (text, color = CREAM) => {
  const size = Math.min(13, 30 / text.length);
  return `<text x="12" y="${12 + size * .36}" text-anchor="middle" font-family="Bahnschrift, Segoe UI, sans-serif" font-weight="700" font-size="${size}" fill="${color}">${text}</text>`;
};
const line = (d, w, color = CREAM) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const solid = (d, color = CREAM) => `<path d="${d}" fill="${color}"/>`;
const PLAY = 'M9.5 7.5v9l7.5-4.5z';
const CAP = solid('M12 5l10 4.500L12 14 2 9.500z') + solid('M6.500 12.800v3.500c1.500 1.400 3.400 2.200 5.500 2.200s4-.8 5.500-2.200v-3.500L12 15.300z') + line('M20.300 10.300v5', 1.3);
const LAPTOP = solid('M6.500 5h11A1.500 1.500 0 0 1 19 6.500V15H5V6.500A1.500 1.500 0 0 1 6.500 5z') + solid('M7 7h10v6H7z', '#38507a') + solid('M2.800 16.300h18.400v.7a2 2 0 0 1-2 2H4.800a2 2 0 0 1-2-2z');
const CARD = ['#3a5a9b', `<rect x="3.500" y="6" width="17" height="12.500" rx="2.200" fill="${CREAM}"/>` + solid('M3.500 9h17v2.600h-17zM6 14.300h4.500v1.500H6z', '#3a5a9b'), '#6f93dc'];
const BRANDS = [
  [/netflix/, '#160506', solid('M7 4h3.5v16H7zM13.5 4H17v16h-3.5z', '#b1060f') + solid('M7 4h3.5L17 20h-3.5z', '#f01420'), '#e50914'],
  [/spotify/, '#1ed760', line('M5.8 9c4.2-1.3 9-.8 12.5 1.2', 2.1, '#121212') + line('M6.6 12.6c3.6-1 7.4-.6 10.4 1.2', 1.8, '#121212') + line('M7.4 16c2.9-.7 5.8-.4 8.2 1', 1.5, '#121212')],
  [/(youtube|yt) ?music/, '#ff0033', `<circle cx="12" cy="12" r="7.6" fill="none" stroke="${CREAM}" stroke-width="1.5"/>` + solid('M10 8.6v6.8l5.6-3.4z')],
  [/youtube|\byt\b/, '#26272b', `<rect x="2.5" y="5.5" width="19" height="13" rx="4" fill="#ff0033"/>` + solid('M10 9v6l5.2-3z'), '#ff0033'],
  [/amazon ?music/, '#25d1da', word('music', '#0c2326')],
  [/prime|amazon/, '#0f79af', `<text x="12" y="11.5" text-anchor="middle" font-family="Segoe UI, sans-serif" font-weight="700" font-size="7" fill="${CREAM}">prime</text>` + line('M5.5 14.2c4 3 8.700 3 12.300.6M16 13.900l2.500.2-.6 2.400', 1.3), '#00a8e1'],
  [/disney/, '#0c1f63', word('D+'), '#4a74f0'],
  [/\bhbo\b|\bmax\b|blu ?tv/, '#1b1030', word('HBO'), '#8b5cf6'],
  [/exxen/, '#191919', word('exxen', '#ffce00'), '#ffce00'],
  [/\bgain\b/, '#151515', word('GAİN', '#ff4d3d'), '#ff4d3d'],
  [/\btod\b|bein/, '#4b1a8c', word('TOD'), '#8f4be8'],
  [/s ?sport/, '#0b2a5b', word('S+'), '#3f7fe0'],
  [/tabii/, '#0d3b2e', word('tabii', '#35e0a1'), '#35e0a1'],
  [/mubi/, '#14213d', word('MUBI'), '#5b7fd6'],
  [/apple ?music/, '#fa2d48', line('M9.300 16.800V7.400l8-1.700v9.300', 1.7) + `<ellipse cx="7.500" cy="16.900" rx="2.300" ry="1.900" fill="${CREAM}"/><ellipse cx="15.500" cy="15.100" rx="2.300" ry="1.900" fill="${CREAM}"/>`],
  [/apple ?tv/, '#101012', word('tv+'), '#9a9ca3'],
  [/icloud/, '#3693f3', solid('M7.500 18a4 4 0 0 1-.6-7.950 5.500 5.500 0 0 1 10.500-1A4.500 4.500 0 0 1 17 18z')],
  [/microsoft|office|\b365\b|onedrive/, '#26272b', solid('M5 5h6.500v6.500H5z', '#f25022') + solid('M12.500 5H19v6.500h-6.500z', '#7fba00') + solid('M5 12.500h6.500V19H5z', '#00a4ef') + solid('M12.500 12.500H19V19h-6.500z', '#ffb900'), '#00a4ef'],
  [/xbox|game ?pass/, '#107c10', word('X')],
  [/playstation|ps ?plus|\bpsn?\b/, '#0064c8', word('PS')],
  [/steam/, '#17334d', word('steam'), '#4a9bd4'],
  [/gemini/, '#1f2747', solid('M12 3c.8 5.200 3.800 8.200 9 9-5.200.8-8.200 3.800-9 9-.8-5.200-3.800-8.200-9-9 5.200-.8 8.200-3.800 9-9z', '#7aa7ff'), '#5b8cff'],
  [/google/, '#4285f4', word('G')],
  [/chat ?gpt|open ?ai/, '#10a37f', word('GPT')],
  [/claude|anthropic/, '#d97757', Array.from({ length: 6 }, (_, i) => `<g transform="rotate(${i * 30} 12 12)">${line('M12 4.500v15', 1.7)}</g>`).join('')],
  [/canva/, '#7d2ae8', word('Canva')],
  [/adobe|photoshop|creative cloud/, '#eb1000', solid('M9.400 5H3.500v14zM14.600 5h5.900v14zM12 10.200l3.700 8.800h-2.500l-1.100-2.800H9.400z')],
  [/figma/, '#1e1e20', solid('M12 3H9a3 3 0 0 0 0 6h3z', '#f24e1e') + solid('M12 3h3a3 3 0 0 1 0 6h-3z', '#ff7262') + solid('M12 9H9a3 3 0 0 0 0 6h3z', '#a259ff') + '<circle cx="15" cy="12" r="3" fill="#1abcfe"/>' + solid('M9 15h3v3a3 3 0 1 1-3-3z', '#0acf83'), '#a259ff'],
  [/dropbox/, '#0061ff', solid('M7.500 4L3 6.900l4.500 2.900L12 6.900zM16.500 4L12 6.900l4.500 2.900L21 6.900zM3 12.700l4.500 2.900 4.500-2.900-4.500-2.900zM16.500 9.800L12 12.700l4.500 2.900 4.500-2.900zM7.500 16.700l4.500 2.900 4.500-2.900-4.500-2.900z')],
  [/tidal/, '#0c0c0e', solid('M6 6l3 3-3 3-3-3zM12 6l3 3-3 3-3-3zM18 6l3 3-3 3-3-3zM12 12l3 3-3 3-3-3z'), '#9a9ca3'],
  [/deezer/, '#a238ff', word('deezer')],
  [/fizy/, '#ffc900', word('fizy', '#1d2a5c')],
  [/twitch/, '#9146ff', line('M6 4.500h13v8.500l-3.500 3.500H12l-3 3v-3H5V7z', 1.6) + line('M11.300 8.500v3.500M15.200 8.500v3.500', 1.6)],
  [/discord/, '#5865f2', word('D')],
  [/telegram/, '#29a9ea', solid('M4 11.600L19.500 5.400 17 18.600l-4.800-3.600-2.500 2.400-.4-4 7-5.600-8.800 5.400z')],
  [/linkedin/, '#0a66c2', word('in')],
  [/twitter|^x( (premium|blue).*)?$/, '#0c0c0e', line('M5.500 5h3.300l9.700 14h-3.300z', 1.4) + line('M18 5l-5.300 6M10.700 13.300L6 19', 1.5), '#9a9ca3'],
  [/notion/, '#e9dfc0', word('N', '#1b1b1b'), '#cfc6a8'],
  [/github|copilot/, '#24292f', word('GH'), '#8b949e'],
  [/duolingo/, '#58cc02', word('duo', '#173800')],
  [/strava/, '#fc4c02', solid('M10.300 3.500l5.200 10.300h-3l-2.200-4.300-2.200 4.300H5zM14 20.500l-3.200-6.300h2.100l1.100 2.100 1.100-2.100h2.100z')],
  [/turkcell/, '#ffc900', word('T', '#1d2a5c')],
  [/vodafone/, '#e60000', word('V')],
  [/turk telekom/, '#0a4ea2', word('TT'), '#2f86ea'],
  [/getir/, '#5d3ebc', word('getir', '#ffd300')],
  [/trendyol/, '#f27a1a', word('TY')],
  [/hepsiburada/, '#ff6000', word('hb')],
  [/yemek ?sepeti/, '#fa0050', word('ys')],
  /* Fatura simgeleri: marka adı geçiyorsa yukarıdaki logo öne geçer. */
  [/\bkira(si|m)?\b|\brent\b|mortgage|konut kredi/, '#8a5a2b', solid('M12 4.500l8 7h-2.200V19h-4v-4.500h-3.600V19h-4v-7.500H4z'), '#c98a4b'],
  [/aidat|apartman|\bsite\b/, '#5b6472', solid('M6 4h12v16h-4.500v-3.500h-3V20H6z') + solid('M8.500 6.500h2v2h-2zM13.500 6.500h2v2h-2zM8.500 11h2v2h-2zM13.500 11h2v2h-2z', '#5b6472'), '#8d99ab'],
  [/elektrik|electric/, '#c77700', solid('M13.500 3L6 13.500h5L10 21l8-11h-5.200z'), '#ff9f1c'],
  [/dogal ?gaz|\bgaz\b|igdas|\bgas\b/, '#c2410c', solid('M12.300 3c.6 3.600 5.200 5.700 5.200 10.700a5.500 5.500 0 0 1-11 0c0-2.500 1.300-4 2.600-5.300.2 1.500.8 2.300 1.700 2.700C10.600 8.200 10.900 5.300 12.300 3z'), '#fb6a2c'],
  [/\bsu(yu)?\b|iski|\baski\b|\bwater\b/, '#1677b8', solid('M12 3.500c3 4 5.500 7 5.500 10.300a5.500 5.500 0 0 1-11 0C6.500 10.500 9 7.500 12 3.500z'), '#38a7ee'],
  [/internet|wifi|fiber/, '#0f766e', line('M4.500 10.200a10.800 10.800 0 0 1 15 0M7.200 13.200a6.900 6.900 0 0 1 9.600 0', 2) + `<circle cx="12" cy="17" r="1.900" fill="${CREAM}"/>`, '#2dbdb0'],
  [/telefon|\bhat\b|\bgsm\b|\bphone\b/, '#4d5bb0', `<rect x="7.500" y="3.500" width="9" height="17" rx="2.200" fill="${CREAM}"/>` + solid('M9 6.300h6v10H9z', '#4d5bb0'), '#7c8bec'],
  [/abonman|akbil|(istanbul|ankara|izmirim|kent|bursa) ?kart|ulasim|otobus|\bmetro\b|marmaray|\b(bus|transit)\b/, '#0e7490', solid('M7.5 4h9A2.500 2.500 0 0 1 19 6.500V17a1 1 0 0 1-1 1h-.500v1.500a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1V18h-5v1.500a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1V18H6a1 1 0 0 1-1-1V6.500A2.500 2.500 0 0 1 7.500 4z') + solid('M7 7h10v5.500H7z', '#0e7490') + '<circle cx="8.200" cy="15.200" r="1.100" fill="#0e7490"/><circle cx="15.800" cy="15.200" r="1.100" fill="#0e7490"/>', '#22b8d6'],
  [/sigorta|kasko|dask|insurance/, '#3f7d3a', solid('M12 3.500l7 2.500v5.500c0 4.300-2.900 7.400-7 9-4.100-1.600-7-4.700-7-9V6z'), '#69bd62'],
  /* Taksit ve kredi simgeleri. */
  [/ogrenim|\bkyk\b|student/, '#1f5fa8', CAP, '#5b97dd'],
  [/tasit|\baraba\b|\b(car|auto) (loan|instal)/, '#3b6b8f', solid('M6.500 6h11l2 5H4.500z') + solid('M3.500 11.500h17V17h-1v1.500h-3V17h-9v1.500h-3V17h-1z') + solid('M7.600 7.500h8.800l1 3H6.600zM5.500 13h2.800v1.700H5.500zM15.700 13h2.800v1.700h-2.800z', '#3b6b8f'), '#6fa5cc'],
  [/beyaz esya|buzdolabi|(camasir|bulasik) makine|appliance/, '#4f6d7a', `<rect x="5" y="3.500" width="14" height="17" rx="2" fill="${CREAM}"/><circle cx="12" cy="13.500" r="4.300" fill="#4f6d7a"/><circle cx="12" cy="13.500" r="2.300" fill="${CREAM}"/>` + solid('M7 5.500h4v1.500H7z', '#4f6d7a'), '#86aab9'],
  [/mobilya|koltuk|furniture/, '#8a5a2b', solid('M6 6.500h12a1.500 1.500 0 0 1 1.500 1.500v2a2.500 2.500 0 0 0-2.500 2.500v1H7v-1A2.500 2.500 0 0 0 4.500 10V8A1.500 1.500 0 0 1 6 6.500z') + solid('M2.500 12.500a1.700 1.700 0 0 1 3.400 0V15h12.200v-2.500a1.700 1.700 0 0 1 3.400 0V18.500h-2V20h-2v-1.500h-11V20h-2v-1.500h-2z'), '#c98a4b'],
  [/bilgisayar|laptop|computer/, '#38507a', LAPTOP, '#6d8dc4'],
  [/kredi ?kart|kart taksi|credit ?card|card instal/, ...CARD],
  [/kredi|\bloan\b/, '#2f6a5e', solid('M12 3.500l8.500 4.700V10h-17V8.200z') + solid('M5.300 11.300h2.400V16H5.300zM10.800 11.300h2.400V16h-2.400zM16.300 11.300h2.400V16h-2.400zM3.500 17.300h17v2.400h-17z'), '#5fae9d']
];
const plain = memo(name => name.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').trim());
const brandOf = name => BRANDS.find(b => b[0].test(plain(name)));
const lookOf = s => brandOf(s.name) || (s.count ? [null, ...CARD] : undefined); /* adı tanınmayan taksit kart simgesi alır */
function tintOf(s) {
  if (s.logo) return s.color;
  const b = lookOf(s);
  return b ? b[3] || b[1] : '';
}
function badge(s) {
  const e = el('span', 'badge'), b = lookOf(s);
  e.setAttribute('aria-hidden', 'true');
  if (s.logo) {
    const img = el('img'); img.src = s.logo; img.alt = '';
    e.style.background = 'var(--raised)'; e.append(img);
  } else if (b) {
    e.style.background = b[1];
    e.innerHTML = '<svg viewBox="0 0 24 24">' + b[2] + '</svg>'; /* yalnız yukarıdaki sabit çizimler */
  } else e.textContent = ([...s.name.trim()][0] || '?').toLocaleUpperCase(LOCALE);
  return e;
}

/* Seçilen resmi 96 piksele küçültür, en baskın canlı rengini bulur. */
async function readLogo(file) {
  const url = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(file); });
  const img = new Image(); img.src = url; await img.decode();
  const w = img.naturalWidth || 96, h = img.naturalHeight || 96, k = 96 / Math.max(w, h);
  const c = document.createElement('canvas'); c.width = c.height = 96;
  const g = c.getContext('2d', { willReadFrequently: true });
  const put = () => g.drawImage(img, (96 - w * k) / 2, (96 - h * k) / 2, w * k, h * k);
  put();
  /* Zemini dolu dikdörtgen logolarda boş kalan kenarı logonun kendi zemin rengiyle doldur. */
  const edge = g.getImageData(Math.ceil((96 - w * k) / 2) + 1, Math.ceil((96 - h * k) / 2) + 1, 1, 1).data;
  if (edge[3] > 250) { g.fillStyle = `rgb(${edge[0]} ${edge[1]} ${edge[2]})`; g.fillRect(0, 0, 96, 96); put(); }
  const px = g.getImageData(0, 0, 96, 96).data, bins = new Map();
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] < 128) continue;
    const rgb = [px[i], px[i + 1], px[i + 2]], hi = Math.max(...rgb), lo = Math.min(...rgb);
    const weight = hi < 90 ? 0 : (hi - lo) / hi; /* gri, siyah ve beyaz sayılmaz */
    if (weight < .25) continue;
    const key = rgb.map(v => v >> 5).join(), b = bins.get(key) || [0, 0, 0, 0];
    rgb.forEach((v, j) => { b[j] += v * weight; }); b[3] += weight; bins.set(key, b);
  }
  const top = [...bins.values()].sort((a, b) => b[3] - a[3])[0];
  const color = top ? '#' + top.slice(0, 3).map(v => Math.round(v / top[3]).toString(16).padStart(2, '0')).join('') : '#9a9ca3';
  return { logo: c.toDataURL('image/png'), color };
}
