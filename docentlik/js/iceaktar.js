/*
  İçe aktarma. Ayrıştırıcılar tarayıcıya bağımlı değildir ve test edilir (test/iceaktar.test.mjs).
  İçe aktarılan her kayıt onay:false ile gelir. Dizin, Q değeri, yazar sayısı, doktora öncesi/sonrası
  ve tezden üretilip üretilmediği kaynaklardan güvenilir biçimde gelmediği için kullanıcı onaylamadan puana girmez.
*/
import { donemTahmin, sadelestir } from "./motor.js";

/* ---------- Yardımcılar ---------- */

export function yeniKimlik() {
  return "k" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function doiBul(metin) {
  const bulunan = String(metin || "").match(/10\.\d{4,9}\/[^\s"'<>{}]+/gi) || [];
  const tekil = [];
  bulunan.forEach(function (d) {
    d = d.replace(/[.,;:)\]]+$/, "").toLowerCase();
    if (tekil.indexOf(d) === -1) tekil.push(d);
  });
  return tekil;
}

export function doiSade(d) {
  return String(d || "").trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i, "").replace(/^doi:\s*/i, "").toLowerCase();
}

/* ORCID iD'yi adresten ya da yazımdan çıkarır ve sağlama hanesini denetler (ISO 7064 11,2) */
export function orcidSade(girdi) {
  const m = String(girdi || "").toUpperCase().match(/(\d{4})-?(\d{4})-?(\d{4})-?(\d{3}[\dX])/);
  if (!m) return "";
  const id = m[1] + "-" + m[2] + "-" + m[3] + "-" + m[4];
  const rakam = id.replace(/-/g, "");
  let t = 0;
  for (let i = 0; i < 15; i++) t = (t + parseInt(rakam[i], 10)) * 2;
  const kalan = (12 - (t % 11)) % 11;
  const beklenen = kalan === 10 ? "X" : String(kalan);
  return rakam[15] === beklenen ? id : "";
}

/* Kaynaktaki tür adını uygulamanın türüne çevirir. Tanınmayan türler makale önerilir ve kullanıcı düzeltir. */
export function turTahmin(tip) {
  const t = String(tip || "").toLowerCase().replace(/_/g, "-");
  if (/chapter|incollection|inbook|^chap$/.test(t)) return "bolum";
  if (/book|monograph|^bk$/.test(t)) return "kitap";
  if (/conference|proceedings|inproceedings|^conf$|^cpaper$/.test(t)) return "bildiri";
  if (/review|letter|editorial|note/.test(t)) return "makale";
  return "makale";
}

function makaleTuruTahmin(tip) {
  const t = String(tip || "").toLowerCase();
  if (/letter|editorial|book-review|review-book|note/.test(t)) return "not";
  return "";
}

export function yazarSay(alan) {
  const s = String(alan || "").trim();
  if (!s) return 0;
  if (/\s+and\s+/i.test(s)) return s.split(/\s+and\s+/i).filter(Boolean).length;
  if (s.indexOf(";") !== -1) return s.split(";").map(function (x) { return x.trim(); }).filter(Boolean).length;
  return s.split(",").map(function (x) { return x.trim(); }).filter(Boolean).length;
}

/* İçe aktarılan ham bilgiden onay bekleyen kayıt üretir */
export function yeniKayit(o, profil) {
  const tur = o.tur || "makale";
  const k = {
    id: yeniKimlik(),
    tur: tur,
    baslik: o.baslik || "",
    kaynak: o.kaynak || "",
    kitapAdi: o.kitapAdi || "",
    yil: o.yil ? String(o.yil) : "",
    doi: o.doi ? doiSade(o.doi) : "",
    issn: o.issn || "",
    yazarSayisi: o.yazarSayisi > 0 ? o.yazarSayisi : null,
    yazarlar: o.yazarlar || "",
    dizin: o.dizin || "",
    q: o.q || "",
    makaleTuru: tur === "makale" ? (o.makaleTuru || "") : "",
    tezden: typeof o.tezden === "boolean" ? o.tezden : null,
    donem: o.donem || donemTahmin(o.yil, profil && profil.doktoraYili),
    kaynakSistem: o.kaynakSistem || "",
    onay: false
  };
  if (o.yazarKesik) k.yazarKesik = true;
  return k;
}

