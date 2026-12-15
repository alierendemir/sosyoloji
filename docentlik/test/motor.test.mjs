import { test } from "node:test";
import assert from "node:assert/strict";
import { hesapla, bentBul, eksikAlanlar, donemTahmin, ozelIletisimAlani } from "../js/motor.js";

let sayac = 0;
function makale(o) {
  return Object.assign({ id: "m" + (++sayac), tur: "makale", dizin: "trdizin", makaleTuru: "ozgun", yazarSayisi: 1, tezden: false, donem: "sonra", kaynak: "Dergi " + sayac }, o);
}
function kayit(tur, o) {
  const temel = { id: tur + (++sayac), tur: tur, donem: "sonra" };
  if (["kitap", "bolum", "bildiri"].includes(tur)) Object.assign(temel, { dizin: "diger", yazarSayisi: 1, tezden: false });
  return Object.assign(temel, o);
}
const madde = (s, no) => s.maddeler.find((m) => m.no === no);
const kos = (s, id) => s.kosullar.concat(s.genel).find((k) => k.id === id);
const yakin = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + " ≈ " + b);

/* Bütün zorunlu koşulları sağlayan örnek sosyoloji adayı: 102 puan, doktora sonrası 94 */
function hazirAday() {
  return {
    profil: { doktoraYili: 2018, alan: "Sosyoloji", egitim: { yariyil: 8, yil: 0, kadro2yil: true } },
    kayitlar: [
      makale({ dizin: "ssci-scie", q: "Q2", kaynak: "Current Sociology" }),
      makale({ kaynak: "Sosyoloji Dergisi" }),
      makale({ kaynak: "Toplum ve Bilim" }),
      makale({ kaynak: "Sosyolojik Bağlam" }),
      makale({ kaynak: "Mukaddime", yazarSayisi: 2 }),
      makale({ kaynak: "Toplumsal Değişim", yazarSayisi: 2 }),
      makale({ tezden: true, donem: "once", kaynak: "Tez Dergisi" }),
      kayit("kitap", {}),
      kayit("atif", { alt: "a", adet: 2 }),
      kayit("bildiri", { kaynak: "Ulusal Sosyoloji Kongresi" }),
      kayit("bildiri", { kaynak: "Uluslararası Göç Kongresi" }),
      kayit("proje", { alt: "a-arastirmaci" }),
      kayit("danismanlik", { alt: "yl" })
    ]
  };
}

test("SSCI makale Q değerine göre puan alır, çok yazarlıda eşit bölünür", () => {
  assert.equal(bentBul(makale({ dizin: "ssci-scie", q: "Q1" })).puan, 30);
  yakin(bentBul(makale({ dizin: "ssci-scie", q: "Q2", yazarSayisi: 3 })).puan, 20 / 3);
  assert.equal(bentBul(makale({ dizin: "ahci" })).puan, 20);
  assert.equal(bentBul(makale({ dizin: "esci-scopus", yazarSayisi: 2 })).puan, 5);
  assert.equal(bentBul(makale({ dizin: "diger-uluslararasi" })).puan, 5);
  assert.deepEqual([bentBul(makale({})).madde, bentBul(makale({})).bent, bentBul(makale({})).puan], [2, "a", 10]);
  assert.equal(bentBul(makale({ dizin: "diger-hakemli" })).puan, 4);
  assert.equal(bentBul(makale({ dizin: "ahci", makaleTuru: "not" })).bent, "e");
  assert.equal(bentBul(makale({ makaleTuru: "not" })).puan, 2);
});

test("Tezden üretilen yayınlar 3. maddeye gider ve kendi puanını alır", () => {
  const tr = bentBul(makale({ tezden: true }));
  assert.deepEqual([tr.madde, tr.bent, tr.puan], [3, "d", 8]);
  assert.equal(bentBul(makale({ tezden: true, dizin: "ssci-scie", q: "Q1" })).puan, 20);
  assert.equal(bentBul(kayit("kitap", { tezden: true, dizin: "bkci" })).bent, "e");
  assert.equal(bentBul(kayit("bolum", { tezden: true })).puan, 2);
  assert.equal(bentBul(kayit("bildiri", { tezden: true, dizin: "cpci" })).bent, "ı");
  assert.equal(bentBul(makale({ tezden: true, dizin: "diger-hakemli" })).madde, null);
  assert.equal(bentBul(makale({ tezden: true, makaleTuru: "not" })).madde, null);
});

