import { test } from "node:test";
import assert from "node:assert/strict";
import { hesapla, eksikAlanlar } from "../js/motor.js";
import * as at from "../js/atif.js";
import { tablodanKayitlar, csvOku, bibtexOku } from "../js/iceaktar.js";

const ORCID = "0000-0003-3812-3519";
const profil = { ad: "Ali Eren Demir", doktoraYili: "2020", orcid: ORCID };

function eser(id, baslik, doi) {
  return { id: id, tur: "makale", baslik: baslik, doi: doi || "", kaynak: "Dergi", yil: "2022", dizin: "trdizin", makaleTuru: "ozgun", yazarSayisi: 1, tezden: false, donem: "sonra", onay: true };
}
function onayla(k, alt) { return Object.assign({}, k, { onay: true, alt: alt || k.alt }); }
function m5(s) { return s.maddeler.filter(function (m) { return m.no === 5; })[0]; }

test("adEslesir: soyadı ve ilk adın baş harfi", function () {
  assert.equal(at.adEslesir("Demir, A. E.", "Ali Eren Demir"), true);
  assert.equal(at.adEslesir("AE Demir", "Ali Eren Demir"), true);
  assert.equal(at.adEslesir("Ali Eren DEMİR", "Ali Eren Demir"), true);
  assert.equal(at.adEslesir("Mehmet Demir", "Ali Eren Demir"), false);
  assert.equal(at.adEslesir("Ali Yılmaz", "Ali Eren Demir"), false);
  assert.equal(at.adEslesir("Demir", "Ali Eren Demir"), false);
});

test("TR Dizin: atıf yapanlar, kimlikle öz-atıf, eser eşleştirme ve bent c", function () {
  const kayitlar = [eser("e1", "Performans Toplumunda Mutluluk Endüstrisi ve Spiritüellik", "10.1/abc")];
  const json = { hits: { hits: [{ _source: {
    id: 1285649, doi: "10.1/ABC", publicationYear: 2023,
    abstracts: [{ title: "Performans Toplumunda Mutluluk Endüstrisi ve Spiritüellik", language: "TUR" }],
    authors: [{ authorId: 940467, name: "Ali Eren Demir", orcid: ORCID }],
    citedReferences: [
      { authors: [{ id: 846237, name: "Fatma Nur ŞENGÜL" }], docType: "PAPER", id: 1, journalCode: 843, sourceId: 1286851, year: 2024 },
      { authors: [{ id: 940467, name: "Ali Eren Demir" }], docType: "PAPER", id: 2, journalCode: 9, sourceId: 1300000, year: 2025 },
      { authors: [{ id: 5, name: "Ayşe Kaya" }], docType: "PAPER", id: 3, journalCode: 1, sourceId: 1200000, year: 2019 }
    ]
  } }] } };
  const yay = at.trdizinYayinlari(json);
  assert.equal(at.trdizinYazarKimligi(yay, ORCID), 940467);
  const a = at.trdizinAtiflari(yay, ORCID, kayitlar, profil);
  assert.equal(a.length, 3);
  assert.equal(a[0].alt, "c");
  assert.equal(a[0].atifYapilanId, "e1");
  assert.equal(a[0].donem, "sonra");
  assert.equal(a[0].ozAtif, false);
  assert.equal(a[1].ozAtif, true);
  assert.equal(a[1].ozAtifNeden, "kimlik");
  assert.equal(a[2].donem, "once");
  assert.equal(a[0].onay, false);
});

test("TR Dizin yayın bilgisi ve tamamlama", async function () {
  const yanit = { hits: { hits: [{ _source: { id: 1286851, publicationYear: 2024, doi: "10.35415/sirnakifd.1507901", abstracts: [{ title: "Anlam ve Haz Arasında", language: "TUR" }], journal: { name: "ŞIRNAK ÜNİVERSİTESİ İLAHİYAT FAKÜLTESİ DERGİSİ", issn: "2146-4901", eissn: "2667-6575" } } }] } };
  const b = at.trdizinYayinBilgisi(yanit);
  assert.equal(b.baslik, "Anlam ve Haz Arasında");
  assert.equal(b.issn, "2146-4901, 2667-6575");
  const k = at.atifKaydi({ yapan: { trdizinId: 1286851, yil: 2024, yazarlar: ["Fatma Nur Şengül"] }, alan: { baslik: "X" }, alt: "c", kaynakSistem: "TR Dizin" }, profil);
  const istenen = [];
  const sahte = async function (url) { istenen.push(url); return { ok: true, json: async function () { return yanit; } }; };
  const r = await at.trdizinTamamla([k], sahte);
  assert.equal(r.hata, 0);
  assert.match(istenen[0], /\/api\/publicationById\/1286851$/);
  assert.equal(k.baslik, "Anlam ve Haz Arasında");
  assert.equal(k.atifYapan.doi, "10.35415/sirnakifd.1507901");
  assert.equal(at.dergiAnahtari(k.atifYapan), "issn:21464901");
});