/* Aynı eseri iki kez eklememek için DOI ya da sadeleştirilmiş başlık karşılaştırılır */
export function ayniEserMi(a, b) {
  if (a.doi && b.doi) return doiSade(a.doi) === doiSade(b.doi);
  const x = sadelestir(a.baslik), y = sadelestir(b.baslik);
  return !!x && x === y;
}

export function yenileriAyikla(gelen, mevcut) {
  const sonuc = [];
  gelen.forEach(function (g) {
    if (mevcut.some(function (m) { return ayniEserMi(m, g); })) return;
    if (sonuc.some(function (m) { return ayniEserMi(m, g); })) return;
    sonuc.push(g);
  });
  return sonuc;
}

/* ---------- ORCID ---------- */

export function orcidEserleri(json) {
  const gruplar = (json && json.group) || [];
  return gruplar.map(function (g) {
    const w = (g["work-summary"] || [])[0] || {};
    const ids = ((w["external-ids"] || {})["external-id"] || []);
    const doi = ids.filter(function (x) { return String(x["external-id-type"]).toLowerCase() === "doi"; })[0];
    const yil = (((w["publication-date"] || {}).year) || {}).value || "";
    return {
      tur: turTahmin(w.type),
      makaleTuru: makaleTuruTahmin(w.type),
      orcidTip: w.type || "",
      baslik: (((w.title || {}).title) || {}).value || "",
      kaynak: ((w["journal-title"] || {}).value) || "",
      yil: yil,
      doi: doi ? doiSade(doi["external-id-value"]) : "",
      kaynakSistem: "ORCID"
    };
  }).filter(function (e) { return e.baslik && !/dissertation|thesis/i.test(e.orcidTip); });
}

/* ---------- Crossref ---------- */

export function crossrefBilgisi(json) {
  const m = (json && json.message) || {};
  const tarih = (m.issued && m.issued["date-parts"] && m.issued["date-parts"][0]) ||
    (m["published-print"] && m["published-print"]["date-parts"][0]) ||
    (m["published-online"] && m["published-online"]["date-parts"][0]) || [];
  const tur = turTahmin(m.type);
  const kap = (m["container-title"] || [])[0] || "";
  return {
    tur: tur,
    makaleTuru: makaleTuruTahmin(m.type),
    baslik: (m.title || [])[0] || "",
    kaynak: tur === "bolum" ? "" : kap,
    kitapAdi: tur === "bolum" ? kap : "",
    yil: tarih[0] ? String(tarih[0]) : "",
    doi: doiSade(m.DOI),
    issn: (m.ISSN || []).join(", "),
    yazarSayisi: (m.author || []).length || 0,
    yazarlar: (m.author || []).map(function (a) { return [a.given, a.family].filter(Boolean).join(" ") || a.name || ""; }).join("; "),
    kaynakSistem: "Crossref"
  };
}

/* ---------- OpenAlex ---------- */

export function openalexEserleri(json) {
  return ((json && json.results) || []).map(function (w) {
    const kaynak = ((w.primary_location || {}).source) || {};
    const tur = turTahmin(w.type === "article" && kaynak.type === "conference" ? "proceedings" : w.type);
    return {
      tur: tur,
      makaleTuru: makaleTuruTahmin(w.type),
      baslik: w.display_name || w.title || "",
      kaynak: tur === "bolum" ? "" : (kaynak.display_name || ""),
      kitapAdi: tur === "bolum" ? (kaynak.display_name || "") : "",
      yil: w.publication_year ? String(w.publication_year) : "",
      doi: doiSade(w.doi),
      issn: (kaynak.issn || []).join(", "),
      yazarSayisi: (w.authorships || []).length || 0,
      yazarlar: (w.authorships || []).map(function (a) { return (a.author || {}).display_name || ""; }).join("; "),
      kaynakSistem: "OpenAlex"
    };
  }).filter(function (e) { return e.baslik; });
}

