import { test } from "node:test";
import assert from "node:assert/strict";
import {
  doiBul, orcidSade, orcidEserleri, crossrefBilgisi, openalexEserleri, bibtexOku, risOku,
  csvOku, tablodanKayitlar, ocrMetnindenKayitlar, yeniKayit, yenileriAyikla, yazarSay, sablonCsv,
  doilerdenEserler, orcidGetir
} from "../js/iceaktar.js";

test("DOI'ler metinden tekil olarak ayıklanır", () => {
  const m = "Makale https://doi.org/10.26466/opus.123456. Bir daha 10.26466/OPUS.123456, ayrıca (10.1177/0011392120939999)";
  assert.deepEqual(doiBul(m), ["10.26466/opus.123456", "10.1177/0011392120939999"]);
});

test("ORCID numarası adresten çıkarılır ve sağlama hanesi denetlenir", () => {
  assert.equal(orcidSade("https://orcid.org/0000-0002-1825-0097"), "0000-0002-1825-0097");
  assert.equal(orcidSade("0000000218250097"), "0000-0002-1825-0097");
  assert.equal(orcidSade("0000-0002-1825-0098"), "");
});

test("ORCID works yanıtı kayıtlara çevrilir, tezler atlanır", () => {
  const json = { group: [
    { "work-summary": [{ type: "journal-article", title: { title: { value: "Göç ve aidiyet" } }, "publication-date": { year: { value: "2021" } }, "journal-title": { value: "Sosyoloji Dergisi" }, "external-ids": { "external-id": [{ "external-id-type": "doi", "external-id-value": "https://doi.org/10.1/ABC" }] } }] },
    { "work-summary": [{ type: "book-chapter", title: { title: { value: "Bir bölüm" } }, "publication-date": { year: { value: "2019" } } }] },
    { "work-summary": [{ type: "dissertation-thesis", title: { title: { value: "Doktora tezi" } } }] }
  ] };
  const e = orcidEserleri(json);
  assert.equal(e.length, 2);
  assert.deepEqual([e[0].tur, e[0].kaynak, e[0].yil, e[0].doi], ["makale", "Sosyoloji Dergisi", "2021", "10.1/abc"]);
  assert.equal(e[1].tur, "bolum");
});

test("Crossref yanıtından yazar sayısı, dergi ve kitap adı alınır", () => {
  const m = crossrefBilgisi({ message: { type: "journal-article", title: ["T"], author: [{ given: "A", family: "B" }, { given: "C", family: "D" }], "container-title": ["Dergi"], issued: { "date-parts": [[2022, 3]] }, DOI: "10.1/X", ISSN: ["1300-0000"] } });
  assert.deepEqual([m.yazarSayisi, m.kaynak, m.yil, m.doi, m.issn], [2, "Dergi", "2022", "10.1/x", "1300-0000"]);
  const b = crossrefBilgisi({ message: { type: "book-chapter", title: ["Bölüm"], author: [{ family: "X" }], "container-title": ["Kitap"], issued: { "date-parts": [[2020]] } } });
  assert.deepEqual([b.tur, b.kitapAdi, b.kaynak], ["bolum", "Kitap", ""]);
});

test("OpenAlex yanıtı kayıtlara çevrilir", () => {
  const e = openalexEserleri({ results: [{ display_name: "Kent", publication_year: 2020, type: "article", doi: "https://doi.org/10.2/Y", authorships: [{}, {}, {}], primary_location: { source: { display_name: "Kent Dergisi", issn: ["1"], type: "journal" } } }] });
  assert.deepEqual([e[0].tur, e[0].yazarSayisi, e[0].kaynak, e[0].doi], ["makale", 3, "Kent Dergisi", "10.2/y"]);
});

test("Google Scholar BibTeX dışa aktarımı okunur", () => {
  const bib = `@article{demir2021goc,
  title={G{\\"o}{\\c{c}} ve {Aidiyet}: bir alan araştırması},
  author={Demir, Ali Eren and Y{\\i}lmaz, Ay{\\c{s}}e},
  journal={Sosyoloji Dergisi},
  volume={41}, number={2}, pages={1--20},
  year={2021},
  publisher={İstanbul Üniversitesi}
}
@incollection{demir2019,
  title="Kent ve bellek",
  author={Demir, Ali Eren},
  booktitle={Kent Çalışmaları},
  year=2019
}`;
  const k = bibtexOku(bib);
  assert.equal(k.length, 2);
  assert.equal(k[0].yazarSayisi, 2);
  assert.equal(k[0].kaynak, "Sosyoloji Dergisi");
  assert.equal(k[0].yil, "2021");
  assert.deepEqual([k[1].tur, k[1].kitapAdi, k[1].yil], ["bolum", "Kent Çalışmaları", "2019"]);
});

test("RIS (RefMan) dışa aktarımı okunur", () => {
  const ris = "TY  - JOUR\nAU  - Demir, A.\nAU  - Kaya, B.\nTI  - Mahalle\nJO  - Toplum\nPY  - 2020\nDO  - 10.3/z\nER  - \nTY  - CHAP\nAU  - Demir, A.\nTI  - Bölüm\nT2  - Kitap\nPY  - 2018\nER  - ";
  const k = risOku(ris);
  assert.deepEqual([k[0].tur, k[0].yazarSayisi, k[0].kaynak, k[0].doi], ["makale", 2, "Toplum", "10.3/z"]);
  assert.deepEqual([k[1].tur, k[1].kitapAdi], ["bolum", "Kitap"]);
});

