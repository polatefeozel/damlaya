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

- **Toplamı gösterir:** Ayda ortalama ne ödediğini, önümüzdeki 30 günü ve bütçenden ne kaldığını tek bakışta görürsün. Bütçe belirlersen güne ne kadar düştüğünü de söyler.
- **Takvimde gösterir:** Hangi gün ne ödeyeceğini ay ay, bir yıl sonrasına kadar görürsün.
- **Geleceği tahmin eder:** Geçmiş aylarınla önümüzdeki 6 ayın tahminini yan yana koyar, yıl sonuna kadar yaklaşık ne ödeyeceğini söyler.
- **Harcamalarını toplar:** Market, kahve, ulaşım gibi 16 türde yazdığın harcamaları ay ay toplar ve paranın en çok neye gittiğini gösterir.
- **Taksitleri ve krediyi takip eder:** Kaç taksit kaldığını gösterir. Son taksit ödenince kaydı aylık toplamdan kendiliğinden çıkarır.
- **Ödemeleri takip eder:** "Ödedim" dediğin ödeme için artık hatırlatma gelmez. Bu ay kaç ödemen kaldığını da görürsün.
- **Hatırlatır:** Ne zaman haber vereceğini her kayıt için ayrı seçersin: ödeme günü, 1 gün, 3 gün ya da 1 hafta önce.
- **Önceden uyarır:** Ücretsiz deneme bitmeden ve sözleşmen yenilenmeden haber verir.
- **Karar vermene yardım eder:** "Ya şöyle olsa?" bölümü, bir şeyden vazgeçersen ya da zam gelirse toplamının nasıl değişeceğini gösterir.
- **Şaşırtır:** Kayıtlarından eğlenceli bilgiler çıkarır: haftanın en pahalı günü, uyurken biriken ödemeler, bu ayki harcamanın bozuk paradan kaç metrelik kule edeceği gibi.
- **Ayrıntıları hesaba katar:** Tutarı her ay değişen faturaları, ortak ödemelerde yalnız senin payını ve eski fiyatları bilir.
- **İki dilde ve üç para biriminde çalışır:** Türkçe ve İngilizce kullanabilirsin. Lira, dolar ve euro birbirine çevrilmez, her birinin toplamı ayrı görünür.

## Kayıtların sende kalır