/* BibTeX içindeki LaTeX harf kodlarını Türkçe harflere çevirir */
export function latexCoz(s) {
  const tablo = { '"o': "ö", '"O': "Ö", '"u': "ü", '"U': "Ü", "c c": "ç", "c C": "Ç", "c s": "ş", "c S": "Ş", "u g": "ğ", "u G": "Ğ", ".I": "İ", "^a": "â", "^i": "î", "^u": "û", "'e": "é", "`e": "è", '"a': "ä" };
  return String(s || "")
    .replace(/\\([.'"`^]|[cu](?=[\s{]))\s*(?:\{\s*(\\i|[A-Za-z])\s*\}|(\\i|[A-Za-z]))/g, function (t, isaret, h1, h2) {
      let harf = h1 || h2;
      if (harf === "\\i") harf = "i";
      const anahtar = (isaret === "c" || isaret === "u") ? isaret + " " + harf : isaret + harf;
      return tablo[anahtar] || harf;
    })
    .replace(/\\i\b/g, "ı");
}

/* ---------- BibTeX (Google Scholar, Zotero, Mendeley) ---------- */

export function bibtexOku(metin) {
  const s = String(metin || "");
  const kayitlar = [];
  let i = 0;
  while ((i = s.indexOf("@", i)) !== -1) {
    const bas = s.slice(i).match(/^@(\w+)\s*\{/);
    if (!bas) { i++; continue; }
    const tip = bas[1].toLowerCase();
    let j = i + bas[0].length, derinlik = 1;
    while (j < s.length && derinlik > 0) {
      if (s[j] === "{") derinlik++;
      else if (s[j] === "}") derinlik--;
      j++;
    }
    const govde = s.slice(i + bas[0].length, j - 1);
    i = j;
    if (tip === "comment" || tip === "string" || tip === "preamble") continue;
    const alanlar = {};
    const virgul = govde.indexOf(",");
    let k = virgul + 1;
    while (k < govde.length) {
      const a = govde.slice(k).match(/^\s*([\w-]+)\s*=\s*/);
      if (!a) break;
      const ad = a[1].toLowerCase();
      k += a[0].length;
      let deger = "";
      if (govde[k] === "{") {
        let d = 1, b = k + 1;
        while (b < govde.length && d > 0) { if (govde[b] === "{") d++; else if (govde[b] === "}") d--; b++; }
        deger = govde.slice(k + 1, b - 1); k = b;
      } else if (govde[k] === '"') {
        const b = govde.indexOf('"', k + 1);
        deger = govde.slice(k + 1, b); k = b + 1;
      } else {
        const b = govde.slice(k).search(/[,}]|$/);
        deger = govde.slice(k, k + b).trim(); k += b;
      }
      alanlar[ad] = latexCoz(deger).replace(/[{}]/g, "").replace(/\s+/g, " ").trim();
      const sonraki = govde.indexOf(",", k);
      if (sonraki === -1) break;
      k = sonraki + 1;
    }
    const tur = turTahmin(tip);
    kayitlar.push({
      tur: tur,
      tip: tip,
      yayinevi: alanlar.publisher || "",
      baslik: alanlar.title || "",
      kaynak: alanlar.journal || alanlar.booktitle && tur !== "bolum" && alanlar.booktitle || tur === "kitap" && alanlar.publisher || alanlar.school || "",
      kitapAdi: tur === "bolum" ? (alanlar.booktitle || "") : "",
      yil: (alanlar.year || "").slice(0, 4),
      doi: alanlar.doi ? doiSade(alanlar.doi) : "",
      yazarSayisi: yazarSay(alanlar.author),
      yazarlar: alanlar.author || "",
      yazarKesik: /\bothers\b|\.\.\./.test(alanlar.author || ""),
      kaynakSistem: "BibTeX"
    });
  }
  return kayitlar.filter(function (k) { return k.baslik; });
}

/* ---------- RIS (Google Scholar "RefMan", Zotero, EndNote) ---------- */

export function risOku(metin) {
  const kayitlar = [];
  let g = null;
  String(metin || "").split(/\r?\n/).forEach(function (satir) {
    const m = satir.match(/^([A-Z][A-Z0-9])\s{1,2}-\s?(.*)$/);
    if (!m) return;
    const et = m[1], d = m[2].trim();
    if (et === "TY") { g = { tip: d, yazarlar: [] }; return; }
    if (!g) return;
    if (et === "ER") { kayitlar.push(g); g = null; return; }
    if (et === "AU" || et === "A1") g.yazarlar.push(d);
    else if ((et === "TI" || et === "T1") && !g.baslik) g.baslik = d;
    else if (et === "JO" || et === "JF" || et === "J2") g.kaynak = g.kaynak || d;
    else if (et === "T2" || et === "BT") g.ikinci = g.ikinci || d;
    else if ((et === "PY" || et === "Y1" || et === "DA") && !g.yil) g.yil = (d.match(/\d{4}/) || [""])[0];
    else if (et === "DO") g.doi = d;
    else if (et === "PB") g.yayinevi = g.yayinevi || d;
  });
  if (g) kayitlar.push(g);
  return kayitlar.map(function (r) {
    const tur = turTahmin({ JOUR: "article", BOOK: "book", CHAP: "chapter", CONF: "conference", CPAPER: "conference" }[r.tip] || r.tip);
    return {
      tur: tur,
      tip: r.tip,
      yayinevi: r.yayinevi || "",
      baslik: r.baslik || "",
      kaynak: tur === "bolum" ? "" : (r.kaynak || r.ikinci || (tur === "kitap" ? r.yayinevi : "") || ""),
      kitapAdi: tur === "bolum" ? (r.ikinci || r.kaynak || "") : "",
      yil: r.yil || "",
      doi: r.doi ? doiSade(r.doi) : "",
      yazarSayisi: r.yazarlar.length,
      yazarlar: r.yazarlar.join("; "),
      kaynakSistem: "RIS"
    };
  }).filter(function (k) { return k.baslik; });
}

/* ---------- CSV ve Excel tabloları ---------- */

export function csvOku(metin) {
  let s = String(metin || "").replace(/^﻿/, "");
  const ilk = s.split(/\r?\n/)[0] || "";
  const ayrac = (ilk.match(/;/g) || []).length > (ilk.match(/,/g) || []).length ? ";" : (ilk.indexOf("\t") !== -1 && ilk.indexOf(",") === -1 ? "\t" : ",");
  const satirlar = [];
  let satir = [], alan = "", tirnak = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (tirnak) {
      if (c === '"' && s[i + 1] === '"') { alan += '"'; i++; }
      else if (c === '"') tirnak = false;
      else alan += c;
    } else if (c === '"') tirnak = true;
    else if (c === ayrac) { satir.push(alan); alan = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && s[i + 1] === "\n") i++;
      satir.push(alan); alan = "";
      if (satir.some(function (x) { return x.trim() !== ""; })) satirlar.push(satir);
      satir = [];
    } else alan += c;
  }
  satir.push(alan);
  if (satir.some(function (x) { return x.trim() !== ""; })) satirlar.push(satir);
  return satirlar;
}

