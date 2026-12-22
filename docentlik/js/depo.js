/* Kayıtların güvenliği. Asıl veri her zaman "docentlik-defteri" anahtarında ve aynı biçimde durur.
   Bu dosya o anahtara yazmaz, yalnızca yanına ek anahtarlar koyar:
   - docentlik-defteri-onceki: uygulama yeni bir sürüme geçtiğinde asıl verinin dokunulmamış kopyası
   - docentlik-defteri-surum: verinin en son hangi uygulama sürümünde açıldığı
   - docentlik-defteri-son-yedek: kullanıcının en son yedek dosyası indirdiği gün */

export const ANAHTAR = "docentlik-defteri";
export const KOPYA_ANAHTARI = "docentlik-defteri-onceki";
export const SURUM_ANAHTARI = "docentlik-defteri-surum";
export const YEDEK_ANAHTARI = "docentlik-defteri-son-yedek";

function oku(depo, anahtar) {
  try { return depo.getItem(anahtar); } catch (e) { return null; }
}
function yaz(depo, anahtar, deger) {
  try { depo.setItem(anahtar, deger); return true; } catch (e) { return false; }
}

function kayitSayisi(ham) {
  try {
    const v = JSON.parse(ham);
    return v && Array.isArray(v.kayitlar) ? v.kayitlar.length : -1;
  } catch (e) { return -1; }
}

/* Uygulama sürümü değiştiyse asıl verinin kopyasını alır. Asıl veriye hiç dokunmaz.
   Boş ya da bozuk veri, var olan dolu bir kopyanın üstüne yazılmaz. */
export function surumKopyasiAl(depo, surum, tarih) {
  const onceki = oku(depo, SURUM_ANAHTARI);
  if (onceki === surum) return { alindi: false, neden: "ayni-surum" };
  const ham = oku(depo, ANAHTAR);
  const sayi = ham ? kayitSayisi(ham) : -1;
  let alindi = false;
  if (sayi > 0) {
    const eski = kopyaBilgisi(depo);
    if (!eski || eski.kayitSayisi <= sayi || eski.surum !== onceki) {
      alindi = yaz(depo, KOPYA_ANAHTARI, JSON.stringify({ tarih: tarih, surum: onceki || "1.1.0 ya da önceki", veri: ham }));
    }
  }
  yaz(depo, SURUM_ANAHTARI, surum);
  return { alindi: alindi, oncekiSurum: onceki, kayitSayisi: sayi };
}

export function kopyaBilgisi(depo) {
  const ham = oku(depo, KOPYA_ANAHTARI);
  if (!ham) return null;
  try {
    const k = JSON.parse(ham);
    const sayi = kayitSayisi(k.veri);
    if (sayi < 0) return null;
    return { tarih: k.tarih || "", surum: k.surum || "", kayitSayisi: sayi, veri: k.veri };
  } catch (e) { return null; }
}

/* Kopyayı asıl verinin yerine koyar. Şimdiki veri de silinmez, kopyayla yer değiştirir. */
export function kopyayiGeriYukle(depo, tarih) {
  const k = kopyaBilgisi(depo);
  if (!k) return false;
  const simdiki = oku(depo, ANAHTAR);
  if (!yaz(depo, ANAHTAR, k.veri)) return false;
  if (simdiki && kayitSayisi(simdiki) >= 0) yaz(depo, KOPYA_ANAHTARI, JSON.stringify({ tarih: tarih, surum: "geri yüklemeden önceki hâl", veri: simdiki }));
  return true;
}

/* Şimdiki veriyi, üstüne başka bir veri yazılmadan önce kopya olarak saklar (ör. yedek dosyası yüklenirken). */
export function simdikiniSakla(depo, tarih, etiket) {
  const ham = oku(depo, ANAHTAR);
  if (!ham || kayitSayisi(ham) <= 0) return false;
  return yaz(depo, KOPYA_ANAHTARI, JSON.stringify({ tarih: tarih, surum: etiket, veri: ham }));
}

/* "Tüm verileri sil" seçildiğinde kopyalar da silinir, çünkü kullanıcı verinin telefonda kalmamasını istemiştir. */
export function hepsiniSil(depo) {
  [ANAHTAR, KOPYA_ANAHTARI, YEDEK_ANAHTARI].forEach(function (k) { try { depo.removeItem(k); } catch (e) { /* yok sayılır */ } });
}

export function yedekAlindi(depo, tarih) { yaz(depo, YEDEK_ANAHTARI, tarih); }

/* En az 5 kayıt varsa ve 30 günden uzun süredir yedek indirilmediyse hatırlatma gösterilir. */
export function yedekHatirlatmasi(depo, kayitSayisi, bugun) {
  if (kayitSayisi < 5) return null;
  const son = oku(depo, YEDEK_ANAHTARI);
  if (!son) return { hic: true };
  const gun = Math.floor((Date.parse(bugun) - Date.parse(son)) / 86400000);
  return gun > 30 ? { hic: false, gun: gun } : null;
}
