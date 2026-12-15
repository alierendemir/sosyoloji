/*
  Atıfların içe aktarılması (Tablo 11, 5. madde).

  Her atıf ayrı bir kayıttır: atıf yapan yayın, atıf alan eser, bent ve dönem.
  - Öz-atıf: aday atıf yapan yayının yazarlarından biriyse kayıt ozAtif olarak işaretlenir ve puanlanmaz.
  - Aynı yayında aynı esere yapılan birden fazla atıf tek sayılır (motor.js atifAnahtari).
  - Dönem atıf yapan yayının yılına göre önerilir.
  - Bent önerisi: TR Dizin'den gelen atıflar c, diğerleri en düşük bent olan d. Kullanıcı onaylarken düzeltir.

  Kaynaklar:
  - TR Dizin açık arayüzü (search.trdizin.gov.tr/api): yayın kaydındaki citedReferences, eseri alıntılayan TR Dizin yayınlarıdır.
  - OpenAlex (api.openalex.org): works?filter=cites:W... eseri alıntılayan yayınları verir. DergiPark makaleleri Crossref DOI'si
    taşıdığı için kaynakçası Crossref'e bildirilen DergiPark dergilerindeki atıflar da buradan gelir.
  - Google Scholar: arayüzü yok. "Alıntılanma sayısı" listesindeki yayınlar Kitaplığım'a kaydedilip BibTeX, RIS ya da CSV olarak
    dışa aktarılır, dosya burada okunur.
*/
import { donemTahmin, sadelestir, atifAnahtari } from "./motor.js";
import { yeniKimlik, doiSade, orcidSade, bibtexOku, risOku, csvOku, tablodanKayitlar } from "./iceaktar.js";

export const TRDIZIN = "https://search.trdizin.gov.tr";
export const OPENALEX = "https://api.openalex.org";

/* ---------- Ortak yardımcılar ---------- */

function yazarAdlari(s) {
  if (Array.isArray(s)) return s.map(String).filter(Boolean);
  const m = String(s || "").trim();
  if (!m) return [];
  if (/\s+and\s+/i.test(m)) return m.split(/\s+and\s+/i);
  if (m.indexOf(";") !== -1) return m.split(";");
  return m.split(",");
}

/*
  Adayın adı bir yazar adıyla eşleşiyor mu? Soyadı aynı ve ilk adın baş harfi uyuyorsa evet.
  "Ali Eren Demir" için "Demir, A. E.", "AE Demir", "A Demir" ve "Ali Eren DEMİR" eşleşir.
*/
export function adEslesir(yazar, adayAdi) {
  const aday = sadelestir(adayAdi).split(" ").filter(Boolean);
  if (aday.length < 2) return false;
  const soyad = aday[aday.length - 1];
  const bas = aday[0].charAt(0);
  const p = sadelestir(String(yazar || "").replace(/\./g, " ")).split(" ").filter(Boolean);
  const i = p.indexOf(soyad);
  if (i === -1) return false;
  const digerleri = p.filter(function (_, j) { return j !== i; });
  if (!digerleri.length) return false;
  return digerleri.some(function (x) { return x.charAt(0) === bas; });
}

export function ozAtifMi(yazarlar, adayAdi) {
  const parcalar = yazarAdlari(yazarlar).map(function (x) { return x.trim(); }).filter(Boolean);
  /* "Demir, Ali Eren" virgülle bölününce iki parça olur. Tek kelimelik parça soyadı sayılıp ardındaki parçayla birleştirilir. */
  const adaylar = parcalar.slice();
  parcalar.forEach(function (p, i) {
    if (i + 1 < parcalar.length && !/\s/.test(p)) adaylar.push(p + " " + parcalar[i + 1]);
  });
  return adaylar.some(function (y) { return adEslesir(y, adayAdi); });
}

/* Atıf alan eseri defterdeki kayıtlarla eşleştirir: önce DOI, sonra sadeleştirilmiş başlık */
export function eserEslestir(o, kayitlar) {
  const doi = o.doi ? doiSade(o.doi) : "";
  const bas = sadelestir(o.baslik);
  const k = (kayitlar || []).filter(function (x) {
    if (x.tur === "atif") return false;
    if (doi && x.doi && doiSade(x.doi) === doi) return true;
    return !!bas && sadelestir(x.baslik) === bas;
  })[0];
  return k || null;
}