/* Sütun adı eşleştirme. Uygulamanın kendi şablonu, Google Scholar CSV dışa aktarımı ve serbest tablolar tanınır. */
const SUTUN = {
  tur: ["tur", "tür", "eser türü", "yayın türü", "type", "item type"],
  baslik: ["baslik", "başlık", "eser adı", "yayın adı", "title", "makale adı"],
  kaynak: ["dergi_kitap", "dergi", "kaynak", "publication", "journal", "source", "source title", "dergi adı", "toplantı", "toplanti_adi"],
  kitapAdi: ["kitap_adi", "kitap adı", "book title", "booktitle"],
  yil: ["yil", "yıl", "year", "yayın yılı", "publication year"],
  yazarlar: ["yazarlar", "authors", "author", "yazar"],
  yazarSayisi: ["yazar_sayisi", "yazar sayısı", "author count"],
  dizin: ["dizin", "indeks", "index"],
  q: ["q", "quartile", "çeyrek"],
  makaleTuru: ["makale_turu", "makale türü"],
  tezden: ["tezden", "tezden üretildi"],
  donem: ["donem", "dönem", "doktora sonrası"],
  doi: ["doi"],
  yayinevi: ["publisher", "yayınevi", "yayinevi"],
  cilt: ["volume", "cilt"],
  sayi: ["number", "issue", "sayı", "sayi"]
};

