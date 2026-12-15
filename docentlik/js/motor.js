/*
  Doçentlik Defteri puanlama motoru.
  Kaynak: ÜAK Doçentlik Başvuru Şartları, Tablo 11 (Sosyal, Beşeri ve İdari Bilimler Temel Alanı).
  Bu dosya tarayıcıya ve Node'a bağımlı değildir. Testler: docentlik/test/motor.test.mjs

  Kayıt alanları (hepsi isteğe bağlı değildir, eksikAlanlar() neyin gerektiğini söyler):
    tur        makale | kitap | bolum | ansiklopedi | bildiri | atif | danismanlik | proje | patent | odul | editorluk | diger
    dizin      makale: ssci-scie | ahci | esci-scopus | diger-uluslararasi | trdizin | diger-hakemli
               kitap, bolum, ansiklopedi: bkci | diger      bildiri: cpci | diger
    q          Q1 | Q2 | Q3 | Q4 (yalnızca ssci-scie makalede)
    makaleTuru ozgun | not (editöre mektup, araştırma notu, özet, kitap kritiği)
    yazarSayisi, tezden, dersKitabi, maddeSayisi, donem (sonra | once), onay
    kaynak     dergi, kitap ya da toplantı adı      kitapAdi  bölümün yer aldığı kitap
    alt, adet, esDanisman, kisiSayisi  (yayın dışı kayıtlar)
    atıf kaydı iki biçimde tutulur: toplu (alt + adet) ya da tek atıf (atifYapan dolu, adet 1).
      atifYapan          { baslik, kaynak, yil, doi, yazarlar }  atıf yapan yayın
      atifYapilanId      adayın atıf alan eserinin kayıt kimliği  atifYapilanBaslik  kayıt yoksa başlığı
      ozAtif             true ise aday atıf yapan yayının yazarlarından biridir ve atıf puanlanmaz
*/

export const ESIK = { toplam: 100, doktoraSonrasi: 90 };

export const MADDELER = [
  { no: 1, ad: "Uluslararası Makale", tavan: null },
  { no: 2, ad: "Ulusal Makale", tavan: null },
  { no: 3, ad: "Lisansüstü Tezlerden Üretilmiş Yayın", tavan: 20 },
  { no: 4, ad: "Kitap", tavan: 20 },
  { no: 5, ad: "Atıf", tavan: 10 },
  { no: 6, ad: "Lisansüstü Tez Danışmanlığı", tavan: 10 },
  { no: 7, ad: "Bilimsel Araştırma Projesi", tavan: 20 },
  { no: 8, ad: "Bilimsel Toplantı", tavan: 10 },
  { no: 9, ad: "Eğitim-Öğretim", tavan: 6 },
  { no: 10, ad: "Patent/Faydalı Model", tavan: null },
  { no: 11, ad: "Ödül", tavan: 25 },
  { no: 12, ad: "Editörlük", tavan: 4 },
  { no: 13, ad: "Diğer", tavan: 20 }
];

/* 13. maddenin c, d ya da e bentlerinden en az 10 puan istenen bilim alanları */
export const OZEL_ILETISIM_ALANLARI = [
  "Görsel İletişim Tasarımı",
  "İletişim Çalışmaları",
  "Reklamcılık",
  "Sinema",
  "Halkla İlişkiler"
];