test("TR Dizin arama adresi ORCID alan sorgusunu kullanır", function () {
  const u = at.trdizinYayinlarAdresi(ORCID, 1);
  assert.match(u, /^https:\/\/search\.trdizin\.gov\.tr\/api\/defaultSearch\/publication\/\?q=/);
  assert.match(decodeURIComponent(u), /\(orcid : \( "0000-0003-3812-3519" \)\)/);
  assert.match(u, /order=publicationYear-DESC&page=1/);
});

test("OpenAlex: atıf yapan yayın birden çok esere atıf yaparsa her biri ayrı kayıt, ORCID ile öz-atıf", function () {
  const kendi = at.openalexKendiEserleri([
    { id: "https://openalex.org/W1", doi: "https://doi.org/10.1/a", display_name: "Birinci", authorships: [{ author: { id: "https://openalex.org/A9", orcid: "https://orcid.org/" + ORCID } }] },
    { id: "https://openalex.org/W2", doi: null, display_name: "İkinci", authorships: [] }
  ], ORCID);
  assert.deepEqual(kendi.yazarIdleri, ["A9"]);
  const yapanlar = [
    { id: "https://openalex.org/W10", display_name: "Atıf yapan kitap", publication_year: 2023, type: "book", authorships: [{ author: { id: "https://openalex.org/A5", display_name: "Zeynep Ak" } }], primary_location: { source: { display_name: "Ayrıntı", issn: null } }, referenced_works: ["https://openalex.org/W1", "https://openalex.org/W2", "https://openalex.org/W99"] },
    { id: "https://openalex.org/W11", display_name: "Kendi makalem", publication_year: 2024, type: "article", authorships: [{ author: { id: "https://openalex.org/A9", display_name: "A. E. Demir" } }], primary_location: { source: { display_name: "Dergi", issn: ["1234-5678"] } }, referenced_works: ["https://openalex.org/W1"] },
    { id: "https://openalex.org/W12", display_name: "Bir tez", publication_year: 2024, type: "dissertation", authorships: [], primary_location: {}, referenced_works: ["https://openalex.org/W1"] }
  ];
  const kayitlar = [eser("e1", "Birinci", "10.1/a")];
  const a = at.openalexAtiflari(yapanlar, kendi, ORCID, kayitlar, profil);
  assert.equal(a.length, 4);
  assert.equal(a[0].atifYapilanId, "e1");
  assert.equal(a[1].atifYapilanBaslik, "İkinci");
  assert.equal(a[0].atifYapan.belgeTuru, "kitap");
  assert.equal(a[0].alt, "d");
  assert.equal(a[2].ozAtif, true);
  assert.equal(a[2].ozAtifNeden, "kimlik");
  assert.equal(a[3].atifYapan.belgeTuru, "tez");
  assert.equal(a[3].alt, "");
});

test("Google Scholar alıntılayanlar dosyası: tez ayrılır, adla öz-atıf işaretlenir", function () {
  const bib = [
    "@article{a, title={Mutluluk üzerine}, author={Kaya, Ayşe and Yıldız, Can}, journal={Sosyoloji Dergisi}, year={2023}}",
    "@book{b, title={Haz kültürü}, author={Ak, Zeynep}, publisher={İletişim Yayınları}, year={2022}}",
    "@phdthesis{c, title={Spiritüellik tezi}, author={Er, Deniz}, school={Ankara Üniversitesi}, year={2024}}",
    "@article{d, title={Kendime atıf}, author={Demir, Ali Eren}, journal={X}, year={2024}}"
  ].join("\n");
  const alan = eser("e1", "Performans Toplumunda");
  const a = at.scholarAtiflari(bib, "citations.bib", alan, profil);
  assert.equal(a.length, 4);
  assert.equal(a[0].alt, "d");
  assert.equal(a[0].atifYapilanId, "e1");
  assert.equal(a[1].atifYapan.belgeTuru, "kitap");
  assert.equal(a[1].kaynak, "İletişim Yayınları");
  assert.equal(a[2].atifYapan.belgeTuru, "tez");
  assert.equal(a[3].ozAtif, true);
  assert.equal(a[3].ozAtifNeden, "ad");
});

test("Dergi hafızası: aynı ISSN'den gelen atıfa kayıtlı bent uygulanır", function () {
  const p = Object.assign({}, profil, { dergiBentleri: { "issn:12345678": "a" } });
  const k = at.atifKaydi({ yapan: { baslik: "Y", issn: "1234-5678", yil: 2023 }, alan: { baslik: "X" }, alt: "d" }, p);
  assert.equal(k.alt, "a");
});

