/* Doçentlik Defteri arayüzü. Veriler yalnızca bu cihazdaki localStorage içinde tutulur. */
import { hesapla, bentBul, eksikAlanlar, donemTahmin, SECENEKLER, bicim, yayinMi, OZEL_ILETISIM_ALANLARI } from "./motor.js";
import * as ia from "./iceaktar.js";

const SURUM = "1.0.0";
const ANAHTAR = "docentlik-defteri";
const sayfa = document.getElementById("sayfa");

const TUR_ADLARI = {
  makale: "Makale",
  kitap: "Kitap",
  bolum: "Kitap bölümü",
  ansiklopedi: "Ansiklopedi maddeleri",
  bildiri: "Bildiri (bilimsel toplantı)",
  atif: "Atıf",
  danismanlik: "Tez danışmanlığı",
  proje: "Bilimsel araştırma projesi",
  patent: "Patent ya da faydalı model",
  odul: "Ödül",
  editorluk: "Editörlük",
  diger: "Diğer (13. madde)"
};

const DIGER_UYGULAMALAR = [
  { ad: "Sosyoloji Cebimde", aciklama: "Kavramlar, kuramcılar, makaleler ve tez yazım rehberi", adres: "https://alierendemir.github.io/sosyoloji/", harf: "S" },
  { ad: "Türkü Defteri", aciklama: "Deyiş, nefes ve türkü sözleri, bağlama akort aleti", adres: "https://alierendemir.github.io/turku/", harf: "T" },
  { ad: "Ali Eren Demir", aciklama: "Yazılar, şiirler, ders notları ve yayınlar", adres: "https://alierendemir.github.io/ali-eren-demir/", harf: "A" }
];

const GELISTIRICI = {
  ad: "Ali Eren Demir",
  baglantilar: [
    ["Blog", "https://aedemir.wordpress.com"],
    ["ORCID", "https://orcid.org/0000-0003-3812-3519"],
    ["Instagram", "https://www.instagram.com/sosyolojikdusun/"],
    ["YouTube", "https://www.youtube.com/@sosyolojikdusun"]
  ]
};

/* ---------- Veri ---------- */

function bosVeri() {
  return { surum: 1, profil: { ad: "", doktoraYili: "", alan: "Sosyoloji", orcid: "", yabanci: false, egitim: { yariyil: "", yil: "", kadro2yil: false } }, kayitlar: [] };
}
function yukle() {
  try {
    const v = JSON.parse(localStorage.getItem(ANAHTAR));
    if (v && Array.isArray(v.kayitlar)) {
      const b = bosVeri();
      v.profil = Object.assign(b.profil, v.profil || {});
      v.profil.egitim = Object.assign(bosVeri().profil.egitim, v.profil.egitim || {});
      return v;
    }
  } catch (e) { /* bozuk veri yok sayılır */ }
  return bosVeri();
}
let veri = yukle();
function kaydet() {
  try { localStorage.setItem(ANAHTAR, JSON.stringify(veri)); }
  catch (e) { bildir("Kaydedilemedi. Telefonun depolama alanı dolmuş olabilir."); }
}

let adaylar = [];        /* içe aktarma ön izlemesi */
let suzgec = "hepsi";    /* eserler sayfası */
let taslak = null;       /* ekleme/düzenleme formu */
let kurulumOlayi = null;

/* ---------- Yardımcılar ---------- */

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
}
let bildirimZaman = 0;
function bildir(metin) {
  const b = document.getElementById("bildirim");
  b.textContent = metin;
  b.classList.add("goster");
  clearTimeout(bildirimZaman);
  bildirimZaman = setTimeout(function () { b.classList.remove("goster"); }, 3200);
}
function dosyaIndir(ad, icerik, tip) {
  const url = URL.createObjectURL(new Blob([icerik], { type: tip }));
  const a = document.createElement("a");
  a.href = url; a.download = ad;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
}
function dosyaOku(dosya, ikili) {
  return new Promise(function (tamam, hata) {
    const r = new FileReader();
    r.onload = function () { tamam(r.result); };
    r.onerror = function () { hata(r.error); };
    if (ikili) r.readAsArrayBuffer(dosya); else r.readAsText(dosya, "utf-8");
  });
}
function bugun() { return new Date().toISOString().slice(0, 10); }
function secenekAdi(liste, deger) {
  const s = (liste || []).filter(function (x) { return x[0] === deger; })[0];
  return s ? s[1] : "";
}

function bentEtiketi(k) {
  const b = bentBul(k);
  if (!b.madde) return "";
  return b.madde + (b.bent && b.bent !== "a/b" ? b.bent : "") + (k.dizin === "ssci-scie" && k.q && k.makaleTuru !== "not" ? " · " + k.q : "");
}
function puanMetni(k) {
  const b = bentBul(k);
  if (!b.madde) return "0";
  if (Math.abs(b.tam - b.puan) > 1e-9) return bicim(b.tam) + " ÷ " + bicim(b.tam / b.puan) + " = " + bicim(b.puan);
  return bicim(b.puan);
}
function kayitBasligi(k) {
  if (k.baslik) return k.baslik;
  const liste = SECENEKLER[k.tur];
  return secenekAdi(liste, k.alt) || TUR_ADLARI[k.tur] || "Kayıt";
}

/* ---------- Yönlendirme ---------- */

function yol() { return (location.hash || "#/").slice(1).split("/").filter(Boolean); }

function ciz() {
  const p = yol();
  const ad = p[0] || "ozet";
  document.querySelectorAll(".alt-menu a").forEach(function (a) {
    const s = a.getAttribute("data-sayfa");
    a.classList.toggle("etkin", s === ad || (s === "ekle" && ad === "duzenle"));
  });
  if (ad === "eserler") eserlerSayfasi();
  else if (ad === "ekle") { taslak = yeniTaslak(p[1]); formSayfasi(); }
  else if (ad === "duzenle") {
    const k = veri.kayitlar.filter(function (x) { return x.id === p[1]; })[0];
    if (!k) { location.hash = "#/eserler"; return; }
    taslak = JSON.parse(JSON.stringify(k)); formSayfasi();
  }
  else if (ad === "aktar") aktarSayfasi();
  else if (ad === "profil") profilSayfasi();
  else if (ad === "hakkinda") hakkindaSayfasi();
  else ozetSayfasi();
  window.scrollTo(0, 0);
}
window.addEventListener("hashchange", ciz);

/* ---------- Özet ---------- */

function halka(deger, esik, etiket) {
  const r = 52, cevre = 2 * Math.PI * r;
  const oran = Math.max(0, Math.min(1, deger / esik));
  const renk = deger >= esik - 1e-9 ? "var(--basari)" : "var(--vurgu)";
  return '<div class="gosterge"><svg viewBox="0 0 120 120" role="img" aria-label="' + esc(etiket + ": " + bicim(deger) + " / " + esik) + '">' +
    '<circle cx="60" cy="60" r="' + r + '" fill="none" stroke="var(--yuzey-2)" stroke-width="12"/>' +
    '<circle cx="60" cy="60" r="' + r + '" fill="none" stroke="' + renk + '" stroke-width="12" stroke-linecap="round" stroke-dasharray="' + (cevre * oran) + " " + cevre + '" transform="rotate(-90 60 60)"/>' +
    '<text x="60" y="58" text-anchor="middle" font-size="26" font-weight="800" fill="currentColor">' + esc(bicim(deger)) + '</text>' +
    '<text x="60" y="80" text-anchor="middle" font-size="13" fill="currentColor" opacity=".65">/ ' + esik + '</text></svg>' +
    '<div>' + esc(etiket) + '</div></div>';
}

