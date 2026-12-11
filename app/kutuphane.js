/*
  Sosyoloji Kütüphanesi
  - Katalog: data/kutuphane/katalog.json (kuramcılar, eserler, baskılar). Kayıtlar Open Library
    kataloğundan doğrulanmış ve her kayıtta kaynak bağlantısı tutulmuştur.
  - Kişisel kitaplık: bu cihazdaki tarayıcı belleğinde ("kitaplik" anahtarı). Sunucuya gönderilmez.
    Profil sayfasından yedek dosyası alınabilir ve geri yüklenebilir.
*/
(function () {
  "use strict";

  var KATALOG = null, YUKLENIYOR = null;
  var DURUMLAR = { istiyorum: "Okumak istiyorum", okuyorum: "Şu anda okuyorum", okudum: "Okudum" };
  var DIL = { tr: "Türkçe", en: "İngilizce", fr: "Fransızca", de: "Almanca", it: "İtalyanca", es: "İspanyolca", ar: "Arapça", "": "Özgün dili henüz eşleştirilmedi" };
  var GRUP_RENK = { klasik: "#6d3b2b", chicago: "#3d5a6c", etkilesim: "#5b6b3a", elestirel: "#5c3d5e", cagdas: "#2f4f4f", bilgi: "#7a5a2e", feminist: "#7b3b4b", turkiye: "#8a3324", diger: "#4a4a4a" };

  function S() { return window.SC; }
  function esc(s) { return S().esc(s); }
  function alan() { return document.getElementById("icerik"); }

  /* ---------- veri ---------- */
  function yukle() {
    if (KATALOG) return Promise.resolve(KATALOG);
    if (!YUKLENIYOR) {
      YUKLENIYOR = fetch("data/kutuphane/katalog.json").then(function (r) {
        if (!r.ok) throw new Error("Katalog yüklenemedi");
        return r.json();
      }).then(function (k) {
        k.krById = {}; k.kuramcilar.forEach(function (x) { k.krById[x.id] = x; });
        k.esById = {}; k.eserler.forEach(function (e) { k.esById[e.id] = e; });
        k.grById = {}; k.gruplar.forEach(function (g) { k.grById[g.id] = g; });
        KATALOG = k; return k;
      }).catch(function (e) { YUKLENIYOR = null; throw e; });
    }
    return YUKLENIYOR;
  }

  function kitaplik() {
    var k = S().oku("kitaplik", null);
    if (!k || typeof k !== "object") k = { surum: 1, kayitlar: {}, hedefler: {} };
    k.kayitlar = k.kayitlar || {}; k.hedefler = k.hedefler || {};
    return k;
  }
  function kitaplikYaz(k) { S().yaz("kitaplik", k); }
  function kayit(eid) { return kitaplik().kayitlar[eid] || null; }
  function kayitGuncelle(eid, degisim) {
    var k = kitaplik();
    var r = k.kayitlar[eid] || { eklenme: bugun() };
    Object.keys(degisim).forEach(function (a) { r[a] = degisim[a]; });
    r.guncelleme = bugun();
    k.kayitlar[eid] = r; kitaplikYaz(k);
    return r;
  }
  function kayitSil(eid) { var k = kitaplik(); delete k.kayitlar[eid]; kitaplikYaz(k); }
  function bugun() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function buYil() { return String(new Date().getFullYear()); }

  /* ---------- yardımcılar ---------- */
  function sade(s) { return String(s || "").toLocaleLowerCase("tr").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i"); }
  function yazarlar(e) { return e.kuramcilar.map(function (id) { return KATALOG.krById[id] ? KATALOG.krById[id].ad : ""; }).filter(Boolean).join(", "); }
  function turkceVar(e) { return e.dil === "tr" || (e.baskilar && e.baskilar.length > 0); }
  function gosterilenAd(e) { return e.trAd || e.ad; }
  function grupRenk(e) { var k = KATALOG.krById[e.kuramcilar[0]]; return GRUP_RENK[(k && k.grup) || "diger"] || "#4a4a4a"; }
  /* Kapak seçimi: bir baskı gösteriliyorsa yalnızca o baskının kapağı kullanılır. Eser Türkçe adıyla
     gösteriliyorsa Türkçe baskılardan birinin kapağı, özgün adıyla gösteriliyorsa eserin kapağı kullanılır.
     Uygun kapak yoksa yazılı sade kapak görünür. */
  function kapakId(e, b) {
    if (b) return b.kapak || null;
    var tr = (e.baskilar || []).reduce(function (a, x) { return a || x.kapak; }, null);
    if (e.trAd && e.dil !== "tr") return tr;
    return e.kapak || tr;
  }

  function kapak(e, boyut, baski) {
    var id = kapakId(e, baski);
    var dosya = baski ? baski.kapakDosya : e.kapakDosya;
    var yedek = '<div class="kt-kapak-yazi" style="background:' + grupRenk(e) + '"><span class="kt-kapak-ad">' + esc(gosterilenAd(e)) + '</span><span class="kt-kapak-yazar">' + esc(yazarlar(e)) + "</span></div>";
    var src = dosya ? dosya : (id ? "https://covers.openlibrary.org/b/id/" + id + "-" + (boyut === "b" ? "L" : "M") + ".jpg" : "");
    return '<div class="kt-kapak kt-kapak-' + (boyut || "o") + '">' + yedek +
      (src ? '<img src="' + esc(src) + '" alt="" loading="lazy" decoding="async" onerror="this.remove()">' : "") + "</div>";
  }

  function kitapKart(e) {
    var r = kayit(e.id);
    return '<a class="kt-kitap" href="#/kutuphane/kitap/' + encodeURIComponent(e.id) + '">' + kapak(e, "o") +
      '<div class="kt-kitap-ad">' + esc(gosterilenAd(e)) + "</div>" +
      '<div class="kt-kitap-alt">' + esc(yazarlar(e)) + (e.yil ? " · " + e.yil : "") + "</div>" +
      (turkceVar(e) && e.dil !== "tr" ? '<span class="kt-etiket">Türkçesi var</span>' : "") +
      (r ? '<span class="kt-etiket kt-etiket-durum">' + esc(DURUMLAR[r.durum] || "") + "</span>" : "") +
      "</a>";
  }
  function izgara(list, bos) {
    return list.length ? '<div class="kt-izgara">' + list.map(kitapKart).join("") + "</div>" : '<p class="bos">' + esc(bos || "Burada henüz kitap yok.") + "</p>";
  }
  function raf(baslik, list, link) {
    if (!list.length) return "";
    return '<div class="bolum"><div class="kt-raf-baslik"><h2>' + esc(baslik) + "</h2>" + (link ? '<a class="kucuk" href="' + link + '">Tümü →</a>' : "") + "</div>" +
      '<div class="kt-raf">' + list.slice(0, 12).map(kitapKart).join("") + "</div></div>";
  }
  function yukleniyorCiz() { alan().innerHTML = '<p class="bos">Kütüphane yükleniyor…</p>'; }
  function hataCiz() { alan().innerHTML = '<p class="bos">Katalog yüklenemedi. İnternet bağlantını kontrol edip sayfayı yenileyebilirsin.</p>'; }
  function ust(baslik, geri) {
    return '<a class="geri" href="' + (geri || "#/kutuphane") + '">← ' + (geri && geri !== "#/kutuphane" ? "Geri" : "Kütüphane") + "</a><h1>" + esc(baslik) + "</h1>";
  }

  function rafListesi(durum) {
    var k = kitaplik().kayitlar;
    return Object.keys(k).filter(function (id) { return k[id].durum === durum && KATALOG.esById[id]; })
      .sort(function (a, b) { return String(k[b].guncelleme || "").localeCompare(String(k[a].guncelleme || "")); })
      .map(function (id) { return KATALOG.esById[id]; });
  }

  /* yeni kitaplar: onay sırasında "yeniHafta" alanı verilen eserler ve baskılar */
  function yeniEserler() {
    return KATALOG.eserler.filter(function (e) { return e.yeniHafta; }).sort(function (a, b) { return String(b.yeniHafta).localeCompare(String(a.yeniHafta)); });
  }
  function yeniCeviriler() {
    var out = [];
    KATALOG.eserler.forEach(function (e) { (e.baskilar || []).forEach(function (b) { if (b.yeniCeviri) out.push({ e: e, b: b }); }); });
    return out.sort(function (x, y) { return String(y.b.yeniCeviri).localeCompare(String(x.b.yeniCeviri)); });
  }

  /* ---------- istatistik ---------- */
  function istatistik() {
    var k = kitaplik(), y = buYil(), s = { okudum: 0, okuyorum: 0, istiyorum: 0, buYil: 0, sayfa: 0, kuramci: {} };
    Object.keys(k.kayitlar).forEach(function (id) {
      var r = k.kayitlar[id], e = KATALOG.esById[id];
      if (!e) return;
      s[r.durum] = (s[r.durum] || 0) + 1;
      if (r.durum === "okudum") {
        if (String(r.bitis || r.guncelleme || "").slice(0, 4) === y) s.buYil++;
        s.sayfa += +r.toplam || +r.okunan || 0;
        e.kuramcilar.forEach(function (kid) { s.kuramci[kid] = (s.kuramci[kid] || 0) + 1; });
      } else if (r.durum === "okuyorum") {
        s.sayfa += +r.okunan || 0;
      }
    });
    s.hedef = +k.hedefler[y] || 0;
    s.enCok = Object.keys(s.kuramci).sort(function (a, b) { return s.kuramci[b] - s.kuramci[a]; }).slice(0, 5)
      .map(function (id) { return { k: KATALOG.krById[id], n: s.kuramci[id] }; }).filter(function (x) { return x.k; });
    return s;
  }
  function hedefKart(s) {
    var y = buYil(), yuzde = s.hedef ? Math.min(100, Math.round(s.buYil / s.hedef * 100)) : 0;
    return '<a class="kart kart-link kt-hedef" href="#/kutuphane/profil"><div class="kt-hedef-ust"><b>' + y + " okuma hedefi</b><span>" + (s.hedef ? s.hedef + " kitap" : "Hedef belirle →") + "</span></div>" +
      (s.hedef ? '<div class="ilerleme"><div style="width:' + yuzde + '%"></div></div>' : "") +
      '<div class="kt-sayilar"><div><b>' + s.buYil + "</b><span>Bu yıl okunan</span></div><div><b>" + s.okuyorum + "</b><span>Okunuyor</span></div><div><b>" + s.istiyorum + "</b><span>Okunacak</span></div></div></a>";
  }

  /* ---------- arama ---------- */
  function ara(q) {
    q = sade(q.trim());
    if (q.length < 2) return { kr: [], es: [] };
    var kr = KATALOG.kuramcilar.filter(function (k) { return sade(k.ad + " " + k.yaklasim + " " + (k.kavramlar || []).join(" ")).indexOf(q) !== -1; });
    var krIds = {}; KATALOG.kuramcilar.forEach(function (k) { if (sade((k.kavramlar || []).join(" ")).indexOf(q) !== -1) krIds[k.id] = 1; });
    var es = KATALOG.eserler.filter(function (e) {
      var metin = sade([e.ad, e.trAd, yazarlar(e), e.aciklama, (e.baskilar || []).map(function (b) { return b.ad + " " + (b.yayinevi || "") + " " + (b.isbn || ""); }).join(" ")].join(" "));
      return metin.indexOf(q) !== -1 || e.kuramcilar.some(function (id) { return krIds[id]; });
    });
    return { kr: kr, es: es };
  }

  /* ---------- sayfalar ---------- */
  var KATEGORILER = [
    ["kuramcilar", "Kuramcılar"], ["kitaplar", "Tüm kitaplar"], ["raf/okudum", "Okuduklarım"], ["raf/okuyorum", "Şu anda okuyorum"],
    ["raf/istiyorum", "Okumak istediklerim"], ["yeni", "Haftanın yeni kitapları"], ["ceviri", "Türkçeye yeni çevrilenler"], ["profil", "Okuma profilim"]
  ];

  function anaSayfa() {
    var s = istatistik();
    var trli = KATALOG.eserler.filter(function (e) { return e.dil !== "tr" && e.baskilar && e.baskilar.length; });
    alan().innerHTML = "<h1>Kütüphane</h1>" +
      '<p class="soluk">' + KATALOG.kuramcilar.length + " kuramcı, " + KATALOG.eserler.length + " eser ve " + KATALOG.eserler.reduce(function (a, e) { return a + (e.baskilar || []).length; }, 0) + " Türkçe baskı. Kayıtlar Open Library kataloğundan doğrulanmıştır.</p>" +
      '<input class="arama" id="kt-ara" type="search" placeholder="Kuramcı, kitap, kavram ya da ISBN ara…" autocomplete="off" aria-label="Kütüphanede ara">' +
      '<div id="kt-sonuc"></div><div id="kt-govde">' +
      '<div class="kt-kategoriler">' + KATEGORILER.map(function (c) { return '<a class="kt-kategori" href="#/kutuphane/' + c[0] + '">' + esc(c[1]) + "</a>"; }).join("") + "</div>" +
      hedefKart(s) +
      raf("Şu anda okuyorum", rafListesi("okuyorum"), "#/kutuphane/raf/okuyorum") +
      raf("Haftanın yeni kitapları", yeniEserler(), "#/kutuphane/yeni") +
      raf("Okumak istediklerim", rafListesi("istiyorum"), "#/kutuphane/raf/istiyorum") +
      raf("Türkçesi bulunan klasikler", trli.filter(function (e) { return e.yil && e.yil < 1960; }), "#/kutuphane/kitaplar?dil=tr") +
      raf("Türkiye sosyolojisi", KATALOG.eserler.filter(function (e) { var k = KATALOG.krById[e.kuramcilar[0]]; return k && k.grup === "turkiye"; }), "#/kutuphane/kuramcilar") +
      "</div>";
    var g = document.getElementById("kt-ara"), son = document.getElementById("kt-sonuc"), govde = document.getElementById("kt-govde");
    g.addEventListener("input", function () {
      var r = ara(g.value);
      if (g.value.trim().length < 2) { son.innerHTML = ""; govde.style.display = ""; return; }
      govde.style.display = "none";
      son.innerHTML = (r.kr.length ? '<div class="bolum"><h2>Kuramcılar</h2>' + r.kr.slice(0, 8).map(kuramciSatir).join("") + "</div>" : "") +
        (r.es.length ? '<div class="bolum"><h2>Kitaplar (' + r.es.length + ")</h2>" + izgara(r.es.slice(0, 60)) + "</div>" : "") +
        (!r.kr.length && !r.es.length ? '<p class="bos">Sonuç bulunamadı.</p>' : "");
    });
  }

  function kuramciSatir(k) {
    var n = KATALOG.eserler.filter(function (e) { return e.kuramcilar.indexOf(k.id) !== -1; }).length;
    return '<a class="kart kart-link kt-kuramci-satir" href="#/kutuphane/kuramci/' + k.id + '"><div><h3>' + esc(k.ad) + '</h3><div class="soluk kucuk">' + esc(k.yillar) + " · " + esc(k.yaklasim) + "</div></div><span class=\"soluk kucuk\">" + n + " eser</span></a>";
  }

  function kuramcilarSayfa() {
    alan().innerHTML = ust("Kuramcılar") + '<input class="arama" id="kt-kr-ara" type="search" placeholder="Kuramcı ya da yaklaşım ara…" aria-label="Kuramcı ara"><div id="kt-kr-liste"></div>';
    var g = document.getElementById("kt-kr-ara"), l = document.getElementById("kt-kr-liste");
    function ciz() {
      var q = sade(g.value.trim());
      l.innerHTML = KATALOG.gruplar.map(function (gr) {
        var ks = KATALOG.kuramcilar.filter(function (k) { return k.grup === gr.id && (!q || sade(k.ad + " " + k.yaklasim).indexOf(q) !== -1); })
          .sort(function (a, b) { return (parseInt(a.yillar, 10) || 0) - (parseInt(b.yillar, 10) || 0); });
        return ks.length ? '<div class="bolum"><h2>' + esc(gr.ad) + "</h2>" + ks.map(kuramciSatir).join("") + "</div>" : "";
      }).join("") || '<p class="bos">Sonuç bulunamadı.</p>';
    }
    g.addEventListener("input", ciz); ciz();
  }

  function kuramciSayfa(id) {
    var k = KATALOG.krById[id];
    if (!k) { alan().innerHTML = '<p class="bos">Kuramcı bulunamadı. <a href="#/kutuphane/kuramcilar">Kuramcılara dön</a></p>'; return; }
    var es = KATALOG.eserler.filter(function (e) { return e.kuramcilar.indexOf(id) !== -1; }).sort(function (a, b) { return (a.yil || 9999) - (b.yil || 9999); });
    var tr = es.filter(turkceVar), yab = es.filter(function (e) { return e.dil !== "tr"; });
    var uygId = k.uygulamaSayfasi ? id : (id === "pberger" || id === "luckmann" ? "berger" : null);
    alan().innerHTML = ust(k.ad, "#/kutuphane/kuramcilar") +
      '<p class="soluk">' + esc(k.yillar) + " · " + esc(k.ulke) + "<br>" + esc(k.yaklasim) + (KATALOG.grById[k.grup] ? " · " + esc(KATALOG.grById[k.grup].ad) : "") + "</p>" +
      "<p>" + esc(k.biyografi) + "</p>" +
      (k.kavramlar && k.kavramlar.length ? '<div class="kt-kavramlar">' + k.kavramlar.map(function (c) { return '<span class="etiket">' + esc(c) + "</span>"; }).join("") + "</div>" : "") +
      (uygId ? '<p><a class="kucuk" href="#/kuramci/' + uygId + '">Fikirleri, kavramları ve tez önerileri →</a></p>' : "") +
      '<div class="bolum"><h2>Türkçe yayımlanmış kitaplar (' + tr.length + ")</h2>" + izgara(tr, "Katalogda bu kuramcının Türkçe baskısı doğrulanmış bir kitabı henüz yok.") + "</div>" +
      (k.grup !== "turkiye" || yab.length ? '<div class="bolum"><h2>Yabancı dilde yayımlanmış kitaplar (' + yab.length + ")</h2>" + izgara(yab, "Katalogda bu kuramcının yabancı dilde bir eseri henüz yok.") + "</div>" : "") +
      '<p class="alt-not">Bir eserin Türkçesi varsa kartında "Türkçesi var" yazar. Baskı ayrıntıları kitap sayfasında, kaynak bağlantılarıyla birlikte listelenir.</p>';
  }

  function sorguOku() {
    var h = location.hash.split("?")[1] || "", o = {};
    h.split("&").forEach(function (p) { if (p) { var kv = p.split("="); o[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || ""); } });
    return o;
  }

  function kitaplarSayfa() {
    var f = sorguOku();
    var kuramciSec = '<option value="">Tüm kuramcılar</option>' + KATALOG.kuramcilar.slice().sort(function (a, b) { return a.ad.localeCompare(b.ad, "tr"); }).map(function (k) { return '<option value="' + k.id + '"' + (f.kuramci === k.id ? " selected" : "") + ">" + esc(k.ad) + "</option>"; }).join("");
    alan().innerHTML = ust("Tüm kitaplar") +
      '<input class="arama" id="kt-k-ara" type="search" placeholder="Kitap, kuramcı, kavram, yayınevi ya da ISBN…" value="' + esc(f.q || "") + '" aria-label="Kitap ara">' +
      '<div class="kt-filtreler">' +
      '<select class="girdi" id="kt-f-dil" aria-label="Dil"><option value="">Tüm diller</option><option value="tr"' + (f.dil === "tr" ? " selected" : "") + '>Türkçe</option><option value="en"' + (f.dil === "en" ? " selected" : "") + '>İngilizce</option><option value="diger"' + (f.dil === "diger" ? " selected" : "") + ">Diğer diller</option></select>" +
      '<select class="girdi" id="kt-f-raf" aria-label="Kitaplığım"><option value="">Tüm kitaplar</option><option value="okudum"' + (f.raf === "okudum" ? " selected" : "") + '>Okuduklarım</option><option value="okuyorum"' + (f.raf === "okuyorum" ? " selected" : "") + '>Şu anda okuduklarım</option><option value="istiyorum"' + (f.raf === "istiyorum" ? " selected" : "") + ">Okumak istediklerim</option></select>" +
      '<select class="girdi" id="kt-f-kr" aria-label="Kuramcı">' + kuramciSec + "</select>" +
      '<select class="girdi" id="kt-f-yil" aria-label="Yayın yılı"><option value="">Tüm yıllar</option>' +
      [["-1900", "1900 öncesi"], ["1900-1949", "1900–1949"], ["1950-1979", "1950–1979"], ["1980-1999", "1980–1999"], ["2000-2019", "2000–2019"], ["2020-", "2020 ve sonrası"]].map(function (y) { return '<option value="' + y[0] + '"' + (f.yil === y[0] ? " selected" : "") + ">" + y[1] + "</option>"; }).join("") +
      "</select></div>" +
      '<p class="soluk kucuk" id="kt-sayi"></p><div id="kt-liste"></div>';
    var el = { q: "kt-k-ara", dil: "kt-f-dil", raf: "kt-f-raf", kuramci: "kt-f-kr", yil: "kt-f-yil" };
    Object.keys(el).forEach(function (k) { el[k] = document.getElementById(el[k]); });
    function ciz() {
      var q = el.q.value.trim(), dil = el.dil.value, rf = el.raf.value, kr = el.kuramci.value, yil = el.yil.value;
      var list = q.length >= 2 ? ara(q).es : KATALOG.eserler.slice();
      var kay = kitaplik().kayitlar;
      list = list.filter(function (e) {
        if (dil === "tr" && !turkceVar(e)) return false;
        if (dil === "en" && e.dil !== "en") return false;
        if (dil === "diger" && (e.dil === "en" || e.dil === "tr" || !e.dil)) return false;
        if (rf && !(kay[e.id] && kay[e.id].durum === rf)) return false;
        if (kr && e.kuramcilar.indexOf(kr) === -1) return false;
        if (yil) {
          var y = e.yil || 0, a = yil.split("-"), alt = +a[0] || 0, ust2 = +a[1] || 9999;
          if (!y || y < alt || y > ust2) return false;
        }
        return true;
      }).sort(function (a, b) { return gosterilenAd(a).localeCompare(gosterilenAd(b), "tr"); });
      document.getElementById("kt-sayi").textContent = list.length + " kitap";
      document.getElementById("kt-liste").innerHTML = izgara(list.slice(0, 300), "Bu ölçütlere uyan kitap bulunamadı.");
    }
    Object.keys(el).forEach(function (k) { el[k].addEventListener(k === "q" ? "input" : "change", ciz); });
    ciz();
  }

  function rafSayfa(durum) {
    var list = rafListesi(durum);
    alan().innerHTML = ust(DURUMLAR[durum] === "Okudum" ? "Okuduklarım" : DURUMLAR[durum] === "Okumak istiyorum" ? "Okumak istediklerim" : "Şu anda okuyorum") +
      izgara(list, "Bu rafta henüz kitap yok. Bir kitabın sayfasından rafına ekleyebilirsin.") +
      '<p class="alt-not">Kitaplığın yalnızca bu cihazda saklanır. Yedek almak için <a href="#/kutuphane/profil">Okuma profilim</a> sayfasını kullanabilirsin.</p>';
  }

  function yeniSayfa() {
    var list = yeniEserler();
    var gruplar = {};
    list.forEach(function (e) { (gruplar[e.yeniHafta] = gruplar[e.yeniHafta] || []).push(e); });
    alan().innerHTML = ust("Haftanın yeni kitapları") +
      '<p class="soluk">Her hafta dünyada ve Türkiye\'de yayımlanan sosyoloji kitapları taranır. Bulunan kitaplar künyeleri kontrol edildikten ve onaylandıktan sonra burada yayımlanır.</p>' +
      (Object.keys(gruplar).length ? Object.keys(gruplar).sort().reverse().map(function (h) { return '<div class="bolum"><h2>' + esc(h) + " haftası</h2>" + izgara(gruplar[h]) + "</div>"; }).join("")
        : '<p class="bos">Henüz onaylanmış yeni kitap yok. Haftalık tarama sonuçları onaylandıkça burada görünecek.</p>');
  }

  function ceviriSayfa() {
    var list = yeniCeviriler();
    alan().innerHTML = ust("Türkçeye yeni çevrilenler") +
      '<p class="soluk">Daha önce Türkçesi bulunmayan ve yeni çevrilen eserler. Her baskı kaynağıyla birlikte doğrulandıktan sonra eklenir.</p>' +
      (list.length ? '<div class="kt-izgara">' + list.map(function (x) { return kitapKart(x.e); }).join("") + "</div>" : '<p class="bos">Henüz bu bölümde kitap yok. Haftalık taramada bulunan yeni çeviriler onaylandıkça burada görünecek.</p>');
  }

  function yildizlar(puan, etkin) {
    var h = '<div class="kt-yildizlar" role="group" aria-label="Puan">';
    for (var i = 1; i <= 5; i++) h += '<button type="button" class="kt-yildiz' + (i <= puan ? " dolu" : "") + '" data-puan="' + i + '" aria-label="' + i + ' yıldız" aria-pressed="' + (i <= puan) + '"' + (etkin ? "" : " disabled") + ">★</button>";
    return h + "</div>";
  }

  function kitapSayfa(id) {
    var e = KATALOG.esById[id];
    if (!e) { alan().innerHTML = '<p class="bos">Kitap bulunamadı. <a href="#/kutuphane/kitaplar">Tüm kitaplara dön</a></p>'; return; }
    var r = kayit(id) || {};
    var b0 = (e.baskilar || [])[0];
    var trDurum = e.dil === "tr" ? "Türkçe yayımlanmış eser" : (e.baskilar && e.baskilar.length ? "Türkçeye çevrilmiş · " + e.baskilar.length + " baskı" : "Türkçe baskısı katalogda yok");
    var ilk = e.kuramcilar[0];
    alan().innerHTML = '<a class="geri" href="#/kutuphane/kuramci/' + ilk + '">← ' + esc(yazarlar(e)) + "</a>" +
      '<div class="kt-kitap-ust">' + kapak(e, "b") + "<div><h1>" + esc(gosterilenAd(e)) + "</h1>" +
      (e.trAd && e.ad && sade(e.trAd) !== sade(e.ad) ? '<p class="soluk kucuk">Özgün adı: ' + esc(e.ad) + "</p>" : "") +
      "<p>" + e.kuramcilar.map(function (k) { return '<a href="#/kutuphane/kuramci/' + k + '">' + esc(KATALOG.krById[k] ? KATALOG.krById[k].ad : k) + "</a>"; }).join(", ") + "</p>" +
      '<p class="soluk kucuk">' + (e.yil ? "İlk yayın " + e.yil + " · " : "") + esc(DIL[e.dil] || e.dil || "") + '</p><span class="kt-etiket' + (turkceVar(e) ? " kt-etiket-tr" : "") + '">' + esc(trDurum) + "</span></div></div>" +
      (e.aciklama ? "<p>" + esc(e.aciklama) + "</p>" : "") +
      (e.eslesme === false ? '<p class="ipucu">Bu Türkçe baskı henüz özgün bir eserle eşleştirilmedi. Özgün adı ve yayın yılı yönetici incelemesinden sonra eklenecek.</p>' : "") +
      '<div class="bolum"><h2>Kitaplığım</h2><div class="kt-durumlar">' +
      Object.keys(DURUMLAR).map(function (d) { return '<button class="dugme' + (r.durum === d ? " ana" : "") + '" data-durum="' + d + '">' + esc(DURUMLAR[d]) + "</button>"; }).join("") + "</div>" +
      '<div id="kt-takip"></div></div>' +
      '<div class="bolum"><h2>Baskılar</h2>' +
      (e.baskilar && e.baskilar.length ? e.baskilar.map(function (b) {
        return '<div class="kart kt-baski">' + kapak(e, "k", b) + '<div class="kt-baski-bilgi"><b>' + esc(b.ad) + '</b><div class="soluk kucuk">' +
          [b.yayinevi, b.yil, b.sayfa ? b.sayfa + " sayfa" : null, DIL[b.dil] || b.dil].filter(Boolean).map(esc).join(" · ") + "</div>" +
          (b.cevirmen ? '<div class="kucuk">Çeviren: ' + esc(b.cevirmen) + "</div>" : (b.sorumluluk ? '<div class="kucuk soluk">' + esc(b.sorumluluk) + "</div>" : "")) +
          (b.isbn ? '<div class="kucuk">ISBN ' + esc(b.isbn) + "</div>" : "") +
          (b.not ? '<div class="kucuk soluk">' + esc(b.not) + "</div>" : "") +
          (b.yeniCeviri ? '<span class="kt-etiket kt-etiket-tr">Türkçeye yeni çevrildi</span>' : "") +
          '<div class="kucuk soluk">Kaynak: <a href="' + esc(b.kaynak.url) + '" target="_blank" rel="noopener">' + esc(b.kaynak.ad) + "</a> · doğrulama " + esc(b.dogrulama || "") + "</div></div></div>";
      }).join("") : '<p class="soluk">' + (e.dil === "tr" ? "Baskı ayrıntısı katalogda henüz yok." : "Katalogda bu eserin doğrulanmış bir Türkçe baskısı henüz yok. Yeni bir çeviri yayımlanırsa haftalık taramada eklenir.") + "</p>") +
      '<p class="soluk kucuk">Eser kaydı: <a href="' + esc(e.kaynak.url) + '" target="_blank" rel="noopener">' + esc(e.kaynak.ad) + "</a> · doğrulama " + esc(e.dogrulama || "") + "</p></div>";

    document.querySelectorAll("[data-durum]").forEach(function (b) {
      b.addEventListener("click", function () {
        var d = b.getAttribute("data-durum");
        var deg = { durum: d };
        var mevcut = kayit(id) || {};
        if (d === "okuyorum" && !mevcut.baslangic) deg.baslangic = bugun();
        if (d === "okudum") { if (!mevcut.bitis) deg.bitis = bugun(); if (!mevcut.baslangic) deg.baslangic = mevcut.baslangic || ""; if (mevcut.toplam) deg.okunan = mevcut.toplam; }
        if (!mevcut.toplam && b0 && b0.sayfa) deg.toplam = b0.sayfa;
        kayitGuncelle(id, deg);
        S().bildir(DURUMLAR[d] + " olarak kaydedildi");
        kitapSayfa(id);
      });
    });
    takipCiz(id, e);
  }

  function takipCiz(id, e) {
    var r = kayit(id), yer = document.getElementById("kt-takip");
    if (!r) { yer.innerHTML = '<p class="soluk kucuk">Kitabı rafına eklediğinde okuma tarihlerini, ilerlemeni, puanını ve notlarını buraya kaydedebilirsin.</p>'; return; }
    var yuzde = r.toplam ? Math.min(100, Math.round((+r.okunan || 0) / r.toplam * 100)) : 0;
    var baskiSec = (e.baskilar || []).length ? '<label class="alan" for="kt-baski">Okuduğum baskı</label><select class="girdi" id="kt-baski"><option value="">Belirtilmedi</option>' +
      e.baskilar.map(function (b) { return '<option value="' + esc(b.id) + '"' + (r.baski === b.id ? " selected" : "") + ">" + esc([b.yayinevi, b.yil].filter(Boolean).join(", ") || b.ad) + "</option>"; }).join("") + "</select>" : "";
    yer.innerHTML = '<div class="kart kt-takip">' +
      (r.durum !== "istiyorum" ? '<div class="kt-ilerleme-ust"><span>İlerleme</span><b>%' + yuzde + '</b></div><div class="ilerleme"><div style="width:' + yuzde + '%"></div></div>' : "") +
      '<div class="kt-ikili"><div><label class="alan" for="kt-bas">Başlama tarihi</label><input class="girdi" type="date" id="kt-bas" value="' + esc(r.baslangic || "") + '"></div>' +
      '<div><label class="alan" for="kt-bit">Bitirme tarihi</label><input class="girdi" type="date" id="kt-bit" value="' + esc(r.bitis || "") + '"></div></div>' +
      '<div class="kt-ikili"><div><label class="alan" for="kt-oku">Okunan sayfa</label><input class="girdi" type="number" min="0" inputmode="numeric" id="kt-oku" value="' + esc(r.okunan || "") + '"></div>' +
      '<div><label class="alan" for="kt-top">Toplam sayfa</label><input class="girdi" type="number" min="0" inputmode="numeric" id="kt-top" value="' + esc(r.toplam || "") + '"></div></div>' +
      baskiSec +
      '<label class="alan">Puanım</label>' + yildizlar(+r.puan || 0, true) +
      '<label class="alan" for="kt-deg">Değerlendirmem</label><textarea class="girdi" id="kt-deg" rows="4" placeholder="Kitap hakkında düşüncelerin…">' + esc(r.degerlendirme || "") + "</textarea>" +
      '<label class="alan" for="kt-not">Notlarım</label><textarea class="girdi" id="kt-not" rows="4" placeholder="Alıntılar, sayfa numaraları, tezine eklemek istediklerin…">' + esc(r.notlar || "") + "</textarea>" +
      '<div class="dugme-sira"><button class="dugme ana" id="kt-kaydet">Kaydet</button><button class="dugme" id="kt-cikar">Kitaplığımdan çıkar</button></div>' +
      '<p class="soluk kucuk">Son güncelleme: ' + esc(r.guncelleme || "") + "</p></div>";
    var puan = +r.puan || 0;
    yer.querySelectorAll(".kt-yildiz").forEach(function (y) {
      y.addEventListener("click", function () {
        var p = +y.getAttribute("data-puan"); puan = puan === p ? 0 : p;
        yer.querySelectorAll(".kt-yildiz").forEach(function (z) { var d = +z.getAttribute("data-puan") <= puan; z.classList.toggle("dolu", d); z.setAttribute("aria-pressed", String(d)); });
      });
    });
    var bs = document.getElementById("kt-baski");
    if (bs) bs.addEventListener("change", function () {
      var b = e.baskilar.filter(function (x) { return x.id === bs.value; })[0];
      if (b && b.sayfa) document.getElementById("kt-top").value = b.sayfa;
    });
    document.getElementById("kt-kaydet").addEventListener("click", function () {
      var ok = parseInt(document.getElementById("kt-oku").value, 10) || 0, top = parseInt(document.getElementById("kt-top").value, 10) || 0;
      if (top && ok > top) ok = top;
      var deg = {
        baslangic: document.getElementById("kt-bas").value, bitis: document.getElementById("kt-bit").value,
        okunan: ok || "", toplam: top || "", puan: puan, baski: bs ? bs.value : "",
        degerlendirme: document.getElementById("kt-deg").value.trim(), notlar: document.getElementById("kt-not").value.trim()
      };
      if (top && ok >= top && r.durum === "okuyorum") { deg.durum = "okudum"; if (!deg.bitis) deg.bitis = bugun(); S().bildir("Tebrikler, kitabı bitirdin"); }
      else S().bildir("Kaydedildi");
      kayitGuncelle(id, deg);
      kitapSayfa(id);
    });
    document.getElementById("kt-cikar").addEventListener("click", function () {
      if (!confirm("Bu kitabı ve notlarını kitaplığından çıkarmak istiyor musun?")) return;
      kayitSil(id); S().bildir("Kitaplığından çıkarıldı"); kitapSayfa(id);
    });
  }

  function profilSayfa() {
    var s = istatistik(), y = buYil();
    alan().innerHTML = ust("Okuma profilim") + hedefKart(s) +
      '<div class="kart"><label class="alan" for="kt-hedef">' + y + ' için okuma hedefim (kitap)</label><div class="kt-ikili"><input class="girdi" type="number" min="0" inputmode="numeric" id="kt-hedef" value="' + (s.hedef || "") + '"><button class="dugme ana" id="kt-hedef-kaydet">Kaydet</button></div></div>' +
      '<div class="kt-istatistik">' +
      [["Toplam okunan", s.okudum], ["Bu yıl okunan", s.buYil], ["Şu anda okunan", s.okuyorum], ["Okunmak istenen", s.istiyorum], ["Okunan sayfa", s.sayfa]].map(function (x) { return '<div class="kart"><b>' + x[1].toLocaleString("tr") + "</b><span>" + x[0] + "</span></div>"; }).join("") + "</div>" +
      '<div class="bolum"><h2>En çok okuduğum kuramcılar</h2>' + (s.enCok.length ? s.enCok.map(function (x) { return '<a class="kart kart-link kt-kuramci-satir" href="#/kutuphane/kuramci/' + x.k.id + '"><b>' + esc(x.k.ad) + '</b><span class="soluk kucuk">' + x.n + " kitap</span></a>"; }).join("") : '<p class="soluk">Okuduğun kitapları işaretledikçe burada görünecek.</p>') + "</div>" +
      '<div class="bolum"><h2>Yedekleme</h2><p class="soluk kucuk">Kitaplığın yalnızca bu cihazda saklanır. Telefon değiştirirken ya da tarayıcı verilerini silmeden önce yedek al.</p>' +
      '<div class="dugme-sira"><button class="dugme" id="kt-yedek-al">Yedek dosyası indir</button><button type="button" class="dugme" id="kt-yedek-sec">Yedekten geri yükle</button><input type="file" id="kt-yedek-yukle" accept="application/json,.json" hidden></div></div>';
    document.getElementById("kt-hedef-kaydet").addEventListener("click", function () {
      var k = kitaplik(); k.hedefler[y] = parseInt(document.getElementById("kt-hedef").value, 10) || 0; kitaplikYaz(k);
      S().bildir("Hedef kaydedildi"); profilSayfa();
    });
    document.getElementById("kt-yedek-al").addEventListener("click", function () {
      var blob = new Blob([JSON.stringify(kitaplik(), null, 1)], { type: "application/json" });
      var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "sosyoloji-kitapligim-" + bugun() + ".json";
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    });
    document.getElementById("kt-yedek-sec").addEventListener("click", function () { document.getElementById("kt-yedek-yukle").click(); });
    document.getElementById("kt-yedek-yukle").addEventListener("change", function (ev) {
      var f = ev.target.files[0]; if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        try {
          var veri = JSON.parse(rd.result);
          if (!veri || typeof veri.kayitlar !== "object") throw new Error();
          if (!confirm("Bu cihazdaki kitaplık yedekteki kayıtlarla birleştirilecek. Devam edilsin mi?")) return;
          var k = kitaplik();
          Object.keys(veri.kayitlar).forEach(function (id) {
            var a = k.kayitlar[id], b = veri.kayitlar[id];
            if (!a || String(b.guncelleme || "") >= String(a.guncelleme || "")) k.kayitlar[id] = b;
          });
          Object.keys(veri.hedefler || {}).forEach(function (yy) { k.hedefler[yy] = veri.hedefler[yy]; });
          kitaplikYaz(k); S().bildir("Yedek geri yüklendi"); profilSayfa();
        } catch (e) { S().bildir("Yedek dosyası okunamadı"); }
      };
      rd.readAsText(f);
    });
  }

  /* ---------- yönlendirme ---------- */
  window.KUTUPHANE = {
    yukle: yukle,
    katalog: function () { return KATALOG; },
    ciz: function (parcalar) {
      var bolum = (parcalar[1] || "").split("?")[0], arg = decodeURIComponent((parcalar[2] || "").split("?")[0]);
      yukleniyorCiz();
      yukle().then(function () {
        switch (bolum) {
          case "": anaSayfa(); break;
          case "kuramcilar": kuramcilarSayfa(); break;
          case "kuramci": kuramciSayfa(arg); break;
          case "kitaplar": kitaplarSayfa(); break;
          case "kitap": kitapSayfa(arg); break;
          case "raf": rafSayfa(DURUMLAR[arg] ? arg : "okudum"); break;
          case "yeni": yeniSayfa(); break;
          case "ceviri": ceviriSayfa(); break;
          case "profil": profilSayfa(); break;
          default: anaSayfa();
        }
        window.scrollTo(0, 0);
      }).catch(hataCiz);
    }
  };
})();