export const SECENEKLER = {
  makaleDizin: [
    ["ssci-scie", "SSCI ya da SCIE"],
    ["ahci", "AHCI"],
    ["esci-scopus", "ESCI ya da Scopus"],
    ["diger-uluslararasi", "Diğer uluslararası indeks"],
    ["trdizin", "TR Dizin"],
    ["diger-hakemli", "Diğer hakemli (ulusal)"]
  ],
  kitapDizin: [["bkci", "BKCI"], ["diger", "Diğer uluslararası/ulusal"]],
  bildiriDizin: [["cpci", "CPCI"], ["diger", "Diğer uluslararası/ulusal"]],
  atif: [
    ["a", "SCIE, SSCI, AHCI, ESCI ya da Scopus kapsamında atıf (3)"],
    ["b", "BKCI kapsamındaki kitapta atıf (2)"],
    ["c", "TR Dizin kapsamındaki dergide atıf (2)"],
    ["d", "Diğer uluslararası/ulusal kitap ya da dergide atıf (1)"]
  ],
  danismanlik: [["doktora", "Doktora tezi (5)"], ["yl", "Yüksek lisans tezi (3)"]],
  proje: [
    ["a-yurutucu", "AB Çerçeve Programı/TÜBİTAK projesinde koordinatör/yürütücü (15)"],
    ["a-arastirmaci", "AB Çerçeve Programı/TÜBİTAK projesinde araştırmacı (10)"],
    ["a-danisman", "AB Çerçeve Programı/TÜBİTAK projesinde danışman (5)"],
    ["b", "Uluslararası destekli projede yürütücü/araştırmacı/danışman (10)"],
    ["c", "Kamu kurumu/özel kuruluşla Ar-Ge/Ür-Ge projesi (5)"],
    ["d", "Üniversite BAP projesinde yürütücü (3)"]
  ],
  patent: [
    ["a", "Tescil edilmiş uluslararası patent (20)"],
    ["b", "Tescil edilmiş ulusal patent (10)"],
    ["c", "Tescil edilmiş faydalı model (5)"],
    ["d", "Kişisel patent başvurusu (2)"]
  ],
  odul: [
    ["a", "YÖK Yılın Doktora Tezi Ödülü"],
    ["b", "YÖK Üstün Başarı Ödülü"],
    ["c", "TÜBİTAK Bilim Ödülü"],
    ["d", "TÜBİTAK Teşvik Ödülü (UBYT hariç)"],
    ["e", "TÜBA GEBİP Ödülü"],
    ["f", "TÜBA TESEP Ödülü"]
  ],
  editorluk: [
    ["a", "SCIE, SSCI, AHCI, ESCI ya da Scopus dergisinde editörlük (2)"],
    ["b", "BKCI ya da Scopus kitabında editörlük (1)"],
    ["c", "TR Dizin dergisinde editörlük (1)"]
  ],
  diger: [
    ["a", "Web of Science'a göre h-indeksi en az 5 (5)"],
    ["b", "İlk 300 üniversitede en az altı ay yurt dışı araştırma/öğretim (5)"],
    ["c", "Film festivalinde jüri üyeliği/yürütücülük/koordinatörlük/danışmanlık (5)"],
    ["d", "Kısa/uzun metraj filmde yönetmenlik, yönetmen yardımcılığı, danışmanlık (5)"],
    ["e", "Dizi, belgesel, klip, reklam ya da film içeriğinde alanla ilgili görev (5)"]
  ]
};

const Q_PUAN = { Q1: 30, Q2: 20, Q3: 15, Q4: 10 };
const ATIF_PUAN = { a: 3, b: 2, c: 2, d: 1 };
const PROJE_PUAN = { "a-yurutucu": 15, "a-arastirmaci": 10, "a-danisman": 5, b: 10, c: 5, d: 3 };
const PATENT_PUAN = { a: 20, b: 10, c: 5, d: 2 };
const EDITORLUK_PUAN = { a: 2, b: 1, c: 1 };

const YAYIN_TURLERI = ["makale", "kitap", "bolum", "ansiklopedi", "bildiri"];
const EPS = 1e-9;

export function yayinMi(k) {
  return YAYIN_TURLERI.indexOf(k && k.tur) !== -1;
}

/* Türkçe karakterleri ve noktalama işaretlerini sadeleştirerek ad karşılaştırır */
export function sadelestir(s) {
  return String(s || "")
    .toLocaleLowerCase("tr")
    .replace(/[âà]/g, "a").replace(/[îì]/g, "i").replace(/[ûù]/g, "u")
    .replace(/[^0-9a-zçğıöşü]+/g, " ")
    .trim();
}

export function donemTahmin(yil, doktoraYili) {
  const y = parseInt(yil, 10), d = parseInt(doktoraYili, 10);
  if (!y || !d) return "";
  if (y > d) return "sonra";
  if (y < d) return "once";
  return ""; /* doktora yılında yayımlanan eserde ay bilgisi gerekir, kullanıcı seçer */
}