function kosulSatiri(k) {
  return '<div class="kosul ' + (k.saglandi ? "tamam" : "eksik") + '"><span class="isaret">' + (k.saglandi ? "✓" : "✗") + '</span><div>' + esc(k.metin) +
    '<span class="durum">' + esc(k.durum) + '</span></div></div>';
}

function ozetSayfasi() {
  const s = hesapla(veri);
  const bos = !veri.kayitlar.length && !s.maddeler[8].puan;
  let h = "";
  if (!veri.profil.doktoraYili) {
    h += '<div class="kart"><strong>Doktora yılınızı girin.</strong> <p class="soluk">İçe aktarılan eserlerin doktora öncesi ya da sonrası olduğu bu yıla göre önerilir.</p><a class="dugme kucuk" href="#/profil">Profile git</a></div>';
  }
  if (bos) {
    h += '<div class="kart"><h1>Doçentlik Defteri</h1><p>Yayınlarınızı ve akademik faaliyetlerinizi bu deftere yazın. Uygulama ÜAK Tablo 11\'e göre puanınızı, tavanları ve zorunlu koşulları hesaplar. Üyelik yoktur, her şey bu telefonda kalır.</p>' +
      '<div class="dugmeler"><a class="dugme" href="#/ekle">Eser ekle</a><a class="dugme ikincil" href="#/aktar">ORCID, Scholar ya da Excel\'den aktar</a></div></div>';
  }
  h += '<div class="kart"><div class="gostergeler">' + halka(s.toplam, 100, "Toplam puan") + halka(s.doktoraSonrasi, 90, "Doktora sonrası") + '</div></div>';
  h += s.basvuruyaHazir
    ? '<div class="durum-serit tamam">Bütün koşullar sağlanıyor. Başvuru öncesinde eserlerin bilim alanınızla ilgisini ve dizin bilgilerini bir kez daha gözden geçirin.</div>'
    : '<div class="durum-serit eksik">' + s.eksikler.length + " koşul henüz sağlanmıyor. Ayrıntılar aşağıda.</div>";

  if (s.bekleyen.length) {
    h += '<div class="kart"><span class="rozet uyari">Onay bekliyor</span> <strong>' + s.bekleyen.length + ' içe aktarılmış eser</strong> puana katılmadı. Dizin, yazar sayısı ve dönem bilgisini onaylayınca hesaba girer.<div class="dugmeler"><a class="dugme kucuk" href="#/eserler" data-suzgec="bekleyen">Onaylamaya başla</a></div></div>';
  }

  h += '<div class="kart"><h2 style="margin-top:0">Koşullar</h2>' + s.genel.concat(s.kosullar).map(kosulSatiri).join("") + "</div>";

  h += '<div class="kart"><h2 style="margin-top:0">Maddelere göre puan</h2><table><thead><tr><th>Madde</th><th class="sayi">Puan</th><th class="sayi">Doktora sonrası</th></tr></thead><tbody>';
  s.maddeler.forEach(function (m) {
    const not = m.tavanAsildi ? '<span class="tavan">Ham ' + bicim(m.ham) + ", tavan " + m.tavan + "</span>" : (m.tavan ? '<span class="soluk" style="font-size:.75rem;display:block">En çok ' + m.tavan + "</span>" : "");
    const ds = m.no === 3 ? '<span class="soluk">sayılmaz</span>' : bicim(m.doktoraSonrasi);
    h += "<tr><td>" + m.no + ". " + esc(m.ad) + not + '</td><td class="sayi">' + bicim(m.puan) + '</td><td class="sayi">' + ds + "</td></tr>";
  });
  h += '<tr class="toplam"><td>Toplam</td><td class="sayi">' + bicim(s.toplam) + '</td><td class="sayi">' + bicim(s.doktoraSonrasi) + "</td></tr></tbody></table>";
  h += '<p class="soluk" style="margin-top:.6rem;font-size:.85rem">Tavanlı maddelerde doktora sonrası eserler önce sayılır, çünkü beyan edilecek eserleri aday seçer. 3. maddenin puanı 90 puanlık doktora sonrası koşuluna katılmaz.</p></div>';

  if (s.puansiz.length || s.disarida.length) {
    h += '<div class="kart"><h2 style="margin-top:0">Puana girmeyen kayıtlar</h2>';
    s.puansiz.concat(s.disarida).forEach(function (x) {
      h += '<a class="eser kosul eksik" href="#/duzenle/' + esc(x.kayit.id) + '"><span class="isaret">!</span><div>' + esc(kayitBasligi(x.kayit)) + '<span class="durum">' + esc(x.neden) + "</span></div></a>";
    });
    h += "</div>";
  }
  h += '<div class="dugmeler yazdirma"><button class="dugme ikincil" id="yazdir">Özeti yazdır ya da PDF kaydet</button></div>';
  h += '<p class="soluk" style="font-size:.8rem;margin-top:1rem">Bu hesap ÜAK Tablo 11 metnine göre yapılır ve bilgilendirme amaçlıdır. Eserlerin bilim alanıyla ilgisi ve dizin bilgileri jüri değerlendirmesinde kesinleşir.</p>';
  sayfa.innerHTML = h;
  const y = document.getElementById("yazdir");
  if (y) y.onclick = function () { window.print(); };
  sayfa.querySelectorAll("[data-suzgec]").forEach(function (a) { a.addEventListener("click", function () { suzgec = a.getAttribute("data-suzgec"); }); });
}

/* ---------- Eserler ---------- */