/* Dergi ya da kitap anahtarı: ISSN varsa ISSN, yoksa sadeleştirilmiş ad. Aynı dergiden gelen atıflara bent topluca uygulanır. */
export function dergiAnahtari(y) {
  if (!y) return "";
  const issn = String(y.issn || "").split(/[,;\s]+/).map(function (x) { return x.replace(/[^0-9xX]/g, "").toUpperCase(); }).filter(function (x) { return x.length === 8; })[0];
  if (issn) return "issn:" + issn;
  const ad = sadelestir(y.kaynak);
  return ad ? "ad:" + ad : "";
}

/*
  Tek atıf kaydı üretir.
  o = { yapan: { baslik, kaynak, issn, yil, doi, yazarlar, belgeTuru, trdizinId, openalexId },
        alan: { kayit (defterdeki eser) | baslik }, alt, ozAtif, kaynakSistem }
*/
export function atifKaydi(o, profil) {
  const y = o.yapan || {};
  const yapan = {
    baslik: y.baslik || "",
    kaynak: y.kaynak || "",
    issn: y.issn || "",
    yil: y.yil ? String(y.yil) : "",
    doi: y.doi ? doiSade(y.doi) : "",
    yazarlar: Array.isArray(y.yazarlar) ? y.yazarlar.join("; ") : (y.yazarlar || ""),
    belgeTuru: y.belgeTuru || "makale"
  };
  if (y.trdizinId) yapan.trdizinId = y.trdizinId;
  if (y.openalexId) yapan.openalexId = y.openalexId;
  const alanKayit = o.alan && o.alan.kayit;
  const hafiza = (profil && profil.dergiBentleri) || {};
  const anahtar = dergiAnahtari(yapan);
  let alt = o.alt || "";
  if (anahtar && hafiza[anahtar] && yapan.belgeTuru !== "tez") alt = hafiza[anahtar];
  if (yapan.belgeTuru === "tez") alt = "";
  return {
    id: yeniKimlik(),
    tur: "atif",
    alt: alt,
    adet: 1,
    baslik: yapan.baslik,
    kaynak: yapan.kaynak,
    yil: yapan.yil,
    doi: yapan.doi,
    atifYapan: yapan,
    atifYapilanId: alanKayit ? alanKayit.id : "",
    atifYapilanBaslik: alanKayit ? (alanKayit.baslik || "") : ((o.alan && o.alan.baslik) || ""),
    ozAtif: !!o.ozAtif,
    ozAtifNeden: o.ozAtif ? (o.ozAtifNeden || "ad") : "",
    donem: donemTahmin(yapan.yil, profil && profil.doktoraYili),
    kaynakSistem: o.kaynakSistem || "",
    onay: false
  };
}

/* Defterde zaten olan atıfları ve gelen listedeki yinelenenleri ayıklar */
export function yeniAtiflar(gelen, mevcut) {
  const gorulen = {};
  (mevcut || []).forEach(function (k) { const a = atifAnahtari(k); if (a) gorulen[a] = true; });
  const sonuc = [];
  gelen.forEach(function (k) {
    const a = atifAnahtari(k);
    if (a && gorulen[a]) return;
    if (a) gorulen[a] = true;
    sonuc.push(k);
  });
  return sonuc;
}

/* ---------- TR Dizin ---------- */

export function trdizinYayinlarAdresi(orcid, sayfa) {
  const q = '(orcid : ( "' + orcid + '" ))';
  return TRDIZIN + "/api/defaultSearch/publication/?q=" + encodeURIComponent(q) + "&order=publicationYear-DESC&page=" + (sayfa || 1) + "&limit=100";
}
export function trdizinYayinAdresi(id) { return TRDIZIN + "/api/publicationById/" + encodeURIComponent(id); }
export function trdizinSayfaAdresi(id) { return TRDIZIN + "/tr/yayin/detay/" + encodeURIComponent(id); }