test("Google Scholar CSV dışa aktarımı okunur", () => {
  const csv = 'Authors,Title,Publication,Volume,Number,Pages,Year,Publisher\n"AE Demir; B Kaya","Göç, aile ve kent",Sosyoloji Dergisi,41,2,1-20,2021,\n"AE Demir",Kent,Toplum ve Bilim,,,,2019,';
  const k = tablodanKayitlar(csvOku(csv), "Google Scholar");
  assert.equal(k.length, 2);
  assert.deepEqual([k[0].baslik, k[0].yazarSayisi, k[0].kaynak, k[0].yil], ["Göç, aile ve kent", 2, "Sosyoloji Dergisi", "2021"]);
});

test("Uygulamanın kendi şablonu dizin, Q, tezden ve dönem bilgisini taşır", () => {
  const k = tablodanKayitlar(csvOku(sablonCsv()));
  assert.equal(k.length, 3);
  assert.deepEqual([k[0].dizin, k[0].tezden, k[0].donem, k[0].makaleTuru], ["trdizin", false, "sonra", "ozgun"]);
  assert.deepEqual([k[1].dizin, k[1].q, k[1].yazarSayisi], ["ssci-scie", "Q2", 2]);
  assert.deepEqual([k[2].tur, k[2].kitapAdi], ["bolum", "Kitabın adı"]);
});

test("Başlık sütunu olmayan tablo boş döner", () => {
  assert.deepEqual(tablodanKayitlar(csvOku("a,b\n1,2")), []);
});

test("Ekran görüntüsü metninden aday kayıtlar çıkar", () => {
  const metin = "Doçentlik Bilgi Sistemi\n1a SSCI Q2 Göç ve aile ilişkileri üzerine bir inceleme 2022\nkısa 2020\n2a TR Dizin Kentte yalnızlık deneyimleri ve komşuluk 2021 10.26466/opus.1";
  const k = ocrMetnindenKayitlar(metin);
  assert.equal(k.length, 2);
  assert.deepEqual([k[0].dizin, k[0].q, k[0].yil], ["ssci-scie", "Q2", "2022"]);
  assert.deepEqual([k[1].dizin, k[1].doi], ["trdizin", "10.26466/opus.1"]);
});

test("İçe aktarılan kayıt onay bekler ve dönemi doktora yılından tahmin edilir", () => {
  const k = yeniKayit({ baslik: "X", yil: "2020" }, { doktoraYili: "2017" });
  assert.equal(k.onay, false);
  assert.equal(k.donem, "sonra");
  assert.equal(k.tezden, null);
});

test("Aynı DOI ya da aynı başlık ikinci kez eklenmez", () => {
  const mevcut = [{ doi: "10.1/a", baslik: "A" }, { baslik: "Kentte Yalnızlık" }];
  const gelen = [{ doi: "10.1/A", baslik: "farklı" }, { baslik: "kentte yalnızlık" }, { baslik: "Yeni" }, { baslik: "yeni" }];
  assert.deepEqual(yenileriAyikla(gelen, mevcut).map((x) => x.baslik), ["Yeni"]);
});

test("Yazar sayısı farklı ayraçlarla sayılır", () => {
  assert.equal(yazarSay("A and B and C"), 3);
  assert.equal(yazarSay("A; B"), 2);
  assert.equal(yazarSay(""), 0);
});

test("DOI listesi Crossref ile tamamlanır, ORCID isteği doğru adrese gider", async () => {
  const istenen = [];
  const sahte = async (url) => {
    istenen.push(url);
    if (url.includes("crossref")) return { ok: true, json: async () => ({ message: { type: "journal-article", title: ["Başlık"], author: [{}, {}], "container-title": ["D"], issued: { "date-parts": [[2021]] }, DOI: "10.5/q" } }) };
    return { ok: true, json: async () => ({ group: [] }) };
  };
  const e = await doilerdenEserler(["10.5/q"], sahte);
  assert.deepEqual([e[0].baslik, e[0].yazarSayisi, e[0].tur], ["Başlık", 2, "makale"]);
  await orcidGetir("https://orcid.org/0000-0002-1825-0097", sahte);
  assert.ok(istenen.includes("https://pub.orcid.org/v3.0/0000-0002-1825-0097/works"));
  await assert.rejects(orcidGetir("1234", sahte));
});

test("BibTeX içindeki LaTeX harfleri Türkçeye çevrilir", async () => {
  const { latexCoz } = await import("../js/iceaktar.js");
  assert.equal(latexCoz('G{\\"o}{\\c{c}} ve Y{\\i}lmaz {\\u{g}}{\\c s}'), "G{ö}{ç} ve Y{ı}lmaz {ğ}{ş}");
  const k = bibtexOku('@article{a, title={G{\\"o}{\\c{c}} ve {\\.I}zmir}, author={X}, year={2020}}');
  assert.equal(k[0].baslik, "Göç ve İzmir");
});
