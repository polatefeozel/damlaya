![Damlaya](ekranlar/kapak-1024x500.png)

# Damlaya

**Damlaya damlaya göl olur.** Aboneliklerin, faturaların, taksitlerin ve günlük harcamaların tek yerde; paranın her ay nereye damladığını gör, hiçbir ödemeyi kaçırma. Uygulamada her ödeme bir damla, aylık toplamın da bir göl.

[**Tarayıcıda dene**](https://polatefeozel.github.io/damlaya/dene.html) · [**Android için indir**](../../releases/latest) · [English](#english)

<p>
<img src="ekranlar/tr-1-ozet.png" width="250" alt="Özet: bulutlardan düşen damlalar ve aylık toplamı gösteren göl">
<img src="ekranlar/tr-2-liste.png" width="250" alt="Liste: abonelikler ve faturalar">
<img src="ekranlar/tr-5-harcamalar.png" width="250" alt="Harcamalar: ayın toplamı ve türlere göre dağılımı">
<img src="ekranlar/tr-6-sayilar.png" width="250" alt="Şaşırtan sayılar: ayın harcaması kadar bozuk para kulesi ve tahmin sorusu">
<img src="ekranlar/tr-3-takvim.png" width="250" alt="Takvim: ayın ödeme günleri">
<img src="ekranlar/tr-4-gelecek.png" width="250" alt="Gelecek: geçmiş aylar ve önümüzdeki 6 ayın tahmini">
</p>

## Neler yapar

- **Toplamı gösterir:** aylık tutar, önündeki 30 gün, bir yıl ilerisine kadar ay ay takvim, aylık bütçe ve güne düşen payı
- **Geleceği tahmin eder:** geçmiş ayların ve önündeki 6 ay yan yana; yıl sonuna kadar ne ödeyeceğin
- **Harcamalarını yazar:** market, kahve, ulaşım gibi 16 tür; ay ay toplam, neye ne kadar gittiği, sabit giderlerle yan yana
- **Taksit ve krediyi bilir:** kaç taksit kaldığını gösterir, sonuncusu ödenince toplamdan kendiliğinden düşer
- **Şaşırtır:** haftanın en pahalı günü, tipik harcaman, uyurken biriken ödemeler gibi kendi kayıtlarından çıkan sayılar
- **Ödemeyi takip eder:** "Ödedim" deyince hatırlatma susar, ayın kaç ödemesi kaldığı görünür
- **Hatırlatır:** her kayıt için ayrı ayrı; aynı gün, 1 gün, 3 gün ya da 1 hafta önce
- **Uyarır:** ücretsiz deneme bitmeden ve sözleşme yenilenmeden
- **Karar vermene yardım eder:** "Ya şöyle olsa?" bir şeyden vazgeçince ya da zam gelince ne olacağını gösterir
- **Ayrıntıyı bilir:** tutarı değişen faturalar, ortak ödemelerde kendi payın, fiyat geçmişi
- Türkçe ve İngilizce; lira, dolar ve euro (çevrilmez, her birinin toplamı ayrıdır)

## Kayıtların sende kalır

Hesap, reklam, izleme ve sunucu yok. Kayıtlar telefonunda durur, uygulama internetsiz çalışır. İstediğinde yedek alıp başka telefona taşırsın. Telefonunun kendi yedekleme özelliği açıksa kayıtlar o yedeğe de girebilir.

## Kurulum

1. [Son sürümden](../../releases/latest) `.apk` dosyasını telefonuna indir.
2. Dosyayı aç. Android, mağaza dışından yüklemek için izin isteyebilir ya da uyarı gösterebilir.
3. Yeni sürümü eskisinin üstüne kur, kayıtların kalır.

Android 8 ve üstü içindir. Bu bir deneme sürümüdür; güncellemeler kendiliğinden gelmez, yenisini buradan indirirsin.

## Nasıl yapıldı

Düz HTML, CSS ve JavaScript, kütüphane yok. Android paketi [Capacitor](https://capacitorjs.com) ile hazırlanır; bildirim, paylaşma ve dosya kaydetme telefonun kendi özellikleridir.

| Dosya | Ne yapar |
| --- | --- |
| [`hesap.js`](docs/uygulama/hesap.js) | Tarih, para, yedek denetimi ve hatırlatma hesapları |
| [`sayfalar.js`](docs/uygulama/sayfalar.js) | Özet, Liste, Takvim, Gelecek; göl ve damlalar |
| [`pencereler.js`](docs/uygulama/pencereler.js) | Ekleme, ödeme, ayarlar, yedek ve bütçe |
| [`gelecek.js`](docs/uygulama/gelecek.js) | Geçmiş aylar, 6 aylık tahmin ve grafiği |
| [`harcama.js`](docs/uygulama/harcama.js) | Harcamalar: türler, aylık döküm ve ekleme formu |
| [`istatistik.js`](docs/uygulama/istatistik.js) | Şaşırtan sayıların hesapları ve alt sınırları |
| [`eglence.js`](docs/uygulama/eglence.js) | Şaşırtan sayıların oyunlu olanları: para kulesi, harcama havası, bilmece |
| [`sayilar.js`](docs/uygulama/sayilar.js) | Aynı sayıların çizimleri |
| [`telefon.js`](docs/uygulama/telefon.js) | Bildirim, paylaşma, dosya kaydetme |
| [`ceviri.js`](docs/uygulama/ceviri.js) | Türkçe metinlerin İngilizcesi |
| [`denemeler/`](denemeler/hesap.test.js) | Hesapların otomatik denemeleri: `node --test denemeler/hesap.test.js` |

Birkaç karar:

- Tutarlar kuruş olarak tam sayı tutulur, küsurat hatası oluşmaz.
- Ayın 31'indeki ödeme kısa aylarda son güne çekilir, sonraki uzun ayda yeniden 31'ine döner.
- Yedek yüklenmeden önce her alan denetlenir; bozuk dosya eldeki kayıtlara dokunmaz.
- Harcama tahmini, tam yazılmış ayların ortancasıdır; tek bir pahalı ay tahmini şişirmez.
- Taksit aylık toplama tam, yıl sonuna kadarki tutara yalnız kalan sayısı kadar girer. Kart ekstresi kaydedilmez: karttan yapılan alışveriş zaten harcamalarda yazar, ekstre aynı parayı ikinci kez sayardı.
- İstatistikler az kayıtla konuşmaz: "haftanın en pahalı günü" için en az dört hafta gerekir ve tek bir büyük alışveriş sonucu belirleyemez.
- Animasyonun her karesi yalnızca geçen süreden hesaplanır.

## Sorun ya da öneri

Bir şey çalışmazsa ya da aklına bir fikir gelirse [Issues](../../issues) bölümüne yaz. Telefonunun modelini ve Android sürümünü eklersen bulmak kolaylaşır.

<details>
<summary>Android paketini kendin üretmek istersen</summary>

Node.js, JDK 21 ve Android SDK gerekir. `docs` klasöründeki dosyaları (`sw.js` hariç) `android/www` içine kopyala, sonra `android` klasöründe:

```
npm install
npx cap sync android
cd android
./gradlew assembleDebug
```

</details>

---

## English

**Every drop counts.** Your subscriptions, bills, instalments and daily spending in one place: see where your money goes each month and never miss a payment. Every payment is a drop and your monthly total is a lake. The name comes from a Turkish proverb: *drop by drop, a lake forms.*

[**Try it in your browser**](https://polatefeozel.github.io/damlaya/dene.html) · [**Download for Android**](../../releases/latest)

<p>
<img src="ekranlar/en-1-ozet.png" width="250" alt="Summary: drops falling from clouds into a lake that shows the monthly total">
<img src="ekranlar/en-2-liste.png" width="250" alt="List of subscriptions and bills">
<img src="ekranlar/en-5-harcamalar.png" width="250" alt="Expenses: monthly total by category">
<img src="ekranlar/en-6-sayilar.png" width="250" alt="Surprising numbers: this month's spending as a stack of coins, and a spending weather report">
<img src="ekranlar/en-3-takvim.png" width="250" alt="Calendar with the month's payment days">
<img src="ekranlar/en-4-gelecek.png" width="250" alt="Past months next to an estimate of the next 6">
</p>

- Your monthly total and the next 30 days, a calendar that reaches a year ahead, and a monthly budget with what it leaves you per day
- Past months next to an estimate of the next 6, and what you will pay by the end of the year
- Instalments and bank loans: shows how many payments are left and drops them from your total after the last one
- One-off expenses in 16 categories, with a total for each month, next to your fixed costs
- "Surprising numbers": your most expensive weekday, your spending weather, how tall your month would be as a stack of coins; all from your own entries
- Mark payments as paid and see how many are left this month
- A separate reminder for each entry, plus warnings before free trials end and contracts renew
- "What if?" shows what changes if you cancel something or a price goes up
- Turkish and English; lira, dollars and euros with separate totals
- No account, ads, tracking or server. Your entries stay on your phone and the app works offline. If your phone's own backup is on, they may be included in it.

**Install:** download the `.apk` from the [latest release](../../releases/latest) and open it on Android 8 or later. Android may ask for permission or show a warning because it comes from outside the store. This is a test version and does not update itself.

**How it's built:** plain HTML, CSS and JavaScript with no libraries, packaged for Android with Capacitor. The code is in [`docs/uygulama`](docs/uygulama); date, money and reminder calculations have automated tests (`node --test denemeler/hesap.test.js`).

**Problems or ideas:** open an [issue](../../issues) with your phone model and Android version.

---

## Lisans / License

[MIT](LICENSE) © 2026 Polat Efe Özel

Yazı tipi / Typeface: [Barlow](https://github.com/jpt/barlow), SIL Open Font License 1.1 ([metin / text](docs/yazi-tipi-lisansi.txt)).

Servis simgeleri sadeleştirilmiş çizimlerdir; adlar ve markalar sahiplerine aittir. Service icons are simplified drawings; names and trademarks belong to their owners.
