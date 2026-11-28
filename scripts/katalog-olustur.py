#!/usr/bin/env python3
"""
Sosyoloji Kütüphanesi kataloğunu Open Library verisiyle oluşturur.

Kullanım:  python3 scripts/katalog-olustur.py
Çıktı:     app/data/kutuphane/katalog.json

Kurallar
- Bir eser kataloğa yalnızca Open Library'de aynı yazara ait bir kayıt bulunursa girer.
- Türkçe baskılar Open Library'deki Türkçe baskı kayıtlarından alınır. Yayınevi, yıl,
  ISBN ve sayfa sayısı kaynaktaki haliyle yazılır. Her baskıda kaynak bağlantısı ve
  doğrulama tarihi tutulur.
- Aynı ISBN'e sahip baskılar tek kayıt olarak tutulur.
- Elle düzeltilmiş kayıtlar (app/data/kutuphane/katalog.json içinde "elle": true) korunur.
"""
import json, re, sys, time, unicodedata, urllib.parse, urllib.request, datetime, os, runpy, subprocess

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CIKTI = os.path.join(KOK, "app", "data", "kutuphane", "katalog.json")
BUGUN = datetime.date.today().isoformat()
OL = "https://openlibrary.org"
UA = {"User-Agent": "SosyolojiCebimde/1.0 (catalog verification script)"}

tohum = runpy.run_path(os.path.join(KOK, "scripts", "kutuphane-tohum.py"))


def getir(yol, deneme=3):
    url = yol if yol.startswith("http") else OL + yol
    for i in range(deneme):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40) as r:
                return json.loads(r.read().decode("utf-8"))
        except Exception as e:
            if i == deneme - 1:
                print("  ! istek başarısız:", url, e, file=sys.stderr)
                return None
            time.sleep(2 + i * 3)
    return None


def sade(s):
    s = unicodedata.normalize("NFKD", str(s or "")).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"\(.*?\)", " ", s)
    s = re.sub(r"[^a-z0-9 ]+", " ", s)
    return re.sub(r"\s+", " ", s).strip()


DOLGU = {"the", "a", "an", "of", "and", "ve", "de", "la", "le", "les", "der", "die", "das", "des", "du", "un", "une", "il", "di", "ile", "bir", "in", "on", "uber", "zur", "zum", "et", "en"}


def kelimeler(s):
    return [k for k in sade(s).split() if k not in DOLGU and len(k) > 1]


def benzerlik(a, b):
    ka, kb = set(kelimeler(a)), set(kelimeler(b))
    if not ka or not kb:
        return 0.0
    return len(ka & kb) / min(len(ka), len(kb))


# Adı karışabilen yazarlar için Open Library yazar kayıtları elle sabitlenmiştir.
# (Örneğin "Sabahattin" araması Sabahattin Ali'yi, "Şerif Mardin" araması Arif Mardin'i de getirir.)
SABIT_ANAHTAR = {
    "sabahattin": ["OL173518A", "OL9896391A"],
    "mardin": ["OL4293100A", "OL2849234A", "OL28196A"],
    "ibnhaldun": ["OL173442A", "OL10790366A", "OL3113256A", "OL6017903A"],
    "kiray": ["OL4503008A", "OL3223976A", "OL97255A"],
    "boran": ["OL572215A", "OL4431485A"],
    "sezer": ["OL882117A"],
    "meric": ["OL176852A", "OL4543347A", "OL6070390A"],
    "berkes": ["OL60940A"],
    "gokalp": ["OL144191A", "OL7924562A", "OL6157468A"],
}