function eserlerSayfasi() {
  const s = hesapla(veri);
  const maddeOf = {};
  veri.kayitlar.forEach(function (k) { const b = bentBul(k); maddeOf[k.id] = b.madde; });
  const sayilar = {};
  veri.kayitlar.forEach(function (k) { if (k.onay !== false && maddeOf[k.id]) sayilar[maddeOf[k.id]] = (sayilar[maddeOf[k.id]] || 0) + 1; });
  const bekleyenSay = veri.kayitlar.filter(function (k) { return k.onay === false; }).length;
  if (suzgec === "bekleyen" && !bekleyenSay) suzgec = "hepsi";

  const disaridaId = {};
  s.disarida.forEach(function (x) { disaridaId[x.kayit.id] = x.neden; });
  s.puansiz.forEach(function (x) { disaridaId[x.kayit.id] = x.neden; });

  let h = '<h1>Eserler ve faaliyetler</h1><div class="suzgec" role="tablist">';
  h += '<button data-s="hepsi" class="' + (suzgec === "hepsi" ? "etkin" : "") + '">Hepsi (' + veri.kayitlar.length + ")</button>";
  if (bekleyenSay) h += '<button data-s="bekleyen" class="' + (suzgec === "bekleyen" ? "etkin" : "") + '">Onay bekleyen (' + bekleyenSay + ")</button>";
  Object.keys(sayilar).sort(function (a, b) { return a - b; }).forEach(function (no) {
    h += '<button data-s="' + no + '" class="' + (String(suzgec) === no ? "etkin" : "") + '">' + no + ". madde (" + sayilar[no] + ")</button>";
  });
  h += "</div>";

  let liste = veri.kayitlar.slice();
  if (suzgec === "bekleyen") liste = liste.filter(function (k) { return k.onay === false; });
  else if (suzgec !== "hepsi") liste = liste.filter(function (k) { return k.onay !== false && String(maddeOf[k.id]) === String(suzgec); });
  liste.sort(function (a, b) {
    if ((a.onay === false) !== (b.onay === false)) return a.onay === false ? -1 : 1;
    return (parseInt(b.yil, 10) || 0) - (parseInt(a.yil, 10) || 0);
  });

  if (!liste.length) {
    h += '<div class="kart bos">Henüz kayıt yok.<div class="dugmeler" style="justify-content:center"><a class="dugme" href="#/ekle">Eser ekle</a><a class="dugme ikincil" href="#/aktar">İçe aktar</a></div></div>';
  }
  liste.forEach(function (k) {
    const bekliyor = k.onay === false;
    const eksik = eksikAlanlar(k);
    let rozetler = "";
    if (bekliyor) rozetler += '<span class="rozet uyari">Onay bekliyor</span>';
    else if (eksik.length) rozetler += '<span class="rozet hata">Eksik bilgi</span>';
    else {
      const et = bentEtiketi(k);
      if (et) rozetler += '<span class="rozet bent">' + esc(et) + "</span>";
    }
    if (k.donem === "sonra") rozetler += '<span class="rozet basari">Doktora sonrası</span>';
    else if (k.donem === "once") rozetler += '<span class="rozet">Doktora öncesi</span>';
    if (k.tezden) rozetler += '<span class="rozet">Tezden</span>';
    if (disaridaId[k.id] && !bekliyor && !eksik.length) rozetler += '<span class="rozet hata">Sayılmıyor</span>';
    const alt = [TUR_ADLARI[k.tur], k.kaynak || k.kitapAdi, k.yil, yayinMi(k) && k.yazarSayisi ? k.yazarSayisi + " yazar" : ""].filter(Boolean).join(" · ");
    h += '<a class="kart eser" href="#/duzenle/' + esc(k.id) + '"><div class="eser-ust"><span class="eser-baslik">' + esc(kayitBasligi(k)) + '</span><span class="eser-puan">' +
      (bekliyor || eksik.length ? "?" : esc(puanMetni(k))) + "</span></div>" +
      '<div class="eser-alt">' + esc(alt) + "</div>" +
      (bekliyor && eksik.length ? '<div class="eser-alt">Onay için: ' + esc(eksik.join(", ")) + "</div>" : "") +
      (disaridaId[k.id] && !bekliyor ? '<div class="eser-alt">' + esc(disaridaId[k.id]) + "</div>" : "") +
      '<div style="margin-top:.35rem">' + rozetler + "</div></a>";
  });
  sayfa.innerHTML = h;
  sayfa.querySelectorAll(".suzgec button").forEach(function (b) {
    b.onclick = function () { suzgec = b.getAttribute("data-s"); eserlerSayfasi(); };
  });
}

/* ---------- Ekle ve düzenle ---------- */

function yeniTaslak(tur) {
  return { id: ia.yeniKimlik(), tur: TUR_ADLARI[tur] ? tur : "makale", yazarSayisi: 1, tezden: false, makaleTuru: "ozgun", donem: "", onay: true, yeni: true };
}

function radyo(ad, liste, secili) {
  return '<div class="secenekler" role="radiogroup">' + liste.map(function (x) {
    return '<label><input type="radio" name="' + ad + '" value="' + esc(x[0]) + '"' + (String(secili) === String(x[0]) ? " checked" : "") + "> " + esc(x[1]) + "</label>";
  }).join("") + "</div>";
}
function alan(ad, etiket, deger, tur, ipucu, ek) {
  return '<label for="f-' + ad + '">' + etiket + (ipucu ? ' <span class="ipucu">' + ipucu + "</span>" : "") + "</label>" +
    '<input id="f-' + ad + '" name="' + ad + '" type="' + (tur || "text") + '" value="' + esc(deger == null ? "" : deger) + '"' + (ek || "") + ">";
}