test("3. madde en fazla 20 puan, g ve h bentleri birlikte en fazla 5 puan", () => {
  const s = hesapla({ profil: {}, kayitlar: [
    kayit("kitap", { tezden: true }), kayit("kitap", { tezden: true }), kayit("bolum", { tezden: true }), kayit("bolum", { tezden: true })
  ] });
  assert.equal(madde(s, 3).ham, 10);
  assert.equal(madde(s, 3).puan, 5);
  const s2 = hesapla({ profil: {}, kayitlar: [makale({ tezden: true, dizin: "ssci-scie", q: "Q1" }), makale({ tezden: true }), kayit("kitap", { tezden: true })] });
  assert.equal(madde(s2, 3).puan, 20);
  assert.equal(madde(s2, 3).tavanAsildi, true);
});

test("Tezden üretilmiş yayın yoksa 3. madde koşulu sağlanmaz, bildiri tek başına yetmez", () => {
  const s = hesapla({ profil: {}, kayitlar: [kayit("bildiri", { tezden: true })] });
  assert.equal(kos(s, "m3").saglandi, false);
  assert.equal(madde(s, 3).puan, 2);
  const s2 = hesapla({ profil: {}, kayitlar: [kayit("bolum", { tezden: true })] });
  assert.equal(kos(s2, "m3").saglandi, true);
});

test("4. madde: tavan 20, c+d en fazla 5, aynı kitaptan tek bölüm, ders kitabı sayılmaz", () => {
  const s = hesapla({ profil: {}, kayitlar: [
    kayit("kitap", {}), kayit("kitap", {}),
    kayit("bolum", { kitapAdi: "Göç Sosyolojisi" }), kayit("bolum", { kitapAdi: "göç  sosyolojisi" }),
    kayit("kitap", { dersKitabi: true })
  ] });
  const m = madde(s, 4);
  assert.equal(m.puan, 5);
  assert.equal(s.disarida.length, 1);
  assert.equal(s.puansiz.length, 1);
  const s2 = hesapla({ profil: {}, kayitlar: [kayit("kitap", { dizin: "bkci" }), kayit("bolum", { dizin: "bkci", kitapAdi: "A" }), kayit("kitap", {})] });
  assert.equal(madde(s2, 4).puan, 20);
});

test("4. madde zorunluluğu: doktora sonrası bir kitap ya da farklı kitaplarda iki bölüm", () => {
  const ayniKitap = hesapla({ profil: {}, kayitlar: [kayit("bolum", { kitapAdi: "A" }), kayit("bolum", { kitapAdi: "A" })] });
  assert.equal(kos(ayniKitap, "m4").saglandi, false);
  const ikiKitap = hesapla({ profil: {}, kayitlar: [kayit("bolum", { kitapAdi: "A" }), kayit("bolum", { kitapAdi: "B" })] });
  assert.equal(kos(ikiKitap, "m4").saglandi, true);
  const once = hesapla({ profil: {}, kayitlar: [kayit("kitap", { donem: "once" })] });
  assert.equal(kos(once, "m4").saglandi, false);
  const ansiklopedi = hesapla({ profil: {}, kayitlar: [kayit("ansiklopedi", { dizin: "diger", maddeSayisi: 3, kitapAdi: "Ansiklopedi" }), kayit("bolum", { kitapAdi: "B" })] });
  assert.equal(kos(ansiklopedi, "m4").saglandi, true);
  const azMadde = hesapla({ profil: {}, kayitlar: [kayit("ansiklopedi", { dizin: "diger", maddeSayisi: 2, kitapAdi: "X" })] });
  assert.equal(madde(azMadde, 4).puan, 0);
});

test("Atıf: tavan 10, doktora sonrası en az 5 puan, yazara bölünmez", () => {
  const s = hesapla({ profil: {}, kayitlar: [kayit("atif", { alt: "a", adet: 3 }), kayit("atif", { alt: "d", adet: 4, donem: "once" })] });
  assert.equal(madde(s, 5).ham, 13);
  assert.equal(madde(s, 5).puan, 10);
  assert.equal(madde(s, 5).doktoraSonrasi, 9);
  assert.equal(kos(s, "m5").saglandi, true);
  const az = hesapla({ profil: {}, kayitlar: [kayit("atif", { alt: "c", adet: 2 }), kayit("atif", { alt: "a", adet: 5, donem: "once" })] });
  assert.equal(kos(az, "m5").saglandi, false);
});

test("Danışmanlık: eş danışman yarı puan, tavan 10", () => {
  const s = hesapla({ profil: {}, kayitlar: [kayit("danismanlik", { alt: "doktora", esDanisman: true }), kayit("danismanlik", { alt: "yl" })] });
  assert.equal(madde(s, 6).puan, 5.5);
  const cok = hesapla({ profil: {}, kayitlar: [1, 2, 3].map(() => kayit("danismanlik", { alt: "doktora" })) });
  assert.equal(madde(cok, 6).puan, 10);
});

