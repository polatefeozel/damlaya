/* Telefonun kendi özellikleri: dosya kaydetme, paylaşma, bildirim, geri tuşu. */
'use strict';
/* Android uygulamasının içindeysek telefonun kendi özellikleri. */
const phone = () => window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform() ? Capacitor.Plugins || {} : null;
async function saveFile(name, text, type) {
  const p = phone();
  await p.Filesystem.writeFile({ path: name, data: text, directory: 'CACHE', encoding: 'utf8' });
  return (await p.FileSave.save({ name, type })).saved;
}
if (phone() && phone().FileSave) { $('backupSend').hidden = false; $('file').accept = ''; } /* WhatsApp'tan gelen yedeğin türü farklı olabilir */
/* Telefonda paylaşma penceresini açar (Drive, e-posta, Dosyalar), bilgisayarda indirir. Vazgeçilirse false döner. */
async function giveFile(name, text, type) {
  const p = phone();
  if (p && p.Filesystem && p.Share) {
    try {
      const { uri } = await p.Filesystem.writeFile({ path: name, data: text, directory: 'CACHE', encoding: 'utf8' });
      await p.Share.share({ title: name, files: [uri] }); return true;
    } catch { return false; }
  }
  const file = new File([text], name, { type });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return true; }
    catch (e) { if (e.name === 'AbortError') return false; } /* bu tür paylaşılamıyorsa indir */
  }
  const url = URL.createObjectURL(file), a = el('a');
  a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

/* Hatırlatma: Android uygulamasında telefon tam gününde bildirir. Tarayıcıdan yüklenen sürümde liste saklanır,
   sw.js uygun bulduğunda bakar. İkisi de yoksa seçenek görünmez, takvime aktarma kalır. */
const HABER = KEY + '-haber';
const webRemind = () => 'serviceWorker' in navigator && 'Notification' in window && 'PeriodicSyncManager' in window && matchMedia('(display-mode: standalone)').matches;
const canRemind = () => { const p = phone(); return p ? !!p.LocalNotifications : webRemind(); };
const reminding = () => { try { return localStorage.getItem(HABER) === '1'; } catch { return false; } };
let remindTimer = 0, remindJob = Promise.resolve();
/* Kayıt, tutar ya da dil değişince eski liste silinir, yenisi kurulur; işler sırayla yapılır ki çift kurulmasın. */
function syncReminders() {
  if (!canRemind()) return;
  clearTimeout(remindTimer);
  remindTimer = setTimeout(() => { remindJob = remindJob.then(writeReminders).catch(() => {}); }, 400);
}
async function writeReminders() {
  const list = reminding() ? reminders(new Date()) : [], p = phone();
  if (p) {
    const old = await p.LocalNotifications.getPending();
    if (old.notifications.length) await p.LocalNotifications.cancel({ notifications: old.notifications.map(n => ({ id: n.id })) });
    if (list.length) await p.LocalNotifications.schedule({ notifications: list.map((x, i) => ({ id: i + 1, title: x.title, body: x.body, isExactNotification: false, schedule: { at: x.at, allowWhileIdle: true } })) });
  } else await (await caches.open('hatirlatma')).put('hatirlatma.json', new Response(JSON.stringify(list)));
}
async function askReminders() {
  const p = phone();
  if (p) return (await p.LocalNotifications.requestPermissions()).display === 'granted';
  if (await Notification.requestPermission() !== 'granted') return false;
  await (await navigator.serviceWorker.ready).periodicSync.register('odeme', { minInterval: 12 * 36e5 });
  return true;
}
/* Android'in geri tuşu: önce açık pencereyi kapatır, sonra Özet'e döner, en son uygulamadan çıkar. */
if (phone() && phone().App) phone().App.addListener('backButton', () => {
  const open = [...document.querySelectorAll('dialog[open]')].pop();
  if (open) open.close();
  else if (pageNow() !== 'ozet') location.hash = 'ozet';
  else phone().App.exitApp();
});
/* Android uygulamasında ilk ödeme eklenince bir kez kendisi sorar: neye izin verdiği o an belli olur.
   İzin istemeyen eski Android'lerde sorulmadan açılır. */
let offering = false;
function offerReminders() {
  let asked = '0'; try { asked = localStorage.getItem(HABER); } catch {}
  if (offering || asked !== null || !phone() || !canRemind() || !active().some(s => leadOf(s) >= 0)) return;
  offering = true;
  setTimeout(async () => {
    toast(say('İzin verirsen ödemeden önce haber veririm.'));
    const on = await askReminders().catch(() => null);
    offering = false; hideToast();
    if (on === null) return;
    try { localStorage.setItem(HABER, on ? '1' : '0'); } catch {}
    $('remind').checked = on; syncReminders();
  }, 2600);
}
$('remindRow').hidden = !canRemind();
/* Kaydın kendi hatırlatması. Hatırlatmalar bütünüyle kapalıyken "Kapalı" görünür; dokunulmadıkça kayıttaki değer değişmez. */
let leadPicked = false;
function showLead(s) {
  let asked = null; try { asked = localStorage.getItem(HABER); } catch {}
  leadPicked = false; $('leadNote').textContent = '';
  $('leadRow').hidden = !canRemind();
  $('lead').value = asked === '0' ? -1 : s ? leadOf(s) : 1;
}
$('lead').onchange = async () => {
  const box = $('lead');
  leadPicked = true; $('leadNote').textContent = '';
  let asked = null; try { asked = localStorage.getItem(HABER); } catch {}
  if (box.value === '-1' || asked !== '0') return;
  box.disabled = true; const on = await askReminders().catch(() => false); box.disabled = false;
  if (!on) { leadPicked = false; box.value = -1; $('leadNote').textContent = say('Bildirim izni verilmedi. Telefonunun ayarlarından açabilirsin.'); return; }
  try { localStorage.setItem(HABER, '1'); } catch {}
  $('remind').checked = true; syncReminders();
  $('leadNote').textContent = active().some(s => s !== editing && leadOf(s) >= 0) ? say('Hatırlatmalar açıldı. Öteki kayıtların için de haber gelir.') : '';
};
$('remind').checked = reminding();
$('remind').onchange = async e => {
  const box = e.target; let on = box.checked;
  $('remindNote').textContent = '';
  if (on) { box.disabled = true; on = await askReminders().catch(() => false); box.disabled = false; if (!on) $('remindNote').textContent = say('Bildirim izni verilmedi. Telefonunun ayarlarından açabilirsin.'); }
  box.checked = on;
  try { localStorage.setItem(HABER, on ? '1' : '0'); } catch {}
  syncReminders();
};