function formSayfasi() {
  const k = taslak;
  const yayin = yayinMi(k);
  const duzenleme = !k.yeni;
  let h = "<h1>" + (k.onay === false ? "İçe aktarılan eseri onayla" : duzenleme ? "Kaydı düzenle" : "Yeni kayıt") + "</h1>";
  if (k.onay === false) h += '<div class="kart" style="background:var(--uyari-acik);color:var(--uyari)">Bu kayıt ' + esc(k.kaynakSistem || "içe aktarma") + " yoluyla geldi. Dizin, Q değeri, yazar sayısı, doktora öncesi/sonrası ve tezden üretilip üretilmediği kaynaklardan güvenilir gelmez. Lütfen her birini kontrol edip onaylayın." + (k.yazarKesik ? " Yazar listesi kaynakta kısaltılmış, yazar sayısını eserden doğrulayın." : "") + "</div>";
  h += '<form class="kart" id="form" novalidate>';
  h += '<label for="f-tur">Kayıt türü</label><select id="f-tur" name="tur">' + Object.keys(TUR_ADLARI).map(function (t) {
    return '<option value="' + t + '"' + (k.tur === t ? " selected" : "") + ">" + TUR_ADLARI[t] + "</option>";
  }).join("") + "</select>";

  if (yayin) {
    h += alan("baslik", "Başlık", k.baslik);
    if (k.tur === "makale") h += alan("kaynak", "Dergi", k.kaynak, "text", "Ulusal makale koşulunda farklı dergiler sayılır");
    if (k.tur === "bildiri") h += alan("kaynak", "Bilimsel toplantının adı", k.kaynak, "text", "Aynı toplantıdan bir çalışma puanlanır");
    if (k.tur === "kitap") h += alan("kaynak", "Yayınevi", k.kaynak, "text", "isteğe bağlı");
    if (k.tur === "bolum") h += alan("kitapAdi", "Bölümün yer aldığı kitap", k.kitapAdi, "text", "Aynı kitaptan bir bölüm puanlanır");
    if (k.tur === "ansiklopedi") {
      h += alan("kitapAdi", "Ansiklopedinin adı", k.kitapAdi);
      h += alan("maddeSayisi", "Bu ansiklopedideki madde sayınız", k.maddeSayisi, "number", "Üç ya da daha çok madde bir kitap bölümü sayılır", ' min="1" inputmode="numeric"');
    }
    h += alan("yil", "Yayın yılı", k.yil, "number", "", ' inputmode="numeric" min="1950" max="2100"');
    if (k.tur !== "ansiklopedi") h += alan("doi", "DOI", k.doi, "text", "isteğe bağlı");

    h += "<label>Dizin</label>" + radyo("dizin", k.tur === "makale" ? SECENEKLER.makaleDizin : k.tur === "bildiri" ? SECENEKLER.bildiriDizin : SECENEKLER.kitapDizin, k.dizin);
    if (k.tur === "makale") {
      h += "<label>Makale türü</label>" + radyo("makaleTuru", [["ozgun", "Özgün makale"], ["not", "Editöre mektup, araştırma notu, özet ya da kitap kritiği"]], k.makaleTuru);
      if (k.dizin === "ssci-scie" && k.makaleTuru !== "not") {
        h += '<label>JIF çeyreği <span class="ipucu">Web of Science Journal Impact Factor Quartile</span></label>' + radyo("q", [["Q1", "Q1"], ["Q2", "Q2"], ["Q3", "Q3"], ["Q4", "Q4"]], k.q);
      }
    }
    if (k.tur !== "ansiklopedi") {
      h += alan("yazarSayisi", "Yazar sayısı", k.yazarSayisi, "number", "Puan yazarlar arasında eşit bölünür", ' min="1" inputmode="numeric"');
      h += "<label>Lisansüstü tezinizden mi üretildi?</label>" + radyo("tezden", [["false", "Hayır"], ["true", "Evet, 3. maddede sayılsın"]], k.tezden === true ? "true" : k.tezden === false ? "false" : "");
    }
    if (k.tur === "kitap") h += '<label class="onay-kutu"><input type="checkbox" name="dersKitabi"' + (k.dersKitabi ? " checked" : "") + "> Ders kitabı (puanlanmaz)</label>";
  } else {
    h += '<label for="f-alt">Bent</label><select id="f-alt" name="alt"><option value="">Seçin</option>' + (SECENEKLER[k.tur] || []).map(function (x) {
      return '<option value="' + x[0] + '"' + (k.alt === x[0] ? " selected" : "") + ">" + esc(x[0].charAt(0).toUpperCase() + ") " + x[1]) + "</option>";
    }).join("") + "</select>";
    if (k.tur === "atif") h += alan("adet", "Atıf sayısı", k.adet, "number", "Öz-atıf ve aynı yayında yinelenen atıf sayılmaz", ' min="1" inputmode="numeric"');
    if (k.tur === "danismanlik") h += '<label class="onay-kutu"><input type="checkbox" name="esDanisman"' + (k.esDanisman ? " checked" : "") + "> İkinci ya da eş danışmanım (yarı puan)</label>";
    if (k.tur === "patent") h += alan("kisiSayisi", "Patentteki kişi sayısı", k.kisiSayisi, "number", "Puan kişi sayısına bölünür", ' min="1" inputmode="numeric"');
    h += alan("baslik", "Açıklama", k.baslik, "text", "isteğe bağlı, ör. proje ya da öğrencinin adı");
    h += alan("yil", "Yıl", k.yil, "number", "isteğe bağlı", ' inputmode="numeric"');
  }

  const tahmin = donemTahmin(k.yil, veri.profil.doktoraYili);
  h += '<label>Doktora öncesi mi, sonrası mı?' + (tahmin && !k.donem ? ' <span class="ipucu">Yıla göre öneri: ' + (tahmin === "sonra" ? "sonrası" : "öncesi") + "</span>" : "") +
    (k.tur === "atif" ? ' <span class="ipucu">Atıfı yapan yayının tarihi esas alınır</span>' : "") + "</label>" +
    radyo("donem", [["sonra", "Doktora sonrası"], ["once", "Doktora öncesi"]], k.donem);
  h += '<label for="f-not">Not <span class="ipucu">isteğe bağlı</span></label><textarea id="f-not" name="not" style="min-height:70px">' + esc(k.not || "") + "</textarea>";
  h += '<div id="onizleme"></div>';
  h += '<div class="dugmeler"><button class="dugme" type="submit">' + (k.onay === false ? "Onayla ve kaydet" : "Kaydet") + "</button>" +
    (duzenleme ? '<button class="dugme tehlike" type="button" id="sil">Sil</button>' : "") +
    '<button class="dugme ikincil" type="button" id="vazgec">Vazgeç</button></div></form>';
  sayfa.innerHTML = h;

  const form = document.getElementById("form");
  const yapisal = ["tur", "dizin", "makaleTuru", "tezden"];
  form.addEventListener("input", function (e) { formuOku(form); if (yapisal.indexOf(e.target.name) === -1) onizle(); });
  form.addEventListener("change", function (e) {
    formuOku(form);
    if (e.target.name === "tur") { taslak.alt = ""; if (!yayinMi(taslak)) taslak.dizin = ""; }
    if (yapisal.indexOf(e.target.name) !== -1) formSayfasi(); else onizle();
  });
  form.addEventListener("submit", function (e) { e.preventDefault(); formuOku(form); kaydetTaslak(); });
  document.getElementById("vazgec").onclick = function () { history.length > 1 ? history.back() : (location.hash = "#/eserler"); };
  const sil = document.getElementById("sil");
  if (sil) sil.onclick = function () {
    if (!confirm("Bu kayıt silinsin mi?")) return;
    veri.kayitlar = veri.kayitlar.filter(function (x) { return x.id !== taslak.id; });
    kaydet(); bildir("Kayıt silindi."); location.hash = "#/eserler";
  };
  onizle();
}

function formuOku(form) {
  const k = taslak;
  const al = function (ad) { const el = form.elements[ad]; return el ? el.value : undefined; };
  const sayi = function (ad) { const v = parseInt(al(ad), 10); return isNaN(v) ? null : v; };
  ["tur", "baslik", "kaynak", "kitapAdi", "yil", "doi", "alt", "not"].forEach(function (a) { if (form.elements[a]) k[a] = al(a).trim ? al(a).trim() : al(a); });
  ["dizin", "makaleTuru", "q", "donem"].forEach(function (a) {
    const sec = form.querySelector('input[name="' + a + '"]:checked');
    if (form.querySelector('input[name="' + a + '"]')) k[a] = sec ? sec.value : "";
  });
  const tez = form.querySelector('input[name="tezden"]:checked');
  if (form.querySelector('input[name="tezden"]')) k.tezden = tez ? tez.value === "true" : null;
  ["yazarSayisi", "maddeSayisi", "adet", "kisiSayisi"].forEach(function (a) { if (form.elements[a]) k[a] = sayi(a); });
  ["dersKitabi", "esDanisman"].forEach(function (a) { if (form.elements[a]) k[a] = form.elements[a].checked; });
}