function sutunBul(baslik) {
  const ad = sadelestir(baslik);
  let bulunan = "";
  Object.keys(SUTUN).forEach(function (alan) {
    if (!bulunan && SUTUN[alan].some(function (x) { return sadelestir(x) === ad; })) bulunan = alan;
  });
  return bulunan;
}

const TUR_ADI = { makale: "makale", kitap: "kitap", bolum: "bolum", "bölüm": "bolum", "kitap bölümü": "bolum", ansiklopedi: "ansiklopedi", bildiri: "bildiri" };
const DIZIN_ADI = {
  ssci: "ssci-scie", scie: "ssci-scie", "ssci-scie": "ssci-scie", "ssci scie": "ssci-scie", sci: "ssci-scie", ahci: "ahci",
  esci: "esci-scopus", scopus: "esci-scopus", "esci-scopus": "esci-scopus", "esci scopus": "esci-scopus",
  "diger uluslararasi": "diger-uluslararasi", "diğer uluslararası": "diger-uluslararasi", "diger-uluslararasi": "diger-uluslararasi",
  "tr dizin": "trdizin", trdizin: "trdizin", "tr-dizin": "trdizin", "diger hakemli": "diger-hakemli", "diğer hakemli": "diger-hakemli", "diger-hakemli": "diger-hakemli",
  bkci: "bkci", cpci: "cpci", diger: "diger", "diğer": "diger"
};

function evetMi(d) {
  const s = sadelestir(d);
  if (["evet", "e", "1", "true", "var", "yes"].indexOf(s) !== -1) return true;
  if (["hayir", "hayır", "h", "0", "false", "yok", "no"].indexOf(s) !== -1) return false;
  return null;
}

/*
  Google Scholar'ın CSV dosyasında tür sütunu yoktur. Kitap, bölüm ve tez ayırt edilmeye çalışılır:
  dergi adı boşsa ya da yayınevi adına benziyorsa ve cilt/sayı yoksa kitap, yayınevi ile birlikte bir kitap adı varsa bölüm.
*/
const YAYINEVI_IZI = /yay[ıi]n(lar|evi)|kitabevi|press|publish|books|verlag|[ée]dition|matbaa/i;
const TEZ_IZI = /\btez(i)?\b|thesis|dissertation|lisans[üu]st[üu]|y[üu]ksek lisans|doktora tezi/i;
export function scholarTuru(o) {
  const kaynak = String(o.kaynak || ""), yayinevi = String(o.yayinevi || "");
  if (TEZ_IZI.test(kaynak)) return "tez";
  const ciltYok = !String(o.cilt || "").trim() && !String(o.sayi || "").trim();
  if (!ciltYok) return "";
  if (!kaynak && yayinevi) return "kitap";
  if (kaynak && YAYINEVI_IZI.test(kaynak) && (!yayinevi || sadelestir(kaynak) === sadelestir(yayinevi))) return "kitap";
  if (kaynak && yayinevi && /^(in:?\s|içinde)/i.test(kaynak)) return "bolum";
  return "";
}