/* Kaydın puanlanabilmesi için eksik olan alanlar. Boş dizi kayıt tamam demektir. */
export function eksikAlanlar(k) {
  const e = [];
  if (!k || !k.tur) return ["tür"];
  /* Öz-atıf ve tezdeki atıf puanlanmaz. Bent ya da dönem sorulmaz, bentBul nedenini söyler. */
  if (k.tur === "atif" && (k.ozAtif || (k.atifYapan && k.atifYapan.belgeTuru === "tez"))) return [];
  if (yayinMi(k)) {
    if (!k.dizin) e.push("dizin");
    if (k.tur === "makale") {
      if (!k.makaleTuru) e.push("makale türü");
      if (k.dizin === "ssci-scie" && k.makaleTuru !== "not" && !Q_PUAN[k.q]) e.push("Q değeri");
    }
    if (k.tur === "ansiklopedi") {
      if (!(k.maddeSayisi >= 1)) e.push("madde sayısı");
    } else if (!(k.yazarSayisi >= 1)) e.push("yazar sayısı");
    if (k.tur !== "ansiklopedi" && typeof k.tezden !== "boolean") e.push("tezden üretildi mi");
  } else {
    if (["atif", "danismanlik", "proje", "patent", "odul", "editorluk", "diger"].indexOf(k.tur) !== -1 && !k.alt) e.push("bent");
    if (k.tur === "atif" && !k.atifYapan && !(k.adet >= 1)) e.push("atıf sayısı");
    if (k.tur === "patent" && !(k.kisiSayisi >= 1)) e.push("kişi sayısı");
  }
  if (k.donem !== "sonra" && k.donem !== "once") e.push("doktora öncesi/sonrası");
  return e;
}

/*
  Tek bir kaydı Tablo 11'deki bentine yerleştirir.
  Dönüş: { madde, bent, tam (bölünmemiş puan), puan (yazar/kişi sayısına bölünmüş), uyari }
  madde null ise kayıt puanlanmaz, uyari nedenini söyler.
*/
export function bentBul(k) {
  const bos = function (uyari) { return { madde: null, bent: null, tam: 0, puan: 0, uyari: uyari }; };
  const bol = function (madde, bent, tam, bolen) {
    const n = bolen >= 1 ? bolen : 1;
    return { madde: madde, bent: bent, tam: tam, puan: tam / n, uyari: "" };
  };
  const yazar = k.yazarSayisi;

  switch (k.tur) {
    case "makale": {
      const intl = ["ssci-scie", "ahci", "esci-scopus", "diger-uluslararasi"].indexOf(k.dizin) !== -1;
      if (k.makaleTuru === "not") {
        if (k.tezden) return bos("Tezden üretilmiş editöre mektup, not, özet ya da kitap kritiği için 3. maddede bent yok.");
        if (intl) return bol(1, "e", 3, yazar);
        return bol(2, "c", 2, yazar);
      }
      if (k.tezden) {
        if (k.dizin === "ssci-scie" || k.dizin === "ahci") return bol(3, "a", 20, yazar);
        if (k.dizin === "esci-scopus") return bol(3, "b", 10, yazar);
        if (k.dizin === "diger-uluslararasi") return bol(3, "c", 5, yazar);
        if (k.dizin === "trdizin") return bol(3, "d", 8, yazar);
        return bos("Tezden üretilmiş makale TR Dizin ya da uluslararası indeks dışındaysa 3. maddede bent yok.");
      }
      if (k.dizin === "ssci-scie") return bol(1, "a", Q_PUAN[k.q] || 0, yazar);
      if (k.dizin === "ahci") return bol(1, "b", 20, yazar);
      if (k.dizin === "esci-scopus") return bol(1, "c", 10, yazar);
      if (k.dizin === "diger-uluslararasi") return bol(1, "d", 5, yazar);
      if (k.dizin === "trdizin") return bol(2, "a", 10, yazar);
      return bol(2, "b", 4, yazar);
    }
    case "kitap":
      if (k.dersKitabi) return bos("Tablo 11 ders kitabı dışındaki özgün bilimsel kitapları puanlar.");
      if (k.tezden) return k.dizin === "bkci" ? bol(3, "e", 20, yazar) : bol(3, "g", 3, yazar);
      return k.dizin === "bkci" ? bol(4, "a", 20, yazar) : bol(4, "c", 5, yazar);
    case "bolum":
      if (k.tezden) return k.dizin === "bkci" ? bol(3, "f", 10, yazar) : bol(3, "h", 2, yazar);
      return k.dizin === "bkci" ? bol(4, "b", 10, yazar) : bol(4, "d", 3, yazar);
    case "ansiklopedi":
      if (!(k.maddeSayisi >= 3)) return bos("Aynı ansiklopedide en az üç madde bir kitap bölümü sayılır. Üçten az madde puanlanmaz.");
      return k.dizin === "bkci" ? bol(4, "b", 10, 1) : bol(4, "d", 3, 1);
    case "bildiri":
      if (k.tezden) return k.dizin === "cpci" ? bol(3, "ı", 3, yazar) : bol(3, "i", 2, yazar);
      return k.dizin === "cpci" ? bol(8, "a", 5, yazar) : bol(8, "b", 3, yazar);
    case "atif":
      if (k.ozAtif) return bos("Adayın kendi eserlerine yaptığı atıf değerlendirmeye alınmaz.");
      if (k.atifYapan && k.atifYapan.belgeTuru === "tez") return bos("Tezde yapılan atıf, Tablo 11'de sayılan kitap ya da dergi atıfları arasında yer almaz.");
      if (!ATIF_PUAN[k.alt]) return bos("Atıf bendi seçilmedi.");
      return bol(5, k.alt, ATIF_PUAN[k.alt] * (k.atifYapan ? 1 : (k.adet || 0)), 1);
    case "danismanlik": {
      const p = k.alt === "doktora" ? 5 : k.alt === "yl" ? 3 : 0;
      if (!p) return bos("Danışmanlık türü seçilmedi.");
      return bol(6, k.alt === "doktora" ? "a" : "b", p, k.esDanisman ? 2 : 1);
    }
    case "proje":
      if (!PROJE_PUAN[k.alt]) return bos("Proje bendi seçilmedi.");
      return bol(7, k.alt.charAt(0), PROJE_PUAN[k.alt], 1);
    case "patent":
      if (!PATENT_PUAN[k.alt]) return bos("Patent bendi seçilmedi.");
      return bol(10, k.alt, PATENT_PUAN[k.alt], k.kisiSayisi);
    case "odul":
      if (!/^[a-f]$/.test(k.alt || "")) return bos("Ödül seçilmedi.");
      return bol(11, k.alt, 25, 1);
    case "editorluk":
      if (!EDITORLUK_PUAN[k.alt]) return bos("Editörlük bendi seçilmedi.");
      return bol(12, k.alt, EDITORLUK_PUAN[k.alt], 1);
    case "diger":
      if (!/^[a-e]$/.test(k.alt || "")) return bos("Bent seçilmedi.");
      return bol(13, k.alt, 5, 1);
    default:
      return bos("Tür tanınmadı.");
  }
}

