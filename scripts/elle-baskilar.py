#!/usr/bin/env python3
"""
Open Library'de bulunmayan ama başka bir kaynaktan doğrulanmış Türkçe baskıları kataloğa ekler.
Her kayıt, künyenin doğrulandığı kaynağın bağlantısını taşır. Eklenen eserler "elle": true ile
işaretlenir ve katalog yeniden üretildiğinde korunur.

Kullanım: python3 scripts/elle-baskilar.py
"""
import json, os, re, unicodedata

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
YOL = os.path.join(KOK, "app", "data", "kutuphane", "katalog.json")

BASKILAR = [
    {
        "kuramci": "goffman", "eser": "presentation of self in everyday life",
        "trAd": "Günlük Yaşamda Benliğin Sunumu",
        "baski": {"dil": "tr", "ad": "Günlük Yaşamda Benliğin Sunumu", "yayinevi": "Metis Yayınları", "yil": 2021, "isbn": "9789753426985",
                  "sayfa": 241, "cevirmen": "Barış Cezar",
                  "kaynak": {"ad": "Esra Yılmaz, kitap incelemesi (DergiPark)", "url": "https://dergipark.org.tr/tr/download/article-file/3042107"}, "dogrulama": "2026-11-21"},
    },
    {
        "kuramci": "pberger", "eser": "social construction of reality",
        "trAd": "Gerçekliğin Sosyal İnşası: Bir Bilgi Sosyolojisi İncelemesi",
        "baski": {"dil": "tr", "ad": "Gerçekliğin Sosyal İnşası: Bir Bilgi Sosyolojisi İncelemesi", "yayinevi": "Paradigma Yayıncılık", "yil": 2008, "isbn": "9789757819448",
                  "sayfa": 290, "cevirmen": "Vefa Saygın Öğütle",
                  "kaynak": {"ad": "Hakan Nişancı, kitap değerlendirmesi, 4. BOYUT 24 (2024)", "url": "https://dergipark.org.tr/tr/pub/dortboyut/issue/85942/1470973"}, "dogrulama": "2026-11-21"},
    },
    {
        "kuramci": "elias", "eser": "prozess der zivilisation",
        "trAd": "Uygarlık Süreci",
        "baski": {"dil": "tr", "ad": "Uygarlık Süreci (Cilt I ve II)", "yayinevi": "İletişim Yayınları", "yil": None, "isbn": "9754707863",
                  "sayfa": None, "cevirmen": "Ender Ateşman ve Erol Özbek",
                  "not": "Cilt I ISBN 975-470-786-3, Cilt II ISBN 975-05-0045-8. Kaynakta baskı yılı belirtilmemiştir.",
                  "kaynak": {"ad": "Musa Ertürk, kitap incelemesi (DergiPark)", "url": "https://dergipark.org.tr/tr/download/article-file/1789197"}, "dogrulama": "2026-11-28"},
    },
]


def sade(s):
    s = unicodedata.normalize("NFKD", str(s or "")).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9 ]+", " ", s)


def main():
    k = json.load(open(YOL, encoding="utf-8"))
    isbnler = {b.get("isbn") for e in k["eserler"] for b in e.get("baskilar", []) if b.get("isbn")}
    for x in BASKILAR:
        adaylar = [e for e in k["eserler"] if x["kuramci"] in e["kuramcilar"] and x["eser"] in sade(e["ad"])]
        if not adaylar:
            print("! eser bulunamadı:", x["kuramci"], x["eser"])
            continue
        e = adaylar[0]
        if x["baski"]["isbn"] in isbnler:
            print("= zaten var:", e["id"])
            continue
        b = dict(x["baski"])
        b["id"] = e["id"] + "-" + (b["isbn"] or "elle")
        e.setdefault("baskilar", []).insert(0, b)
        e["trAd"] = e.get("trAd") or x["trAd"]
        e["elle"] = True
        print("+", e["id"], "←", b["yayinevi"], b["yil"])
    json.dump(k, open(YOL, "w", encoding="utf-8"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