function onizle() {
  const k = taslak;
  const el = document.getElementById("onizleme");
  if (!el) return;
  const eksik = eksikAlanlar(Object.assign({}, k, { donem: k.donem || "sonra" }));
  if (eksik.length) { el.innerHTML = '<div class="on-izleme uyari">Puanı görmek için: ' + esc(eksik.join(", ")) + "</div>"; return; }
  const b = bentBul(k);
  if (!b.madde) { el.innerHTML = '<div class="on-izleme uyari">' + esc(b.uyari) + "</div>"; return; }
  let m = "Tablo 11, " + b.madde + ". madde " + (b.bent === "a/b" ? "" : b.bent + " bendi") + ": " + puanMetni(k) + " puan";
  if (b.madde === 3) m += ". Tezden üretilen yayınlar yalnızca 3. maddede sayılır ve 90 puanlık doktora sonrası koşuluna katılmaz.";
  el.innerHTML = '<div class="on-izleme">' + esc(m) + "</div>";
}

function kaydetTaslak() {
  const k = taslak;
  const eksik = eksikAlanlar(k);
  if (eksik.length) { bildir("Eksik bilgi: " + eksik.join(", ")); return; }
  const kayit = Object.assign({}, k);
  delete kayit.yeni;
  kayit.onay = true;
  kayit.guncelleme = bugun();
  const i = veri.kayitlar.findIndex(function (x) { return x.id === kayit.id; });
  if (i === -1) veri.kayitlar.push(kayit); else veri.kayitlar[i] = kayit;
  kaydet();
  const bekleyen = veri.kayitlar.filter(function (x) { return x.onay === false; });
  if (k.onay === false && bekleyen.length) {
    bildir("Onaylandı. Sıradaki eser açıldı (" + bekleyen.length + " kaldı).");
    location.hash = "#/duzenle/" + bekleyen[0].id;
    return;
  }
  bildir(i === -1 ? "Kayıt eklendi." : "Kayıt güncellendi.");
  location.hash = "#/eserler";
}

/* ---------- İçe aktarma ---------- */

function aktarSayfasi() {
  let h = "<h1>İçe aktar</h1>";
  h += '<p class="soluk">İçe aktarılan her eser "onay bekliyor" olarak gelir. Dizin, Q değeri, yazar sayısı, doktora öncesi/sonrası ve tezden üretilip üretilmediğini onayladığınızda puana katılır.</p>';
  h += '<div id="adaylar"></div>';

  h += '<div class="kart"><h2 style="margin-top:0">ORCID</h2><p>ORCID kaydınızdaki eserler doğrudan çekilir. DOI\'si olan eserlerin yazar sayısı ve dergi adı Crossref\'ten tamamlanır.</p>' +
    alan("orcid", "ORCID numarası", veri.profil.orcid, "text", "ör. 0000-0002-1825-0097", ' autocomplete="off" inputmode="text"') +
    '<div class="dugmeler"><button class="dugme" id="orcid-getir">ORCID\'den getir</button><button class="dugme ikincil" id="openalex-getir">OpenAlex\'ten getir</button></div>' +
    '<p class="soluk" style="font-size:.85rem;margin-top:.6rem">OpenAlex, ORCID kaydınızda olmayan yayınları da bulabilir. Başka kişilere ait kayıtları da bağlayabildiği için listeyi dikkatle seçin.</p></div>';

  h += '<div class="kart"><h2 style="margin-top:0">DergiPark ve DOI listesi</h2>' +
    '<p>DergiPark profil sayfasında dışa aktarma düğmesi bulunmuyor. Profil sayfanızı kopyalayıp buraya yapıştırmanız yeterli. Metindeki DOI\'ler ayıklanır ve künyeler Crossref\'ten getirilir.</p>' +
    '<ol class="adim"><li>dergipark.org.tr\'de profilinizi açın ve Yayınlar sekmesine geçin.</li><li>Sayfadaki her şeyi seçip kopyalayın.</li><li>Aşağıya yapıştırın. DOI\'si olmayan eserleri elle ekleyin.</li></ol>' +
    '<textarea id="doi-metin" placeholder="Profil sayfası metni ya da DOI listesi"></textarea>' +
    '<div class="dugmeler"><button class="dugme" id="doi-getir">DOI\'leri bul ve getir</button></div></div>';

  h += '<div class="kart"><h2 style="margin-top:0">Google Scholar</h2>' +
    '<p>Google Scholar veri çekmeye izin veren bir hizmet sunmuyor. Profilinizdeki dışa aktarma dosyası eksiksiz çalışır.</p>' +
    '<ol class="adim"><li>Google Scholar profilinizi açın.</li><li>Yayın listesinin başındaki kutuyu işaretleyerek bütün yayınları seçin.</li><li>Dışa aktar menüsünden BibTeX, RefMan (RIS) ya da CSV seçin ve dosyayı indirin.</li><li>Dosyayı aşağıdan seçin. BibTeX metnini kopyalayıp yapıştırmak da olur.</li></ol>' +
    '<label for="dosya-scholar">Dosya seçin <span class="ipucu">.bib, .ris ya da .csv</span></label><input type="file" id="dosya-scholar" accept=".bib,.ris,.csv,.txt,text/plain,text/csv">' +
    '<label for="bib-metin">ya da BibTeX/RIS metnini yapıştırın</label><textarea id="bib-metin" style="min-height:80px"></textarea>' +
    '<div class="dugmeler"><button class="dugme ikincil" id="bib-oku">Yapıştırılan metni oku</button></div></div>';

  h += '<div class="kart"><h2 style="margin-top:0">Excel ya da CSV</h2>' +
    '<p>Kendi tablonuzu yükleyebilirsiniz. Başlık sütunu yeterli. Şablondaki dizin, Q, tezden ve dönem sütunları doluysa onay ekranında hazır gelir.</p>' +
    '<label for="dosya-tablo">Dosya seçin <span class="ipucu">.xlsx, .xls ya da .csv</span></label><input type="file" id="dosya-tablo" accept=".xlsx,.xls,.csv,.txt">' +
    '<div class="dugmeler"><button class="dugme ikincil" id="sablon">Şablonu indir (CSV)</button></div>' +
    '<p class="soluk" style="font-size:.85rem;margin-top:.6rem">Excel dosyalarını okumak için gereken kitaplık ilk kullanımda cdn.sheetjs.com adresinden indirilir. Dosyanın kendisi telefondan çıkmaz.</p></div>';

  h += '<div class="kart"><h2 style="margin-top:0">Doçentlik Bilgi Sistemi ekran görüntüsü</h2>' +
    '<p>Doçentlik Bilgi Sistemi\'ndeki eser listenizin ekran görüntüsünü seçerseniz yazı telefonda okunur ve satırlar aday eser olarak gelir. Bu yol deneme aşamasındadır, her kaydı dikkatle düzeltin.</p>' +
    '<label for="dosya-resim">Ekran görüntüsü</label><input type="file" id="dosya-resim" accept="image/*">' +
    '<div id="ocr-durum" class="soluk"></div><textarea id="ocr-metin" placeholder="Okunan metin burada görünür, düzeltebilirsiniz" style="display:none"></textarea>' +
    '<div class="dugmeler"><button class="dugme ikincil" id="ocr-ayikla" style="display:none">Satırlardan eser çıkar</button></div>' +
    '<p class="soluk" style="font-size:.85rem;margin-top:.6rem">Yazı tanıma kitaplığı (Tesseract) ve Türkçe dil dosyası ilk kullanımda cdn.jsdelivr.net üzerinden indirilir. Görüntü telefondan çıkmaz.</p></div>';

  sayfa.innerHTML = h;
  adaylariCiz();

  const orcidAl = function () {
    const id = ia.orcidSade(document.getElementById("f-orcid").value);
    if (!id) { bildir("ORCID numarası geçersiz görünüyor."); return ""; }
    veri.profil.orcid = id; kaydet();
    return id;
  };
  document.getElementById("orcid-getir").onclick = function () {
    const id = orcidAl(); if (!id) return;
    calistir("ORCID kaydı okunuyor", async function (ilerle) {
      let eserler;
      try { eserler = await ia.orcidGetir(id); }
      catch (hata) {
        /* ORCID isteği tarayıcıda geri çevrilirse aynı ORCID numarasıyla OpenAlex denenir */
        ilerle("ORCID'e ulaşılamadı, OpenAlex deneniyor", 0, 0);
        const yedek = await ia.openalexGetir(id);
        bildir("ORCID yanıt vermedi. Liste OpenAlex'ten geldi.");
        return yedek;
      }
      ilerle("Crossref'ten yazar sayıları tamamlanıyor", 0, eserler.length);
      await ia.crossrefIleTamamla(eserler, null, function (b, t) { ilerle("Crossref'ten yazar sayıları tamamlanıyor", b, t); });
      return eserler;
    });
  };
  document.getElementById("openalex-getir").onclick = function () {
    const id = orcidAl(); if (!id) return;
    calistir("OpenAlex okunuyor", function () { return ia.openalexGetir(id); });
  };
  document.getElementById("doi-getir").onclick = function () {
    const dois = ia.doiBul(document.getElementById("doi-metin").value);
    if (!dois.length) { bildir("Metinde DOI bulunamadı."); return; }
    calistir(dois.length + " DOI bulundu, künyeler getiriliyor", function (ilerle) {
      return ia.doilerdenEserler(dois, null, function (b, t) { ilerle("Crossref'ten künyeler getiriliyor", b, t); });
    });
  };
  document.getElementById("dosya-scholar").onchange = function (e) { const f = e.target.files[0]; if (f) dosyadanAktar(f); e.target.value = ""; };
  document.getElementById("dosya-tablo").onchange = function (e) { const f = e.target.files[0]; if (f) dosyadanAktar(f); e.target.value = ""; };
  document.getElementById("bib-oku").onclick = function () { metindenAktar(document.getElementById("bib-metin").value, "Yapıştırılan metin"); };
  document.getElementById("sablon").onclick = function () { dosyaIndir("docentlik-sablon.csv", ia.sablonCsv(), "text/csv;charset=utf-8"); };
  document.getElementById("dosya-resim").onchange = function (e) { const f = e.target.files[0]; if (f) ekranGoruntusuOku(f); e.target.value = ""; };
  document.getElementById("ocr-ayikla").onclick = function () {
    const k = ia.ocrMetnindenKayitlar(document.getElementById("ocr-metin").value);
    if (!k.length) { bildir("Yıl ya da DOI içeren satır bulunamadı."); return; }
    adaylariGoster(k);
  };
}

