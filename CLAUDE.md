# Sosyoloji Cebimde · Claude için çalışma talimatı

Bu depo Ali Eren Demir'in "Sosyoloji Cebimde" uygulamasıdır. Yeni bir oturumda bu dosyayı okuyan Claude, önceki sohbetin bilgisine ihtiyaç duymadan çalışmayı sürdürebilmelidir.

## Uygulama
- `app/` klasöründe derleme gerektirmeyen bir PWA (HTML, CSS, JavaScript). Kişisel veri toplamaz, çevrimdışı çalışır. `app/aed-sayac.js` her açılışta GoatCounter'a çerezsiz, anonim bir sayım gönderir (panel: alierendemir.goatcounter.com). Bu dosya dokuz uygulamada aynıdır ve yerel depolamaya dokunmaz.
- Yayın adresi: https://alierendemir.github.io/sosyoloji/ . `main` dalına giren her `app/` değişikliği `.github/workflows/pages.yml` ile otomatik yayınlanır.
- Veri dosyaları: `app/data/kuramcilar.js`, `kavramlar.js`, `makaleler.js`, `rehber.js`, `haftalik.js`
- Diğer dosyalar: `app/app.js` (sayfalar), `app/oyunlar.js` (dört oyun), `app/kurulum.js` (İndir penceresi), `app/sw.js` (önbellek)
- Sosyal medya: Instagram https://www.instagram.com/sosyolojikdusun/ , YouTube https://www.youtube.com/@sosyolojikdusun
- Galaxy Store dosyaları: `magaza/`

## Sosyoloji Kütüphanesi (#/kutuphane)
- Katalog: `app/data/kutuphane/katalog.json` (gruplar, kuramcılar, eserler, baskılar). Uygulama `app/kutuphane.js` ile okur.
- Veri modeli: bir **eser** bir kez kaydedilir (özgün ad, dil, ilk yayın yılı, kuramcılar). Türkçe çeviriler ve yeni baskılar eserin `baskilar` listesinde ayrı kayıtlardır (yayınevi, yıl, ISBN, sayfa, çevirmen, kaynak, doğrulama tarihi). Aynı ISBN iki kez eklenmez.
- Katalog `scripts/katalog-olustur.py` ile Open Library'den üretilir. Tohum verisi `scripts/kutuphane-tohum.py`. Betik yalnızca Open Library'de bulunan eserleri ekler, bulunamayanları `scripts/katalog-rapor.txt` dosyasına yazar. `"elle": true` işaretli eser ve kuramcılar yeniden üretimde korunur.
- Kişisel kitaplık (raflar, tarihler, ilerleme, puan, değerlendirme, notlar, yıllık hedef) yalnızca cihazdaki `localStorage` içinde `kitaplik` anahtarında tutulur. Profil sayfasında yedek indirme ve geri yükleme vardır. Kullanıcı hesabı ya da sunucu yoktur.
- Haftalık tarama: `.github/workflows/kitap-tarama.yml` her pazartesi `scripts/kitap-tarama.mjs` betiğini çalıştırır. Bulunan kitaplar `app/data/kutuphane/adaylar.json` dosyasına `beklemede` olarak yazılır ve kataloğa girmez. Google Books için anahtar gerekiyorsa GitHub secret `GOOGLE_BOOKS_KEY` kullanılır, ön yüz koduna anahtar yazılmaz.
- Yönetici paneli: `#/yonetim` (`app/yonetim.js`). Yönetici kendi GitHub fine-grained anahtarıyla (yalnızca bu depo, Contents okuma-yazma) giriş yapar. Panel kuramcı ve kitap düzenler, kapak yükler (`app/kapaklar/`), tarama adaylarını onaylar ya da reddeder ve `katalog.json` ile `adaylar.json` dosyalarını main dalına kaydeder.
- Claude kataloğa doğrudan kitap eklerken de aynı kural geçerlidir: künye bir kaynaktan doğrulanır, kayda `kaynak` ve `dogrulama` yazılır, kayıt `"elle": true` ile işaretlenir.

## Kullanıcının isteği
- Güncellemeler kendiliğinden yayınlansın. Testler geçince PR açılır ve Claude birleştirir (`merge_pull_request`, tam 40 karakterlik head SHA ile).
- Her hafta: haftanın makalesi, haftanın kitabı, plaka sırasıyla bir ilin tarihsel sosyolojisi, mümkünse yeni bir kuramcı ve uygulamadaki hataların düzeltilmesi.
- Sıradaki il, kuramcı ve eklenenler listesi `GELISTIRME_PLANI.md` içinde.