Hesap açman gerekmez. Reklam, izleme ya da kayıtlarını toplayan bir sunucu yok. Kayıtların telefonunda durur ve uygulama internetsiz de çalışır. İstediğin zaman yedek alıp kayıtlarını başka bir telefona taşıyabilirsin. Telefonunun kendi yedekleme özelliği açıksa kayıtların o yedeğe de girebilir. Ayrıntılar [gizlilik politikasında](https://polatefeozel.github.io/damlaya/gizlilik.html).

## Kurulum

1. [Son sürümden](../../releases/latest) `.apk` dosyasını telefonuna indir.
2. Dosyayı aç. Android, uygulama mağaza dışından geldiği için izin isteyebilir ya da uyarı gösterebilir.
3. Yeni bir sürüm çıkınca eskisini silmeden üstüne kur; kayıtların kalır.

Android 8 ve üstünde çalışır. Bu bir deneme sürümüdür; kendiliğinden güncellenmez, yeni sürümleri buradan indirirsin.

## Nasıl yapıldı

Uygulama düz HTML, CSS ve JavaScript ile yazıldı; arayüzde ve hesaplarda hazır kütüphane kullanılmadı. Android paketi [Capacitor](https://capacitorjs.com) ve onun resmî eklentileriyle hazırlanır. Yedeği telefonda seçilen yere kaydeden küçük bölüm Java ile yazıldı.

| Dosya | Ne yapar |
| --- | --- |
| [`hesap.js`](docs/uygulama/hesap.js) | Tarih, para, yedek denetimi ve hatırlatma hesapları |
| [`sayfalar.js`](docs/uygulama/sayfalar.js) | Özet, Liste, Takvim, Gelecek; göl ve damlalar |
| [`pencereler.js`](docs/uygulama/pencereler.js) | Ekleme, ödeme, ayarlar, yedek ve bütçe |
| [`gelecek.js`](docs/uygulama/gelecek.js) | Geçmiş aylar, 6 aylık tahmin ve grafiği |
| [`harcama.js`](docs/uygulama/harcama.js) | Harcamalar: türler, aylık döküm ve ekleme formu |
| [`istatistik.js`](docs/uygulama/istatistik.js) | Şaşırtan sayıların hesapları ve her biri için gereken en az kayıt |
| [`eglence.js`](docs/uygulama/eglence.js) | Şaşırtan sayıların eğlenceli olanları: para kulesi, harcama havası, bilmece |
| [`sayilar.js`](docs/uygulama/sayilar.js) | Şaşırtan sayıların çizimleri |
| [`telefon.js`](docs/uygulama/telefon.js) | Bildirim, paylaşma, dosya kaydetme |
| [`ceviri.js`](docs/uygulama/ceviri.js) | Türkçe metinlerin İngilizcesi |
| [`FileSavePlugin.java`](android/android/app/src/main/java/app/damlaya/FileSavePlugin.java) | Android'de dosyayı seçilen yere kaydetme |
| [`denemeler/`](denemeler/hesap.test.js) | Hesapların otomatik denemeleri: `node --test denemeler/hesap.test.js` |

Kodu yazarken verilen birkaç karar:

- Tutarlar kuruş cinsinden tam sayı olarak tutulur, böylece küsurat hatası oluşmaz.
- Ayın 31'indeki ödeme, kısa aylarda ayın son gününe çekilir; 31 çeken aylarda yeniden 31'inde görünür.
- Yedek yüklenmeden önce her alan denetlenir; bozuk bir dosya mevcut kayıtları değiştirmez.
- Harcama tahmini, baştan sona yazılmış ayların ortancasıdır (medyan); tek bir pahalı ay tahmini şişirmez.
- Taksitin aylık tutarı toplama eklenir; yıl sonu hesabına ise yalnız kalan taksitler girer. Kredi kartı ekstresi ayrıca kaydedilmez, çünkü karttan yapılan alışverişler zaten harcamalarda durur; ekstre aynı parayı ikinci kez saydırırdı.
- Yeterli kayıt yoksa istatistik gösterilmez: "haftanın en pahalı günü" için en az dört hafta gerekir ve tek bir büyük alışveriş sonucu belirleyemez.
- Animasyonlar geçen süreye göre ilerler; yavaş bir telefonda da aynı sürede tamamlanır.

## Sorun ya da öneri

Bir şey çalışmazsa ya da aklına bir fikir gelirse [Issues](../../issues) bölümüne yaz. Telefonunun modelini ve Android sürümünü de yazarsan sorunu bulmak kolaylaşır.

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
- No account, ads, tracking or server. Your entries stay on your phone and the app works offline. If your phone's own backup is on, they may be included in it. See the [privacy policy](https://polatefeozel.github.io/damlaya/gizlilik.html#en).

**Install:** download the `.apk` from the [latest release](../../releases/latest) and open it on Android 8 or later. Android may ask for permission or show a warning because it comes from outside the store. This is a test version and does not update itself.

**How it's built:** the interface and calculations are plain HTML, CSS and JavaScript with no libraries. The Android package uses Capacitor and its official plugins, plus a small piece of Java that saves backups where you choose. The code is in [`docs/uygulama`](docs/uygulama); date, money and reminder calculations have automated tests (`node --test denemeler/hesap.test.js`).

**Problems or ideas:** open an [issue](../../issues) with your phone model and Android version.

---

## Lisans / License

[MIT](LICENSE) © 2026 Polat Efe Özel

Yazı tipi / Typeface: [Barlow](https://github.com/jpt/barlow), SIL Open Font License 1.1 ([metin / text](docs/yazi-tipi-lisansi.txt)).

Servis simgeleri sadeleştirilmiş çizimlerdir; adlar ve markalar sahiplerine aittir. Service icons are simplified drawings; names and trademarks belong to their owners.
