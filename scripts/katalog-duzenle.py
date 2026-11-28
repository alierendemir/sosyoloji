#!/usr/bin/env python3
"""
Katalog üzerinde ağ bağlantısı gerektirmeyen düzeltmeler yapar. katalog-olustur.py sonunda
otomatik çalışır, elle de çalıştırılabilir:  python3 scripts/katalog-duzenle.py

1. Özgün eserine bağlanamamış Türkçe baskıları, tohum listesindeki Türkçe ad ipuçlarıyla ve
   karakter benzerliğiyle yeniden eşleştirir. Eşleşen baskılar özgün eserin altına taşınır.
2. Türkiyeli yazarların eserlerinde, yazarın doğumundan önceye ya da 15 yaşından küçük
   olduğu yıllara düşen hatalı yayın yıllarını siler ve yılı en eski geçerli baskıdan alır.
3. Eser adlarındaki ", Cilt 1" gibi iç notları sadeleştirir.
"""
import json, os, re, runpy, unicodedata, difflib, subprocess

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
YOL = os.path.join(KOK, "app", "data", "kutuphane", "katalog.json")


def sade(s):
    s = unicodedata.normalize("NFKD", str(s or "")).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"\(.*?\)", " ", s)
    s = re.sub(r"[^a-z0-9]+", "", s)
    return s


def kelime(s):
    s = unicodedata.normalize("NFKD", str(s or "")).encode("ascii", "ignore").decode().lower()
    return {k for k in re.sub(r"[^a-z0-9 ]+", " ", s).split() if len(k) > 2}


def benzer(a, b):
    if not a or not b:
        return 0.0
    ka, kb = kelime(a), kelime(b)
    ortak = len(ka & kb) / min(len(ka), len(kb)) if ka and kb else 0
    oran = difflib.SequenceMatcher(None, sade(a), sade(b)).ratio()
    return max(ortak, oran)


def ipuclari():
    tohum = runpy.run_path(os.path.join(KOK, "scripts", "kutuphane-tohum.py"))
    out = {}
    for kid, (_, _, ekler) in tohum["MEVCUT"].items():
        for ad, _, _, tr in ekler:
            if tr:
                out.setdefault(kid, []).append((ad, tr))
    for y in tohum["YENI"]:
        for ad, _, _, tr in y["eserler"]:
            if tr:
                out.setdefault(y["id"], []).append((ad, tr))
    kod = "global.window={};require('./app/data/kuramcilar.js');process.stdout.write(JSON.stringify(window.KURAMCILAR))"
    for k in json.loads(subprocess.run(["node", "-e", kod], cwd=KOK, capture_output=True, text=True, check=True).stdout):
        for e in k["eserler"]:
            if e.get("tr"):
                out.setdefault(k["id"], []).append((e["orijinal"], e["tr"]))
    return out


def main():
    k = json.load(open(YOL, encoding="utf-8"))
    ip = ipuclari()
    kr = {x["id"]: x for x in k["kuramcilar"]}
    silinecek = set()
    birlesen = 0

    for e in k["eserler"]:
        e["ad"] = re.sub(r",\s*Cilt\s*1\b", " (1. cilt)", e["ad"])

    for e in k["eserler"]:
        if e.get("eslesme") is not False or e.get("elle"):
            continue
        kid = e["kuramcilar"][0]
        hedefler = [x for x in k["eserler"] if x is not e and kid in x["kuramcilar"] and x.get("eslesme") is not False]
        en, puan = None, 0.0
        for h in hedefler:
            adaylar = [h["ad"], h.get("trAd") or ""] + [tr for (oz, tr) in ip.get(kid, []) if sade(oz) in sade(h["ad"]) or sade(h["ad"]) in sade(oz)]
            s = max(benzer(e["ad"], a) for a in adaylar if a)
            if s > puan:
                en, puan = h, s
        if en and puan >= 0.8:
            isbn = {b.get("isbn") for b in en.get("baskilar", [])}
            for b in e.get("baskilar", []):
                if b.get("isbn") and b["isbn"] in isbn:
                    continue
                en.setdefault("baskilar", []).append(b)
            hint = [tr for (oz, tr) in ip.get(kid, []) if sade(oz) in sade(en["ad"]) or sade(en["ad"]) in sade(oz)]
            en["trAd"] = en.get("trAd") or (hint[0] if hint else e["ad"])
            en["baskilar"].sort(key=lambda b: (b.get("yil") or 0), reverse=True)
            silinecek.add(e["id"])
            birlesen += 1

    k["eserler"] = [e for e in k["eserler"] if e["id"] not in silinecek]

    duzelen = 0
    for e in k["eserler"]:
        kid = e["kuramcilar"][0]
        if kr.get(kid, {}).get("grup") != "turkiye" or e.get("dil") != "tr":
            continue
        dogum = re.match(r"(\d{4})", kr[kid].get("yillar", ""))
        alt = int(dogum.group(1)) + 15 if dogum else 1850
        gecerli = [b["yil"] for b in e.get("baskilar", []) if b.get("yil") and b["yil"] >= alt]
        if e.get("yil") and e["yil"] < alt:
            e["yil"] = min(gecerli) if gecerli else None
            duzelen += 1
        for b in e.get("baskilar", []):
            if b.get("yil") and b["yil"] < alt:
                b["yil"] = None

    # Uygulamadaki kuramcı verisinden gelen eserlerde dil alanı boş kalabilir. Özgün yayın dili
    # kuramcının yazdığı dile göre tamamlanır (eşleşmemiş Türkçe kayıtlara dokunulmaz).
    YAZI_DILI = {"comte": "fr", "durkheim": "fr", "foucault": "fr", "bourdieu": "fr", "baudrillard": "fr",
                 "marx": "de", "weber": "de", "simmel": "de", "tonnies": "de", "habermas": "de", "elias": "de", "beck": "de",
                 "mead": "en", "parsons": "en", "merton": "en", "mills": "en", "goffman": "en", "giddens": "en", "bauman": "en",
                 "castells": "en", "butler": "en", "gramsci": "it", "ibnhaldun": "ar"}
    for e in k["eserler"]:
        if not e.get("dil") and e.get("eslesme") is not False:
            kid = e["kuramcilar"][0]
            if kr.get(kid, {}).get("grup") == "turkiye":
                e["dil"] = "tr"
            elif kid in YAZI_DILI:
                e["dil"] = YAZI_DILI[kid]

    json.dump(k, open(YOL, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"{birlesen} Türkçe kayıt özgün eserine bağlandı, {duzelen} hatalı yıl düzeltildi. "
          f"Eşleşmemiş kayıt: {sum(1 for e in k['eserler'] if e.get('eslesme') is False)}")


if __name__ == "__main__":
    main()