function trKaynak(json) {
  if (json && json._source) return json._source;
  return json || {};
}
function trBaslik(src) {
  const a = (src.abstracts || []).filter(function (x) { return x && x.title; });
  const tr = a.filter(function (x) { return /tur|tr/i.test(x.language || ""); })[0];
  return ((tr || a[0]) || {}).title || src.title || "";
}

/* TR Dizin arama yanıtındaki yayınlar: adayın eserleri */
export function trdizinYayinlari(json) {
  const hits = (((json || {}).hits || {}).hits) || [];
  return hits.map(function (h) { return trKaynak(h); });
}

/* Adayın TR Dizin yazar kimliği, yayınlardaki yazar listesinden ORCID ile bulunur */
export function trdizinYazarKimligi(yayinlar, orcid) {
  let id = null;
  yayinlar.forEach(function (y) {
    (y.authors || []).forEach(function (a) {
      if (!id && a && a.orcid && orcidSade(a.orcid) === orcid && a.authorId) id = a.authorId;
    });
  });
  return id;
}

/*
  TR Dizin yayınlarından atıf kayıtları. Atıf yapan yayının başlığı ve dergisi bu yanıtta yoktur, trdizinTamamla() ile getirilir.
  Gelen atıflar TR Dizin kapsamındaki yayınlardan yapıldığı için bent c önerilir.
*/
export function trdizinAtiflari(yayinlar, orcid, kayitlar, profil) {
  const yazarId = trdizinYazarKimligi(yayinlar, orcid);
  const adayAdi = (profil && profil.ad) || "";
  const sonuc = [];
  yayinlar.forEach(function (y) {
    const atiflar = y.citedReferences || [];
    if (!atiflar.length) return;
    const eser = { baslik: trBaslik(y), doi: y.doi };
    const kayit = eserEslestir(eser, kayitlar);
    atiflar.forEach(function (c) {
      const yazarlar = (c.authors || []).map(function (a) { return a.name || ""; }).filter(Boolean);
      const kimlikle = yazarId != null && (c.authors || []).some(function (a) { return a.id === yazarId; });
      const adla = !kimlikle && !!adayAdi && ozAtifMi(yazarlar, adayAdi);
      const belge = String(c.docType || "PAPER").toUpperCase();
      sonuc.push(atifKaydi({
        yapan: { trdizinId: c.sourceId, yil: c.year, yazarlar: yazarlar, belgeTuru: belge === "PAPER" ? "makale" : "diger" },
        alan: kayit ? { kayit: kayit } : { baslik: eser.baslik },
        alt: belge === "PAPER" ? "c" : "",
        ozAtif: kimlikle || adla,
        ozAtifNeden: kimlikle ? "kimlik" : "ad",
        kaynakSistem: "TR Dizin"
      }, profil));
    });
  });
  return sonuc;
}

export function trdizinYayinBilgisi(json) {
  const hits = (((json || {}).hits || {}).hits) || [];
  const src = trKaynak(hits[0] || json);
  const dergi = src.journal || {};
  return {
    baslik: trBaslik(src),
    kaynak: dergi.name || "",
    issn: [dergi.issn, dergi.eissn].filter(Boolean).join(", "),
    doi: src.doi ? doiSade(src.doi) : "",
    yil: src.publicationYear ? String(src.publicationYear) : ""
  };
}

/* ---------- OpenAlex ---------- */