def yazar_anahtarlari(ad):
    """Open Library'de bu isimle birebir eşleşen yazar kayıtlarının anahtarları."""
    d = getir("/search/authors.json?" + urllib.parse.urlencode({"q": ad, "limit": 10}))
    if not d:
        return []
    hedef = sade(ad)
    soyad = hedef.split()[-1]
    sonuc = []
    for a in d.get("docs", []):
        n = sade(a.get("name", ""))
        alt = [sade(x) for x in a.get("alternate_names", []) or []]
        parca = n.split()
        if n == hedef or hedef in alt or (len(hedef.split()) > 1 and soyad == parca[-1:][0] if parca else False) and parca[0][:1] == hedef.split()[0][:1] and len(parca) <= len(hedef.split()) + 1 and a.get("work_count", 0) >= 3:
            sonuc.append((a.get("work_count", 0), a["key"]))
    sonuc.sort(reverse=True)
    return [k for _, k in sonuc[:4]]


def eser_dogrula(baslik, anahtarlar):
    temiz = re.sub(r"\(.*?\)", "", baslik).replace(", Cilt 1", "").strip()
    for anahtar in anahtarlar:
        d = getir("/search.json?" + urllib.parse.urlencode({"title": temiz, "author_key": anahtar, "fields": "key,title,first_publish_year,cover_i,edition_count", "limit": 5}))
        if d and d.get("docs"):
            en = max(d["docs"], key=lambda x: (benzerlik(temiz, x.get("title", "")), x.get("edition_count", 0)))
            if benzerlik(temiz, en.get("title", "")) >= 0.5:
                return en
    return None


def yil_bul(s):
    m = re.search(r"(1[5-9]\d\d|20\d\d)", str(s or ""))
    return int(m.group(1)) if m else None


def turkce_baskilar(anahtarlar):
    """Yazarın Open Library'deki Türkçe eserleri ve bu eserlerin Türkçe baskıları."""
    eserler = {}
    for anahtar in anahtarlar:
        d = getir("/search.json?" + urllib.parse.urlencode({"author_key": anahtar, "language": "tur", "fields": "key,title,first_publish_year,cover_i", "limit": 100}))
        for doc in (d or {}).get("docs", []):
            if doc["key"] in eserler:
                continue
            ed = getir(doc["key"] + "/editions.json?limit=60")
            baskilar = []
            for e in (ed or {}).get("entries", []):
                diller = [x.get("key", "") for x in e.get("languages", [])]
                if diller and "/languages/tur" not in diller:
                    continue
                if not diller:
                    continue
                isbn = (e.get("isbn_13") or e.get("isbn_10") or [None])[0]
                baskilar.append({
                    "ol": e.get("key"),
                    "ad": (e.get("title", "") + ((": " + e["subtitle"]) if e.get("subtitle") else "")).strip(),
                    "yayinevi": (e.get("publishers") or [None])[0],
                    "yil": yil_bul(e.get("publish_date")),
                    "isbn": isbn,
                    "sayfa": e.get("number_of_pages"),
                    "kapak": (e.get("covers") or [None])[0] if (e.get("covers") or [0])[0] and (e.get("covers") or [0])[0] > 0 else None,
                    "sorumluluk": e.get("by_statement"),
                })
            if baskilar:
                eserler[doc["key"]] = {"ad": doc.get("title", ""), "yil": doc.get("first_publish_year"), "kapak": doc.get("cover_i"), "baskilar": baskilar}
            time.sleep(0.3)
    return eserler


