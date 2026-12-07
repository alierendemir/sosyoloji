/*
  Haftalık içerik: haftanın makalesi, haftanın kitabı ve illerin tarihsel sosyolojisi.
  Her hafta en yeni kayıt dizinin SONUNA eklenir. Ana sayfa son kaydı gösterir.
  "hafta" alanı o haftanın pazartesi tarihidir (YYYY-AA-GG).

  Kaynak kuralları:
  - Haftanın makalesi app/data/makaleler.js içinde de bulunmalıdır (url ile eşleşir).
  - Kitap künyesi (çevirmen, yayınevi, yıl, ISBN) yalnızca doğrulanabilen bir kaynaktan
    yazılır. "kaynak" alanında künyenin doğrulandığı sayfa verilir.
  - İl yazılarında yalnızca künyesi doğrulanmış kaynaklara dayanan bilgiler yer alır.
    Kaynaklar makaleler.js içinde "il" alanıyla işaretlenir.
*/
window.HAFTALIK = {
  makaleler: [
    {
      hafta: "2026-11-16",
      url: "https://dergipark.org.tr/tr/pub/troyacademy/article/1830598",
      neden: "Şerif Mardin'in merkez-çevre kuramı Türkiye'yi anlamaya çalışan tezlerde en sık başvurulan çerçevelerden biridir. Bu makale kuramı yeni orta sınıf tartışmasıyla birlikte yeniden okuyor ve merkez ile çevre arasında kalan toplumsal katmanların bu ikili şema içinde nereye yerleştirilebileceğini soruyor.",
      kavramlar: ["merkez-cevre", "sinif-bilinci", "kulturel-sermaye"],
      sorular: [
        "Merkez-çevre ayrımı bugünün Türkiye'sinde hâlâ açıklayıcı bir çerçeve sunuyor mu?",
        "Beyaz yakalılar ve hizmet sektörü çalışanları merkeze mi çevreye mi daha yakın konumlanıyor?",
        "Yeni orta sınıfın tüketim alışkanlıkları Bourdieu'nun kültürel sermaye kavramıyla nasıl okunabilir?"
      ]
    },
    {
      hafta: "2026-11-23",
      url: "https://dergipark.org.tr/tr/pub/msydergi/article/1524939",
      neden: "Türkiye kırsalının son yıllarda nasıl değiştiğini merak edenler için güncel ve düşündürücü bir çalışma. Makale köylülük üzerine alışılmış yaklaşımları sorguluyor ve mevsimlik gezici tarım işçileri gibi kırın yeni aktörlerini anlamak için \"kırsal gettolar\" kavramını öneriyor. Bu haftanın il yazısı Adıyaman ile birlikte okunduğunda tarımdaki dönüşümün göç ve emek üzerindeki etkisini somut olarak görmek mümkün.",
      kavramlar: ["yabancilasma", "sinif-bilinci", "merkez-cevre"],
      sorular: [
        "\"Kırsal getto\" kavramı köy ve kent arasındaki geleneksel ayrımı nasıl değiştiriyor?",
        "Mevsimlik tarım işçiliği Marx'ın yabancılaşma kavramıyla nasıl okunabilir?",
        "Kendi bölgende tarımdaki dönüşümün izlerini nerelerde görüyorsun?"
      ]
    },
    {
      hafta: "2026-11-30",
      url: "https://dergipark.org.tr/tr/pub/ogusbd/article/1741528",
      neden: "Aile üzerine düşünen herkesin kendi yaşamından örnekler bulabileceği kuramsal bir derleme. Makale Giddens, Beck, Bauman, Hochschild, Butler ve Castells'in kavramlarını bir araya getirerek bireyselleşmenin, değişen toplumsal cinsiyet rollerinin ve dijitalleşmenin kuşaklar arasındaki ilişkiyi nasıl etkilediğini tartışıyor. Ailenin çok katmanlı bir yeniden yapılanma içinde olduğu yorumu, aile sosyolojisi üzerine tez yazanlar için iyi bir başlangıç noktası olabilir.",
      kavramlar: ["dusunumsellik", "akiskan-modernite", "performatiflik", "ag-toplumu", "risk-toplumu"],
      sorular: [
        "Bauman'ın akışkan modernite kavramı ailedeki ilişkileri anlamakta ne kadar yardımcı oluyor?",
        "Dijital araçlar senin ailende kuşaklar arasındaki iletişimi yakınlaştırıyor mu uzaklaştırıyor mu?",
        "Ev içi iş bölümündeki değişim Butler'ın performatiflik kavramıyla nasıl okunabilir?"
      ]
    },
    {
      hafta: "2026-12-07",
      url: "https://dergipark.org.tr/tr/pub/sosars/article/1813073",
      neden: "Üniversiteyi bitirdikten sonra alanında iş bulamayan gençlerin deneyimini somut bir sahadan anlatan güncel bir çalışma. Yazarlar Mersin'deki indirim marketlerinde çalışan 28 genç ile görüşmüş ve esnek çalışmanın gelir, kariyer ve gelecek planları üzerindeki etkisini prekarya kavramıyla tartışmış. Bu haftanın kitabı olan Sennett'in Karakter Aşınması ile birlikte okunduğunda esnek kapitalizmin gündelik yaşamdaki izleri daha net görülebilir.",
      kavramlar: ["yabancilasma", "sinif-bilinci", "habitus"],
      sorular: [
        "Yükseköğrenim görmüş gençlerin düşük vasıflı işlerde çalışması toplumsal hareketlilik açısından ne anlama geliyor?",
        "Prekarya kavramı Marx'ın işçi sınıfı tanımından hangi noktalarda ayrılıyor?",
        "Çevrende eğitimiyle ilgisi olmayan bir işte çalışan gençler bu durumu nasıl anlamlandırıyor?"
      ]
    }
  ],

  kitaplar: [
    {
      hafta: "2026-11-16",
      kuramci: "berger",
      yazarlar: [["Berger", "Peter L."], ["Luckmann", "Thomas"]],
      ad: "Gerçekliğin Sosyal İnşası: Bir Bilgi Sosyolojisi İncelemesi",
      ozgun: "The Social Construction of Reality: A Treatise in the Sociology of Knowledge (1966)",
      ozgunYil: "1966",
      cevirmen: "Vefa Saygın Öğütle",
      yayinevi: "Paradigma Yayıncılık",
      yil: "2008",
      isbn: "9789757819448",
      neden: "Gündelik hayatta \"doğal\" görünen kabullerin nasıl oluştuğunu, kurumların nasıl ortaya çıktığını ve bireyin bu dünyayı nasıl içselleştirdiğini anlatan klasik bir eserdir. Nitel araştırma yapan, kimlik, aile ya da din üzerine çalışan herkes için sağlam bir kuramsal temel sunar.",
      kimlere: "Lisans ve yüksek lisans öğrencileri, nitel araştırmacılar, bilgi sosyolojisine ilgi duyanlar",
      kaynak: { ad: "Nişancı (2024), 4. BOYUT Medya ve Kültürel Çalışmalar Dergisi, 24, 157–162 (kitap değerlendirmesi)", url: "https://dergipark.org.tr/tr/pub/dortboyut/issue/85942/1470973" }
    },
    {
      hafta: "2026-11-23",
      kuramci: "goffman",
      yazarlar: [["Goffman", "Erving"]],
      ad: "Günlük Yaşamda Benliğin Sunumu",
      ozgun: "The Presentation of Self in Everyday Life (1956)",
      ozgunYil: "1956",
      cevirmen: "Barış Cezar",
      yayinevi: "Metis Yayınları",
      yil: "2021",
      isbn: "978-975-342-698-5",
      neden: "Gündelik etkileşimleri bir tiyatro sahnesi gibi okuyan bu klasik eser, insanların başkalarının gözünde nasıl bir izlenim bırakmaya çalıştığını sade örneklerle anlatıyor. Sosyal medyada kimlik, iş yerinde rol performansı ya da hizmet sektörü üzerine çalışanlar için doğrudan kullanılabilecek kavramlar sunuyor.",
      kimlere: "Sosyolojiye yeni başlayanlar, nitel araştırma yapanlar, medya ve iletişim öğrencileri",
      kaynak: { ad: "Esra Yılmaz, \"Erving Goffman: Günlük Yaşamda Benliğin Sunumu\" (kitap incelemesi). Künye incelemenin ilk sayfasından alındı. Kitabın farklı yıllarda Metis'ten çıkmış başka baskıları da var, kaynakçana elindeki baskıyı yaz.", url: "https://dergipark.org.tr/tr/download/article-file/3042107" }
    },
    {
      hafta: "2026-11-30",
      kuramci: "",
      yazarlar: [["Hoggart", "Richard"]],
      ad: "Okuryazarlığın Kullanımları: İşçi Sınıfı Yaşamının Veçheleri",
      ozgun: "The Uses of Literacy: Aspects of Working-Class Life (1957)",
      ozgunYil: "1957",
      cevirmen: "Mümtaz Kirik ve Levent Ünsaldı",
      yayinevi: "Heretik Yayınları",
      yil: "2022",
      isbn: "",
      neden: "Kültürel çalışmaların kurucu metinlerinden biri sayılan bu kitap, İngiltere'de işçi sınıfının gündelik yaşamını, aile ilişkilerini, mahalle kültürünü ve popüler yayınlarla kurduğu bağı içeriden bir gözle anlatıyor. Hoggart 1964'te Birmingham Çağdaş Kültürel Çalışmalar Merkezi'nin kuruluşunda yer almıştı. Popüler kültür, sınıf ve medya üzerine çalışanlar için düşündürücü bir okuma.",
      kimlere: "Kültürel çalışmalar ve medya öğrencileri, sınıf ve gündelik yaşam üzerine çalışanlar, popüler kültüre ilgi duyanlar",
      kaynak: { ad: "Yusuf Temizcan (2024), İnsan ve Toplum, 14(2), 214–219 (kitap incelemesi). Künye incelemenin ilk sayfasından alındı.", url: "https://dergipark.org.tr/tr/pub/insanvetoplum/article/1497450" }
    },
    {
      hafta: "2026-12-07",
      kuramci: "",
      yazarlar: [["Sennett", "Richard"]],
      ad: "Karakter Aşınması: Yeni Kapitalizmde İşin Kişilik Üzerindeki Etkileri",
      ozgun: "The Corrosion of Character: The Personal Consequences of Work in the New Capitalism (1998)",
      ozgunYil: "1998",
      cevirmen: "Barış Yıldırım",
      yayinevi: "Ayrıntı Yayınları",
      yil: "2017 (12. basım)",
      isbn: "",
      neden: "Sennett esnek kapitalizmin insanların karakterini, iş ahlakını ve aile ilişkilerini nasıl etkilediğini Enrico ve oğlu Rico gibi gözlemlerine dayanan karakterler üzerinden anlatıyor. Kuşaklar arasındaki farkı gösteren bu hikâyeler kitabı sosyoloji dışından okurlar için de akıcı kılıyor. Çalışma sosyolojisi, güvencesizlik ve gündelik yaşam üzerine yazanlar için temel bir kaynak.",
      kimlere: "Çalışma sosyolojisi öğrencileri, esnek çalışma ve güvencesizlik üzerine araştırma yapanlar, kapitalizmin gündelik yaşama etkisini merak edenler",
      kaynak: { ad: "Mehmet Can Çarpar (2020), Abant Kültürel Araştırmalar Dergisi, 5(9), 113–119 (kitap incelemesi). Künye incelemenin ilk sayfasından alındı: 12. basım, 188 sayfa. Kitabın Türkçeye ilk çevrildiği yıl incelemede 2002 olarak geçiyor, kaynakçana elindeki baskıyı yaz.", url: "https://dergipark.org.tr/tr/pub/akader/article/638477" }
    }
  ],

  /* 81 il plaka sırasıyla eklenir. */
  iller: [
    {
      id: "adana", ad: "Adana", plaka: "01", hafta: "2026-11-16",
      ozet: "Çukurova'nın verimli ovası yüzyıllar boyunca konar-göçer Türkmen boylarının kışlağı oldu. 1865'teki Fırka-i Islahiye ile bu boylar yerleşik hayata geçirildi ve aynı dönemde Amerikan İç Savaşı'nın etkisiyle pamuk, Adana'yı dünya ekonomisine bağlayan ürün hâline geldi. Kentin tarihsel sosyolojisi göçebelikten yerleşikliğe, aşiretten tarım toplumuna ve pamuk üzerinden modern kente uzanan bir dönüşüm öyküsü olarak okunabilir.",
      bolumler: [
        { baslik: "Ova ve konar-göçerler",
          metin: "Çukurova, kışları ılık geçen geniş ovasıyla Toros dağlarından inen konar-göçer toplulukların kışlak olarak kullandığı bir bölgeydi. Sansar'ın (2013) aktardığına göre Dulkadir Türkmenlerine bağlı Cerid ve Tecirli aşiretleri 16. yüzyılın sonlarından itibaren Çukurova'da kışlamaya başlamıştı. Yazın yaylaya, kışın ovaya uzanan bu döngü bölgenin toplumsal yapısını uzun süre belirledi." },
        { baslik: "Türkmen boyları ve beylikler",
          metin: "Demirbağ (2023) Varsak Türkmenlerini bölgenin Türkleşmesinin öncüleri arasında sayar ve onların Karamanoğulları, Memlûkler, Ramazanoğulları, Dulkadiroğulları ve Osmanlılarla kurduğu ilişkileri inceler. Çukurova Osmanlı hâkimiyetine girdikten sonra vergisini veren reaya hâline gelen Varsaklar, Celali isyanlarıyla bozulan asayiş ortamında Toros dağlarına çekilmiş ve bu süreçte Kozanoğulları beyliği ortaya çıkmıştı." },
        { baslik: "Ayanlar, derebeyler ve Fırka-i Islahiye",
          metin: "Kütük (2022) 17. ve 18. yüzyıldaki uzun savaşların ve Celali isyanlarının Osmanlı'nın idari, mali ve toplumsal düzenini sarstığını, Çukurova'da da eski Türkmen ailelerinin yerini kendi iktidarını kuran ayan ve derebeylerin aldığını anlatır. Devletin önceki iskân girişimleri istenen sonucu vermedi. 1865'te gönderilen Fırka-i Islahiye adlı reform ordusu bölgeyi Kozanoğulları, Menemencioğulları gibi yerel güçlerin denetiminden aldı ve Türkmen aşiretlerini zorla da olsa yerleşik hayata geçirdi. Yeni kasabalar ve köyler kuruldu. Sansar (2013) bu süreçte Cerid ve Tecirlilerin yaylaya çıkmalarının yasaklandığını ve çiftçiliğe yönlendirildiklerini belirtir." },
        { baslik: "Pamuk ve dünya ekonomisi",
          metin: "Yaktı (2013) 1861'de başlayan Amerikan İç Savaşı'nın dünya pamuk arzını daralttığını ve İngiliz tekstil sanayisini yeni üretim bölgeleri aramaya yönelttiğini anlatır. Bu gelişmeyle Adana hem hammadde sağlanan hem de yatırım yapılan bir bölgeye dönüştü. 20. yüzyılın başına dek süren bu süreçte kent Güney Anadolu'nun iktisadi merkezlerinden biri hâline geldi ve pamuk ekonomisi kentleşmeden gündelik yaşama kadar pek çok alanı etkiledi." },
        { baslik: "Sosyolojik bir okuma",
          metin: "Adana'nın 19. yüzyıldaki dönüşümü farklı kavramlarla okunabilir. Fırka-i Islahiye ile merkezî devletin yerel ayan ve derebeyleri tasfiye etmesi, Şerif Mardin'in merkez-çevre gerilimine somut bir örnek sunar. Konar-göçer boyların yerleşik tarıma geçmesi, İbn Haldun'un bedevi yaşamdan hadari yaşama geçiş ve asabiyetin dönüşümü üzerine düşünceleriyle tartışılabilir. Vergi, askerlik ve kayıt düzeninin bölgeye yerleşmesi Weber'in rasyonelleşme kavramıyla ilişkilendirilebilir. Demirbağ'ın saha araştırmasında yerleşik hâle gelen aşiretlerin çoğunun Varsak kimliğini unuttuğunu belirtmesi ise toplumsal bellek ve kimlik çalışmaları için düşündürücü bir bulgudur. Pamuk üzerinden dünya pazarına bağlanma süreci de yerel bir ekonominin küresel iş bölümüne eklemlenmesinin tipik bir örneği olarak incelenebilir." },
        { baslik: "Bu yazının kapsamı",
          metin: "Bu yazı Adana'nın tarihsel sosyolojisini kırsal iskân ve pamuk ekonomisi ekseninde ele alıyor. Kentin 19. ve 20. yüzyıllardaki çok dinli ve çok dilli nüfus yapısı, Cumhuriyet dönemi sanayileşmesi, tarım işçiliği ve iç göç dalgaları ayrıca incelenmeyi hak eden konulardır. Bu başlıklar için kaynak ararken DergiPark ve YÖK Ulusal Tez Merkezi'nde \"Adana\" ve \"Çukurova\" anahtar kelimeleriyle tarama yapabilirsin." }
      ],
      kavramlar: ["merkez-cevre", "asabiyet", "rasyonellesme", "cemaat-cemiyet"]
    },
    {
      id: "adiyaman", ad: "Adıyaman", plaka: "02", hafta: "2026-11-23",
      ozet: "Eski adı Hısn-ı Mansur olan Adıyaman, Doğan'ın (2012) aktardığı gibi pek çok devletin egemenliğinden geçmiş eski bir yerleşim yeridir. 19. yüzyılda küçük bir Osmanlı kazası olan kent 1954'te il oldu. Yakın dönemde tütün tarımındaki daralma, göç ve tekstil sanayisi Adıyaman'ın toplumsal yapısını yeniden biçimlendirdi.",
      bolumler: [
        { baslik: "Hısn-ı Mansur: Kavşakta bir kent",
          metin: "Doğan (2012) Adıyaman'ın eski adının Hısn-ı Mansur olduğunu belirtir ve bölgenin tarih boyunca Hititler, Kommagene, Roma, Bizans, Emeviler, Abbasiler, Selçuklular, Artuklular, Eyyübiler, Memlükler, Dulkadiroğulları ve Osmanlılar gibi pek çok siyasi gücün egemenliğinden geçtiğini aktarır. Bu uzun ve katmanlı geçmiş kentin kültürel yapısının tek bir dönemle açıklanamayacağını düşündürür." },
        { baslik: "1835 nüfus sayımı ve kentin ekonomik hayatı",
          metin: "Toprak (2016) Yeniçeri Ocağı'nın kaldırılmasından sonra yeni ordunun asker ve gelir ihtiyacını belirlemek için yapılan nüfus sayımlarının Hısnımansur'da 1835'te uygulandığını anlatır. Bu kayıtlara göre kent nüfusunun yaklaşık beşte birini gayrimüslim cemaat oluşturuyordu ve bu cemaatin mensupları kentte icra edilen iş ve meslek kollarının yaklaşık beşte ikisini ellerinde tutuyordu. Çalışma, nüfusun küçük bir bölümünün kentin zanaat ve ticaret hayatında belirgin bir yer tutabildiğini gösteriyor." },
        { baslik: "Kazadan vilayete",
          metin: "Gündüz (2019) Adıyaman'ın 1954'te Demokrat Parti döneminde kazadan vilayete dönüştürülme sürecini Meclis tutanakları ve dönemin basını üzerinden inceler. Bu kararın sosyoekonomik, coğrafi ve siyasi gerekçeleri iktidar ile muhalefet arasında tartışma yarattı. Sürecin en çok tartışılan konusu Besni'nin Adıyaman'a bağlanmasıydı. Gündüz'ün aktardığına göre Besnililerin çoğu Gaziantep'e bağlanmayı istiyordu. Muhalefet bu düzenlemenin siyasi amaçlı olduğunu ileri sürerken iktidar sosyoekonomik nedenleri öne çıkardı." },
        { baslik: "Tütünden tekstile: göç ve kentleşme",
          metin: "Kaya (2018) Adıyaman'ın uzun yıllar boyunca tarıma, özellikle de tütün ekimine dayalı bir ekonomiye sahip olduğunu belirtir. Tekel döneminde topraksız ve az topraklı köylüler yarıcılık ve ortakçılık yoluyla tütünden geçimini sağlayabiliyordu. Tütün ekimine kota getirilmesi ve Tekel fabrikalarının kapatılması on binlerce üreticiyi kent merkezine ve büyük şehirlere göçe yöneltti. GAP kapsamında bazı toprakların ve yerleşim yerlerinin baraj suları altında kalması da iç göçü artırdı. Kaya'nın aktardığı verilere göre Adıyaman kent merkezinin nüfusu 1980'de 53.219 iken 1990'da 101.576'ya, 2012'de 217.789'a yükseldi. Bu dönüşümün ardından tekstil kentin sanayisinde öne çıktı ve sektörde kadın emeği ağırlık kazandı. Kaya'nın 350 tekstil işçisiyle yaptığı araştırma, kadın işçilerin ücret ve çalışma saatleri bakımından dezavantajlı bir konumda olduğunu gösteriyor." },
        { baslik: "Sosyolojik bir okuma",
          metin: "Adıyaman'ın yakın tarihi farklı kavramlarla okunabilir. Kazanın il yapılması ve Besni tartışması, idari kararların yerel aidiyetlerle nasıl karşılaştığını gösteren bir merkez-çevre örneği olarak ele alınabilir. Tütün üreticiliğinden fabrika işçiliğine geçiş, Marx'ın yabancılaşma kavramı ve emeğin dönüşümü üzerine tartışmalar için zengin bir alan sunar. Kırdan kente göçle büyüyen çevre mahalleler, Tönnies'in cemaat-cemiyet ayrımı açısından tartışılabilir. Tekstil sektöründe kadın emeğinin yoğunlaşması ise toplumsal cinsiyet ve çalışma sosyolojisinin kesiştiği bir konu olarak öne çıkıyor. Bu haftanın makalesi olan Güler'in (2025) \"kırsal gettolar\" tartışması da Adıyaman'daki tarımsal dönüşümü düşünmek için yararlı bir çerçeve sağlıyor." },
        { baslik: "Bu yazının kapsamı",
          metin: "Bu yazı Adıyaman'ın tarihsel sosyolojisini 19. yüzyıldaki kent ekonomisi, il oluş süreci ve yakın dönemdeki tarımsal dönüşüm ile göç ekseninde ele alıyor. Bölgenin aşiret yapısı, Kürt ve Türkmen toplulukların tarihi, Hristiyan cemaatlerin sonraki dönemlerdeki durumu, Milli Mücadele yılları ve Nemrut Dağı çevresindeki arkeolojik miras ayrıca incelenmeyi hak eden konulardır. Bu başlıklar için DergiPark'ta ve YÖK Ulusal Tez Merkezi'nde \"Adıyaman\", \"Hısn-ı Mansur\", \"Besni\" ve \"Kâhta\" anahtar kelimeleriyle tarama yapabilirsin." }
      ],
      kavramlar: ["merkez-cevre", "yabancilasma", "cemaat-cemiyet", "sinif-bilinci"]
    },
    {
      id: "afyonkarahisar", ad: "Afyonkarahisar", plaka: "03", hafta: "2026-11-30",
      ozet: "Osmanlı döneminde Karahisar-ı Sahib sancağı olarak bilinen Afyonkarahisar, aşiretlerin yerleştirildiği, dışarıdan gelen toplulukların iskân edildiği ve sonra kendisi göç veren bir bölge oldu. Haşhaş tarımı yörenin ekonomisini ve kimliğini uzun süre biçimlendirdi. Emirdağ'dan Belçika'ya ve Eskişehir'e uzanan göç ağları ise kentin yakın dönem sosyolojisini anlamak için önemli bir pencere açıyor.",
      bolumler: [
        { baslik: "Nüfus defterleri ve aşiretler",
          metin: "Emren ve Güneş (2023) ilk gerçek nüfus sayımının II. Mahmud döneminde, askere alınacakları ve vergi yükümlülerini belirlemek amacıyla yapıldığını hatırlatır. Yazarların incelediği 1840-1841 tarihli defter, Karahisar-ı Sahib sancağına bağlı Han-Barçın ve Sandıklı kazalarındaki aşiretlerin Müslüman erkek nüfusunu yaşları ve fiziki özellikleriyle birlikte kaydeder. Bu tür defterler devletin taşradaki toplulukları sayılabilir ve denetlenebilir hâle getirme çabasını somut biçimde gösterir." },
        { baslik: "Emirdağ: iskândan göçe",
          metin: "Şahbaz (2021) Emirdağ'ın geçmişte üç büyük yerleşme dalgası yaşadığını anlatır. 1730'da Rakka sancağından konar-göçer Türkmenler, 1830-1835 yıllarında Karabağ'dan sürgün edilen Türkler ve 1878-1913 arasında Balkanlardan gelen göçmenler bölgeye yerleşti. Yazara göre nüfus artışını destekleyen politikalar, yarı kurak iklim, tarımda makineleşme ve arazinin miras yoluyla parçalanması 1965'e gelindiğinde ciddi bir işsizlik sorunu doğurdu. Bu tarihten sonra ilçeden Belçika başta olmak üzere Batı Avrupa'ya ve Eskişehir'e yoğun bir göç başladı." },
        { baslik: "Eskişehir'e uzanan hemşehri ağları",
          metin: "Yiğit ve Ateş (2016) Eskişehir'de yaşayan Emirdağlıların kent içindeki dağılımını inceler. Çalışmaya göre Emirdağlılar Eskişehir'de yerli halktan sonra en kalabalık nüfus grubunu oluşturuyor. Yerleşilen mahalleyi belirleyen etkenler arasında akrabalık ilişkileri, çalışılan iş kolu ve memlekete yakınlık öne çıkıyor. Bu bulgu göçün akrabalık ve hemşehrilik bağlarıyla örülen ağlar üzerinden ilerlediğini düşündürüyor." },
        { baslik: "Haşhaş: ekonomi, yasak ve kimlik",
          metin: "Karakaya (2025) haşhaşın Afyonkarahisar'da gündelik yaşamın, inançların ve geleneksel ekolojik bilginin bir parçası olduğunu anlatır. Yazarın aktardığına göre 1938'de kurulan Toprak Mahsulleri Ofisi haşhaş ruhsatlandırmasında tekel yetkisi aldı. 26 Haziran 1971'de Bakanlar Kurulu kararıyla haşhaş ekimi ülke genelinde yasaklandı ve bu karar üreticileri olumsuz etkiledi. Ekim daha sonra denetimli bir düzen içinde yeniden başladı ve 1974'ten sonra kuru kapsüllerin TMO'ya teslimi zorunlu hâle geldi. Karakaya yöre haşhaşının Afyonkarahisar'ın uluslararası tanınırlığını artırdığını da belirtir." },
        { baslik: "Sosyolojik bir okuma",
          metin: "Afyonkarahisar'ın deneyimi birkaç kavramla birlikte düşünülebilir. Osmanlı nüfus defterleri ve haşhaş ekimini düzenleyen kararlar, merkezî otoritenin çevredeki üretimi ve nüfusu kayıt altına alma çabası olarak Şerif Mardin'in merkez-çevre çerçevesiyle tartışılabilir. Emirdağlıların Eskişehir ve Belçika'da akrabalık ve hemşehrilik ilişkileriyle yerleşmesi, Bourdieu'nun sosyal sermaye kavramı için güçlü bir örnek sunar. Bu ağlar kırdan gelenlerin yeni ortama uyumunu kolaylaştırdığı ölçüde Mübeccel Kıray'ın tampon mekanizma kavramıyla da okunabilir. Göçebe Türkmenlerin yerleştirilmesi İbn Haldun'un asabiyet tartışmasını hatırlatırken, köyden kente ve yurt dışına uzanan göç Tönnies'in cemaat ile cemiyet arasındaki geçişini düşünmek için elverişli bir alan açıyor." },
        { baslik: "Bu yazının kapsamı",
          metin: "Bu yazı Afyonkarahisar'ın tarihsel sosyolojisini Osmanlı nüfus kayıtları, Emirdağ'ın göç tarihi ve haşhaş ekonomisi üzerinden ele alıyor. Kurtuluş Savaşı ve Büyük Taarruz'un kent belleğindeki yeri, mermer ve termal turizm ekonomisi, Sandıklı ve Bolvadin gibi ilçelerin toplumsal yapısı ve Belçika'daki Türk topluluğunun sonraki kuşakları ayrıca incelenmeyi hak eden konulardır. Bu başlıklar için DergiPark'ta ve YÖK Ulusal Tez Merkezi'nde \"Afyonkarahisar\", \"Karahisar-ı Sahib\", \"Emirdağ\" ve \"haşhaş\" anahtar kelimeleriyle tarama yapabilirsin." }
      ],
      kavramlar: ["sosyal-sermaye", "tampon-mekanizma", "merkez-cevre", "cemaat-cemiyet", "asabiyet"]
    },
    {
      id: "agri", ad: "Ağrı", plaka: "04", hafta: "2026-12-07",
      ozet: "Osmanlı döneminde Bayezid sancağı olarak anılan Ağrı, Osmanlı ile İran arasında bir serhat bölgesiydi. Sınırı aşarak hareket eden konar-göçer aşiretler, savaşlar ve vergiler bölgenin nüfus yapısını yüzyıllar boyunca biçimlendirdi. Cumhuriyet döneminde il merkezi Karaköse'ye taşındı ve yüksek doğurganlığa karşın süren dış göç Ağrı'nın toplumsal yapısının belirleyici unsurlarından biri oldu.",
      bolumler: [
        { baslik: "Serhatta bir sancak",
          metin: "Kaya (2017) Bayezid sancağını Osmanlı-İran sınırında önemli bir serhat şehri olarak tanımlar. 16. yüzyılda başlayan Osmanlı-Safevi mücadelesi sonraki yüzyıllarda da sürdü ve bölge bu mücadelelerden olumsuz etkilendi. Yazara göre konar-göçer Kürt aşiretlerinin iki devlet arasında sürekli hareket hâlinde olması hem sancak halkını hem de iki devletin ilişkilerini etkiliyor, zaman zaman diplomatik krizlere yol açıyordu. Kaya'nın aktardığı belgelerde Zilan, Celali ve Haydaran gibi aşiretlerin hem Osmanlı hem de İran tarafından kendi saflarında tutulmak istendiği görülür, çünkü bu aşiretler askerî ve ekonomik bir güce sahipti." },
        { baslik: "Savaş, vergi ve nüfus kaybı",
          metin: "Kaya (2017) savaş ve olağanüstü dönemlerde toplanan ağır vergilerin pek çok aşireti göçe zorladığını, geride kalan küçük toplulukların ise büyük aşiretlerin baskısına maruz kaldığını belgelerle gösterir. 1828-1829 Osmanlı-Rus Savaşı sırasında sancak büyük bir nüfus kaybı yaşadı ve Müslüman nüfusun önemli bir kısmı başka yerlere göç etmek zorunda kaldı. Tunç ve Özçelik (2017) 1896 sayımına göre sancakta 68.110'u Müslüman ve 9.016'sı gayrimüslim olmak üzere 77.126 kişinin yaşadığını aktarır." },
        { baslik: "Bayazıt'tan Karaköse'ye",
          metin: "Tunç ve Aydın (2017) Doğubayazıt'ın Osmanlı döneminde Bayazıt sancağının merkezi olduğunu belirtir. 1700-1784 yılları arasında sancağı yöneten Çıldıroğulları döneminde yapılan imar hareketleri kenti canlandırmış, bugün şehrin simgesi olan İshak Paşa Sarayı da bu dönemde inşa edilmiştir. 1927'de Bakanlar Kurulu kararıyla vilayet merkezi Karaköse'ye taşındı ve Doğubayazıt bir kaza oldu. Tunç ve Özçelik (2017) Karakilise adının Kazım Karabekir Paşa döneminde Karaköse olarak değiştirildiğini, vilayetin adının da 1935'te Ağrı Dağı'ndan dolayı Ağrı olduğunu aktarır." },
        { baslik: "Sınır, aşiretler ve Ağrı isyanı",
          metin: "Karabalık (2025) Cumhuriyetin ilk yıllarında başlayan Ağrı isyanının Türkiye-İran sınır bölgesinde yaşayan Celali, Milanlı, Haydaranlı, Şikak ve Harki aşiretlerinin desteğiyle geniş bir alana yayıldığını anlatır. Takip edilen aşiretler sınırı geçerek İran'a sığındı ve bu durum iki ülke arasında gerginliğe yol açtı. Yazara göre gerginlik isyanın bastırılmasıyla yumuşadı ve 1932'de imzalanan antlaşmayla çözüme kavuştu. Bu süreç, Kaya'nın 19. yüzyıl için anlattığı sınır ötesi aşiret hareketliliğinin Cumhuriyet döneminde de siyasal sonuçlar doğurmaya devam ettiğini gösteriyor." },
        { baslik: "Yüksek doğurganlık ve dış göç",
          metin: "Tunç ve Özçelik (2017) il nüfusunun 1927'de 104.586 iken 1980'de 368.009'a yükseldiğini, bu artışın Türkiye ortalamasının altında kaldığını belirtir. Yazarlar bunun temel nedenini işsizliğe bağlı yoğun iç göç olarak görür. Doğurganlık Türkiye ortalamasının üzerinde seyretse de çalışma çağındaki nüfusun büyük bölümünün göç etmesi nüfus artışını yavaşlattı. Şahin (2021) TÜİK verilerine dayanarak ilin 2018 dışında 2011'den beri sürekli göç nedeniyle nüfus kaybettiğini aktarır. Ağrı merkezdeki konut kapıcılarıyla yaptığı araştırma kırdan gelenlerin işe akraba ve hemşehri ağları aracılığıyla girdiğini, çoğunun kayıtsız ve sözlü bir sözleşmeyle çalıştığını gösteriyor. Şahin köy ile kent arasındaki ilişkiyi \"pergel ayaklı\" bir dönüşümle açıklar: baba ocağı sabit ayak gibi yerinde kalırken göç eden aile üyeleri önce yakın, sonra uzak yerleri yoklar ve iki taraf birbirini desteklemeyi sürdürür." },
        { baslik: "Sosyolojik bir okuma",
          metin: "Ağrı'nın tarihi birkaç kavramla birlikte düşünülebilir. Osmanlı ve İran'ın sınır aşiretlerini kendi tarafında tutma çabası, Şerif Mardin'in merkez-çevre gerilimini bir serhat bölgesinde gözlemlemek için uygun bir örnek sunar. Aşiretlerin sınırın iki yakasında kurduğu dayanışma İbn Haldun'un asabiyet kavramıyla tartışılabilir. Kapıcılık gibi işlere akraba ve hemşehri ağlarıyla girilmesi Bourdieu'nun sosyal sermaye kavramını, Şahin'in pergel benzetmesi ise Mübeccel Kıray'ın tampon mekanizma kavramını hatırlatıyor. Bu haftanın makalesi ve kitabıyla birlikte düşünüldüğünde, kayıtsız ve güvencesiz çalışmanın büyük kentlerin dışında da gündelik yaşamın bir parçası olduğu görülebilir." },
        { baslik: "Bu yazının kapsamı",
          metin: "Bu yazı Ağrı'nın tarihsel sosyolojisini Bayezid sancağındaki aşiret hareketliliği, il merkezinin değişimi, Ağrı isyanı ve Cumhuriyet dönemindeki nüfus ve göç ekseninde ele alıyor. Bölgenin Ermeni nüfusunun 19. ve 20. yüzyıllardaki tarihi, 1877-1878 savaşının etkileri, Patnos, Diyadin ve Eleşkirt gibi ilçelerin toplumsal yapısı ve hayvancılık ekonomisi ayrıca incelenmeyi hak eden konulardır. Bu başlıklar için DergiPark'ta ve YÖK Ulusal Tez Merkezi'nde \"Ağrı\", \"Bayezid sancağı\", \"Doğubayazıt\" ve \"Karaköse\" anahtar kelimeleriyle tarama yapabilirsin." }
      ],
      kavramlar: ["merkez-cevre", "asabiyet", "sosyal-sermaye", "tampon-mekanizma"]
    }
  ]
};