test("Bilimsel toplantı: aynı toplantıdan tek çalışma, tavan 10, doktora sonrası en az 5", () => {
  const s = hesapla({ profil: {}, kayitlar: [
    kayit("bildiri", { dizin: "cpci", kaynak: "ISA Forum" }), kayit("bildiri", { kaynak: "ISA Forum" }),
    kayit("bildiri", { kaynak: "B" }), kayit("bildiri", { kaynak: "C" }), kayit("bildiri", { kaynak: "D", donem: "once" })
  ] });
  assert.equal(madde(s, 8).ham, 14);
  assert.equal(madde(s, 8).puan, 10);
  assert.equal(s.disarida.length, 1);
  assert.equal(kos(s, "m8").saglandi, true);
  const ortak = hesapla({ profil: {}, kayitlar: [kayit("bildiri", { kaynak: "A", yazarSayisi: 2 }), kayit("bildiri", { kaynak: "B", yazarSayisi: 3 })] });
  assert.equal(kos(ortak, "m8").saglandi, false);
});

test("Eğitim-öğretim: dört yarıyıl 2 puan, iki yıl kadro 2 puan sayılır, tavan 6", () => {
  const p = (e) => madde(hesapla({ profil: { egitim: e }, kayitlar: [] }), 9).puan;
  assert.equal(p({ yariyil: 3 }), 0);
  assert.equal(p({ yariyil: 4 }), 2);
  assert.equal(p({ yariyil: 8, yil: 2 }), 6);
  assert.equal(p({ yariyil: 20 }), 6);
  assert.equal(p({ kadro2yil: true }), 2);
  assert.equal(kos(hesapla({ profil: { egitim: { yariyil: 2 } }, kayitlar: [] }), "m9").saglandi, false);
});

test("Ulusal makale: farklı dergilerde beş TR Dizin makalesi, üçü tek yazarlı", () => {
  const bes = [makale({ kaynak: "A" }), makale({ kaynak: "B" }), makale({ kaynak: "C" }), makale({ kaynak: "D", yazarSayisi: 2 }), makale({ kaynak: "E", yazarSayisi: 2 })];
  assert.equal(kos(hesapla({ profil: {}, kayitlar: bes }), "m2").saglandi, true);
  const ayniDergi = bes.slice(0, 4).concat([makale({ kaynak: "a" })]);
  assert.equal(kos(hesapla({ profil: {}, kayitlar: ayniDergi }), "m2").saglandi, false);
  const ikiTek = bes.map((k, i) => Object.assign({}, k, { yazarSayisi: i < 2 ? 1 : 2 }));
  assert.equal(kos(hesapla({ profil: {}, kayitlar: ikiTek }), "m2").saglandi, false);
  const once = bes.map((k) => Object.assign({}, k, { donem: "once" }));
  assert.equal(kos(hesapla({ profil: {}, kayitlar: once }), "m2").saglandi, false);
});

test("Ulusal makale alternatifi: 1a ya da 1b'den biri tek yazarlı üç yayın", () => {
  const uc = [makale({ dizin: "ssci-scie", q: "Q3" }), makale({ dizin: "ahci", yazarSayisi: 2 }), makale({ dizin: "ssci-scie", q: "Q4", yazarSayisi: 3 })];
  const s = hesapla({ profil: {}, kayitlar: uc });
  assert.equal(kos(s, "m2").saglandi, true);
  const tekYok = uc.map((k) => Object.assign({}, k, { yazarSayisi: 2 }));
  assert.equal(kos(hesapla({ profil: {}, kayitlar: tekYok }), "m2").saglandi, false);
  const esci = [makale({ dizin: "esci-scopus" }), makale({ dizin: "esci-scopus" }), makale({ dizin: "esci-scopus" })];
  assert.equal(kos(hesapla({ profil: {}, kayitlar: esci }), "m2").saglandi, false);
});

test("Yabancı uyruklu aday ulusal koşulu 1a-c yayınlarıyla karşılayabilir", () => {
  const bes = [1, 2, 3, 4, 5].map((i) => makale({ dizin: "esci-scopus", yazarSayisi: i <= 3 ? 1 : 2 }));
  assert.equal(kos(hesapla({ profil: { yabanci: true }, kayitlar: bes }), "m2").saglandi, true);
  assert.equal(kos(hesapla({ profil: {}, kayitlar: bes }), "m2").saglandi, false);
});