def eski_katalog():
    try:
        with open(CIKTI, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return None


def uygulama_kuramcilari():
    """app/data/kuramcilar.js ve kavramlar.js içeriğini node ile okur."""
    kod = ("global.window={};require('./app/data/kuramcilar.js');require('./app/data/kavramlar.js');"
           "process.stdout.write(JSON.stringify({kr:window.KURAMCILAR,kv:window.KAVRAMLAR}))")
    out = subprocess.run(["node", "-e", kod], cwd=KOK, capture_output=True, text=True, check=True).stdout
    return json.loads(out)


def kimlik(s):
    return re.sub(r"[^a-z0-9]+", "-", sade(s)).strip("-")[:60]


def main():
    uyg = uygulama_kuramcilari()
    kv_ad = {k["id"]: k["ad"] for k in uyg["kv"]}
    kr_uyg = {k["id"]: k for k in uyg["kr"]}

    profiller = []
    for kid, (grup, olad, ekler) in tohum["MEVCUT"].items():
        k = kr_uyg[kid]
        eserler = [(e["orijinal"], yil_bul(e["yil"]), None, e.get("tr") or None) for e in k["eserler"]] + ekler
        profiller.append(dict(id=kid, ad=k["ad"], yillar=k["yillar"], ulke=k["ulke"], grup=grup, ol=olad,
                              yaklasim=k["ekol"], biyografi=k["ozet"], kavramlar=[kv_ad.get(x, x) for x in k["kavramlar"]],
                              uygulamaSayfasi=True, eserler=eserler))
    for y in tohum["YENI"]:
        p = dict(y)
        p["uygulamaSayfasi"] = y["id"] in kr_uyg
        profiller.append(p)

    eski = eski_katalog() or {"eserler": []}
    elle = {e["id"]: e for e in eski.get("eserler", []) if e.get("elle")}

    eser_kayitlari = {}   # id -> kayıt
    ol_eser = {}          # OL work key -> eser id (tekrarları önlemek için)
    isbn_gor = set()
    rapor = []

    for p in profiller:
        print("•", p["ad"], flush=True)
        anahtarlar = SABIT_ANAHTAR.get(p["id"]) or yazar_anahtarlari(p["ol"])
        p["olYazar"] = anahtarlar
        if not anahtarlar:
            rapor.append(f"{p['ad']}: Open Library'de yazar kaydı bulunamadı")
        dogrulanan = 0
        for (ad, yil, dil, trad) in p["eserler"]:
            ol = eser_dogrula(ad, anahtarlar) if anahtarlar else None
            if not ol:
                rapor.append(f"{p['ad']}: '{ad}' Open Library'de bulunamadı, kataloğa eklenmedi")
                continue
            dogrulanan += 1
            if ol["key"] in ol_eser:   # ortak eser (ör. Dialektik der Aufklärung)
                kayit = eser_kayitlari[ol_eser[ol["key"]]]
                if p["id"] not in kayit["kuramcilar"]:
                    kayit["kuramcilar"].append(p["id"])
                continue
            eid = kimlik(p["id"] + "-" + ad)
            eser_kayitlari[eid] = {
                "id": eid, "kuramcilar": [p["id"]], "ad": re.sub(r"\s*\(.*?\)\s*$", "", ad).strip(), "dil": dil or "", "yil": yil,
                "trIpucu": trad, "trAd": None, "aciklama": "", "ol": ol["key"],
                "kapak": ol.get("cover_i"), "eslesme": True, "baskilar": [],
                "kaynak": {"ad": "Open Library", "url": OL + ol["key"]}, "dogrulama": BUGUN, "eklenme": BUGUN, "etiketler": [],
            }
            ol_eser[ol["key"]] = eid
            time.sleep(0.3)

        # Türkçe baskılar
        tr = turkce_baskilar(anahtarlar) if anahtarlar else {}
        kendi = [e for e in eser_kayitlari.values() if p["id"] in e["kuramcilar"]]
        for olk, t in tr.items():
            hedef = None
            if olk in ol_eser:
                hedef = eser_kayitlari[ol_eser[olk]]
            else:
                en, puan = None, 0
                for e in kendi:
                    s = max(benzerlik(t["ad"], e.get("trIpucu") or ""), benzerlik(t["ad"], e["ad"]))
                    if s > puan:
                        en, puan = e, s
                if en and puan >= 0.6:
                    hedef = en
            if hedef is None:
                # Türkçe yayımlanmış ama bir özgün esere bağlanamamış kitap
                eid = kimlik(p["id"] + "-tr-" + t["ad"])
                turk = p["grup"] == "turkiye"
                hedef = eser_kayitlari.setdefault(eid, {
                    "id": eid, "kuramcilar": [p["id"]], "ad": t["ad"], "dil": "tr" if turk else "", "yil": t["yil"] if turk else None,
                    "trIpucu": None, "trAd": t["ad"], "aciklama": "", "ol": olk, "kapak": t.get("kapak"),
                    "eslesme": turk, "baskilar": [], "kaynak": {"ad": "Open Library", "url": OL + olk},
                    "dogrulama": BUGUN, "eklenme": BUGUN, "etiketler": [],
                })
                ol_eser[olk] = eid
                kendi.append(hedef)
            for b in t["baskilar"]:
                anahtar = b["isbn"] or (b["ol"])
                if anahtar in isbn_gor:
                    continue
                isbn_gor.add(anahtar)
                hedef["baskilar"].append({
                    "id": kimlik(hedef["id"] + "-" + (b["isbn"] or b["ol"].split("/")[-1])),
                    "dil": "tr", "ad": b["ad"], "yayinevi": b["yayinevi"], "yil": b["yil"], "isbn": b["isbn"],
                    "sayfa": b["sayfa"], "kapak": b["kapak"], "sorumluluk": b["sorumluluk"],
                    "kaynak": {"ad": "Open Library", "url": OL + b["ol"]}, "dogrulama": BUGUN,
                })
        for e in kendi:
            if e["baskilar"]:
                e["baskilar"].sort(key=lambda b: (b["yil"] or 0), reverse=True)
                if not e["trAd"]:
                    e["trAd"] = e.get("trIpucu") or e["baskilar"][0]["ad"]
        print(f"   {dogrulanan}/{len(p['eserler'])} eser doğrulandı, {len(tr)} Türkçe eser kaydı", flush=True)

    # Elle düzeltilmiş kayıtları koru
    for eid, e in elle.items():
        eser_kayitlari[eid] = e
    eski_kr = {k["id"]: k for k in eski.get("kuramcilar", []) if k.get("elle")}
    profiller = [dict(eski_kr.pop(p["id"]), eserler=[]) if p["id"] in eski_kr else p for p in profiller] + list(eski_kr.values())

    for e in eser_kayitlari.values():
        e.pop("trIpucu", None)

    katalog = {
        "surum": 1,
        "olusturma": BUGUN,
        "kaynakNotu": "Eser ve baskı bilgileri Open Library kataloğundan alınmış ve her kayıtta kaynak bağlantısıyla birlikte tutulmuştur.",
        "gruplar": [{"id": g, "ad": a} for g, a in tohum["GRUPLAR"]],
        "kuramcilar": [{k: p.get(k) for k in ["id", "ad", "yillar", "ulke", "grup", "yaklasim", "biyografi", "kavramlar", "uygulamaSayfasi", "olYazar", "elle"] if p.get(k) is not None} for p in profiller],
        "eserler": sorted(eser_kayitlari.values(), key=lambda e: (e["kuramcilar"][0], e["yil"] or 9999)),
    }
    os.makedirs(os.path.dirname(CIKTI), exist_ok=True)
    with open(CIKTI, "w", encoding="utf-8") as f:
        json.dump(katalog, f, ensure_ascii=False, indent=1)
    with open(os.path.join(KOK, "scripts", "katalog-rapor.txt"), "w", encoding="utf-8") as f:
        f.write("\n".join(rapor) + "\n")
    print(f"\n{len(katalog['kuramcilar'])} kuramcı, {len(katalog['eserler'])} eser, "
          f"{sum(len(e['baskilar']) for e in katalog['eserler'])} Türkçe baskı yazıldı.")
    print(f"{len(rapor)} uyarı: scripts/katalog-rapor.txt")
    subprocess.run([sys.executable, os.path.join(KOK, "scripts", "katalog-duzenle.py")], check=True)


if __name__ == "__main__":
    main()