function topla(dizi, alan) {
  return dizi.reduce(function (t, x) { return t + (alan ? x[alan] : x); }, 0);
}

/* Tavan ve alt tavanları uygular. Doktora sonrası puan önce sayılır, çünkü aday beyan edeceği eserleri kendisi seçer. */
function tavanUygula(kalemler, tavan, altBentler, altTavan) {
  const alt = kalemler.filter(function (k) { return altBentler && altBentler.indexOf(k.bent) !== -1; });
  const ana = kalemler.filter(function (k) { return !(altBentler && altBentler.indexOf(k.bent) !== -1); });
  const sonra = function (d) { return d.filter(function (k) { return k.donem === "sonra"; }); };
  const altTum = Math.min(altTavan == null ? Infinity : altTavan, topla(alt, "puan"));
  const altSonra = Math.min(altTavan == null ? Infinity : altTavan, topla(sonra(alt), "puan"));
  const ham = topla(kalemler, "puan");
  const tum = Math.min(tavan == null ? Infinity : tavan, altTum + topla(ana, "puan"));
  const ds = Math.min(tum, tavan == null ? Infinity : tavan, altSonra + topla(sonra(ana), "puan"));
  return { ham: ham, puan: tum, doktoraSonrasi: ds };
}

/* Aynı kitaptan (ya da aynı toplantıdan) yalnızca en yüksek puanlı bir kayıt sayılır */
function tekillestir(kalemler, bentler, anahtarAlan, gerekce) {
  const gruplar = {};
  const dis = [];
  kalemler.forEach(function (k) {
    if (bentler.indexOf(k.bent) === -1) return;
    const ad = sadelestir(k.kayit[anahtarAlan]);
    if (!ad) return;
    (gruplar[ad] = gruplar[ad] || []).push(k);
  });
  Object.keys(gruplar).forEach(function (ad) {
    const g = gruplar[ad].slice().sort(function (x, y) {
      if (y.puan !== x.puan) return y.puan - x.puan;
      return (y.donem === "sonra" ? 1 : 0) - (x.donem === "sonra" ? 1 : 0);
    });
    g.slice(1).forEach(function (k) { dis.push(k); });
  });
  dis.forEach(function (k) { k.disarida = gerekce; });
  return kalemler.filter(function (k) { return !k.disarida; });
}

