#!/usr/bin/env node
/*
  Haftalık kitap taraması
  - Open Library kataloğunda son eklenen sosyoloji ve yakın alan kitaplarını (Türkçe ve İngilizce)
    ve katalogdaki kuramcıların yeni Türkçe baskılarını arar.
  - Katalogda zaten bulunan (aynı ISBN ya da aynı Open Library eseri) kayıtları ve daha önce
    önerilmiş adayları atlar.
  - Bulduklarını app/data/kutuphane/adaylar.json dosyasına "beklemede" durumuyla yazar.
    Kataloğa hiçbir şey eklemez. Kitaplar yönetici panelinde onaylanınca kataloğa girer.
  - İsteğe bağlı: GOOGLE_BOOKS_KEY ortam değişkeni (GitHub Actions secret) varsa Google Books
    da taranır. Anahtar yalnızca bu betikte, sunucu tarafında kullanılır.

  Kullanım: node scripts/kitap-tarama.mjs
*/
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const KOK = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const KATALOG = path.join(KOK, "app/data/kutuphane/katalog.json");
const ADAY = path.join(KOK, "app/data/kutuphane/adaylar.json");
const OL = "https://openlibrary.org";
const UA = { "User-Agent": "SosyolojiCebimde/1.0 (weekly book scan)" };
const BUGUN = new Date().toISOString().slice(0, 10);
const YIL = new Date().getFullYear();
const EN_FAZLA = 60;

const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
async function getir(url) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { headers: UA });
      if (r.ok) return await r.json();
      if (r.status === 404) return null;
    } catch (e) { /* yeniden dene */ }
    await bekle(2000 * (i + 1));
  }
  console.error("istek başarısız:", url);
  return null;
}
const sade = (s) => String(s || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/ı/g, "i").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
const temizIsbn = (s) => String(s || "").replace(/[^0-9Xx]/g, "");

const katalog = JSON.parse(fs.readFileSync(KATALOG, "utf8"));
let adaylar = { sonTarama: null, adaylar: [] };
try { adaylar = JSON.parse(fs.readFileSync(ADAY, "utf8")); } catch { /* ilk çalıştırma */ }
adaylar.adaylar = adaylar.adaylar || [];

const bilinenIsbn = new Set(), bilinenEser = new Set();
for (const e of katalog.eserler) {
  if (e.ol) bilinenEser.add(e.ol);
  for (const b of e.baskilar || []) if (b.isbn) bilinenIsbn.add(temizIsbn(b.isbn));
}
for (const a of adaylar.adaylar) {
  if (a.oneri?.isbn) bilinenIsbn.add(temizIsbn(a.oneri.isbn));
  if (a.id) bilinenEser.add(a.id);
}
const yazarKuramci = new Map();
for (const k of katalog.kuramcilar) for (const ak of k.olYazar || []) yazarKuramci.set(ak, k.id);

const yeni = [];
function ekle(aday) {
  if (yeni.length >= EN_FAZLA) return;
  const isbn = temizIsbn(aday.oneri.isbn);
  if (isbn && bilinenIsbn.has(isbn)) return;
  if (bilinenEser.has(aday.id)) return;
  if (isbn) bilinenIsbn.add(isbn);
  bilinenEser.add(aday.id);
  yeni.push({ ...aday, bulunma: BUGUN, durum: "beklemede" });
}
const dilKodu = (l) => ({ tur: "tr", eng: "en", fre: "fr", ger: "de", ita: "it", spa: "es", ara: "ar" }[l] || l || "");

function eserEsle(kid, baslik) {
  if (!kid) return "";
  const k = sade(baslik).split(" ").filter((w) => w.length > 2);
  let en = "", puan = 0;
  for (const e of katalog.eserler) {
    if (!e.kuramcilar.includes(kid)) continue;
    const h = new Set(sade([e.ad, e.trAd].join(" ")).split(" "));
    const p = k.length ? k.filter((w) => h.has(w)).length / k.length : 0;
    if (p > puan) { en = e.id; puan = p; }
  }
  return puan >= 0.6 ? en : "";
}

/* 1. Konu taraması: son eklenen kayıtlar */
const KONULAR = ["sociology", "sosyoloji", "social theory", "social anthropology", "cultural studies", "political theory", "social psychology", "social philosophy"];
// Bir kitabın aday olması için konu etiketlerinden en az biri bu ifadelerden birini içermeli
const ILGILI = /sociolog|sosyoloji|social theory|social change|social conditions|social structure|social classes|social movements|social psycholog|cultural studies|social anthropolog|cultural anthropolog|ethnolog|political theory|political philosophy|social philosophy|critical theory|toplum|kültür|kultur|modernity|globalization|urban|migration|gender|feminis/i;
// Bu etiketlerden birini taşıyan kitaplar elenir (tıp, biyoloji, kutsal metinler, çocuk kitapları, kurgu)
const ILGISIZ = /medicine|medical|anatomy|biology|paleo|physical anthropology|bible|scripture|kutsal kitap|juvenile|fiction|roman|poetry|cookery|veterinary/i;
function ilgiliMi(konular, baslik) {
  const k = (konular || []).join(" | ");
  return ILGILI.test(k) && !ILGISIZ.test(k + " | " + (baslik || ""));
}
const SINIR = { tur: 30, eng: 25 };
const sayac = {};
async function konuTara() {
  for (const dil of ["tur", "eng"]) {
    for (const konu of KONULAR) {
      if (dil === "eng" && konu === "sosyoloji") continue;
      const q = `subject:"${konu}" AND first_publish_year:[${YIL - 1} TO ${YIL}]`;
      const url = `${OL}/search.json?` + new URLSearchParams({ q, language: dil, sort: "new", limit: dil === "tur" ? "40" : "20",
        fields: "key,title,subtitle,author_name,author_key,first_publish_year,language,isbn,publisher,cover_i,subject" });
      const d = await getir(url);
      for (const doc of d?.docs || []) {
        const kid = (doc.author_key || []).map((a) => yazarKuramci.get(a)).find(Boolean) || "";
        if (!kid && !ilgiliMi(doc.subject, doc.title)) continue;
        if ((sayac[dil] || 0) >= SINIR[dil]) break;
        sayac[dil] = (sayac[dil] || 0) + 1;
        // İngilizce taramada yalnızca sosyoloji ve yakın alanlardaki akademik kitaplar
        const konular = (doc.subject || []).slice(0, 12);
        ekle({
          id: doc.key, tur: kid && dil === "tur" ? (katalog.eserler.some((e) => e.kuramcilar.includes(kid) && (e.baskilar || []).length) ? "yeni-baski" : "yeni-ceviri") : "yeni-kitap",
          oneri: { ad: doc.title + (doc.subtitle ? ": " + doc.subtitle : ""), yazarlar: doc.author_name || [], dil: dilKodu(dil), yayinevi: (doc.publisher || [])[0] || null,
            yil: doc.first_publish_year || null, isbn: (doc.isbn || [])[0] || null, sayfa: null, kapak: doc.cover_i || null, olEser: doc.key, konular },
          eslesenKuramci: kid, eslesenEser: eserEsle(kid, doc.title),
          kaynak: { ad: "Open Library", url: OL + doc.key },
        });
      }
      await bekle(800);
    }
  }
}

