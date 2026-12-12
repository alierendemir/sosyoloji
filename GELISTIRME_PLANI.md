# Geliştirme planı

Haftalık güncelleme görevi bu dosyayı okuyarak çalışır. Her hafta "Sıradakiler" listesinin başından bir ya da iki kuramcı eklenir, ardından eklenenler "Eklenenler" bölümüne taşınır. Listenin sırasını istediğin gibi değiştirebilirsin.

## Haftalık içerik (app/data/haftalik.js)

Her hafta üç kayıt eklenir. Yeni kayıt ilgili dizinin sonuna yazılır ve ana sayfadaki "Bu hafta" bölümünde görünür.

- **Haftanın makalesi:** Künyesi DergiPark sayfasından doğrulanmış bir sosyoloji makalesi. Makale makaleler.js dosyasına da eklenir. Kayıtta "neden okumalı" metni, ilgili kavramlar ve 2–3 tartışma sorusu bulunur.
- **Haftanın kitabı:** Türkçe baskısının künyesi (çevirmen, yayınevi, yıl ve varsa ISBN) DergiPark'taki bir kitap değerlendirmesinden doğrulanmış bir kitap. Doğrulanan sayfa "kaynak" alanına yazılır.
- **İllerin tarihsel sosyolojisi:** 81 il plaka sırasıyla yazılır. Yazıdaki bilgiler yalnızca künyesi doğrulanmış kaynaklara dayanır. Kaynaklar makaleler.js dosyasına "il" alanıyla eklenir. Her yazı "Bu yazının kapsamı" bölümüyle biter.

Eklenen iller: 01 Adana (16 Kasım 2026), 02 Adıyaman (23 Kasım 2026), 03 Afyonkarahisar (30 Kasım 2026), 04 Ağrı (7 Aralık 2026). Sıradaki il: 05 Amasya.

Haftanın makaleleri: Mutlu (2026) merkez-çevre ve yeni orta sınıf (16 Kasım), Güler (2025) kırsal gettolar (23 Kasım), Coşgun Solak (2025) ailenin sosyolojik dönüşümü (30 Kasım), Dik ve Suğur (2025) indirim marketlerinde genç prekarya (7 Aralık).
Haftanın kitapları: Berger ve Luckmann, Gerçekliğin Sosyal İnşası (16 Kasım), Goffman, Günlük Yaşamda Benliğin Sunumu (23 Kasım), Hoggart, Okuryazarlığın Kullanımları (30 Kasım, kütüphaneye de eklendi), Sennett, Karakter Aşınması (7 Aralık, kütüphaneye de eklendi).

## Kütüphane

