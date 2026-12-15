# Doçentlik Defteri

Geliştiren: **Ali Eren Demir**

Sosyal, Beşeri ve İdari Bilimler temel alanında doçentliğe başvuracak araştırmacılar için puan defteri. Eserler tek tek yazılır ya da içe aktarılır, uygulama ÜAK Doçentlik Başvuru Şartları **Tablo 11** metnine göre puanı, tavanları ve zorunlu koşulları hesaplar. Üyelik yoktur, veriler yalnızca telefonda kalır.

Bu klasör derleme gerektirmeyen bir PWA'dır (HTML, CSS, JavaScript modülleri). Şimdilik `sosyoloji` deposunun `claude/docentlik-hesaplama` dalında duruyor ve `app/` dışında olduğu için Sosyoloji Cebimde yayınına karışmaz.

## Neler var

- **Özet:** toplam puan (100) ve doktora sonrası puan (90, 3. madde hariç) göstergeleri, bütün zorunlu koşulların ✓/✗ listesi, maddelere göre puan tablosu, tavanı aşan maddeler, puana girmeyen kayıtlar ve nedenleri, yazdırma/PDF.
- **Eserler:** maddeye göre süzme, her kaydın bendi ve puanı (ör. `30 ÷ 2 = 15`), doktora öncesi/sonrası ve tezden rozetleri, onay bekleyenler.
- **Ekle:** makale, kitap, kitap bölümü, ansiklopedi maddeleri, bildiri, atıf, danışmanlık, proje, patent, ödül, editörlük ve 13. madde kayıtları. Form, kaydın hangi maddeye ve bende düştüğünü anında gösterir. Tezden üretilen yayınlar kendiliğinden 3. maddeye gider.
- **Aktar:** ORCID, OpenAlex, DergiPark/DOI listesi, Google Scholar (BibTeX, RIS, CSV), Excel/CSV ve Doçentlik Bilgi Sistemi ekran görüntüsü.
- **Profil:** doktora yılı, bilim alanı, yabancı uyruk/denklik seçeneği, eğitim-öğretim bilgisi, JSON yedek alma ve geri yükleme, CSV dışa aktarma, verileri silme.
- **Hakkında:** geliştirici, diğer uygulamalar, gizlilik.

## Puanlama kuralları (Tablo 11)

`js/motor.js` dosyası tarayıcıdan bağımsızdır ve şu kuralları uygular:

- Çok yazarlı yayınlarda puan yazar sayısına eşit bölünür. Patentte kişi sayısına bölünür. Eş danışman yarı puan alır.
- Her kayıt tek bir maddede puanlanır. Tezden üretilen yayınlar yalnızca 3. maddede sayılır.
- Tavanlar: 3. madde 20 (g+h en çok 5), 4. madde 20 (c+d en çok 5), atıf 10, danışmanlık 10, proje 20, bilimsel toplantı 10, eğitim-öğretim 6, ödül 25, editörlük 4, diğer 20.
- Aynı kitaptan bir bölüm, aynı toplantıdan bir çalışma puanlanır. Aynı ansiklopedideki üç ya da daha çok madde bir bölüm sayılır. Ders kitabı puanlanmaz.
- Zorunluluklar: toplam 100, doktora sonrası 90 (3. madde hariç), 1. maddede doktora sonrası a-d'den 10 puan, 2. maddede doktora sonrası TR Dizin'de farklı dergilerde üçü tek yazarlı beş makale (alternatif: 1a/1b'den biri tek yazarlı üç yayın, yabancı uyruklular için 1a-c), 3. maddede en az bir yayın (a-h), 4. maddede doktora sonrası bir kitap ya da farklı kitaplarda iki bölüm, atıf ve bilimsel toplantıda doktora sonrası 5'er puan, eğitim-öğretimde 2 puan, iletişim alanlarında 13. maddenin c-e bentlerinden 10 puan.
- Tavanlı maddelerde doktora sonrası eserler önce sayılır, çünkü beyan edilecek eserleri aday seçer.

Yoruma açık iki nokta ihtiyatlı biçimde uygulanır: ulusal makale koşulunun alternatif yolu da doktora sonrası yayınlarla aranır, 1. maddedeki 10 puan yazar sayısına bölünmüş puan olarak hesaplanır.

## Veri kaynakları: neyin çekilebildiği

| Kaynak | Yol | Not |
| --- | --- | --- |
| ORCID | `pub.orcid.org/v3.0/{orcid}/works` (açık API, anahtar gerekmez) | Yazar sayısı listede yok, DOI'si olan eserler Crossref'ten tamamlanır. Tarayıcı isteği geri çevrilirse aynı ORCID numarasıyla OpenAlex denenir. |
| OpenAlex | `api.openalex.org/works?filter=author.orcid:` | Yazar sayısını ve dergiyi doğrudan verir. Başka kişilere ait kayıtları da bağlayabildiği için liste seçilerek eklenir. |
| Crossref | `api.crossref.org/works/{doi}` | DOI'den künye, yazar sayısı ve ISSN. |
| DergiPark | Profil sayfası kopyalanıp yapıştırılır, DOI'ler ayıklanır, künye Crossref'ten gelir | Profil sayfasında dışa aktarma yok. DOI'si olmayan eserler elle eklenir. |
| Google Scholar | Profildeki Dışa aktar menüsünden BibTeX, RefMan (RIS) ya da CSV dosyası | Scholar'ın resmi API'si yok, otomatik çekme kullanım koşullarına aykırı. Dışa aktarma dosyası eksiksiz çalışır. |
| Excel/CSV | Uygulamanın şablonu ya da başlık sütunu olan herhangi bir tablo | `.xlsx` okumak için SheetJS ilk kullanımda `cdn.sheetjs.com` adresinden yüklenir. |
| Doçentlik Bilgi Sistemi | Ekran görüntüsü telefonda yazı tanımayla (Tesseract, Türkçe) okunur | Deneme aşamasında. Ekranın gerçek biçimine göre ayıklama iyileştirilecek. |

Dizin (SSCI, AHCI, ESCI, Scopus, TR Dizin), JIF çeyreği, doktora öncesi/sonrası ve tezden üretilip üretilmediği hiçbir kaynaktan güvenilir gelmez. Bu yüzden içe aktarılan her kayıt "onay bekliyor" olarak gelir ve kullanıcı bu bilgileri onaylamadan puana girmez.

## Benzer araçlar

- [akademikhukuk.org doçentlik puanı hesaplama aracı](https://www.akademikhukuk.org/hesaplamalar/docentlik-puan-hesaplama): bütün temel alanları seçtirir, ancak eser bazında giriş yok. Kullanıcı toplam puanları kendisi hesaplayıp yazar.
- [rehberpanda doçentlik yayın puan hesaplayıcı](https://rehberpanda.com/araclar/docentlik-yayin-puan-hesaplayici/): yayın türü başına adet girilir. Doktora öncesi/sonrası ayrımı ve tavanlar yok. Yazar payını "ilk yazar %50" diye anlatıyor, oysa Tablo 11 eşit bölme öngörür.
- Google Play ve App Store aramalarında doçentlik puanı hesaplayan bir uygulama bulunamadı.

Doçentlik Defteri bu boşluklara göre tasarlandı: eser bazında kayıt, Tablo 11'e birebir kurallar, koşulların tek tek gösterilmesi, içe aktarma ve cihazda saklama.

## Deneme

```
cd docentlik
python3 -m http.server 8000
```

Tarayıcıda `http://localhost:8000` adresini açın. Telefonda denemek için uygulamanın GitHub Pages gibi bir HTTPS adresinde yayınlanması gerekir. Yayından sonra Android'de Chrome menüsünden "Uygulamayı yükle", iPhone'da Safari'nin Paylaş menüsünden "Ana Ekrana Ekle" ile kurulur.

## Testler

```
cd docentlik
node --test test/*.test.mjs
```

`test/motor.test.mjs` Tablo 11'in tavan, alt tavan, eşit bölme, tek bölüm/tek toplantı ve bütün zorunluluk kurallarını örnek adaylarla sınar. `test/iceaktar.test.mjs` ORCID, Crossref, OpenAlex, BibTeX, RIS, CSV, şablon ve ekran görüntüsü ayrıştırıcılarını sınar.

## Mağazada yayın

Sosyoloji Cebimde ile aynı yol izlenir (`PLAY_STORE_REHBERI.md`): uygulama HTTPS adresinde yayınlanır, PWABuilder ile Android paketi (.aab) üretilir ve Play Console'a yüklenir. Gizlilik politikası `gizlilik.html` sayfasındadır. App Store için Apple Developer hesabı ve bir Mac üzerinde PWABuilder'ın iOS paketi gerekir.