function oaKisa(id) { return String(id || "").replace(/^https?:\/\/openalex\.org\//, ""); }

/* Adayın OpenAlex eserleri ve yazar kimlikleri */
export function openalexKendiEserleri(sonuclar, orcid) {
  const yazarIdleri = {};
  const eserler = (sonuclar || []).map(function (w) {
    (w.authorships || []).forEach(function (a) {
      const au = a.author || {};
      if (au.orcid && orcidSade(au.orcid) === orcid && au.id) yazarIdleri[oaKisa(au.id)] = true;
    });
    return { id: oaKisa(w.id), baslik: w.display_name || w.title || "", doi: doiSade(w.doi) };
  });
  return { eserler: eserler, yazarIdleri: Object.keys(yazarIdleri) };
}

function oaBelgeTuru(w) {
  const t = String(w.type || "").toLowerCase();
  if (t === "book") return "kitap";
  if (t === "book-chapter") return "bolum";
  if (t === "dissertation") return "tez";
  const kaynak = ((w.primary_location || {}).source) || {};
  if (kaynak.type === "conference") return "bildiri";
  if (t === "article" || t === "review" || t === "letter" || t === "editorial") return "makale";
  return "diger";
}

/* Atıf yapan OpenAlex eserlerinden atıf kayıtları. Bir yayın adayın birden çok eserine atıf yaptıysa her biri ayrı kayıttır. */
export function openalexAtiflari(atifYapanlar, kendi, orcid, kayitlar, profil) {
  const kendiIdleri = {};
  kendi.eserler.forEach(function (e) { kendiIdleri[e.id] = e; });
  const yazarIdleri = {};
  kendi.yazarIdleri.forEach(function (i) { yazarIdleri[i] = true; });
  const adayAdi = (profil && profil.ad) || "";
  const sonuc = [];
  (atifYapanlar || []).forEach(function (w) {
    const yazarlar = (w.authorships || []).map(function (a) { return (a.author || {}).display_name || ""; }).filter(Boolean);
    const kimlikle = (w.authorships || []).some(function (a) {
      const au = a.author || {};
      return (au.orcid && orcidSade(au.orcid) === orcid) || yazarIdleri[oaKisa(au.id)];
    });
    const adla = !kimlikle && !!adayAdi && ozAtifMi(yazarlar, adayAdi);
    const kaynak = ((w.primary_location || {}).source) || {};
    const belge = oaBelgeTuru(w);
    const yapan = {
      openalexId: oaKisa(w.id),
      baslik: w.display_name || w.title || "",
      kaynak: kaynak.display_name || "",
      issn: (kaynak.issn || []).join(", "),
      yil: w.publication_year || "",
      doi: w.doi,
      yazarlar: yazarlar,
      belgeTuru: belge
    };
    (w.referenced_works || []).map(oaKisa).filter(function (r) { return kendiIdleri[r]; }).forEach(function (r) {
      const eser = kendiIdleri[r];
      const kayit = eserEslestir(eser, kayitlar);
      sonuc.push(atifKaydi({
        yapan: yapan,
        alan: kayit ? { kayit: kayit } : { baslik: eser.baslik },
        alt: belge === "tez" ? "" : "d",
        ozAtif: kimlikle || adla,
        ozAtifNeden: kimlikle ? "kimlik" : "ad",
        kaynakSistem: "OpenAlex"
      }, profil));
    });
  });
  return sonuc;
}

/* ---------- Google Scholar ---------- */

function scholarBelgeTuru(e) {
  const tip = String(e.tip || "").toLowerCase();
  if (/thesis|^thes$/.test(tip)) return "tez";
  if (e.tur === "kitap") return "kitap";
  if (e.tur === "bolum") return "bolum";
  if (e.tur === "bildiri") return "bildiri";
  return "makale";
}

/* Scholar'dan dışa aktarılan "alıntılayanlar" dosyasını okur. alan: defterdeki atıf alan eser. */
export function scholarAtiflari(metin, dosyaAdi, alan, profil) {
  const ad = String(dosyaAdi || "").toLowerCase();
  let eserler;
  if (/\.ris$/.test(ad) || /^TY\s{1,2}-/m.test(metin)) eserler = risOku(metin);
  else if (/\.csv$/.test(ad) || (!/@\w+\s*\{/.test(metin) && /,|;|\t/.test(metin.split(/\r?\n/)[0] || ""))) eserler = tablodanKayitlar(csvOku(metin), "Google Scholar");
  else eserler = bibtexOku(metin);
  const adayAdi = (profil && profil.ad) || "";
  return eserler.map(function (e) {
    const belge = scholarBelgeTuru(e);
    return atifKaydi({
      yapan: { baslik: e.baslik, kaynak: e.kaynak || e.kitapAdi || e.yayinevi || "", issn: e.issn || "", yil: e.yil, doi: e.doi, yazarlar: e.yazarlar, belgeTuru: belge },
      alan: { kayit: alan },
      alt: belge === "tez" ? "" : "d",
      ozAtif: !!adayAdi && ozAtifMi(e.yazarlar, adayAdi),
      kaynakSistem: "Google Scholar"
    }, profil);
  }).filter(function (k) { return k.atifYapan.baslik; });
}

/* ---------- Ağ istekleri ---------- */

async function jsonGetir(url, fetchFn) {
  const f = fetchFn || fetch;
  const y = await f(url, { headers: { Accept: "application/json" } });
  if (!y.ok) throw new Error("Sunucu " + y.status + " yanıtı verdi");
  return y.json();
}

export async function trdizinGetir(orcid, fetchFn) {
  const id = orcidSade(orcid);
  if (!id) throw new Error("ORCID numarası geçersiz görünüyor");
  let tum = [];
  for (let sayfa = 1; sayfa <= 5; sayfa++) {
    const yay = trdizinYayinlari(await jsonGetir(trdizinYayinlarAdresi(id, sayfa), fetchFn));
    tum = tum.concat(yay);
    if (yay.length < 100) break;
  }
  return tum;
}

/* Başlığı eksik TR Dizin atıflarını yayın kaydından tamamlar. Aynı anda en çok üç istek gider. */
export async function trdizinTamamla(atiflar, fetchFn, ilerleme) {
  const gerek = atiflar.filter(function (k) { return k.atifYapan.trdizinId && !k.atifYapan.baslik; });
  const onbellek = {};
  let sira = 0, biten = 0, hata = 0;
  const isci = async function () {
    while (sira < gerek.length) {
      const k = gerek[sira++];
      const id = k.atifYapan.trdizinId;
      try {
        onbellek[id] = onbellek[id] || trdizinYayinBilgisi(await jsonGetir(trdizinYayinAdresi(id), fetchFn));
        const b = onbellek[id];
        Object.assign(k.atifYapan, { baslik: b.baslik, kaynak: b.kaynak, issn: b.issn, doi: b.doi, yil: k.atifYapan.yil || b.yil });
        k.baslik = b.baslik; k.kaynak = b.kaynak; k.doi = b.doi; k.yil = k.atifYapan.yil;
      } catch (e) { hata++; }
      biten++;
      if (ilerleme) ilerleme(biten, gerek.length);
    }
  };
  await Promise.all([isci(), isci(), isci()]);
  return { hata: hata };
}

export async function openalexAtifGetir(orcid, fetchFn, ilerleme) {
  const id = orcidSade(orcid);
  if (!id) throw new Error("ORCID numarası geçersiz görünüyor");
  let kendiHam = [], imlec = "*";
  for (let s = 0; s < 10 && imlec; s++) {
    const json = await jsonGetir(OPENALEX + "/works?filter=author.orcid:" + id + "&select=id,doi,display_name,authorships&per-page=200&cursor=" + encodeURIComponent(imlec), fetchFn);
    kendiHam = kendiHam.concat(json.results || []);
    imlec = (json.meta || {}).next_cursor || "";
    if (!json.results || !json.results.length) break;
  }
  const kendi = openalexKendiEserleri(kendiHam, id);
  const idler = kendi.eserler.map(function (e) { return e.id; }).filter(Boolean);
  let yapanlar = [];
  const secim = "id,doi,display_name,publication_year,type,authorships,primary_location,referenced_works";
  for (let i = 0; i < idler.length; i += 50) {
    const parca = idler.slice(i, i + 50).join("|");
    let im = "*";
    for (let s = 0; s < 10 && im; s++) {
      const json = await jsonGetir(OPENALEX + "/works?filter=cites:" + parca + "&select=" + secim + "&per-page=200&cursor=" + encodeURIComponent(im), fetchFn);
      yapanlar = yapanlar.concat(json.results || []);
      im = (json.meta || {}).next_cursor || "";
      if (!json.results || !json.results.length) break;
    }
    if (ilerleme) ilerleme(Math.min(i + 50, idler.length), idler.length);
  }
  return { kendi: kendi, yapanlar: yapanlar };
}
