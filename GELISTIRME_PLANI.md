# Geliştirme planı

Haftalık güncelleme görevi bu dosyayı okuyarak çalışır. Her hafta "Sıradakiler" listesinin başından bir ya da iki kuramcı eklenir, ardından eklenenler "Eklenenler" bölümüne taşınır. Listenin sırasını istediğin gibi değiştirebilirsin.

## Haftalık içerik (app/data/haftalik.js)

Her hafta üç kayıt eklenir. Yeni kayıt ilgili dizinin sonuna yazılır ve ana sayfadaki "Bu hafta" bölümünde görünür.

- **Haftanın makalesi:** Künyesi DergiPark sayfasından doğrulanmış bir sosyoloji makalesi. Makale makaleler.js dosyasına da eklenir. Kayıtta "neden okumalı" metni, ilgili kavramlar ve 2–3 tartışma sorusu bulunur.
- **Haftanın kitabı:** Türkçe baskısının künyesi (çevirmen, yayınevi, yıl ve varsa ISBN) DergiPark'taki bir kitap değerlendirmesinden doğrulanmış bir kitap. Doğrulanan sayfa "kaynak" alanına yazılır.
- **İllerin tarihsel sosyolojisi:** 81 il plaka sırasıyla yazılır. Yazıdaki bilgiler yalnızca künyesi doğrulanmış kaynaklara dayanır. Kaynaklar makaleler.js dosyasına "il" alanıyla eklenir. Her yazı "Bu yazının kapsamı" bölümüyle biter.

Eklenen iller: 01 Adana (16 Kasım 2026), 02 Adıyaman (23 Kasım 2026). Sıradaki il: 03 Afyonkarahisar.

Haftanın makaleleri: Mutlu (2026) merkez-çevre ve yeni orta sınıf (16 Kasım), Güler (2025) kırsal gettolar (23 Kasım).
Haftanın kitapları: Berger ve Luckmann, Gerçekliğin Sosyal İnşası (16 Kasım), Goffman, Günlük Yaşamda Benliğin Sunumu (23 Kasım).

## Kütüphane

Sürüm 2.0 ile Sosyoloji Kütüphanesi eklendi (#/kutuphane). Katalog Open Library verisinden üretildi (`scripts/katalog-olustur.py`).

Genişletme sırası:
- Katalogda Türkçe baskısı görünmeyen klasiklerin (Durkheim, Goffman, Mead, Parsons, Merton, Mills, Butler, Marcuse, Becker gibi) Türkçe baskılarını DergiPark kitap incelemeleri ya da yayınevi katalogları üzerinden doğrulayıp `"elle": true` ile eklemek
- Her kuramcının daha az bilinen eserlerini tohum listesine (`scripts/kutuphane-tohum.py`) eklemek
- Önemli eserlere kısa Türkçe açıklama yazmak (`aciklama` alanı)
- Yeni kuramcılar: Hannah Arendt, Pitirim Sorokin, Alfred Schütz, Harold Garfinkel, Simone de Beauvoir, Stuart Hall, Richard Sennett, Hartmut Rosa, Sabri F. Ülgener

## Sıradakiler

1. Mübeccel Kıray (Türk sosyolojisi, kent ve tampon kurumlar)
2. Hannah Arendt (siyaset kuramı, kamusal alan, kötülüğün sıradanlığı)
3. Pitirim Sorokin (toplumsal hareketlilik, kültür dinamikleri)
4. Niklas Luhmann (sistem kuramı)
5. Theodor W. Adorno ve Max Horkheimer (kültür endüstrisi)
6. Nilüfer Göle (modernlik, kamusal alanda İslam)
7. Immanuel Wallerstein (dünya sistemi kuramı)
8. Henri Lefebvre (mekânın üretimi, kent hakkı)
9. Pierre Bourdieu dışındaki sermaye kuramcıları: Robert Putnam ve James Coleman (sosyal sermaye)
10. Alfred Schütz (fenomenolojik sosyoloji)
11. Harold Garfinkel (etnometodoloji)
12. Herbert Blumer (sembolik etkileşimcilik)
13. Raymond Williams ve Stuart Hall (kültürel çalışmalar)
14. Simone de Beauvoir (feminist kuram)
15. Patricia Hill Collins (kesişimsellik)
16. Arlie Hochschild (duygu emeği)
17. Richard Sennett (karakter aşınması, kent)
18. Hartmut Rosa (hızlanma, rezonans)
19. Sabri F. Ülgener (zihniyet, iktisat sosyolojisi)

## Eklenenler

23 Kasım 2026: Niyazi Berkes ve çağdaşlaşma (sekülerleşme) kavramı eklendi.

İlk sürümde 27 kuramcı bulunuyor: Comte, Marx, Tönnies, Durkheim, Simmel, Weber, Mead, Gramsci, Parsons, Elias, Merton, Mills, Goffman, Berger ve Luckmann, Habermas, Foucault, Bourdieu, Baudrillard, Giddens, Beck, Bauman, Castells, Butler, İbn Haldun, Ziya Gökalp, Prens Sabahattin ve Şerif Mardin.

## Oyunlar

Sürüm 1.1 ile dört oyun eklendi: Hafıza Kartları, Saha Notu, Zaman Çizelgesi ve Kavram Tahmini. Oyunlar kavram ve kuramcı verisini kullandığı için yeni eklenen her kuramcı ve kavram oyunlara kendiliğinden girer.

Yeni oyun fikirleri:
- Kim söyledi? Kuramcının bir fikrini okuyup sahibini bulma (zamanlı sürüm)
- Kavram haritası: ilişkili kavramları birbirine bağlama
- Ekol eşleştirme: kuramcıları ekollerine göre gruplama

## Diğer geliştirme fikirleri

- Kavram sayfalarına "Karşılaştır" bölümü (örneğin anomi ile yabancılaşma)
- Kuramcılar için zaman çizelgesi görünümü
- Test sonunda yanlış yapılan konuları gösteren özet
- Türk sosyoloji tarihi için ayrı bir bölüm

## Türkü Defteri

Türkü Defteri 22 Kasım 2026'da alierendemir/turku deposuna taşındı. Planı o depodaki GELISTIRME_PLANI.md dosyasında.
