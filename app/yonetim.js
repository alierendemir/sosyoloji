/*
  Yönetici paneli (#/yonetim)
  Uygulamanın sunucusu yoktur. Panel, katalog dosyalarını GitHub üzerinden düzenler:
  - Yönetici kendi GitHub hesabında yalnızca bu depoya "Contents: Read and write" izni olan
    bir erişim anahtarı (fine-grained personal access token) oluşturur.
  - Anahtar yalnızca yöneticinin cihazındaki tarayıcı belleğinde tutulur. Kodda yer almaz,
    başka bir sunucuya gönderilmez. İstekler doğrudan api.github.com'a gider.
  - Yapılan değişiklikler önce taslakta toplanır. "Yayınla" denince katalog.json ve
    adaylar.json main dalına kaydedilir ve uygulama birkaç dakika içinde güncellenir.
*/
(function () {
  "use strict";

  var DEPO = "alierendemir/sosyoloji", DAL = "main";
  var YOL_KATALOG = "app/data/kutuphane/katalog.json", YOL_ADAY = "app/data/kutuphane/adaylar.json";
  var API = "https://api.github.com";
  var D = null;           // { katalog, adaylar, shaKatalog, shaAday }
  var degisiklik = [];    // taslakta bekleyen değişikliklerin özeti
  var sekme = "adaylar";

  function S() { return window.SC; }
  function esc(s) { return S().esc(s); }
  function alan() { return document.getElementById("icerik"); }
  function anahtar() { try { return localStorage.getItem("yonetim-anahtar") || ""; } catch (e) { return ""; } }
  function bugun() { return new Date().toISOString().slice(0, 10); }
  function haftaBasi() { var d = new Date(); var g = (d.getDay() + 6) % 7; d.setDate(d.getDate() - g); return d.toISOString().slice(0, 10); }
  function kimlik(s) { return String(s || "").toLocaleLowerCase("tr").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60); }
  function b64(s) { var b = new TextEncoder().encode(s), out = ""; for (var i = 0; i < b.length; i += 0x8000) out += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(out); }

  function gh(yol, ayar) {
    ayar = ayar || {};
    var h = { "Authorization": "Bearer " + anahtar(), "Accept": ayar.ham ? "application/vnd.github.raw+json" : "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" };
    if (ayar.govde) h["Content-Type"] = "application/json";
    return fetch(API + yol, { method: ayar.yontem || "GET", headers: h, body: ayar.govde ? JSON.stringify(ayar.govde) : undefined }).then(function (r) {
      if (!r.ok) return r.text().then(function (t) { var e = new Error(r.status + " " + t.slice(0, 200)); e.durum = r.status; throw e; });
      return ayar.ham ? r.text() : r.json();
    });
  }
  function dosyaOku(yol) {
    return Promise.all([
      gh("/repos/" + DEPO + "/contents/" + yol + "?ref=" + DAL, { ham: true }),
      gh("/repos/" + DEPO + "/contents/" + yol + "?ref=" + DAL).then(function (m) { return m.sha; })
    ]).then(function (x) { return { metin: x[0], sha: x[1] }; });
  }
  function dosyaYaz(yol, icerikB64, sha, mesaj) {
    var g = { message: mesaj, content: icerikB64, branch: DAL };
    if (sha) g.sha = sha;
    return gh("/repos/" + DEPO + "/contents/" + yol, { yontem: "PUT", govde: g });
  }

  function yukle() {
    alan().innerHTML = '<p class="bos">Katalog GitHub\'dan yükleniyor…</p>';
    return Promise.all([dosyaOku(YOL_KATALOG), dosyaOku(YOL_ADAY).catch(function (e) { if (e.durum === 404) return { metin: '{"adaylar":[]}', sha: null }; throw e; })])
      .then(function (x) {
        D = { katalog: JSON.parse(x[0].metin), shaKatalog: x[0].sha, adaylar: JSON.parse(x[1].metin), shaAday: x[1].sha };
        D.adaylar.adaylar = D.adaylar.adaylar || [];
        degisiklik = [];
        ciz();
      });
  }

  function degisti(not) { degisiklik.push(not); S().bildir("Taslağa eklendi"); }

  /* ---------- giriş ---------- */
  function girisCiz(hata) {
    alan().innerHTML = '<a class="geri" href="#/hakkinda">← Hakkında</a><h1>Yönetici paneli</h1>' +
      '<p>Panel katalogdaki kuramcıları, kitapları ve haftalık tarama sonuçlarını düzenlemeni sağlar. Değişiklikler GitHub deposuna kaydedilir ve uygulama birkaç dakika içinde güncellenir.</p>' +
      (hata ? '<div class="ipucu">' + esc(hata) + "</div>" : "") +
      '<div class="kart"><label class="alan" for="yn-anahtar">GitHub erişim anahtarı</label><input class="girdi" id="yn-anahtar" type="password" autocomplete="off" placeholder="github_pat_…">' +
      '<div class="dugme-sira"><button class="dugme ana" id="yn-giris">Giriş yap</button></div>' +
      '<p class="soluk kucuk">Anahtar yalnızca bu cihazda saklanır ve uygulamanın koduna yazılmaz.</p></div>' +
      '<details class="akordeon"><summary>Anahtar nasıl oluşturulur?</summary><div><ol class="duz">' +
      "<li>GitHub'da <b>Settings → Developer settings → Personal access tokens → Fine-grained tokens</b> sayfasına git.</li>" +
      "<li><b>Generate new token</b> de. Repository access bölümünde yalnızca <b>alierendemir/sosyoloji</b> deposunu seç.</li>" +
      "<li>Permissions bölümünde <b>Contents</b> iznini <b>Read and write</b> yap. Başka izin verme.</li>" +
      "<li>Anahtara bir son kullanma tarihi ver, oluştur ve buraya yapıştır.</li></ol></div></details>";
    document.getElementById("yn-giris").addEventListener("click", function () {
      var v = document.getElementById("yn-anahtar").value.trim();
      if (!v) return;
      try { localStorage.setItem("yonetim-anahtar", v); } catch (e) { /* depolama kapalı */ }
      yukle().catch(function (e) { girisCiz("Giriş yapılamadı. Anahtarın bu depoya Contents yazma izni olduğundan emin ol. (" + e.message.slice(0, 80) + ")"); });
    });
  }

  /* ---------- ana görünüm ---------- */
  function ciz() {
    var bekleyen = D.adaylar.adaylar.filter(function (a) { return a.durum === "beklemede"; }).length;
    alan().innerHTML = '<a class="geri" href="#/kutuphane">← Kütüphane</a><h1>Yönetici paneli</h1>' +
      '<div class="kart yn-satir"><div><b>' + D.katalog.kuramcilar.length + " kuramcı · " + D.katalog.eserler.length + ' eser</b><div class="soluk kucuk">Taslakta ' + degisiklik.length + ' değişiklik var</div></div>' +
      '<button class="dugme ana" id="yn-yayinla"' + (degisiklik.length ? "" : " disabled") + ">Yayınla</button></div>" +
      '<div class="yn-sekmeler filtre">' + [["adaylar", "Tarama sonuçları (" + bekleyen + ")"], ["kitaplar", "Kitaplar"], ["kuramcilar", "Kuramcılar"], ["ayar", "Ayarlar"]].map(function (s) {
        return '<button data-sekme="' + s[0] + '" class="' + (sekme === s[0] ? "secili" : "") + '">' + esc(s[1]) + "</button>";
      }).join("") + "</div><div id=\"yn-govde\"></div>";
    document.querySelectorAll("[data-sekme]").forEach(function (b) { b.addEventListener("click", function () { sekme = b.getAttribute("data-sekme"); ciz(); }); });
    document.getElementById("yn-yayinla").addEventListener("click", yayinla);
    ({ adaylar: adaylarCiz, kitaplar: kitaplarCiz, kuramcilar: kuramcilarCiz, ayar: ayarCiz })[sekme]();
  }
  function govde() { return document.getElementById("yn-govde"); }
  function krAd(id) { var k = D.katalog.kuramcilar.filter(function (x) { return x.id === id; })[0]; return k ? k.ad : id; }
  function eserBul(id) { return D.katalog.eserler.filter(function (e) { return e.id === id; })[0]; }

  /* ---------- tarama sonuçları ---------- */
  function adaylarCiz() {
    var list = D.adaylar.adaylar.filter(function (a) { return a.durum === "beklemede"; });
    govde().innerHTML = '<p class="soluk kucuk">Haftalık tarama Open Library kataloğundaki yeni sosyoloji kitaplarını bulur. Bir kitap ancak sen onayladıktan sonra kataloğa girer. Son tarama: ' + esc(D.adaylar.sonTarama || "henüz yapılmadı") + "</p>" +
      (list.length ? list.map(function (a, i) {
        var o = a.oneri || {};
        var secenek = '<option value="">Kuramcı seç</option>' + D.katalog.kuramcilar.map(function (k) { return '<option value="' + k.id + '"' + (a.eslesenKuramci === k.id ? " selected" : "") + ">" + esc(k.ad) + "</option>"; }).join("");
        var eserSec = a.eslesenKuramci ? '<option value="">Yeni eser olarak ekle</option>' + D.katalog.eserler.filter(function (e) { return e.kuramcilar.indexOf(a.eslesenKuramci) !== -1; })
          .map(function (e) { return '<option value="' + e.id + '"' + (a.eslesenEser === e.id ? " selected" : "") + ">" + esc(e.trAd || e.ad) + "</option>"; }).join("") : '<option value="">Yeni eser olarak ekle</option>';
        return '<div class="kart"><div class="yn-satir"><b>' + esc(o.ad) + '</b><span class="yn-durum">' + esc({ "yeni-ceviri": "Türkçeye yeni çeviri", "yeni-baski": "Yeni baskı", "yeni-kitap": "Yeni kitap" }[a.tur] || a.tur) + "</span></div>" +
          '<div class="yn-ozet">' + [["Yazar", (o.yazarlar || []).join(", ")], ["Dil", o.dil], ["Yayınevi", o.yayinevi], ["Yıl", o.yil], ["ISBN", o.isbn], ["Sayfa", o.sayfa], ["Konular", (o.konular || []).slice(0, 5).join(", ")]].filter(function (x) { return x[1]; }).map(function (x) { return "<b>" + x[0] + ":</b> " + esc(x[1]); }).join("<br>") +
          '<br><a href="' + esc(a.kaynak && a.kaynak.url) + '" target="_blank" rel="noopener">Kaynakta aç ↗</a> · bulunma ' + esc(a.bulunma) + "</div>" +
          '<label class="alan">Kuramcı</label><select class="girdi" data-aday-kr="' + i + '">' + secenek + "</select>" +
          '<label class="alan">Katalogdaki yeri</label><select class="girdi" data-aday-eser="' + i + '">' + eserSec + "</select>" +
          '<div class="dugme-sira"><button class="dugme ana" data-onay="' + a.id + '">Onayla</button><button class="dugme" data-red="' + a.id + '">Reddet</button></div></div>';
      }).join("") : '<p class="bos">Bekleyen tarama sonucu yok.</p>');
    govde().querySelectorAll("[data-aday-kr]").forEach(function (s) {
      s.addEventListener("change", function () { var a = list[+s.getAttribute("data-aday-kr")]; a.eslesenKuramci = s.value; a.eslesenEser = ""; adaylarCiz(); });
    });
    govde().querySelectorAll("[data-red]").forEach(function (b) {
      b.addEventListener("click", function () {
        var a = D.adaylar.adaylar.filter(function (x) { return x.id === b.getAttribute("data-red"); })[0];
        a.durum = "reddedildi"; a.karar = bugun(); degisti("Reddedildi: " + a.oneri.ad); ciz();
      });
    });
    govde().querySelectorAll("[data-onay]").forEach(function (b) {
      b.addEventListener("click", function () {
        var i = list.findIndex(function (x) { return x.id === b.getAttribute("data-onay"); });
        var a = list[i], kr = govde().querySelector('[data-aday-kr="' + i + '"]').value, hedef = govde().querySelector('[data-aday-eser="' + i + '"]').value;
        if (!kr) { S().bildir("Önce kuramcıyı seç"); return; }
        adayOnayla(a, kr, hedef); ciz();
      });
    });
  }

  function adayOnayla(a, kr, hedefId) {
    var o = a.oneri, hafta = haftaBasi();
    var baski = {
      id: kimlik((hedefId || kr) + "-" + (o.isbn || o.ad)), dil: o.dil || "", ad: o.ad, yayinevi: o.yayinevi || null, yil: o.yil || null,
      isbn: o.isbn || null, sayfa: o.sayfa || null, kapak: o.kapak || null, sorumluluk: o.sorumluluk || null,
      kaynak: a.kaynak, dogrulama: bugun()
    };
    if (hedefId) {
      var e = eserBul(hedefId);
      var turkceYok = !(e.baskilar || []).length && e.dil !== "tr";
      if (o.dil === "tr") { if (turkceYok) baski.yeniCeviri = hafta; e.baskilar = e.baskilar || []; e.baskilar.unshift(baski); if (!e.trAd) e.trAd = o.ad; }
      e.yeniHafta = hafta; e.elle = true;
      degisti("Baskı eklendi: " + (e.trAd || e.ad) + " (" + (o.yayinevi || "") + " " + (o.yil || "") + ")");
    } else {
      var eid = kimlik(kr + "-" + o.ad), n = 2; while (eserBul(eid)) eid = kimlik(kr + "-" + o.ad) + "-" + (n++);
      var yeni = {
        id: eid, kuramcilar: [kr], ad: o.ad, dil: o.dil || "", yil: o.yil || null, trAd: o.dil === "tr" ? o.ad : null, aciklama: "",
        ol: o.olEser || null, kapak: o.kapak || null, eslesme: true, baskilar: o.dil === "tr" ? [baski] : [], kaynak: a.kaynak,
        dogrulama: bugun(), eklenme: bugun(), etiketler: [], yeniHafta: hafta, elle: true
      };
      D.katalog.eserler.push(yeni);
      degisti("Yeni kitap: " + o.ad);
    }
    a.durum = "onaylandi"; a.karar = bugun();
  }

  /* ---------- kitaplar ---------- */
  function kitaplarCiz() {
    govde().innerHTML = '<input class="arama" id="yn-k-ara" type="search" placeholder="Kitap adı, kuramcı ya da ISBN…"><div class="dugme-sira"><button class="dugme" id="yn-yeni-kitap">Yeni kitap ekle</button></div><div id="yn-k-liste"></div>';
    var g = document.getElementById("yn-k-ara");
    function liste() {
      var q = kimlik(g.value);
      var l = D.katalog.eserler.filter(function (e) { return !q || kimlik([e.ad, e.trAd, e.kuramcilar.map(krAd).join(" "), (e.baskilar || []).map(function (b) { return b.isbn; }).join(" ")].join(" ")).indexOf(q) !== -1; }).slice(0, 60);
      document.getElementById("yn-k-liste").innerHTML = l.map(function (e) {
        return '<a class="kart kart-link yn-satir" href="javascript:void 0" data-duzenle="' + e.id + '"><div><b>' + esc(e.trAd || e.ad) + '</b><div class="soluk kucuk">' + esc(e.kuramcilar.map(krAd).join(", ")) + " · " + (e.yil || "?") + " · " + (e.baskilar || []).length + " Türkçe baskı</div></div>" + (e.elle ? '<span class="yn-durum">elle</span>' : "") + "</a>";
      }).join("") || '<p class="bos">Sonuç yok.</p>';
      document.querySelectorAll("[data-duzenle]").forEach(function (a) { a.addEventListener("click", function () { kitapForm(eserBul(a.getAttribute("data-duzenle"))); }); });
    }
    g.addEventListener("input", liste); liste();
    document.getElementById("yn-yeni-kitap").addEventListener("click", function () { kitapForm(null); });
  }

  function alanHtml(id, etiket, deger, tur) {
    if (tur === "uzun") return '<label class="alan" for="' + id + '">' + etiket + '</label><textarea class="girdi" id="' + id + '" rows="3">' + esc(deger || "") + "</textarea>";
    return '<label class="alan" for="' + id + '">' + etiket + '</label><input class="girdi" id="' + id + '" value="' + esc(deger == null ? "" : deger) + '"' + (tur === "sayi" ? ' inputmode="numeric"' : "") + ">";
  }
  function deger(id) { var el = document.getElementById(id); return el ? el.value.trim() : ""; }
  function sayi(id) { var v = parseInt(deger(id), 10); return isNaN(v) ? null : v; }

  function kitapForm(e) {
    var yeni = !e;
    e = e || { id: "", kuramcilar: [], ad: "", dil: "", yil: null, trAd: null, aciklama: "", baskilar: [], kaynak: { ad: "Yönetici", url: "" } };
    var dilSec = '<label class="alan" for="yn-dil">Özgün dil</label><select class="girdi" id="yn-dil">' + [["", "Belirtilmemiş"], ["tr", "Türkçe"], ["en", "İngilizce"], ["fr", "Fransızca"], ["de", "Almanca"], ["it", "İtalyanca"], ["es", "İspanyolca"], ["ar", "Arapça"]].map(function (d) { return '<option value="' + d[0] + '"' + (e.dil === d[0] ? " selected" : "") + ">" + d[1] + "</option>"; }).join("") + "</select>";
    govde().innerHTML = '<button class="dugme" id="yn-geri">← Listeye dön</button><h2>' + (yeni ? "Yeni kitap" : esc(e.trAd || e.ad)) + "</h2><div class=\"kart\">" +
      alanHtml("yn-ad", "Özgün ad", e.ad) + alanHtml("yn-trad", "Türkçe ad", e.trAd) + dilSec + alanHtml("yn-yil", "İlk yayın yılı", e.yil, "sayi") +
      alanHtml("yn-kr", "Kuramcı kimlikleri (virgülle, ör. goffman)", e.kuramcilar.join(", ")) + alanHtml("yn-aciklama", "Kısa açıklama", e.aciklama, "uzun") +
      alanHtml("yn-kaynak-ad", "Eser kaynağı (ad)", e.kaynak && e.kaynak.ad) + alanHtml("yn-kaynak-url", "Eser kaynağı (bağlantı)", e.kaynak && e.kaynak.url) +
      '<label class="alan" for="yn-kapak">Kapak görseli yükle (JPG ya da PNG, en fazla 1 MB)</label><input class="girdi" type="file" id="yn-kapak" accept="image/jpeg,image/png">' +
      (e.kapakDosya ? '<p class="soluk kucuk">Yüklü kapak: ' + esc(e.kapakDosya) + "</p>" : "") +
      '<div class="dugme-sira"><button class="dugme ana" id="yn-kaydet">Taslağa kaydet</button>' + (yeni ? "" : '<button class="dugme" id="yn-sil">Kaydı sil</button>') + "</div></div>" +
      (yeni ? "" : '<h2>Baskılar</h2><div id="yn-baskilar"></div><button class="dugme" id="yn-baski-ekle">Baskı ekle</button>');
    document.getElementById("yn-geri").addEventListener("click", kitaplarCiz);
    document.getElementById("yn-kaydet").addEventListener("click", function () {
      var kr = deger("yn-kr").split(",").map(function (x) { return x.trim(); }).filter(Boolean);
      var bilinmeyen = kr.filter(function (k) { return !D.katalog.kuramcilar.some(function (x) { return x.id === k; }); });
      if (!deger("yn-ad") || !kr.length) { S().bildir("Özgün ad ve kuramcı gerekli"); return; }
      if (bilinmeyen.length) { S().bildir("Bilinmeyen kuramcı: " + bilinmeyen.join(", ")); return; }
      e.ad = deger("yn-ad"); e.trAd = deger("yn-trad") || null; e.dil = document.getElementById("yn-dil").value; e.yil = sayi("yn-yil");
      e.kuramcilar = kr; e.aciklama = deger("yn-aciklama"); e.kaynak = { ad: deger("yn-kaynak-ad") || "Yönetici", url: deger("yn-kaynak-url") };
      e.dogrulama = bugun(); e.elle = true;
      if (yeni) { e.id = kimlik(kr[0] + "-" + e.ad); e.eklenme = bugun(); e.etiketler = []; e.eslesme = true; D.katalog.eserler.push(e); }
      degisti((yeni ? "Yeni kitap: " : "Kitap düzenlendi: ") + e.ad);
      var f = document.getElementById("yn-kapak").files[0];
      if (f) kapakYukle(e, f).then(function () { kitapForm(e); }); else kitapForm(e);
    });
    if (!yeni) {
      document.getElementById("yn-sil").addEventListener("click", function () {
        if (!confirm("Bu kitap katalogdan silinsin mi?")) return;
        D.katalog.eserler = D.katalog.eserler.filter(function (x) { return x !== e; });
        degisti("Kitap silindi: " + e.ad); kitaplarCiz();
      });
      baskilarCiz(e);
      document.getElementById("yn-baski-ekle").addEventListener("click", function () { baskiForm(e, null); });
    }
  }

  function baskilarCiz(e) {
    document.getElementById("yn-baskilar").innerHTML = (e.baskilar || []).map(function (b, i) {
      return '<div class="kart yn-satir"><div><b>' + esc(b.ad) + '</b><div class="soluk kucuk">' + esc([b.yayinevi, b.yil, b.isbn].filter(Boolean).join(" · ")) + (b.yeniCeviri ? " · yeni çeviri" : "") + '</div></div><button class="dugme" data-baski="' + i + '">Düzenle</button></div>';
    }).join("") || '<p class="soluk">Bu eserin Türkçe baskısı yok.</p>';
    document.querySelectorAll("[data-baski]").forEach(function (b) { b.addEventListener("click", function () { baskiForm(e, e.baskilar[+b.getAttribute("data-baski")]); }); });
  }

  function baskiForm(e, b) {
    var yeni = !b;
    b = b || { dil: "tr", kaynak: { ad: "", url: "" } };
    govde().innerHTML = '<button class="dugme" id="yn-geri">← Kitaba dön</button><h2>' + (yeni ? "Yeni baskı" : "Baskıyı düzenle") + '</h2><div class="kart">' +
      alanHtml("yb-ad", "Baskıdaki kitap adı", b.ad) + alanHtml("yb-dil", "Dil kodu (tr, en…)", b.dil) + alanHtml("yb-yayinevi", "Yayınevi", b.yayinevi) +
      alanHtml("yb-yil", "Yayın yılı", b.yil, "sayi") + alanHtml("yb-isbn", "ISBN", b.isbn) + alanHtml("yb-sayfa", "Sayfa sayısı", b.sayfa, "sayi") +
      alanHtml("yb-cevirmen", "Çevirmen", b.cevirmen) + alanHtml("yb-kaynak-ad", "Doğrulama kaynağı (ad)", b.kaynak && b.kaynak.ad) + alanHtml("yb-kaynak-url", "Doğrulama kaynağı (bağlantı)", b.kaynak && b.kaynak.url) +
      '<label class="alan"><input type="checkbox" id="yb-yeni"' + (b.yeniCeviri ? " checked" : "") + "> Türkçeye yeni çevrildi olarak işaretle</label>" +
      '<div class="dugme-sira"><button class="dugme ana" id="yb-kaydet">Taslağa kaydet</button>' + (yeni ? "" : '<button class="dugme" id="yb-sil">Baskıyı sil</button>') + "</div>" +
      '<p class="soluk kucuk">Uydurma bilgi girmemek için her baskıda doğrulama kaynağının bağlantısını yaz.</p></div>';
    document.getElementById("yn-geri").addEventListener("click", function () { kitapForm(e); });
    document.getElementById("yb-kaydet").addEventListener("click", function () {
      if (!deger("yb-ad") || !deger("yb-kaynak-url")) { S().bildir("Kitap adı ve kaynak bağlantısı gerekli"); return; }
      b.ad = deger("yb-ad"); b.dil = deger("yb-dil") || "tr"; b.yayinevi = deger("yb-yayinevi") || null; b.yil = sayi("yb-yil");
      b.isbn = deger("yb-isbn").replace(/[^0-9Xx]/g, "") || null; b.sayfa = sayi("yb-sayfa"); b.cevirmen = deger("yb-cevirmen") || null;
      b.kaynak = { ad: deger("yb-kaynak-ad") || "Yönetici", url: deger("yb-kaynak-url") }; b.dogrulama = bugun();
      if (document.getElementById("yb-yeni").checked) { b.yeniCeviri = b.yeniCeviri || haftaBasi(); e.yeniHafta = e.yeniHafta || haftaBasi(); } else delete b.yeniCeviri;
      if (yeni) { b.id = kimlik(e.id + "-" + (b.isbn || b.ad + "-" + b.yil)); e.baskilar = e.baskilar || []; e.baskilar.unshift(b); if (!e.trAd && b.dil === "tr") e.trAd = b.ad; }
      e.elle = true;
      degisti((yeni ? "Baskı eklendi: " : "Baskı düzenlendi: ") + b.ad); kitapForm(e);
    });
    if (!yeni) document.getElementById("yb-sil").addEventListener("click", function () {
      if (!confirm("Bu baskı silinsin mi?")) return;
      e.baskilar = e.baskilar.filter(function (x) { return x !== b; }); e.elle = true; degisti("Baskı silindi: " + b.ad); kitapForm(e);
    });
  }

  function kapakYukle(e, f) {
    if (f.size > 1024 * 1024) { S().bildir("Kapak 1 MB'tan küçük olmalı"); return Promise.resolve(); }
    var uzanti = f.type === "image/png" ? "png" : "jpg", yol = "app/kapaklar/" + e.id + "." + uzanti;
    return new Promise(function (coz) {
      var r = new FileReader();
      r.onload = function () {
        var veri = String(r.result).split(",")[1];
        gh("/repos/" + DEPO + "/contents/" + yol + "?ref=" + DAL).then(function (m) { return m.sha; }).catch(function () { return null; })
          .then(function (sha) { return dosyaYaz(yol, veri, sha, "Yönetim paneli: kapak yüklendi (" + e.id + ")"); })
          .then(function () { e.kapakDosya = "kapaklar/" + e.id + "." + uzanti; e.elle = true; degisti("Kapak yüklendi: " + (e.trAd || e.ad)); coz(); })
          .catch(function (err) { S().bildir("Kapak yüklenemedi: " + err.message.slice(0, 60)); coz(); });
      };
      r.readAsDataURL(f);
    });
  }

  /* ---------- kuramcılar ---------- */
  function kuramcilarCiz() {
    govde().innerHTML = '<div class="dugme-sira"><button class="dugme" id="yn-yeni-kr">Yeni kuramcı ekle</button></div>' +
      D.katalog.kuramcilar.slice().sort(function (a, b) { return a.ad.localeCompare(b.ad, "tr"); }).map(function (k) {
        return '<a class="kart kart-link yn-satir" href="javascript:void 0" data-kr="' + k.id + '"><div><b>' + esc(k.ad) + '</b><div class="soluk kucuk">' + esc(k.id) + " · " + esc(k.yillar) + "</div></div></a>";
      }).join("");
    document.getElementById("yn-yeni-kr").addEventListener("click", function () { kuramciForm(null); });
    document.querySelectorAll("[data-kr]").forEach(function (a) { a.addEventListener("click", function () { kuramciForm(D.katalog.kuramcilar.filter(function (k) { return k.id === a.getAttribute("data-kr"); })[0]); }); });
  }

  function kuramciForm(k) {
    var yeni = !k;
    k = k || { id: "", ad: "", yillar: "", ulke: "", grup: "diger", yaklasim: "", biyografi: "", kavramlar: [] };
    govde().innerHTML = '<button class="dugme" id="yn-geri">← Kuramcılar</button><h2>' + (yeni ? "Yeni kuramcı" : esc(k.ad)) + '</h2><div class="kart">' +
      (yeni ? alanHtml("yk-id", "Kimlik (küçük harf, boşluksuz, ör. arendt)", "") : "") +
      alanHtml("yk-ad", "Ad soyad", k.ad) + alanHtml("yk-yillar", "Yaşam tarihleri (ör. 1906–1975)", k.yillar) + alanHtml("yk-ulke", "Ülke", k.ulke) +
      '<label class="alan" for="yk-grup">Grup</label><select class="girdi" id="yk-grup">' + D.katalog.gruplar.map(function (g) { return '<option value="' + g.id + '"' + (k.grup === g.id ? " selected" : "") + ">" + esc(g.ad) + "</option>"; }).join("") + "</select>" +
      alanHtml("yk-yaklasim", "Sosyolojik yaklaşım", k.yaklasim) + alanHtml("yk-bio", "Kısa akademik biyografi", k.biyografi, "uzun") +
      alanHtml("yk-kavram", "Temel kavramlar (virgülle)", (k.kavramlar || []).join(", ")) +
      '<div class="dugme-sira"><button class="dugme ana" id="yk-kaydet">Taslağa kaydet</button></div></div>';
    document.getElementById("yn-geri").addEventListener("click", kuramcilarCiz);
    document.getElementById("yk-kaydet").addEventListener("click", function () {
      if (yeni) {
        var id = kimlik(deger("yk-id"));
        if (!id || D.katalog.kuramcilar.some(function (x) { return x.id === id; })) { S().bildir("Geçerli ve benzersiz bir kimlik gir"); return; }
        k.id = id; k.uygulamaSayfasi = false; D.katalog.kuramcilar.push(k);
      }
      if (!deger("yk-ad")) { S().bildir("Ad gerekli"); return; }
      k.ad = deger("yk-ad"); k.yillar = deger("yk-yillar"); k.ulke = deger("yk-ulke"); k.grup = document.getElementById("yk-grup").value;
      k.yaklasim = deger("yk-yaklasim"); k.biyografi = deger("yk-bio"); k.kavramlar = deger("yk-kavram").split(",").map(function (x) { return x.trim(); }).filter(Boolean);
      k.elle = true;
      degisti((yeni ? "Yeni kuramcı: " : "Kuramcı düzenlendi: ") + k.ad); kuramcilarCiz();
    });
  }

  /* ---------- ayarlar ve yayın ---------- */
  function ayarCiz() {
    govde().innerHTML = '<div class="kart"><p>Panel <b>' + DEPO + "</b> deposunun <b>" + DAL + "</b> dalında çalışır.</p>" +
      '<div class="dugme-sira"><button class="dugme" id="yn-yenile">Katalogu yeniden yükle</button><button class="dugme" id="yn-cikis">Çıkış yap</button></div>' +
      '<p class="soluk kucuk">Çıkış yapınca erişim anahtarı bu cihazdan silinir. Taslaktaki yayınlanmamış değişiklikler kaybolur.</p></div>';
    document.getElementById("yn-yenile").addEventListener("click", function () { if (!degisiklik.length || confirm("Taslaktaki değişiklikler silinsin mi?")) yukle(); });
    document.getElementById("yn-cikis").addEventListener("click", function () { try { localStorage.removeItem("yonetim-anahtar"); } catch (e) { /* */ } D = null; girisCiz(); });
  }

  function yayinla() {
    if (!degisiklik.length) return;
    var b = document.getElementById("yn-yayinla"); b.disabled = true; b.textContent = "Yayınlanıyor…";
    var mesaj = "Yönetim paneli: " + degisiklik.length + " değişiklik\n\n- " + degisiklik.join("\n- ");
    D.katalog.guncelleme = bugun();
    var katalogMetin = JSON.stringify(D.katalog, null, 1) + "\n";
    dosyaYaz(YOL_KATALOG, b64(katalogMetin), D.shaKatalog, mesaj).then(function (r) {
      D.shaKatalog = r.content.sha;
      return dosyaYaz(YOL_ADAY, b64(JSON.stringify(D.adaylar, null, 1) + "\n"), D.shaAday, "Yönetim paneli: tarama sonuçları güncellendi");
    }).then(function (r) {
      D.shaAday = r.content.sha; degisiklik = [];
      S().bildir("Yayınlandı. Uygulama birkaç dakika içinde güncellenecek.");
      ciz();
    }).catch(function (e) {
      S().bildir(e.durum === 409 ? "Katalog başka bir yerden değişmiş. Yeniden yükleyip tekrar dene." : "Yayınlanamadı: " + e.message.slice(0, 80));
      b.disabled = false; b.textContent = "Yayınla";
    });
  }

  window.YONETIM = {
    ciz: function () {
      if (!anahtar()) { girisCiz(); return; }
      if (D) { ciz(); return; }
      yukle().catch(function (e) { girisCiz("Katalog yüklenemedi (" + e.message.slice(0, 80) + "). Anahtarı kontrol et."); });
    }
  };
  window.addEventListener("beforeunload", function (ev) { if (degisiklik.length) { ev.preventDefault(); ev.returnValue = ""; } });
})();