/* Bir eserin aynı yayında aldığı birden fazla atıf tek sayılır. Anahtar: atıf alan eser + atıf yapan yayın. */
export function atifAnahtari(k) {
  if (!k || !k.atifYapan) return "";
  const alan = k.atifYapilanId || sadelestir(k.atifYapilanBaslik);
  const y = k.atifYapan;
  const yapan = y.doi ? "doi:" + String(y.doi).toLowerCase() : sadelestir(y.baslik) || (y.trdizinId ? "tr:" + y.trdizinId : "");
  if (!alan || !yapan) return "";
  return alan + "|" + yapan;
}
function atiflariTekillestir(kalemler) {
  const gorulen = {};
  const sirali = kalemler.slice().sort(function (x, y) {
    if (y.puan !== x.puan) return y.puan - x.puan;
    return (y.donem === "sonra" ? 1 : 0) - (x.donem === "sonra" ? 1 : 0);
  });
  sirali.forEach(function (k) {
    const a = atifAnahtari(k.kayit);
    if (!a) return;
    if (gorulen[a]) k.disarida = "Adayın bir eserine aynı yayında yapılan birden fazla atıf tek atıf sayılır.";
    else gorulen[a] = true;
  });
  return kalemler.filter(function (k) { return !k.disarida; });
}

function kosul(id, metin, saglandi, durum) {
  return { id: id, metin: metin, saglandi: !!saglandi, durum: durum || "" };
}

function yuvarla(x) { return Math.round(x * 100) / 100; }
export function bicim(x) {
  const y = yuvarla(x);
  return (Number.isInteger(y) ? String(y) : y.toFixed(2).replace(/0$/, "")).replace(".", ",");
}

/* Ulusal makale koşulunda farklı dergiler sayılır. Her dergiden bir makale seçilir, tek yazarlı olan öne alınır. */
function dergiSayimi(kalemler) {
  const dergiler = {};
  let adsiz = 0;
  kalemler.forEach(function (k) {
    let ad = sadelestir(k.kayit.kaynak);
    if (!ad) { adsiz++; ad = "#" + k.kayit.id; }
    dergiler[ad] = dergiler[ad] || k.kayit.yazarSayisi === 1;
  });
  const adlar = Object.keys(dergiler);
  return {
    dergi: adlar.length,
    tekYazarliDergi: adlar.filter(function (a) { return dergiler[a]; }).length,
    adsiz: adsiz
  };
}

function egitimKalemi(profil) {
  const e = (profil && profil.egitim) || {};
  const yariyil = parseInt(e.yariyil, 10) || 0;
  const yil = parseInt(e.yil, 10) || 0;
  let p = 2 * Math.floor(yariyil / 4) + 2 * Math.floor(yil / 2);
  if (e.kadro2yil) p = Math.max(p, 2);
  return p;
}