test("yeniAtiflar: defterdeki ve listede yinelenen atıflar ayıklanır", function () {
  const alan = eser("e1", "Bir");
  const k1 = at.atifKaydi({ yapan: { baslik: "Yapan", doi: "10.9/x", yil: 2023 }, alan: { kayit: alan }, alt: "d" }, profil);
  const k2 = at.atifKaydi({ yapan: { baslik: "Yapan başka başlık", doi: "10.9/X", yil: 2023 }, alan: { kayit: alan }, alt: "c" }, profil);
  const k3 = at.atifKaydi({ yapan: { baslik: "Başka yapan", yil: 2023 }, alan: { kayit: alan }, alt: "d" }, profil);
  assert.equal(at.yeniAtiflar([k2, k3], [k1]).length, 1);
  assert.equal(at.yeniAtiflar([k1, k2, k3], []).length, 2);
});

test("Motor: öz-atıf ve tezdeki atıf puansız, aynı yayındaki atıf tek, tavan 10 ve doktora sonrası koşulu", function () {
  const e1 = eser("e1", "Bir"), e2 = eser("e2", "İki");
  const kayitlar = [e1, e2];
  const ekle = function (o, alt) { const k = onayla(at.atifKaydi(o, profil), alt); kayitlar.push(k); return k; };
  ekle({ yapan: { baslik: "SSCI makale", doi: "10.5/s", yil: 2023 }, alan: { kayit: e1 } }, "a");
  ekle({ yapan: { baslik: "SSCI makale aynı", doi: "10.5/S", yil: 2023 }, alan: { kayit: e1 } }, "a");
  ekle({ yapan: { baslik: "SSCI makale", doi: "10.5/s", yil: 2023 }, alan: { kayit: e2 } }, "a");
  const oz = ekle({ yapan: { baslik: "Kendi", yil: 2023 }, alan: { kayit: e1 }, ozAtif: true, ozAtifNeden: "kimlik" }, "a");
  const tez = ekle({ yapan: { baslik: "Tez", yil: 2023, belgeTuru: "tez" }, alan: { kayit: e1 } }, "");
  ekle({ yapan: { baslik: "Eski TR Dizin", yil: 2018 }, alan: { kayit: e1 } }, "c");
  assert.deepEqual(eksikAlanlar(oz), []);
  assert.deepEqual(eksikAlanlar(tez), []);
  const s = hesapla({ profil: profil, kayitlar: kayitlar });
  const m = m5(s);
  assert.equal(m.puan, 8);
  assert.equal(m.doktoraSonrasi, 6);
  assert.equal(s.disarida.filter(function (x) { return /aynı yayında/.test(x.neden); }).length, 1);
  assert.equal(s.puansiz.filter(function (x) { return /kendi eserlerine/.test(x.neden); }).length, 1);
  assert.equal(s.puansiz.filter(function (x) { return /Tezde/.test(x.neden); }).length, 1);
  assert.equal(s.kosullar.filter(function (k) { return k.id === "m5"; })[0].saglandi, true);
  for (let i = 0; i < 5; i++) ekle({ yapan: { baslik: "Ek " + i, yil: 2024 }, alan: { kayit: e2 } }, "a");
  const s2 = hesapla({ profil: profil, kayitlar: kayitlar });
  assert.equal(m5(s2).puan, 10);
});

test("Motor: toplu atıf kaydı eskisi gibi çalışır", function () {
  const s = hesapla({ profil: profil, kayitlar: [{ id: "t", tur: "atif", alt: "c", adet: 3, donem: "sonra", onay: true }] });
  assert.equal(m5(s).puan, 6);
});

test("Scholar CSV: kitap ve tez türü tahmini", function () {
  const csv = "Authors,Title,Publication,Volume,Number,Pages,Year,Publisher\n" +
    "AE Demir,Ruh sağlığı sosyolojisi,,,,,2024,Nobel Akademik Yayıncılık\n" +
    "AE Demir,Bir makale,Sosyoloji Dergisi,12,2,1-20,2023,\n" +
    "B Kaya,Bir tez,Yüksek Lisans Tezi,,,,2022,\n" +
    "AE Demir,Başka kitap,İletişim Yayınları,,,,2021,";
  const k = tablodanKayitlar(csvOku(csv), "Google Scholar");
  assert.equal(k[0].tur, "kitap");
  assert.equal(k[0].kaynak, "Nobel Akademik Yayıncılık");
  assert.equal(k[1].tur, "makale");
  assert.equal(k[2].tip, "thesis");
  assert.equal(k[3].tur, "kitap");
});

test("BibTeX kitapta yayınevi kaynak olarak gelir", function () {
  const k = bibtexOku("@book{x, title={Kitap}, author={Demir, Ali Eren}, publisher={Ayrıntı}, year={2020}}");
  assert.equal(k[0].tur, "kitap");
  assert.equal(k[0].kaynak, "Ayrıntı");
});