export function tablodanKayitlar(satirlar, kaynakSistem) {
  if (!satirlar || satirlar.length < 2) return [];
  const basliklar = satirlar[0].map(sutunBul);
  if (basliklar.indexOf("baslik") === -1) return [];
  return satirlar.slice(1).map(function (s) {
    const o = { kaynakSistem: kaynakSistem || "Tablo" };
    basliklar.forEach(function (alan, i) { if (alan) o[alan] = String(s[i] == null ? "" : s[i]).trim(); });
    const tahmin = o.tur ? "" : scholarTuru(o);
    const sonuc = {
      tur: TUR_ADI[sadelestir(o.tur)] || (o.tur ? turTahmin(o.tur) : tahmin === "tez" ? "makale" : tahmin || "makale"),
      baslik: o.baslik || "",
      kaynak: o.kaynak || "",
      kitapAdi: o.kitapAdi || "",
      yil: ((o.yil || "").match(/\d{4}/) || [""])[0],
      doi: o.doi ? doiSade(o.doi) : "",
      yazarlar: o.yazarlar || "",
      yazarSayisi: parseInt(o.yazarSayisi, 10) || yazarSay(o.yazarlar),
      yazarKesik: /\.\.\.|…/.test(o.yazarlar || ""),
      kaynakSistem: o.kaynakSistem
    };
    if (tahmin === "tez") sonuc.tip = "thesis";
    if (o.yayinevi) sonuc.yayinevi = o.yayinevi;
    if (sonuc.tur === "kitap" && !sonuc.kaynak) sonuc.kaynak = o.yayinevi || "";
    if (tahmin === "bolum") { sonuc.kitapAdi = sonuc.kitapAdi || sonuc.kaynak; sonuc.kaynak = ""; }
    if (o.dizin) sonuc.dizin = DIZIN_ADI[sadelestir(o.dizin)] || DIZIN_ADI[String(o.dizin).toLowerCase()] || "";
    if (o.q && /^q?[1-4]$/i.test(o.q.trim())) sonuc.q = "Q" + o.q.trim().slice(-1);
    if (o.makaleTuru) sonuc.makaleTuru = /not|mektup|kritik|özet|ozet/i.test(o.makaleTuru) ? "not" : "ozgun";
    const tez = evetMi(o.tezden);
    if (tez !== null) sonuc.tezden = tez;
    if (o.donem) {
      const d = sadelestir(o.donem);
      if (/sonra|evet/.test(d)) sonuc.donem = "sonra";
      else if (/once|önce|hayir/.test(d)) sonuc.donem = "once";
    }
    return sonuc;
  }).filter(function (k) { return k.baslik; });
}

export const SABLON_BASLIKLARI = ["tur", "baslik", "dergi_kitap", "kitap_adi", "yil", "yazar_sayisi", "dizin", "q", "makale_turu", "tezden", "donem", "doi"];

export function sablonCsv() {
  const ornek = [
    SABLON_BASLIKLARI,
    ["makale", "Örnek makale başlığı", "Sosyoloji Dergisi", "", "2021", "1", "TR Dizin", "", "özgün", "hayır", "sonra", ""],
    ["makale", "Örnek SSCI makalesi", "Current Sociology", "", "2023", "2", "SSCI", "Q2", "özgün", "hayır", "sonra", "10.1177/xxxx"],
    ["bolum", "Örnek kitap bölümü", "", "Kitabın adı", "2022", "1", "diğer", "", "", "hayır", "sonra", ""]
  ];
  return "﻿" + ornek.map(function (r) { return r.map(csvHucre).join(";"); }).join("\r\n");
}