/*
  Ana hesap. veri = { profil: { doktoraYili, alan, yabanci, egitim: { yariyil, yil, kadro2yil } }, kayitlar: [...] }
  Dönüş: maddeler, genel koşullar, eksikler ve kayıt bazında açıklamalar.
*/
export function hesapla(veri) {
  const profil = (veri && veri.profil) || {};
  const kayitlar = (veri && veri.kayitlar) || [];
  const kalemler = [];
  const bekleyen = [];
  const puansiz = [];

  kayitlar.forEach(function (kayit) {
    if (kayit.onay === false) { bekleyen.push(kayit); return; }
    const eksik = eksikAlanlar(kayit);
    if (eksik.length) { puansiz.push({ kayit: kayit, neden: "Eksik bilgi: " + eksik.join(", ") }); return; }
    const b = bentBul(kayit);
    if (b.madde == null) { puansiz.push({ kayit: kayit, neden: b.uyari }); return; }
    kalemler.push({ kayit: kayit, madde: b.madde, bent: b.bent, tam: b.tam, puan: b.puan, donem: kayit.donem, disarida: "" });
  });

  const egitimPuan = egitimKalemi(profil);
  if (egitimPuan > 0) {
    kalemler.push({ kayit: { id: "egitim", tur: "egitim", baslik: "Doktora sonrası verilen dersler" }, madde: 9, bent: "a/b", tam: egitimPuan, puan: egitimPuan, donem: "sonra", disarida: "" });
  }

  const sonuc = { maddeler: [], kosullar: [], toplam: 0, doktoraSonrasi: 0, bekleyen: bekleyen, puansiz: puansiz, disarida: [] };
  const maddeKalemleri = function (no) { return kalemler.filter(function (k) { return k.madde === no; }); };
  const sonraFiltre = function (k) { return k.donem === "sonra"; };

  MADDELER.forEach(function (m) {
    let ks = maddeKalemleri(m.no);
    let altBentler = null, altTavan = null;
    const kos = [];

    if (m.no === 4) {
      ks = tekillestir(ks, ["b", "d"], "kitapAdi", "Aynı kitaptaki bölümlerden yalnızca biri puanlanır.");
      altBentler = ["c", "d"]; altTavan = 5;
    }
    if (m.no === 5) ks = atiflariTekillestir(ks);
    if (m.no === 8) ks = tekillestir(ks, ["a", "b"], "kaynak", "Aynı bilimsel toplantıda sunulan en fazla bir çalışma puanlanır.");
    if (m.no === 3) { altBentler = ["g", "h"]; altTavan = 5; }

    const t = tavanUygula(ks, m.tavan, altBentler, altTavan);

    if (m.no === 1) {
      const p = topla(ks.filter(function (k) { return k.bent !== "e" && sonraFiltre(k); }), "puan");
      kos.push(kosul("m1", "Doktora sonrası a, b, c ya da d bentlerinden en az 10 puan", p >= 10 - EPS, bicim(p) + " / 10 puan"));
    }
    if (m.no === 2) kos.push(ulusalKosul(kalemler, profil));
    if (m.no === 3) {
      const n = ks.filter(function (k) { return "abcdefgh".indexOf(k.bent) !== -1; }).length;
      kos.push(kosul("m3", "Lisansüstü tezden üretilmiş en az bir yayın (a-h bentleri)", n >= 1, n + " yayın"));
    }
    if (m.no === 4) {
      const ds = ks.filter(sonraFiltre);
      const kitap = ds.filter(function (k) { return k.bent === "a" || k.bent === "c"; }).length;
      const bolum = ds.filter(function (k) { return k.bent === "b" || k.bent === "d"; }).length;
      kos.push(kosul("m4", "Doktora sonrası en az bir kitap ya da farklı kitaplarda iki bölüm", kitap >= 1 || bolum >= 2, kitap + " kitap, " + bolum + " bölüm"));
    }
    if (m.no === 5) {
      const p = topla(ks.filter(sonraFiltre), "puan");
      kos.push(kosul("m5", "Doktora sonrası yapılmış yayınlardaki atıflardan en az 5 puan", p >= 5 - EPS, bicim(p) + " / 5 puan"));
    }
    if (m.no === 8) {
      const p = topla(ks.filter(sonraFiltre), "puan");
      kos.push(kosul("m8", "Doktora sonrası bilimsel toplantı çalışmalarından en az 5 puan", p >= 5 - EPS, bicim(p) + " / 5 puan"));
    }
    if (m.no === 9) kos.push(kosul("m9", "Eğitim-öğretimden en az 2 puan", t.puan >= 2 - EPS, bicim(t.puan) + " / 2 puan"));
    if (m.no === 13 && ozelIletisimAlani(profil.alan)) {
      const p = topla(ks.filter(function (k) { return "cde".indexOf(k.bent) !== -1; }), "puan");
      kos.push(kosul("m13", "Bu bilim alanında 13. maddenin c, d ya da e bentlerinden en az 10 puan", p >= 10 - EPS, bicim(p) + " / 10 puan"));
    }

    sonuc.maddeler.push({
      no: m.no, ad: m.ad, tavan: m.tavan, ham: t.ham, puan: t.puan,
      doktoraSonrasi: t.doktoraSonrasi, kalemler: maddeKalemleri(m.no), kosullar: kos,
      tavanAsildi: m.tavan != null && t.ham > m.tavan + EPS
    });
    kos.forEach(function (k) { sonuc.kosullar.push(Object.assign({ madde: m.no }, k)); });
  });

  sonuc.disarida = kalemler.filter(function (k) { return k.disarida; }).map(function (k) { return { kayit: k.kayit, neden: k.disarida }; });
  sonuc.toplam = topla(sonuc.maddeler, "puan");
  sonuc.doktoraSonrasi = topla(sonuc.maddeler.filter(function (m) { return m.no !== 3; }), "doktoraSonrasi");

  sonuc.genel = [
    kosul("toplam", "Toplam en az 100 puan", sonuc.toplam >= ESIK.toplam - EPS, bicim(sonuc.toplam) + " / 100 puan"),
    kosul("ds", "Doktora sonrası en az 90 puan (3. madde hariç)", sonuc.doktoraSonrasi >= ESIK.doktoraSonrasi - EPS, bicim(sonuc.doktoraSonrasi) + " / 90 puan")
  ];
  const tumu = sonuc.genel.concat(sonuc.kosullar);
  sonuc.eksikler = tumu.filter(function (k) { return !k.saglandi; });
  sonuc.basvuruyaHazir = sonuc.eksikler.length === 0;
  return sonuc;
}