test("1. madde: doktora sonrası a-d bentlerinden en az 10 puan, e bendi sayılmaz", () => {
  const s = hesapla({ profil: {}, kayitlar: [makale({ dizin: "esci-scopus", yazarSayisi: 2 }), makale({ dizin: "ssci-scie", makaleTuru: "not" })] });
  assert.equal(kos(s, "m1").saglandi, false);
  assert.equal(madde(s, 1).puan, 8);
  const s2 = hesapla({ profil: {}, kayitlar: [makale({ dizin: "esci-scopus" })] });
  assert.equal(kos(s2, "m1").saglandi, true);
});

test("Patent kişi sayısına bölünür, ödül 25, editörlük 4, diğer 20 puanla sınırlı", () => {
  const s = hesapla({ profil: {}, kayitlar: [
    kayit("patent", { alt: "b", kisiSayisi: 4 }),
    kayit("odul", { alt: "a" }), kayit("odul", { alt: "c" }),
    kayit("editorluk", { alt: "a" }), kayit("editorluk", { alt: "a" }), kayit("editorluk", { alt: "c" }),
    kayit("diger", { alt: "a" }), kayit("diger", { alt: "b" }), kayit("diger", { alt: "c" }), kayit("diger", { alt: "d" }), kayit("diger", { alt: "e" })
  ] });
  assert.equal(madde(s, 10).puan, 2.5);
  assert.equal(madde(s, 11).puan, 25);
  assert.equal(madde(s, 12).puan, 4);
  assert.equal(madde(s, 13).puan, 20);
});

test("İletişim alanlarında 13. maddenin c-e bentlerinden 10 puan istenir, sosyolojide istenmez", () => {
  assert.equal(ozelIletisimAlani("Sinema"), true);
  assert.equal(ozelIletisimAlani("Sosyoloji"), false);
  const k = [kayit("diger", { alt: "c" })];
  assert.equal(kos(hesapla({ profil: { alan: "Halkla İlişkiler" }, kayitlar: k }), "m13").saglandi, false);
  assert.equal(kos(hesapla({ profil: { alan: "Sosyoloji" }, kayitlar: k }), "m13"), undefined);
});

test("Proje puanları ve 20 puan tavanı", () => {
  const s = hesapla({ profil: {}, kayitlar: [kayit("proje", { alt: "a-yurutucu" }), kayit("proje", { alt: "b" }), kayit("proje", { alt: "d" })] });
  assert.equal(madde(s, 7).ham, 28);
  assert.equal(madde(s, 7).puan, 20);
});

test("Bütün koşulları sağlayan aday başvuruya hazır görünür", () => {
  const s = hesapla(hazirAday());
  assert.equal(s.toplam, 102);
  assert.equal(s.doktoraSonrasi, 94);
  assert.deepEqual(s.eksikler.map((k) => k.id), []);
  assert.equal(s.basvuruyaHazir, true);
});

test("3. madde puanı doktora sonrası 90 puana katılmaz", () => {
  const v = hazirAday();
  v.kayitlar.forEach((k) => { if (k.tezden) k.donem = "sonra"; });
  assert.equal(hesapla(v).doktoraSonrasi, 94);
});

test("Doktora öncesi SSCI makalesi hem 1. madde koşulunu hem 90 puanı düşürür", () => {
  const v = hazirAday();
  v.kayitlar[0].donem = "once";
  const s = hesapla(v);
  assert.equal(s.toplam, 102);
  assert.equal(s.doktoraSonrasi, 74);
  assert.deepEqual(s.eksikler.map((k) => k.id).sort(), ["ds", "m1"]);
});

test("Onay bekleyen ve eksik bilgili kayıtlar puana katılmaz", () => {
  const v = hazirAday();
  v.kayitlar.push(makale({ dizin: "ssci-scie", q: "Q1", onay: false }));
  v.kayitlar.push(makale({ dizin: "ssci-scie", q: "" }));
  const s = hesapla(v);
  assert.equal(s.toplam, 102);
  assert.equal(s.bekleyen.length, 1);
  assert.equal(s.puansiz.length, 1);
});

test("Eksik alan denetimi ve dönem tahmini", () => {
  assert.deepEqual(eksikAlanlar({ tur: "makale", dizin: "ssci-scie", makaleTuru: "ozgun", yazarSayisi: 2, tezden: false, donem: "sonra" }), ["Q değeri"]);
  assert.deepEqual(eksikAlanlar({ tur: "kitap", dizin: "bkci", yazarSayisi: 1 }), ["tezden üretildi mi", "doktora öncesi/sonrası"]);
  assert.equal(donemTahmin(2020, 2018), "sonra");
  assert.equal(donemTahmin(2016, 2018), "once");
  assert.equal(donemTahmin(2018, 2018), "");
});