## Haftalık güncelleme adımları
0. **Kütüphane:** Haftanın kitabı katalogda yoksa doğrulanmış Türkçe baskısıyla birlikte `katalog.json` dosyasına da ekle (`"elle": true`, `yeniHafta` alanına haftanın tarihi). `adaylar.json` dosyasındaki bekleyen adayları onaylama, bu yöneticinin kararıdır. İstersen adayların künyesini kontrol edip PR açıklamasında yöneticiye not düş.
1. Güncel `main` dalını al. `GELISTIRME_PLANI.md` ve `app/data/haftalik.js` dosyalarını oku. Haftanın tarihi o haftanın pazartesisidir. Bu tarihli kayıt varsa haftalık içerik ekleme.
2. **Haftanın makalesi:** `makaleler.js` dosyasına ekle, `haftalik.js` → `makaleler` dizisinin sonuna `{ hafta, url, neden, kavramlar, sorular }` yaz.
3. **Haftanın kitabı:** Türkçe baskının künyesini (çevirmen, yayınevi, yıl, ISBN) DergiPark'taki bir kitap incelemesinin ilk sayfasından doğrula. `haftalik.js` → `kitaplar` dizisine Goffman kaydının yapısıyla ekle.
4. **İl:** 3–5 kaynağı doğrula, `makaleler.js` dosyasına `il: "<id>"` ve `kuramci: []` ile ekle. `haftalik.js` → `iller` dizisine Adana ve Adıyaman yapısıyla yaz: `ozet`, 4–6 bölüm, "Sosyolojik bir okuma" ve "Bu yazının kapsamı". Her bilgi kaynağa dayansın, metinde yazar ve yıl anılsın.
5. **Kuramcı (zaman kalırsa):** `GELISTIRME_PLANI.md` "Sıradakiler" listesinin başından.
6. **Hata taraması:** `app/` içinde `python3 -m http.server` başlat ve Playwright ile telefon boyutunda tüm sayfaları ve dört oyunu aç. `localStorage` içine `indir-ertele` yazarak İndir penceresini kapat. Konsol hatası, yatay taşma ve geçersiz id başvurusu ara.
7. **Yayın:** `app/sw.js` içinde `SURUM` değerini, Hakkında sayfasında sürüm numarasını artır. `GELISTIRME_PLANI.md` dosyasını güncelle. PR aç, birleştir, yayın iş akışının sonucunu kontrol et. Geçici GitHub hatasında bir kez yeniden çalıştır.

## Kaynak doğrulama (çok önemli)
- Arama sonuçlarındaki künyeye güvenme. DergiPark makale sayfasını `curl` ile indir, `<meta name="citation_...">` etiketlerinden künyeyi al.
- Eski makalelerde DergiPark tarihi yüklenme tarihini gösterebilir. Makalenin PDF'ini indir ve `pdftotext` ile ilk sayfadaki yıl, sayı ve sayfa bilgisini esas al.
- Doğrulanamayan hiçbir makale ya da kitap bilgisi uygulamaya girmez. Kitaplarda yayınevi ve yıl yalnızca doğrulandıysa yazılır.
- Ortamda `dergipark.org.tr` erişime açık olmalı. Kapalıysa ağ ayarlarından bu alan adına izin ver.

## Yazım kuralları (kullanıcının kesin tercihleri)
- Noktalı virgül kullanma.
- "sadece/yalnızca ... değil, aynı zamanda" kalıbını hiç kullanma.
- Önce olumsuz sonra olumlu söyleyen "X değil, Y" yapısını kullanma.
- "-ken" ekiyle birlikte gereksiz "aynı zamanda" kullanma.
- Her yere virgül koyma, mekanik cümle kurma.
- Keskin ve kategorik ifadeler yerine ölçülü ve anlaşılır bir dil kullan. Kelime tekrarından kaçın.
- Kullanıcıyla Türkçe konuş.

## Türkü Defteri
- Türkü Defteri ayrı bir uygulamadır ve alierendemir/turku deposuna taşındı (https://alierendemir.github.io/turku/). Bu depoda onunla ilgili çalışma yapılmaz.
- `turku/` klasöründe yalnızca eski adresi yeni adrese yönlendiren `index.html` ile eski önbelleği temizleyen `sw.js` kalır. Silme, eski kurulumlar bu dosyalara güvenir.
- `app/sw.js` yalnızca "sosyoloji-" ile başlayan önbellekleri siler. Aynı kökende Türkü Defteri de çalıştığı için bu kural korunmalı.