export function csvHucre(v) {
  const s = v == null ? "" : String(v);
  return /[;",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

/* ---------- Ekran görüntüsü (OCR) metni ---------- */

/*
  Doçentlik Bilgi Sistemi ekran görüntüsünden okunan metin satırlarını aday kayıtlara çevirir.
  Biçim kesin bilinmediği için kaba bir ayıklamadır: dört haneli yıl ya da DOI içeren ve yeterince uzun satırlar
  eser sayılır. Kullanıcı her kaydı onay ekranında düzeltir.
*/
export function ocrMetnindenKayitlar(metin) {
  const satirlar = String(metin || "").split(/\r?\n/).map(function (s) { return s.replace(/\s+/g, " ").trim(); }).filter(Boolean);
  const kayitlar = [];
  satirlar.forEach(function (s) {
    const yil = (s.match(/\b(19[6-9]\d|20[0-4]\d)\b/) || [""])[0];
    const doi = doiBul(s)[0] || "";
    if (s.length < 25 || (!yil && !doi)) return;
    const ipucu = s.toLowerCase();
    let dizin = "";
    if (/ssci|scie|sci-e/.test(ipucu)) dizin = "ssci-scie";
    else if (/ahci/.test(ipucu)) dizin = "ahci";
    else if (/esci|scopus/.test(ipucu)) dizin = "esci-scopus";
    else if (/tr ?dizin/.test(ipucu)) dizin = "trdizin";
    const q = (s.match(/\bQ([1-4])\b/) || [])[1];
    let tur = "makale";
    if (/kitapta bölüm|kitap bölümü|bölüm/.test(ipucu)) tur = "bolum";
    else if (/\bkitap\b/.test(ipucu)) tur = "kitap";
    else if (/bildiri|kongre|sempozyum|konferans/.test(ipucu)) tur = "bildiri";
    kayitlar.push({ tur: tur, baslik: s.replace(doi, "").trim(), yil: yil, doi: doi, dizin: dizin, q: q ? "Q" + q : "", kaynakSistem: "Ekran görüntüsü" });
  });
  return kayitlar;
}

/* ---------- Ağ istekleri ---------- */

async function jsonGetir(url, fetchFn) {
  const f = fetchFn || fetch;
  const y = await f(url, { headers: { Accept: "application/json" } });
  if (!y.ok) throw new Error("Sunucu " + y.status + " yanıtı verdi");
  return y.json();
}

export async function orcidGetir(orcid, fetchFn) {
  const id = orcidSade(orcid);
  if (!id) throw new Error("ORCID numarası geçersiz görünüyor");
  return orcidEserleri(await jsonGetir("https://pub.orcid.org/v3.0/" + id + "/works", fetchFn));
}

export async function crossrefGetir(doi, fetchFn) {
  return crossrefBilgisi(await jsonGetir("https://api.crossref.org/works/" + encodeURIComponent(doiSade(doi)), fetchFn));
}

export async function openalexGetir(orcid, fetchFn) {
  const id = orcidSade(orcid);
  if (!id) throw new Error("ORCID numarası geçersiz görünüyor");
  let imlec = "*", tum = [];
  for (let sayfa = 0; sayfa < 10 && imlec; sayfa++) {
    const json = await jsonGetir("https://api.openalex.org/works?filter=author.orcid:" + id + "&per-page=200&cursor=" + encodeURIComponent(imlec), fetchFn);
    tum = tum.concat(openalexEserleri(json));
    imlec = (json.meta || {}).next_cursor || "";
    if (!json.results || !json.results.length) break;
  }
  return tum;
}

/* DOI'si olan eserleri Crossref'ten tamamlar: yazar sayısı, dergi, yıl. Aynı anda en çok dört istek gider. */
export async function crossrefIleTamamla(eserler, fetchFn, ilerleme) {
  let sira = 0, biten = 0;
  const isci = async function () {
    while (sira < eserler.length) {
      const e = eserler[sira++];
      if (e.doi) {
        try {
          const c = await crossrefGetir(e.doi, fetchFn);
          if (!e.tur) e.tur = c.tur;
          e.yazarSayisi = c.yazarSayisi || e.yazarSayisi;
          e.yazarlar = c.yazarlar || e.yazarlar;
          e.kaynak = e.kaynak || c.kaynak;
          e.kitapAdi = e.kitapAdi || c.kitapAdi;
          e.issn = c.issn || e.issn;
          e.yil = e.yil || c.yil;
          e.baslik = e.baslik || c.baslik;
          if (!e.makaleTuru && c.makaleTuru) e.makaleTuru = c.makaleTuru;
        } catch (hata) { e.crossrefHata = true; }
      }
      biten++;
      if (ilerleme) ilerleme(biten, eserler.length);
    }
  };
  await Promise.all([isci(), isci(), isci(), isci()]);
  return eserler;
}

export async function doilerdenEserler(dois, fetchFn, ilerleme) {
  const eserler = dois.map(function (d) { return { doi: d, kaynakSistem: "DOI listesi" }; });
  await crossrefIleTamamla(eserler, fetchFn, ilerleme);
  return eserler.map(function (e) {
    if (!e.baslik) return null;
    return Object.assign({ tur: "makale" }, e);
  }).filter(Boolean);
}