/* 2. Kuramcıların yeni Türkçe baskıları */
async function kuramciTara() {
  // Yerel deneme için KURAMCI_SINIR ile taranan kuramcı sayısı sınırlanabilir.
  const sinir = +process.env.KURAMCI_SINIR || katalog.kuramcilar.length;
  for (const k of katalog.kuramcilar.slice(0, sinir)) {
    for (const ak of (k.olYazar || []).slice(0, 2)) {
      const d = await getir(`${OL}/search.json?` + new URLSearchParams({ author_key: ak, language: "tur", sort: "new", limit: "10", fields: "key,title,first_publish_year" }));
      for (const doc of d?.docs || []) {
        const ed = await getir(`${OL}${doc.key}/editions.json?limit=30`);
        for (const e of ed?.entries || []) {
          const diller = (e.languages || []).map((x) => x.key);
          if (!diller.includes("/languages/tur")) continue;
          const yil = +((String(e.publish_date || "").match(/(1[5-9]\d\d|20\d\d)/) || [])[1] || 0);
          if (yil && yil < YIL - 1) continue;
          const isbn = (e.isbn_13 || e.isbn_10 || [])[0] || null;
          const turkceVar = katalog.eserler.some((x) => x.kuramcilar.includes(k.id) && (x.baskilar || []).length);
          ekle({
            id: e.key, tur: turkceVar ? "yeni-baski" : "yeni-ceviri",
            oneri: { ad: e.title + (e.subtitle ? ": " + e.subtitle : ""), yazarlar: [k.ad], dil: "tr", yayinevi: (e.publishers || [])[0] || null, yil: yil || null,
              isbn, sayfa: e.number_of_pages || null, kapak: (e.covers || []).find((c) => c > 0) || null, sorumluluk: e.by_statement || null, olEser: doc.key },
            eslesenKuramci: k.id, eslesenEser: eserEsle(k.id, e.title),
            kaynak: { ad: "Open Library", url: OL + e.key },
          });
        }
        await bekle(300);
      }
      await bekle(300);
    }
  }
}

/* 3. İsteğe bağlı Google Books (yalnızca sunucuda, anahtar GitHub secret olarak verilirse) */
async function googleTara() {
  const anahtar = process.env.GOOGLE_BOOKS_KEY;
  if (!anahtar) return;
  for (const dil of ["tr", "en"]) {
    const d = await getir("https://www.googleapis.com/books/v1/volumes?" + new URLSearchParams({ q: "subject:sociology", orderBy: "newest", langRestrict: dil, maxResults: "30", key: anahtar }));
    for (const it of d?.items || []) {
      const v = it.volumeInfo || {};
      const yil = +String(v.publishedDate || "").slice(0, 4);
      if (!yil || yil < YIL - 1) continue;
      const isbn = (v.industryIdentifiers || []).find((x) => x.type === "ISBN_13")?.identifier || null;
      ekle({
        id: "gb:" + it.id, tur: "yeni-kitap",
        oneri: { ad: v.title + (v.subtitle ? ": " + v.subtitle : ""), yazarlar: v.authors || [], dil: v.language || dil, yayinevi: v.publisher || null, yil, isbn, sayfa: v.pageCount || null, kapak: null, konular: v.categories || [] },
        eslesenKuramci: "", eslesenEser: "",
        kaynak: { ad: "Google Books", url: v.infoLink || ("https://books.google.com/books?id=" + it.id) },
      });
    }
  }
}

await kuramciTara();
await konuTara();
await googleTara();

adaylar.sonTarama = BUGUN;
adaylar.adaylar = [...yeni, ...adaylar.adaylar]
  // 6 aydan eski ve karara bağlanmış kayıtlar temizlenir, dosya küçük kalır
  .filter((a) => a.durum === "beklemede" || !a.karar || a.karar >= new Date(Date.now() - 182 * 864e5).toISOString().slice(0, 10));
fs.writeFileSync(ADAY, JSON.stringify(adaylar, null, 1) + "\n");
console.log(`${yeni.length} yeni aday eklendi. Bekleyen toplam: ${adaylar.adaylar.filter((a) => a.durum === "beklemede").length}`);
