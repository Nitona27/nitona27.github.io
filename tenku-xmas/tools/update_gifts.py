#!/usr/bin/env python3
"""ギフト一覧(data/gifts.json)を作り直す。

  python3 tools/update_gifts.py gifts.yml            まだ仮のとき
  python3 tools/update_gifts.py gifts.yml --final    会議で決まったあと

読めるのは2つの形。どちらも、サイトに出す項目だけを取り出す。
  gifts.yml   gifts: の下に演出、label と triggers
  選定の書き出し(.json)   actions の配列、id と label と triggers。retired は外す
"""
import json, re, sys, datetime, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
# TikTokのギフト欄に出ている値段に合わせる
PRICE = {"11046": 1000, "14382": 199}


def read(path):
    text = pathlib.Path(path).read_text(encoding="utf-8")
    if path.endswith(".json"):
        for a in json.loads(text)["actions"]:
            if not a.get("retired") and not a.get("candidate"):
                yield a["id"], a["label"], a.get("triggers") or []
        return
    key = label = None
    trig = []
    for line in text.splitlines():
        if m := re.match(r"  (\w+):\s*$", line):
            if key:
                yield key, label, trig
            key, label, trig = m[1], None, []
        elif m := re.match(r'    label: "(.*)"', line):
            label = m[1]
        elif m := re.match(r"\s+- \{ (.*) \}", line):
            t = {k: a or b for k, a, b in re.findall(r'(\w+): (?:"([^"]*)"|([^,\s]+))', m[1])}
            trig.append(t)
    if key:
        yield key, label, trig


def main():
    src, final = sys.argv[1], "--final" in sys.argv
    out, seen = [], set()
    for key, label, triggers in read(src):
        for t in triggers:
            kind = t.get("type", "gift")
            if kind == "gift":
                name = t["name"]
                coins = PRICE.get(str(t.get("giftId")), int(t["coins"]))
            else:
                name = {"follow": "フォロー", "share": "シェア", "like": f"いいね{t.get('count', '')}回"}[kind]
                coins = 0
            if (key, name) in seen:
                continue
            seen.add((key, name))
            out.append({"key": key, "label": label, "gift": name, "coins": coins})
    if len(out) < 10:
        sys.exit(f"{len(out)}件しか読めなかったので、書き換えずに止めました")
    out.sort(key=lambda g: g["coins"])
    jst = datetime.timezone(datetime.timedelta(hours=9))
    data = {"updated": datetime.datetime.now(jst).isoformat(timespec="minutes"), "final": final, "gifts": out}
    (ROOT / "data/gifts.json").write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    for k in sorted({g["key"] for g in out}):
        if not (ROOT / f"img/gift/{k}.webp").exists():
            print(f"絵がありません: {k}")
    print(f"{len(out)}件を書きました")


main()