Sürüm 2.0 ile Sosyoloji Kütüphanesi eklendi (#/kutuphane). Katalog Open Library verisinden üretildi (`scripts/katalog-olustur.py`).

Genişletme sırası:
- Katalogda Türkçe baskısı görünmeyen klasiklerin (Durkheim, Goffman, Mead, Parsons, Merton, Mills, Butler, Marcuse, Becker gibi) Türkçe baskılarını DergiPark kitap incelemeleri ya da yayınevi katalogları üzerinden doğrulayıp `"elle": true` ile eklemek
- Her kuramcının daha az bilinen eserlerini tohum listesine (`scripts/kutuphane-tohum.py`) eklemek
- Önemli eserlere kısa Türkçe açıklama yazmak (`aciklama` alanı)
- Yeni kuramcılar: Hannah Arendt, Pitirim Sorokin, Alfred Schütz, Harold Garfinkel, Simone de Beauvoir, Stuart Hall, Richard Sennett, Hartmut Rosa, Sabri F. Ülgener

## Sıradakiler

1. Pitirim Sorokin (toplumsal hareketlilik, kültür dinamikleri)
2. Niklas Luhmann (sistem kuramı)
3. Theodor W. Adorno ve Max Horkheimer (kültür endüstrisi)
4. Nilüfer Göle (modernlik, kamusal alanda İslam)
5. Immanuel Wallerstein (dünya sistemi kuramı)
6. Henri Lefebvre (mekânın üretimi, kent hakkı)
7. Pierre Bourdieu dışındaki sermaye kuramcıları: Robert Putnam ve James Coleman (sosyal sermaye)
8. Alfred Schütz (fenomenolojik sosyoloji)
9. Harold Garfinkel (etnometodoloji)
10. Herbert Blumer (sembolik etkileşimcilik)
11. Raymond Williams ve Stuart Hall (kültürel çalışmalar)
12. Simone de Beauvoir (feminist kuram)
13. Patricia Hill Collins (kesişimsellik)
14. Arlie Hochschild (duygu emeği)
15. Richard Sennett (karakter aşınması, kent)
16. Hartmut Rosa (hızlanma, rezonans)
17. Sabri F. Ülgener (zihniyet, iktisat sosyolojisi)

## Eklenenler

7 Aralık 2026: Hannah Arendt ve kötülüğün sıradanlığı kavramı eklendi. Arendt ve Sennett kütüphaneye kuramcı olarak girdi.

30 Kasım 2026: Mübeccel Kıray ve tampon mekanizma kavramı eklendi.

23 Kasım 2026: Niyazi Berkes ve çağdaşlaşma (sekülerleşme) kavramı eklendi.

İlk sürümde 27 kuramcı bulunuyor: Comte, Marx, Tönnies, Durkheim, Simmel, Weber, Mead, Gramsci, Parsons, Elias, Merton, Mills, Goffman, Berger ve Luckmann, Habermas, Foucault, Bourdieu, Baudrillard, Giddens, Beck, Bauman, Castells, Butler, İbn Haldun, Ziya Gökalp, Prens Sabahattin ve Şerif Mardin.

## Oyunlar

Sürüm 1.1 ile dört oyun eklendi: Hafıza Kartları, Saha Notu, Zaman Çizelgesi ve Kavram Tahmini. Oyunlar kavram ve kuramcı verisini kullandığı için yeni eklenen her kuramcı ve kavram oyunlara kendiliğinden girer.

Yeni oyun fikirleri:
- Kim söyledi? Kuramcının bir fikrini okuyup sahibini bulma (zamanlı sürüm)
- Ekol eşleştirme: kuramcıları ekollerine göre gruplama

## Sürüm 2.3 (12 Aralık 2026): öğrenme araçları

- **Aralıklı tekrar** (#/tekrar, `app/ogren.js`): Testte yanlış yanıtlanan kavram ya da kuramcı ertesi gün yeniden sorulur. Doğru yanıtlandıkça aralık 1, 3 ve 7 güne uzar, üç doğrudan sonra listeden çıkar. Kayıtlar cihazdaki `localStorage` içinde `tekrar` anahtarında tutulur. Ana sayfada "Bugün tekrar edilecekler" kartı vardır. Test sonunda yanlış yapılan konular listelenir.
- **Ders paketleri** (#/paketler, `app/data/paketler.js`): Değişim Sosyolojisi, Bilgi Sosyolojisi, Klasik ve Çağdaş Kuramlar, Mikro Sosyoloji, Siyaset Sosyolojisi, Türk Sosyolojisi ve İşlevselcilik paketleri. Her paket kuramcı, kavram, makale, paket testi ve harita bağlantısı içerir. #/paket-olustur ile kullanıcı kendi paketini kurar, paket `#/paket/ozel?ad=…&q=…&k=…` biçiminde paylaşılabilir bir bağlantıya dönüşür. Bağlantıdaki bilinmeyen id'ler yok sayılır.
- **Kavram haritası** (#/harita): Kavram ve kuramcı verisinden üretilen SVG ağ. Seçilen düğüm merkezde, bağlantıları çevresinde durur. Dokunulan düğüm haritayı kendi çevresine taşır. Paket haritası kuramcıları iç halkada, kavramları dış halkada gösterir. Düğümler klavyeyle gezilebilen bağlantılardır, ekran okuyucular için liste görünümü de vardır.
- Yeni paket eklemek için `app/data/paketler.js` dosyasına mevcut kuramcı ve kavram id'leriyle bir kayıt yazmak yeterlidir.
- Service worker sürümü `sosyoloji-v13`.

## Diğer geliştirme fikirleri

- Kavram sayfalarına "Karşılaştır" bölümü (örneğin anomi ile yabancılaşma)
- Kuramcılar için zaman çizelgesi görünümü
- Türk sosyoloji tarihi için ayrı bir bölüm

## Türkü Defteri

Türkü Defteri 22 Kasım 2026'da alierendemir/turku deposuna taşındı. Planı o depodaki GELISTIRME_PLANI.md dosyasında.
