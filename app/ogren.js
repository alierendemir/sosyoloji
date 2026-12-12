/*
  Öğrenme araçları: aralıklı tekrar, ders paketleri ve kavram haritası.
  Tüm kayıtlar yalnızca bu cihazdaki tarayıcı belleğinde (localStorage) tutulur.
  Bu dosya app.js'ten önce yüklenir. Sayfalar çizilirken window.SC üzerinden app.js'teki yardımcıları kullanır.
*/
(function () {
  "use strict";

  function S() { return window.SC; }
  function alan() { return document.getElementById("icerik"); }
  function ilkCumle(s) { var m = String(s).match(/^.*?[.!?](\s|$)/); return m ? m[0].trim() : String(s); }

  /* ================= Aralıklı tekrar ================= */
  // Yanlış yapılan konu 1 gün sonra sorulur. Doğru bilindikçe 3 ve 7 gün sonra yeniden gelir, sonra listeden çıkar.
  var ARALIK = [1, 3, 7];
  function iki(n) { return (n < 10 ? "0" : "") + n; }
  function tarihYaz(d) { return d.getFullYear() + "-" + iki(d.getMonth() + 1) + "-" + iki(d.getDate()); }
  function bugun() { return tarihYaz(new Date()); }
  function gunSonra(n) { var d = new Date(); d.setDate(d.getDate() + n); return tarihYaz(d); }
  var AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
  function tarihOku(t) {
    if (t === bugun()) return "bugün";
    if (t === gunSonra(1)) return "yarın";
    var p = t.split("-"); return +p[2] + " " + AYLAR[+p[1] - 1];
  }

  function kayitlar() { var t = S().oku("tekrar", {}); return t && typeof t === "object" ? t : {}; }
  function konuBul(anahtar) {
    var sc = S(), p = anahtar.split(":"), tur = p[0], id = p.slice(1).join(":");
    if (tur === "k" && sc.kavramById[id]) return { tur: "kavram", id: id, ad: sc.kavramById[id].ad, link: "#/kavram/" + id };
    if (tur === "q" && sc.kuramciById[id]) return { tur: "kuramci", id: id, ad: sc.kuramciById[id].ad, link: "#/kuramci/" + id };
    return null;
  }
  function anahtar(konu) { return (konu.tur === "kavram" ? "k:" : "q:") + konu.id; }

  function tekrarKaydet(konu, dogru) {
    if (!konu || !konu.id) return;
    var t = kayitlar(), a = anahtar(konu), r = t[a];
    if (!dogru) {
      t[a] = { kutu: 1, tarih: gunSonra(ARALIK[0]), yanlis: ((r && r.yanlis) || 0) + 1 };
    } else if (r && r.tarih <= bugun()) {
      if (r.kutu >= ARALIK.length) delete t[a];
      else { r.kutu++; r.tarih = gunSonra(ARALIK[r.kutu - 1]); }
    } else return;
    S().yaz("tekrar", t);
  }
  function tekrarDurum() {
    var t = kayitlar(), b = bugun(), bugunku = [], sonraki = [];
    Object.keys(t).forEach(function (a) {
      var k = konuBul(a); if (!k || !t[a] || !t[a].tarih) return;
      var x = { anahtar: a, konu: k, kayit: t[a] };
      if (t[a].tarih <= b) bugunku.push(x); else sonraki.push(x);
    });
    sonraki.sort(function (x, y) { return x.kayit.tarih < y.kayit.tarih ? -1 : x.kayit.tarih > y.kayit.tarih ? 1 : 0; });
    return { bugun: bugunku, sonraki: sonraki };
  }

  function anaSayfaBlok() {
    var d = tekrarDurum(), e = S().esc;
    var metin;
    if (d.bugun.length) metin = '<h3 style="margin-top:4px">' + d.bugun.length + " konu seni bekliyor</h3>" +
      '<p class="kucuk" style="margin:0">' + e(d.bugun.slice(0, 4).map(function (x) { return x.konu.ad; }).join(", ")) + (d.bugun.length > 4 ? " ve diğerleri" : "") + "</p>";
    else if (d.sonraki.length) metin = '<h3 style="margin-top:4px">Bugün tekrar yok</h3><p class="kucuk" style="margin:0">Sıradaki tekrar ' + e(tarihOku(d.sonraki[0].kayit.tarih)) + " · " + d.sonraki.length + " konu</p>";
    else metin = '<h3 style="margin-top:4px">Tekrar listen boş</h3><p class="kucuk" style="margin:0">Testlerde yanlış yaptığın kavram ve kuramcılar birkaç gün sonra yeniden sorulmak üzere burada birikir.</p>';
    return '<div class="bolum"><h2>Bugün tekrar edilecekler</h2><a class="kart kart-link' + (d.bugun.length ? " tekrar-var" : "") + '" href="#/tekrar"><div class="soluk kucuk">🔁 Aralıklı tekrar</div>' + metin + "</a></div>";
  }

  function tekrarSayfa() {
    var sc = S(), e = sc.esc, d = tekrarDurum();
    function satir(x, tarihli) {
      return '<a class="kart kart-link" href="' + x.konu.link + '"><h3>' + e(x.konu.ad) + '</h3><div class="soluk kucuk">' +
        (x.konu.tur === "kavram" ? "Kavram" : "Kuramcı") + " · " + x.kayit.kutu + ". tekrar" + (tarihli ? " · " + e(tarihOku(x.kayit.tarih)) : "") + "</div></a>";
    }
    alan().innerHTML = "<h1>Bugün tekrar edilecekler</h1>" +
      '<p class="soluk">Testlerde yanlış yaptığın konular ertesi gün yeniden sorulur. Doğru bildikçe 3 ve 7 gün sonra tekrar gelir, üç kez doğru bildiğinde listeden çıkar. Bu kayıtlar yalnızca bu cihazda tutulur.</p>' +
      (d.bugun.length
        ? '<button class="dugme ana" id="tekrar-basla">Tekrar testini başlat (' + Math.min(d.bugun.length, 15) + " soru)</button>" +
          '<div class="bolum"><h2>Bugün</h2>' + d.bugun.map(function (x) { return satir(x, false); }).join("") + "</div>"
        : '<p class="bos">Bugün tekrar edilecek konu yok.' + (d.sonraki.length ? "" : ' Kısa testi çözerek başlayabilirsin.') + "</p>" +
          '<div class="dugme-sira"><a class="dugme ana" href="#/test">Kısa teste git</a><a class="dugme" href="#/paketler">Ders paketleri</a></div>') +
      (d.sonraki.length ? '<div class="bolum"><h2>Sıradakiler</h2>' + d.sonraki.map(function (x) { return satir(x, true); }).join("") + "</div>" : "") +
      (d.bugun.length || d.sonraki.length ? '<div class="bolum"><button class="dugme" id="tekrar-temizle">Tekrar listesini temizle</button></div>' : "");
    var b = document.getElementById("tekrar-basla");
    if (b) b.addEventListener("click", function () {
      var sorular = [];
      sc.karistir(d.bugun).slice(0, 15).forEach(function (x) {
        var f = {}; f[x.konu.tur === "kavram" ? "kavramlar" : "kuramcilar"] = [x.konu.id];
        var s = sc.soruUret(f, 1)[0]; if (s) sorular.push(s);
      });
      if (!sorular.length) { sc.bildir("Bu konular için soru üretilemedi"); return; }
      sc.testBaslat(sorular, "tekrar");
    });
    var t = document.getElementById("tekrar-temizle");
    if (t) t.addEventListener("click", function () {
      if (!window.confirm("Tekrar listesindeki bütün konular silinsin mi?")) return;
      sc.yaz("tekrar", {}); sc.bildir("Tekrar listesi temizlendi"); tekrarSayfa();
    });
  }

  /* ================= Ders paketleri ================= */
  function paketler() { return window.PAKETLER || []; }
  function gecerli(liste, sozluk) {
    var gor = {};
    return (liste || []).filter(function (id) { if (!sozluk[id] || gor[id]) return false; gor[id] = 1; return true; });
  }
  function sorguOku(s) {
    var o = {};
    String(s || "").split("&").forEach(function (p) {
      if (!p) return; var i = p.indexOf("=");
      var k = i === -1 ? p : p.slice(0, i), v = i === -1 ? "" : p.slice(i + 1);
      try { o[decodeURIComponent(k)] = decodeURIComponent(v.replace(/\+/g, " ")); } catch (er) { /* bozuk bağlantı */ }
    });
    return o;
  }
  // "degisim" ya da "ozel?ad=...&q=a,b&k=c,d"
  function paketCoz(parca) {
    var sc = S(), soru = String(parca || "").split("?"), id = soru[0];
    var ham = null;
    if (id === "ozel") {
      var q = sorguOku(soru.slice(1).join("?"));
      ham = { id: "ozel", ad: (q.ad || "Kendi paketim").slice(0, 80), aciklama: "", ozel: true,
        kuramcilar: (q.q || "").split(","), kavramlar: (q.k || "").split(",") };
    } else {
      paketler().forEach(function (p) { if (p.id === id) ham = p; });
    }
    if (!ham) return null;
    var p = { id: ham.id, ad: ham.ad, aciklama: ham.aciklama, ozel: !!ham.ozel,
      kuramcilar: gecerli(ham.kuramcilar, sc.kuramciById), kavramlar: gecerli(ham.kavramlar, sc.kavramById) };
    if (!p.kuramcilar.length && !p.kavramlar.length) return null;
    return p;
  }
  function paketYolu(p) {
    if (!p.ozel) return "paket/" + p.id;
    return "paket/ozel?ad=" + encodeURIComponent(p.ad) + "&q=" + p.kuramcilar.join(",") + "&k=" + p.kavramlar.join(",");
  }
  function tamAdres(yol) { return location.origin + location.pathname + "#/" + yol; }
  function paylas(baslik, yol) {
    var url = tamAdres(yol), sc = S();
    if (navigator.share) navigator.share({ title: baslik + " · Sosyoloji Cebimde", text: baslik + " ders paketi", url: url }).catch(function () {});
    else sc.kopyala(url);
  }

  function paketlerSayfa() {
    var e = S().esc;
    alan().innerHTML = "<h1>Ders paketleri</h1>" +
      '<p class="soluk">Bir dersin kuramcılarını, kavramlarını ve testini tek bağlantıda topla. Paket bağlantısını sınıf arkadaşlarınla paylaşabilirsin.</p>' +
      paketler().map(function (p) {
        var g = paketCoz(p.id); if (!g) return "";
        return '<a class="kart kart-link" href="#/paket/' + e(p.id) + '"><h3>' + e(p.ad) + '</h3><div class="soluk kucuk">' + g.kuramcilar.length + " kuramcı · " + g.kavramlar.length + ' kavram</div><p class="kucuk" style="margin:6px 0 0">' + e(p.aciklama) + "</p></a>";
      }).join("") +
      '<div class="bolum"><h2>Kendi paketini oluştur</h2><p class="soluk kucuk">Dersinin içeriğine uygun kuramcı ve kavramları seç, paylaşılabilir bir bağlantı oluştur.</p><a class="dugme ana" href="#/paket-olustur">Paket oluştur</a></div>';
  }

  function paketSayfa(parca) {
    var sc = S(), e = sc.esc, p = paketCoz(parca);
    if (!p) { alan().innerHTML = '<p class="bos">Bu paket bulunamadı ya da bağlantısı eksik. <a href="#/paketler">Ders paketlerine dön</a></p>'; return; }
    var kr = p.kuramcilar.map(function (id) { return sc.kuramciById[id]; });
    var kv = p.kavramlar.map(function (id) { return sc.kavramById[id]; });
    var mk = sc.MK.filter(function (m) { return m.kuramci.some(function (x) { return p.kuramcilar.indexOf(x) !== -1; }); });
    var soruSayisi = Math.min(10, sc.soruUret({ kuramcilar: p.kuramcilar, kavramlar: p.kavramlar }, 999).length);
    alan().innerHTML = '<a class="geri" href="#/paketler">← Ders paketleri</a>' +
      '<div class="soluk kucuk">' + (p.ozel ? "Kişisel ders paketi" : "Ders paketi") + "</div><h1>" + e(p.ad) + "</h1>" +
      (p.aciklama ? '<p class="soluk">' + e(p.aciklama) + "</p>" : "") +
      '<p class="kucuk">' + kr.length + " kuramcı · " + kv.length + " kavram · " + mk.length + " Türkçe makale</p>" +
      '<div class="dugme-sira">' +
      (soruSayisi ? '<button class="dugme ana" id="paket-test">Paket testi (' + soruSayisi + " soru)</button>" : "") +
      '<a class="dugme" href="#/harita/' + e(paketYolu(p)) + '">Kavram haritası</a>' +
      '<button class="dugme" id="paket-paylas">Bağlantıyı paylaş</button></div>' +
      (kr.length ? '<div class="bolum"><h2>Kuramcılar</h2>' + kr.map(sc.kuramciKart).join("") + "</div>" : "") +
      (kv.length ? '<div class="bolum"><h2>Kavramlar</h2>' + kv.map(sc.kavramKart).join("") + "</div>" : "") +
      (mk.length ? '<details class="akordeon"><summary>Türkçe makaleler (' + mk.length + ")</summary><div>" + mk.map(sc.makaleKart).join("") + "</div></details>" : "") +
      '<p class="soluk kucuk">Paket testinde yanlış yaptığın konular tekrar listene eklenir.</p>';
    var t = document.getElementById("paket-test");
    if (t) t.addEventListener("click", function () {
      sc.testBaslat(sc.soruUret({ kuramcilar: p.kuramcilar, kavramlar: p.kavramlar }, 10), "paket", p.ad);
    });
    document.getElementById("paket-paylas").addEventListener("click", function () { paylas(p.ad, paketYolu(p)); });
  }

  function paketOlusturSayfa() {
    var sc = S(), e = sc.esc;
    var kr = sc.KR.slice().sort(function (a, b) { return a.ad.localeCompare(b.ad, "tr"); });
    var kv = sc.KV.slice().sort(function (a, b) { return a.ad.localeCompare(b.ad, "tr"); });
    function kutu(tur, x, alt) {
      return '<label class="secim-satir" data-ara="' + e(sc.sadelestir(x.ad + " " + alt)) + '"><input type="checkbox" data-tur="' + tur + '" value="' + e(x.id) + '"><span>' + e(x.ad) + '<span class="soluk kucuk"> · ' + e(alt) + "</span></span></label>";
    }
    alan().innerHTML = '<a class="geri" href="#/paketler">← Ders paketleri</a><h1>Paket oluştur</h1>' +
      '<p class="soluk">Seçtiklerin bağlantının içine yazılır. Herhangi bir sunucuya gönderilmez.</p>' +
      '<label class="alan" for="po-ad">Paketin adı</label><input class="girdi" id="po-ad" maxlength="80" placeholder="Örneğin: Kent Sosyolojisi vize">' +
      '<label class="alan" for="po-ara">Listede ara</label><input class="girdi" id="po-ara" type="search" placeholder="Kuramcı ya da kavram ara…">' +
      '<fieldset class="secim-liste"><legend>Kuramcılar</legend>' + kr.map(function (x) { return kutu("q", x, x.ekol); }).join("") + "</fieldset>" +
      '<fieldset class="secim-liste"><legend>Kavramlar</legend>' + kv.map(function (x) { return kutu("k", x, x.alan); }).join("") + "</fieldset>" +
      '<div class="po-alt"><p class="kucuk" id="po-ozet" aria-live="polite">Henüz seçim yapılmadı.</p>' +
      '<div class="dugme-sira"><button class="dugme ana" id="po-ac" disabled>Paketi aç</button><button class="dugme" id="po-paylas" disabled>Bağlantıyı paylaş</button></div></div>';
    var adEl = document.getElementById("po-ad"), ara = document.getElementById("po-ara");
    function secim() {
      var q = [], k = [];
      document.querySelectorAll(".secim-liste input:checked").forEach(function (c) { (c.getAttribute("data-tur") === "q" ? q : k).push(c.value); });
      return { id: "ozel", ozel: true, ad: adEl.value.trim() || "Kendi paketim", kuramcilar: q, kavramlar: k };
    }
    function guncelle() {
      var p = secim(), bos = !p.kuramcilar.length && !p.kavramlar.length;
      document.getElementById("po-ozet").textContent = bos ? "Henüz seçim yapılmadı." : p.kuramcilar.length + " kuramcı ve " + p.kavramlar.length + " kavram seçildi.";
      document.getElementById("po-ac").disabled = bos; document.getElementById("po-paylas").disabled = bos;
    }
    document.querySelectorAll(".secim-liste input").forEach(function (c) { c.addEventListener("change", guncelle); });
    adEl.addEventListener("input", guncelle);
    ara.addEventListener("input", function () {
      var q = sc.sadelestir(ara.value.trim());
      document.querySelectorAll(".secim-satir").forEach(function (l) { l.hidden = !!q && l.getAttribute("data-ara").indexOf(q) === -1; });
    });
    document.getElementById("po-ac").addEventListener("click", function () { location.hash = "#/" + paketYolu(secim()); });
    document.getElementById("po-paylas").addEventListener("click", function () { var p = secim(); paylas(p.ad, paketYolu(p)); });
  }

  /* ================= Kavram haritası ================= */
  function dugumAnahtar(tur, id) { return (tur === "kavram" ? "k:" : "q:") + id; }
  function agKur() {
    var sc = S(), komsu = {};
    function ekle(a, b) {
      if (a === b) return;
      (komsu[a] = komsu[a] || {})[b] = 1; (komsu[b] = komsu[b] || {})[a] = 1;
    }
    sc.KV.forEach(function (k) {
      var a = "k:" + k.id; komsu[a] = komsu[a] || {};
      k.kuramci.forEach(function (q) { if (sc.kuramciById[q]) ekle(a, "q:" + q); });
      (k.iliskili || []).forEach(function (x) { if (sc.kavramById[x]) ekle(a, "k:" + x); });
    });
    sc.KR.forEach(function (q) {
      var a = "q:" + q.id; komsu[a] = komsu[a] || {};
      (q.kavramlar || []).forEach(function (x) { if (sc.kavramById[x]) ekle(a, "k:" + x); });
    });
    return komsu;
  }
  function dugumBilgi(a) {
    var sc = S(), id = a.slice(2);
    if (a.charAt(0) === "k") { var k = sc.kavramById[id]; return k ? { a: a, tur: "kavram", id: id, ad: k.ad.split(" (")[0], tamAd: k.ad, ozet: ilkCumle(k.tanim), sayfa: "#/kavram/" + id } : null; }
    var q = sc.kuramciById[id]; return q ? { a: a, tur: "kuramci", id: id, ad: q.ad, tamAd: q.ad, ozet: q.yillar + " · " + q.ekol, sayfa: "#/kuramci/" + id } : null;
  }
  function satirlar(ad, uzun) {
    var kelime = String(ad).split(/\s+/), s = [], cur = "";
    kelime.forEach(function (w) {
      if (!cur) cur = w; else if ((cur + " " + w).length <= uzun) cur += " " + w; else { s.push(cur); cur = w; }
    });
    if (cur) s.push(cur);
    if (s.length > 2) { s = s.slice(0, 2); s[1] = s[1].slice(0, uzun - 1) + "…"; }
    return s;
  }
  function dugumSvg(d, x, y, r, merkez, hedef, boyut, ustte) {
    var e = S().esc, sat = satirlar(d.ad, merkez ? 16 : 13), fs = boyut || 11;
    var altta = !ustte;
    var ty = merkez ? r + fs + 2 : r + fs;
    var etiket = d.tamAd + ", " + (d.tur === "kavram" ? "kavram" : "kuramcı") + (merkez ? ". Sayfasını aç" : ". Haritanın merkezine al");
    return '<a class="dugum ' + (d.tur === "kavram" ? "d-kavram" : "d-kuramci") + (merkez ? " merkez" : "") + '" href="' + e(hedef) + '" aria-label="' + e(etiket) + '">' +
      '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + r + '"></circle>' +
      '<text x="' + x.toFixed(1) + '" y="' + (y + (altta ? ty : -r - 6 - (sat.length - 1) * (fs + 1))).toFixed(1) + '" font-size="' + fs + '">' +
      sat.map(function (s, i) { return '<tspan x="' + x.toFixed(1) + '" dy="' + (i ? fs + 1 : 0) + '">' + e(s) + "</tspan>"; }).join("") + "</text></a>";
  }

  // Bir düğümü merkeze alan yakın çevre haritası
  function egoHarita(merkezA) {
    var ag = agKur(), m = dugumBilgi(merkezA);
    if (!m || !ag[merkezA]) return null;
    var komsular = Object.keys(ag[merkezA]).map(dugumBilgi).filter(Boolean)
      .sort(function (x, y) { return x.tur === y.tur ? x.ad.localeCompare(y.ad, "tr") : x.tur === "kuramci" ? -1 : 1; });
    var n = komsular.length, W = n > 10 ? 400 : 360, C = W / 2;
    var R = n > 10 ? 150 : 120, cizgi = "", dugumler = "";
    var konum = {};
    komsular.forEach(function (d, i) {
      var aci = -Math.PI / 2 + (2 * Math.PI * i) / Math.max(n, 1);
      var r = n > 12 && i % 2 ? R - 32 : R;
      konum[d.a] = { x: C + r * Math.cos(aci), y: C + r * Math.sin(aci) };
    });
    // komşular arasındaki bağlar
    komsular.forEach(function (d, i) {
      komsular.slice(i + 1).forEach(function (f) {
        if (ag[d.a] && ag[d.a][f.a]) cizgi += '<line class="ikincil" x1="' + konum[d.a].x.toFixed(1) + '" y1="' + konum[d.a].y.toFixed(1) + '" x2="' + konum[f.a].x.toFixed(1) + '" y2="' + konum[f.a].y.toFixed(1) + '"></line>';
      });
    });
    komsular.forEach(function (d) {
      cizgi += '<line x1="' + C + '" y1="' + C + '" x2="' + konum[d.a].x.toFixed(1) + '" y2="' + konum[d.a].y.toFixed(1) + '"></line>';
      dugumler += dugumSvg(d, konum[d.a].x, konum[d.a].y, 9, false, "#/harita/" + d.tur + "/" + d.id, 11, konum[d.a].y < C - 1);
    });
    dugumler += dugumSvg(m, C, C, 16, true, m.sayfa, 12);
    return { merkez: m, komsular: komsular, svg: svgSar(W, W + 20, cizgi + dugumler, m.tamAd + " çevresindeki kavram ve kuramcılar") };
  }
  function svgSar(w, h, ic, baslik) {
    var e = S().esc;
    return '<svg class="harita-svg" viewBox="-10 -10 ' + (w + 20) + " " + (h + 20) + '" role="group" aria-label="' + e(baslik) + '">' + ic + "</svg>";
  }

  // Bir paketin bütün kuramcı ve kavramlarını gösteren ağ
  function paketHarita(p) {
    var ag = agKur();
    var q = p.kuramcilar.map(function (id) { return dugumBilgi("q:" + id); }).filter(Boolean);
    var k = p.kavramlar.map(function (id) { return dugumBilgi("k:" + id); }).filter(Boolean);
    var W = 420, C = W / 2, konum = {}, cizgi = "", dugumler = "";
    function halka(liste, r, kayma) {
      liste.forEach(function (d, i) {
        var aci = -Math.PI / 2 + kayma + (2 * Math.PI * i) / Math.max(liste.length, 1);
        konum[d.a] = { x: C + r * Math.cos(aci), y: C + r * Math.sin(aci) };
      });
    }
    halka(q, q.length > 1 ? 82 : 0, 0);
    halka(k, 175, Math.PI / Math.max(k.length, 1));
    var hepsi = q.concat(k);
    hepsi.forEach(function (d, i) {
      hepsi.slice(i + 1).forEach(function (f) {
        if (ag[d.a] && ag[d.a][f.a]) cizgi += '<line class="' + (d.tur === f.tur ? "ikincil" : "") + '" x1="' + konum[d.a].x.toFixed(1) + '" y1="' + konum[d.a].y.toFixed(1) + '" x2="' + konum[f.a].x.toFixed(1) + '" y2="' + konum[f.a].y.toFixed(1) + '"></line>';
      });
    });
    hepsi.forEach(function (d) { dugumler += dugumSvg(d, konum[d.a].x, konum[d.a].y, d.tur === "kuramci" ? 9 : 7, false, "#/harita/" + d.tur + "/" + d.id, 10, konum[d.a].y < C - 1); });
    return { dugumler: hepsi, ag: ag, svg: svgSar(W, W + 10, cizgi + dugumler, p.ad + " paketinin kavram haritası") };
  }

  function lejant() {
    return '<div class="harita-lejant kucuk soluk" aria-hidden="true"><span><i class="nokta d-kuramci-n"></i>Kuramcı</span><span><i class="nokta d-kavram-n"></i>Kavram</span><span>Bir noktaya dokununca harita onun çevresine geçer</span></div>';
  }
  function secici(seciliA) {
    var sc = S(), e = sc.esc;
    var kv = sc.KV.slice().sort(function (a, b) { return a.ad.localeCompare(b.ad, "tr"); });
    var kr = sc.KR.slice().sort(function (a, b) { return a.ad.localeCompare(b.ad, "tr"); });
    return '<label class="alan" for="harita-sec">Haritanın merkezi</label><select class="girdi" id="harita-sec">' +
      '<optgroup label="Kavramlar">' + kv.map(function (k) { var a = "k:" + k.id; return '<option value="kavram/' + e(k.id) + '"' + (a === seciliA ? " selected" : "") + ">" + e(k.ad) + "</option>"; }).join("") + "</optgroup>" +
      '<optgroup label="Kuramcılar">' + kr.map(function (k) { var a = "q:" + k.id; return '<option value="kuramci/' + e(k.id) + '"' + (a === seciliA ? " selected" : "") + ">" + e(k.ad) + "</option>"; }).join("") + "</optgroup></select>";
  }
  function seciciBagla() {
    var s = document.getElementById("harita-sec");
    if (s) s.addEventListener("change", function () { location.hash = "#/harita/" + s.value; });
  }

  function haritaSayfa(p) {
    var sc = S(), e = sc.esc;
    var tur = p[1] || "", parca = p.slice(2).join("/");
    if (tur === "paket") {
      var pk = paketCoz(parca);
      if (!pk) { alan().innerHTML = '<p class="bos">Bu paket bulunamadı. <a href="#/harita">Kavram haritasına dön</a></p>'; return; }
      var ph = paketHarita(pk);
      alan().innerHTML = '<a class="geri" href="#/' + e(paketYolu(pk)) + '">← ' + e(pk.ad) + "</a><h1>Kavram haritası</h1>" +
        '<p class="soluk">' + e(pk.ad) + " paketindeki kuramcılar iç halkada, kavramlar dış halkada yer alıyor. Çizgiler kavramla kuramcısı ve birbiriyle ilişkili kavramlar arasındaki bağları gösteriyor.</p>" +
        lejant() + '<div class="harita">' + ph.svg + "</div>" +
        '<details class="akordeon"><summary>Bağlantıları liste olarak gör</summary><div>' + ph.dugumler.map(function (d) {
          var baglar = Object.keys(ph.ag[d.a] || {}).filter(function (x) { return ph.dugumler.some(function (y) { return y.a === x; }); }).map(dugumBilgi).filter(Boolean);
          return '<p class="kucuk"><a href="#/harita/' + d.tur + "/" + e(d.id) + '"><b>' + e(d.tamAd) + "</b></a>" + (baglar.length ? ": " + e(baglar.map(function (b) { return b.ad; }).join(", ")) : ": paket içinde doğrudan bağı yok") + "</p>";
        }).join("") + "</div></details>";
      return;
    }
    var merkezA;
    if ((tur === "kavram" || tur === "kuramci") && parca) merkezA = dugumAnahtar(tur, decodeURIComponent(parca));
    else {
      var gk = sc.gununKavrami ? sc.gununKavrami() : sc.KV[0];
      merkezA = "k:" + gk.id;
    }
    var h = egoHarita(merkezA);
    if (!h) { alan().innerHTML = '<p class="bos">Bu kavram ya da kuramcı haritada bulunamadı. <a href="#/harita">Kavram haritasına dön</a></p>'; return; }
    var kurList = h.komsular.filter(function (d) { return d.tur === "kuramci"; });
    var kavList = h.komsular.filter(function (d) { return d.tur === "kavram"; });
    function liste(l) { return l.map(function (d) { return '<a class="etiket" href="#/harita/' + d.tur + "/" + e(d.id) + '">' + e(d.ad) + "</a>"; }).join(""); }
    alan().innerHTML = "<h1>Kavram haritası</h1>" +
      '<p class="soluk">Kavramlarla kuramcılar arasındaki ilişkiler. Bir noktaya dokunarak haritada gezinebilir, ortadaki noktaya dokunarak sayfasını açabilirsin.</p>' +
      secici(merkezA) + lejant() +
      '<div class="harita">' + h.svg + "</div>" +
      '<div class="kart"><div class="soluk kucuk">' + (h.merkez.tur === "kavram" ? "Kavram" : "Kuramcı") + "</div><h3>" + e(h.merkez.tamAd) + '</h3><p class="kucuk" style="margin:4px 0 8px">' + e(h.merkez.ozet) + "</p>" +
      '<a class="dugme" href="' + e(h.merkez.sayfa) + '">Sayfasını aç</a></div>' +
      (kurList.length ? '<div class="bolum"><h2>Bağlı kuramcılar</h2>' + liste(kurList) + "</div>" : "") +
      (kavList.length ? '<div class="bolum"><h2>Bağlı kavramlar</h2>' + liste(kavList) + "</div>" : "") +
      '<div class="bolum"><h2>Ders paketine göre</h2>' + paketler().map(function (pk) { return '<a class="etiket" href="#/harita/paket/' + e(pk.id) + '">' + e(pk.ad) + "</a>"; }).join("") + "</div>";
    seciciBagla();
  }

  /* ================= dışa açılanlar ================= */
  window.OGREN = {
    tekrarKaydet: tekrarKaydet,
    tekrarDurum: tekrarDurum,
    anaSayfaBlok: anaSayfaBlok,
    paketCoz: paketCoz,
    sayfalar: {
      tekrar: { menu: "oyun", ciz: function () { tekrarSayfa(); } },
      paketler: { menu: "ana", ciz: function () { paketlerSayfa(); } },
      paket: { menu: "ana", ciz: function (p) { paketSayfa(p.slice(1).join("/")); } },
      "paket-olustur": { menu: "ana", ciz: function () { paketOlusturSayfa(); } },
      harita: { menu: "kavram", ciz: function (p) { haritaSayfa(p); } }
    }
  };
})();
