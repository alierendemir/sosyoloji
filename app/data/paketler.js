/*
  Ders paketleri. Her paket uygulamadaki mevcut kuramcı ve kavram kayıtlarından seçilir.
  Yeni paket eklerken yalnızca kuramcilar.js ve kavramlar.js içinde bulunan id değerlerini kullan.
  Paket sayfası: #/paket/<id> · Kullanıcının kendi paketi: #/paket/ozel?ad=...&q=...&k=...
*/
window.PAKETLER = [
  {
    id: "degisim", ad: "Değişim Sosyolojisi",
    aciklama: "Toplumların nasıl dönüştüğünü açıklayan klasik ve çağdaş yaklaşımlar. Sanayileşme, modernleşme, kentleşme ve Türkiye'deki toplumsal değişme tartışmalarını bir arada çalışmak için hazırlandı.",
    kuramcilar: ["comte", "marx", "tonnies", "durkheim", "weber", "elias", "giddens", "beck", "bauman", "ibnhaldun", "berkes", "kiray"],
    kavramlar: ["uc-hal", "mekanik-organik", "cemaat-cemiyet", "anomi", "rasyonellesme", "uygarlasma-sureci", "dusunumsellik", "risk-toplumu", "akiskan-modernite", "asabiyet", "cagdaslasma", "tampon-mekanizma"]
  },
  {
    id: "bilgi", ad: "Bilgi Sosyolojisi",
    aciklama: "Bilginin, düşüncenin ve gerçekliğin toplumsal koşullarla nasıl biçimlendiğini soran yaklaşımlar. İdeoloji, söylem, hegemonya ve sosyal inşa kavramlarını birlikte çalışmak için uygun bir paket.",
    kuramcilar: ["marx", "gramsci", "mead", "mills", "berger", "habermas", "foucault", "bourdieu"],
    kavramlar: ["altyapi-ustyapi", "sinif-bilinci", "hegemonya", "organik-aydin", "genellestirilmis-oteki", "sosyolojik-imgelem", "sosyal-insa", "iletisimsel-eylem", "soylem", "habitus", "sembolik-siddet"]
  },
  {
    id: "klasik", ad: "Klasik Sosyoloji Kuramları",
    aciklama: "Sosyolojinin kurucu düşünürleri ve temel kavramları. Lisans düzeyindeki klasik kuramlar dersine hazırlanırken başvurulabilecek bir çerçeve sunar.",
    kuramcilar: ["comte", "marx", "tonnies", "durkheim", "simmel", "weber"],
    kavramlar: ["pozitivizm", "uc-hal", "yabancilasma", "sinif-bilinci", "meta-fetisizmi", "altyapi-ustyapi", "cemaat-cemiyet", "toplumsal-olgu", "mekanik-organik", "kolektif-bilinc", "anomi", "blase", "yabanci", "verstehen", "ideal-tip", "rasyonellesme", "otorite-tipleri"]
  },
  {
    id: "cagdas", ad: "Çağdaş Sosyoloji Kuramları",
    aciklama: "Yirminci yüzyılın ikinci yarısından bugüne uzanan kuramsal tartışmalar. İktidar, kültür, modernlik, dijital toplum ve toplumsal cinsiyet başlıklarını kapsar.",
    kuramcilar: ["habermas", "foucault", "bourdieu", "baudrillard", "giddens", "beck", "bauman", "castells", "butler"],
    kavramlar: ["kamusal-alan", "iletisimsel-eylem", "disiplin", "panoptikon", "biyoiktidar", "soylem", "habitus", "kulturel-sermaye", "alan", "simulasyon", "yapilasma", "dusunumsellik", "risk-toplumu", "akiskan-modernite", "ag-toplumu", "performatiflik"]
  },
  {
    id: "etkilesim", ad: "Mikro Sosyoloji ve Etkileşim",
    aciklama: "Benliğin, kimliğin ve gündelik etkileşimin sosyolojisi. Yüz yüze ilişkileri, rolleri ve damgalanmayı inceleyen nitel çalışmalar için yararlı bir başlangıç.",
    kuramcilar: ["simmel", "mead", "goffman", "berger", "butler"],
    kavramlar: ["blase", "yabanci", "genellestirilmis-oteki", "ben-beni", "dramaturji", "damga", "sosyal-insa", "performatiflik"]
  },
  {
    id: "iktidar", ad: "Siyaset Sosyolojisi",
    aciklama: "Otorite, iktidar, kamusal alan ve devlet-toplum ilişkileri üzerine temel yaklaşımlar. Türkiye'deki merkez-çevre tartışmasını da içerir.",
    kuramcilar: ["weber", "gramsci", "arendt", "habermas", "foucault", "mardin"],
    kavramlar: ["otorite-tipleri", "hegemonya", "organik-aydin", "kotulugun-siradanligi", "kamusal-alan", "iletisimsel-eylem", "disiplin", "panoptikon", "biyoiktidar", "merkez-cevre"]
  },
  {
    id: "turkiye", ad: "Türk Sosyolojisi ve Modernleşme",
    aciklama: "İbn Haldun'dan Mübeccel Kıray'a uzanan bir çizgide Türkiye'nin toplumsal yapısını ve modernleşmesini açıklamaya çalışan düşünürler.",
    kuramcilar: ["ibnhaldun", "gokalp", "sabahattin", "berkes", "mardin", "kiray"],
    kavramlar: ["asabiyet", "hars-medeniyet", "tesebbus-i-sahsi", "cagdaslasma", "merkez-cevre", "tampon-mekanizma"]
  },
  {
    id: "islevselcilik", ad: "İşlevselcilik ve Toplumsal Düzen",
    aciklama: "Toplumu birbirine bağlı parçalardan oluşan bir bütün olarak ele alan yaklaşımlar. Durkheim'dan Parsons ve Merton'a uzanan geleneği izlemek için hazırlandı.",
    kuramcilar: ["durkheim", "parsons", "merton"],
    kavramlar: ["toplumsal-olgu", "kolektif-bilinc", "mekanik-organik", "anomi", "agil", "acik-gizil-islev"]
  }
];
