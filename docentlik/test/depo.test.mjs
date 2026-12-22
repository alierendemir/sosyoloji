import { test } from "node:test";
import assert from "node:assert/strict";
import * as d from "../js/depo.js";

function sahteDepo(ilk) {
  const m = new Map(Object.entries(ilk || {}));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), _m: m };
}
const eskiVeri = JSON.stringify({ surum: 1, profil: { ad: "Deneme" }, kayitlar: [{ id: "a", tur: "makale" }, { id: "b", tur: "kitap" }] });

test("sürüm değişince asıl veri olduğu gibi kalır ve kopyası alınır", () => {
  const depo = sahteDepo({ "docentlik-defteri": eskiVeri });
  const r = d.surumKopyasiAl(depo, "1.2.0", "2026-12-22");
  assert.equal(r.alindi, true);
  assert.equal(depo.getItem(d.ANAHTAR), eskiVeri);
  const k = d.kopyaBilgisi(depo);
  assert.equal(k.kayitSayisi, 2);
  assert.equal(k.veri, eskiVeri);
  assert.equal(depo.getItem(d.SURUM_ANAHTARI), "1.2.0");
});

test("aynı sürümde ikinci kez kopya alınmaz", () => {
  const depo = sahteDepo({ "docentlik-defteri": eskiVeri });
  d.surumKopyasiAl(depo, "1.2.0", "2026-12-22");
  const r = d.surumKopyasiAl(depo, "1.2.0", "2026-12-23");
  assert.equal(r.alindi, false);
});

test("boş veri dolu kopyanın üstüne yazılmaz", () => {
  const depo = sahteDepo({ "docentlik-defteri": eskiVeri });
  d.surumKopyasiAl(depo, "1.2.0", "2026-12-22");
  depo.setItem(d.ANAHTAR, JSON.stringify({ surum: 1, profil: {}, kayitlar: [] }));
  d.surumKopyasiAl(depo, "1.3.0", "2027-01-10");
  assert.equal(d.kopyaBilgisi(depo).kayitSayisi, 2);
});

test("hiç veri yoksa kopya alınmaz, sürüm yazılır", () => {
  const depo = sahteDepo();
  const r = d.surumKopyasiAl(depo, "1.2.0", "2026-12-22");
  assert.equal(r.alindi, false);
  assert.equal(depo.getItem(d.ANAHTAR), null);
  assert.equal(d.kopyaBilgisi(depo), null);
});

test("geri yükleme şimdiki veriyi silmez, kopyayla yer değiştirir", () => {
  const depo = sahteDepo({ "docentlik-defteri": eskiVeri });
  d.surumKopyasiAl(depo, "1.2.0", "2026-12-22");
  const yeni = JSON.stringify({ surum: 1, profil: {}, kayitlar: [{ id: "c" }] });
  depo.setItem(d.ANAHTAR, yeni);
  assert.equal(d.kopyayiGeriYukle(depo, "2026-12-24"), true);
  assert.equal(depo.getItem(d.ANAHTAR), eskiVeri);
  assert.equal(d.kopyaBilgisi(depo).veri, yeni);
});

test("depolama hata verirse uygulama çökmez", () => {
  const depo = { getItem: () => { throw new Error("x"); }, setItem: () => { throw new Error("y"); } };
  assert.doesNotThrow(() => d.surumKopyasiAl(depo, "1.2.0", "2026-12-22"));
  assert.equal(d.kopyaBilgisi(depo), null);
});

test("yedek hatırlatması", () => {
  const depo = sahteDepo();
  assert.equal(d.yedekHatirlatmasi(depo, 3, "2026-12-22"), null);
  assert.deepEqual(d.yedekHatirlatmasi(depo, 6, "2026-12-22"), { hic: true });
  d.yedekAlindi(depo, "2026-12-01");
  assert.equal(d.yedekHatirlatmasi(depo, 6, "2026-12-22"), null);
  assert.deepEqual(d.yedekHatirlatmasi(depo, 6, "2027-01-15"), { hic: false, gun: 45 });
});

test("yedek dosyası yüklenmeden önce şimdiki veri saklanır", () => {
  const depo = sahteDepo({ "docentlik-defteri": eskiVeri });
  assert.equal(d.simdikiniSakla(depo, "2026-12-22", "yedek yüklenmeden önceki hâl"), true);
  assert.equal(d.kopyaBilgisi(depo).veri, eskiVeri);
});

test("tüm verileri sil kopyayı da siler", () => {
  const depo = sahteDepo({ "docentlik-defteri": eskiVeri });
  d.surumKopyasiAl(depo, "1.2.0", "2026-12-22");
  d.yedekAlindi(depo, "2026-12-22");
  d.hepsiniSil(depo);
  assert.equal(depo.getItem(d.ANAHTAR), null);
  assert.equal(d.kopyaBilgisi(depo), null);
  assert.equal(depo.getItem(d.YEDEK_ANAHTARI), null);
});