function ilerlemeCiz(metin, biten, toplam) {
  const el = document.getElementById("adaylar");
  const oran = toplam ? Math.round(100 * biten / toplam) : 10;
  el.innerHTML = '<div class="kart"><strong>' + esc(metin) + "</strong>" + (toplam ? " (" + biten + "/" + toplam + ")" : "") + '<div class="ilerleme"><i style="width:' + oran + '%"></i></div></div>';
}

async function calistir(metin, is) {
  ilerlemeCiz(metin, 0, 0);
  try {
    const sonuc = await is(function (m, b, t) { ilerlemeCiz(m, b, t); });
    adaylariGoster(sonuc);
  } catch (hata) {
    document.getElementById("adaylar").innerHTML = '<div class="kart" style="background:var(--hata-acik);color:var(--hata)">Veri alınamadı: ' + esc(hata.message || hata) +
      ". İnternet bağlantınızı kontrol edin. Sorun sürerse kaynaktan dışa aktardığınız dosyayı kullanabilirsiniz.</div>";
  }
}

function metindenAktar(metin, kaynak) {
  const s = String(metin || "").trim();
  let k = [];
  if (/@\w+\s*\{/.test(s)) k = ia.bibtexOku(s);
  else if (/^TY {1,2}-/m.test(s)) k = ia.risOku(s);
  else k = ia.tablodanKayitlar(ia.csvOku(s), kaynak);
  if (!k.length) { bildir("Bu metinden eser okunamadı. Başlık sütunu ya da BibTeX/RIS biçimi gerekiyor."); return; }
  adaylariGoster(k);
}

async function dosyadanAktar(dosya) {
  const ad = dosya.name.toLowerCase();
  try {
    if (/\.xlsx?$/.test(ad)) {
      ilerlemeCiz("Excel dosyası okunuyor", 0, 0);
      const XLSX = await import("https://cdn.sheetjs.com/xlsx-0.20.3/package/xlsx.mjs");
      const kitap = XLSX.read(await dosyaOku(dosya, true), { type: "array" });
      const sayfaAdi = kitap.SheetNames[0];
      const satirlar = XLSX.utils.sheet_to_json(kitap.Sheets[sayfaAdi], { header: 1, raw: false, defval: "" });
      const k = ia.tablodanKayitlar(satirlar, "Excel");
      if (!k.length) { document.getElementById("adaylar").innerHTML = ""; bildir("İlk sayfada başlık sütunu bulunamadı."); return; }
      adaylariGoster(k);
      return;
    }
    const metin = await dosyaOku(dosya, false);
    metindenAktar(metin, /scholar|citations/.test(ad) ? "Google Scholar" : "CSV");
  } catch (hata) {
    document.getElementById("adaylar").innerHTML = '<div class="kart" style="background:var(--hata-acik);color:var(--hata)">Dosya okunamadı: ' + esc(hata.message || hata) + "</div>";
  }
}

function betikYukle(adres) {
  return new Promise(function (tamam, hata) {
    if (window.Tesseract) { tamam(); return; }
    const s = document.createElement("script");
    s.src = adres; s.onload = tamam; s.onerror = function () { hata(new Error("Yazı tanıma kitaplığı indirilemedi")); };
    document.head.appendChild(s);
  });
}

async function ekranGoruntusuOku(dosya) {
  const durum = document.getElementById("ocr-durum");
  const alanEl = document.getElementById("ocr-metin");
  const dugme = document.getElementById("ocr-ayikla");
  durum.textContent = "Yazı tanıma hazırlanıyor. İlk seferde birkaç megabayt indirilir.";
  try {
    await betikYukle("https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js");
    const isci = await window.Tesseract.createWorker("tur", 1, {
      logger: function (m) { if (m.status === "recognizing text") durum.textContent = "Okunuyor: %" + Math.round(m.progress * 100); }
    });
    const sonuc = await isci.recognize(dosya);
    await isci.terminate();
    alanEl.style.display = ""; dugme.style.display = "";
    alanEl.value = sonuc.data.text || "";
    durum.textContent = "Metin okundu. Gerekirse düzeltin, sonra satırlardan eser çıkarın.";
  } catch (hata) {
    durum.textContent = "Ekran görüntüsü okunamadı: " + (hata.message || hata) + ". Eserleri elle ya da Excel ile ekleyebilirsiniz.";
  }
}

function adaylariGoster(liste) {
  const yeni = ia.yenileriAyikla(liste.map(function (x) { return ia.yeniKayit(x, veri.profil); }), veri.kayitlar);
  adaylar = yeni.map(function (k) { return { kayit: k, secili: true }; });
  const atlanan = liste.length - yeni.length;
  adaylariCiz(atlanan);
}

function adaylariCiz(atlanan) {
  const el = document.getElementById("adaylar");
  if (!el) return;
  if (!adaylar.length) {
    el.innerHTML = atlanan ? '<div class="kart">Gelen ' + atlanan + " eserin hepsi defterde zaten var.</div>" : "";
    return;
  }
  let h = '<div class="kart"><h2 style="margin-top:0">' + adaylar.length + " eser bulundu</h2>";
  if (atlanan) h += '<p class="soluk">' + atlanan + " eser defterde zaten olduğu için listelenmedi.</p>";
  h += '<label class="onay-kutu"><input type="checkbox" id="hepsini-sec" checked> Hepsini seç</label>';
  adaylar.forEach(function (a, i) {
    const k = a.kayit;
    const alt = [TUR_ADLARI[k.tur], k.kaynak || k.kitapAdi, k.yil, k.yazarSayisi ? k.yazarSayisi + " yazar" : "yazar sayısı yok", k.kaynakSistem].filter(Boolean).join(" · ");
    h += '<label class="aday"><input type="checkbox" data-i="' + i + '"' + (a.secili ? " checked" : "") + "><span><strong>" + esc(k.baslik) + '</strong><span class="eser-alt" style="display:block">' + esc(alt) + "</span></span></label>";
  });
  h += '<div class="dugmeler"><button class="dugme" id="adaylari-ekle">Seçilenleri deftere ekle</button><button class="dugme ikincil" id="adaylari-at">Vazgeç</button></div></div>';
  el.innerHTML = h;
  el.querySelectorAll("input[data-i]").forEach(function (c) { c.onchange = function () { adaylar[+c.getAttribute("data-i")].secili = c.checked; }; });
  document.getElementById("hepsini-sec").onchange = function (e) {
    adaylar.forEach(function (a) { a.secili = e.target.checked; });
    el.querySelectorAll("input[data-i]").forEach(function (c) { c.checked = e.target.checked; });
  };
  document.getElementById("adaylari-at").onclick = function () { adaylar = []; adaylariCiz(); };
  document.getElementById("adaylari-ekle").onclick = function () {
    const secilen = adaylar.filter(function (a) { return a.secili; }).map(function (a) { return a.kayit; });
    if (!secilen.length) { bildir("Hiç eser seçilmedi."); return; }
    veri.kayitlar = veri.kayitlar.concat(secilen);
    kaydet();
    adaylar = [];
    suzgec = "bekleyen";
    bildir(secilen.length + " eser eklendi. Onayladıkça puana katılacak.");
    location.hash = "#/eserler";
  };
}

/* ---------- Profil ve yedekleme ---------- */

function profilSayfasi() {
  const p = veri.profil;
  let h = "<h1>Profil</h1><form class=\"kart\" id=\"profil\">";
  h += alan("ad", "Ad soyad", p.ad, "text", "isteğe bağlı, yazdırılan özette görünür");
  h += alan("doktoraYili", "Doktora unvanını aldığınız yıl", p.doktoraYili, "number", "", ' inputmode="numeric" min="1950" max="2100"');
  h += '<label for="f-alan">Başvurulan bilim alanı</label><input id="f-alan" name="alan" list="alanlar" value="' + esc(p.alan) + '">' +
    '<datalist id="alanlar">' + ["Sosyoloji"].concat(OZEL_ILETISIM_ALANLARI).map(function (a) { return '<option value="' + esc(a) + '">'; }).join("") + "</datalist>";
  h += '<label class="onay-kutu" style="margin-top:.8rem"><input type="checkbox" name="yabanci"' + (p.yabanci ? " checked" : "") + "> Yabancı uyrukluyum ya da yurt dışı doçentlik denkliği için başvuruyorum</label>";
  h += '<h2>Eğitim-öğretim <span class="ipucu">doktora sonrası</span></h2>';
  h += alan("yariyil", "Ders verdiğiniz farklı yarıyıl sayısı", p.egitim.yariyil, "number", "Dönemlik programlar, dört yarıyıl 2 puan", ' inputmode="numeric" min="0"');
  h += alan("yil", "Ders verdiğiniz farklı yıl sayısı", p.egitim.yil, "number", "Yıllık programlar, iki yıl 2 puan", ' inputmode="numeric" min="0"');
  h += '<label class="onay-kutu" style="margin-top:.8rem"><input type="checkbox" name="kadro2yil"' + (p.egitim.kadro2yil ? " checked" : "") + "> Doktora sonrası en az 2 yıl yükseköğretim kurumunda kadrolu öğretim elemanıyım (2 puan almış sayılır)</label>";
  h += "</form>";

  h += '<div class="kart"><h2 style="margin-top:0">Yedekleme</h2><p>Verileriniz yalnızca bu telefonda durur. Telefon değiştirirken ya da tarayıcı verilerini silmeden önce yedek alın.</p>' +
    '<div class="dugmeler"><button class="dugme" id="yedek-al">Yedeği indir</button><label class="dugme ikincil" style="margin:0">Yedekten geri yükle<input type="file" id="yedek-yukle" accept=".json,application/json" hidden></label></div>' +
    '<div class="dugmeler"><button class="dugme ikincil" id="csv-al">Eserleri Excel için indir (CSV)</button></div></div>';
  h += '<div class="kart"><h2 style="margin-top:0">Verileri sil</h2><p class="soluk">Bütün eserler ve profil bilgileri bu telefondan silinir.</p><div class="dugmeler"><button class="dugme tehlike" id="hepsini-sil">Tüm verileri sil</button></div></div>';
  sayfa.innerHTML = h;

  const form = document.getElementById("profil");
  form.addEventListener("input", function () {
    p.ad = form.elements.ad.value.trim();
    p.doktoraYili = form.elements.doktoraYili.value.trim();
    p.alan = form.elements.alan.value.trim();
    p.yabanci = form.elements.yabanci.checked;
    p.egitim.yariyil = form.elements.yariyil.value;
    p.egitim.yil = form.elements.yil.value;
    p.egitim.kadro2yil = form.elements.kadro2yil.checked;
    kaydet();
  });
  document.getElementById("yedek-al").onclick = function () {
    dosyaIndir("docentlik-defteri-yedek-" + bugun() + ".json", JSON.stringify(Object.assign({ uygulama: "Doçentlik Defteri", tarih: bugun() }, veri), null, 2), "application/json");
  };
  document.getElementById("yedek-yukle").onchange = async function (e) {
    const f = e.target.files[0]; e.target.value = "";
    if (!f) return;
    try {
      const v = JSON.parse(await dosyaOku(f, false));
      if (!v || !Array.isArray(v.kayitlar)) throw new Error("Bu dosya bir Doçentlik Defteri yedeği gibi görünmüyor");
      if (!confirm("Yedekteki " + v.kayitlar.length + " kayıt bu telefondaki verilerin yerine geçsin mi?")) return;
      localStorage.setItem(ANAHTAR, JSON.stringify({ surum: 1, profil: v.profil || {}, kayitlar: v.kayitlar }));
      veri = yukle();
      bildir("Yedek geri yüklendi.");
      profilSayfasi();
    } catch (hata) { bildir("Yedek okunamadı: " + (hata.message || hata)); }
  };
  document.getElementById("csv-al").onclick = function () { dosyaIndir("docentlik-eserler-" + bugun() + ".csv", eserlerCsv(), "text/csv;charset=utf-8"); };
  document.getElementById("hepsini-sil").onclick = function () {
    if (!confirm("Bütün veriler silinsin mi? Bu işlem geri alınamaz.")) return;
    if (!confirm("Yedek aldıysanız devam edin. Silinsin mi?")) return;
    localStorage.removeItem(ANAHTAR);
    veri = bosVeri();
    bildir("Veriler silindi.");
    location.hash = "#/";
  };
}

function eserlerCsv() {
  const DIZIN_YAZI = { "ssci-scie": "SSCI", ahci: "AHCI", "esci-scopus": "ESCI", "diger-uluslararasi": "diğer uluslararası", trdizin: "TR Dizin", "diger-hakemli": "diğer hakemli", bkci: "BKCI", cpci: "CPCI", diger: "diğer" };
  const satirlar = [ia.SABLON_BASLIKLARI.concat(["madde_bent", "puan"])];
  veri.kayitlar.filter(yayinMi).forEach(function (k) {
    const b = bentBul(k);
    satirlar.push([
      k.tur, k.baslik, k.kaynak, k.kitapAdi, k.yil, k.yazarSayisi, DIZIN_YAZI[k.dizin] || "", k.q || "",
      k.tur === "makale" ? (k.makaleTuru === "not" ? "not" : "özgün") : "",
      k.tezden === true ? "evet" : k.tezden === false ? "hayır" : "",
      k.donem === "sonra" ? "sonra" : k.donem === "once" ? "önce" : "",
      k.doi, b.madde ? b.madde + b.bent : "", k.onay === false ? "onay bekliyor" : bicim(b.puan)
    ]);
  });
  return "﻿" + satirlar.map(function (r) { return r.map(ia.csvHucre).join(";"); }).join("\r\n");
}

/* ---------- Hakkında ---------- */

function hakkindaSayfasi() {
  let h = "<h1>Hakkında</h1>";
  h += '<div class="kart"><p><strong>Doçentlik Defteri</strong>, Sosyal, Beşeri ve İdari Bilimler temel alanında doçentliğe başvuracak araştırmacılar için hazırlanmış bir puan defteridir. Hesaplar ÜAK Doçentlik Başvuru Şartları Tablo 11 metnine dayanır: yazar sayısına eşit bölme, madde tavanları, alt tavanlar, aynı kitaptan ve aynı toplantıdan tek eser kuralı, 100 ve 90 puan koşulları ile maddelerin zorunlulukları.</p>' +
    '<p class="soluk">Hesap bilgilendirme amaçlıdır. Eserlerin bilim alanıyla ilgisi, dizin ve çeyrek bilgileri başvuru sırasında jüri tarafından değerlendirilir. Kriterler değişebileceği için başvuru öncesinde ÜAK\'ın güncel metnini kontrol edin.</p>' +
    '<p class="soluk">Sürüm ' + SURUM + "</p>" +
    '<div class="dugmeler" id="kurulum-alani"></div></div>';

  h += '<div class="kart"><h2 style="margin-top:0">Gizlilik</h2><p>Üyelik yoktur. Bütün kayıtlar yalnızca bu cihazda tutulur ve hiçbir sunucuya gönderilmez. İçe aktarma sırasında yalnızca yazdığınız ORCID numarası ya da DOI\'ler ORCID, Crossref ve OpenAlex\'e iletilir. Excel ve ekran görüntüsü dosyaları telefonda okunur.</p><p><a href="gizlilik.html">Gizlilik politikası</a></p></div>';

  h += '<div class="kart"><h2 style="margin-top:0">Geliştiren</h2><p><strong>' + esc(GELISTIRICI.ad) + "</strong></p><div class=\"dugmeler\">" +
    GELISTIRICI.baglantilar.map(function (b) { return '<a class="dugme ikincil kucuk" href="' + esc(b[1]) + '" target="_blank" rel="noopener">' + esc(b[0]) + "</a>"; }).join("") + "</div></div>";

  h += '<div class="kart"><h2 style="margin-top:0">Diğer uygulamalarım</h2>' + DIGER_UYGULAMALAR.map(function (u) {
    return '<a class="uygulama" href="' + esc(u.adres) + '" target="_blank" rel="noopener"><span class="yer">' + esc(u.harf) + "</span><span><strong>" + esc(u.ad) + '</strong><span class="eser-alt" style="display:block">' + esc(u.aciklama) + "</span></span></a>";
  }).join("") + "</div>";
  sayfa.innerHTML = h;
  kurulumDugmesi();
}

/* ---------- Ana ekrana ekleme ---------- */

function kurulumDugmesi() {
  const yer = document.getElementById("kurulum-alani");
  if (!yer) return;
  const kurulu = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  if (kurulu) { yer.innerHTML = '<span class="rozet basari">Ana ekranda kurulu</span>'; return; }
  if (kurulumOlayi) {
    yer.innerHTML = '<button class="dugme" id="kur">Ana ekrana ekle</button>';
    document.getElementById("kur").onclick = async function () { kurulumOlayi.prompt(); await kurulumOlayi.userChoice; kurulumOlayi = null; kurulumDugmesi(); };
  } else if (/iphone|ipad|ipod/i.test(navigator.userAgent)) {
    yer.innerHTML = '<p class="soluk">iPhone\'da Safari\'nin Paylaş menüsünden "Ana Ekrana Ekle" seçeneğiyle kurabilirsiniz.</p>';
  } else {
    yer.innerHTML = '<p class="soluk">Android\'de Chrome menüsünden "Uygulamayı yükle" ya da "Ana ekrana ekle" seçeneğiyle kurabilirsiniz.</p>';
  }
}
window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); kurulumOlayi = e; kurulumDugmesi(); });

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  navigator.serviceWorker.register("sw.js").catch(function () { /* çevrimdışı önbellek isteğe bağlıdır */ });
}

ciz();