export function ozelIletisimAlani(alan) {
  const a = sadelestir(alan);
  return !!a && OZEL_ILETISIM_ALANLARI.some(function (x) { return sadelestir(x) === a; });
}

/*
  2. madde: doktora sonrası TR Dizin'de, farklı dergilerde, üçü tek yazarlı en az beş makale.
  Sağlanamazsa 1. maddenin a ya da b bendinden biri tek yazarlı en az üç yayın.
  Yabancı uyruklu ve denklik başvurusu yapan adaylar aynı sayıyı 1a, 1b ya da 1c'den karşılayabilir.
  Not: Alternatif yolda metin "doktora sonrası" demiyor. Uygulama ihtiyatlı davranıp doktora sonrası yayınları sayar.
*/
function ulusalKosul(kalemler, profil) {
  const ds = kalemler.filter(function (k) { return k.donem === "sonra"; });
  const tr = ds.filter(function (k) { return k.madde === 2 && k.bent === "a"; });
  const s = dergiSayimi(tr);
  const ana = s.dergi >= 5 && s.tekYazarliDergi >= 3;
  let durum = s.dergi + " farklı dergi, " + s.tekYazarliDergi + " tek yazarlı";
  if (s.adsiz) durum += " (" + s.adsiz + " kayıtta dergi adı yok)";
  if (ana) return kosul("m2", "Doktora sonrası TR Dizin'de, farklı dergilerde, üçü tek yazarlı en az beş makale", true, durum);

  if (profil.yabanci) {
    const ya = ds.filter(function (k) { return k.madde === 1 && "abc".indexOf(k.bent) !== -1; });
    const tekY = ya.filter(function (k) { return k.kayit.yazarSayisi === 1; }).length;
    if (ya.length >= 5 && tekY >= 3) {
      return kosul("m2", "Ulusal makale koşulu yabancı uyruklu/denklik yoluyla (1a-c'den üçü tek yazarlı beş yayın)", true, ya.length + " yayın, " + tekY + " tek yazarlı");
    }
  }
  const alt = ds.filter(function (k) { return k.madde === 1 && (k.bent === "a" || k.bent === "b"); });
  const tekA = alt.filter(function (k) { return k.kayit.yazarSayisi === 1; }).length;
  if (alt.length >= 3 && tekA >= 1) {
    return kosul("m2", "Ulusal makale koşulu alternatif yolla (1a ya da 1b'den biri tek yazarlı üç yayın)", true, alt.length + " SSCI/SCIE/AHCI yayın, " + tekA + " tek yazarlı");
  }
  return kosul("m2", "Doktora sonrası TR Dizin'de, farklı dergilerde, üçü tek yazarlı en az beş makale (ya da 1a/1b'den biri tek yazarlı üç yayın)", false,
    durum + ". Alternatif: " + alt.length + " SSCI/SCIE/AHCI yayın, " + tekA + " tek yazarlı");
}
