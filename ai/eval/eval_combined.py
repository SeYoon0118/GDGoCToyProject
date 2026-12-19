"""
서버 방식(프롬프트 두 개 합쳐서 Gemini 1번 호출) 평가

메뉴·가게 20문장 + 장소·시간 20문장을 parse_request() 로 돌려서,
각 담당 평가와 같은 기준으로 정답률을 낸다. 따로 부를 때보다 떨어지지 않는지 확인용.

실행 (ai 폴더에서):  python3 eval/eval_combined.py
"""

import json
import sys
import time
from datetime import datetime
from pathlib import Path

AI_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(AI_DIR))
sys.path.insert(0, str(AI_DIR / "eval"))
from eval_menu_store import item_keys, option_keys, norm  # noqa: E402
from parse_request import parse_request  # noqa: E402


def main():
    menu_cases = json.loads((AI_DIR / "eval" / "dev_menu_store.json").read_text(encoding="utf-8"))
    place_cases = json.loads((AI_DIR / "eval" / "dev_place_time.json").read_text(encoding="utf-8"))
    times, fallbacks, rows = [], 0, []

    # 메뉴·가게
    m = {"items": 0, "options": 0, "store": 0, "category": 0}
    for c in menu_cases:
        r, info = parse_request(c["text"], c.get("campus", "수정"), now=c.get("now"))
        times.append(info["sec"])
        fallbacks += r["status"] == "fallback"
        exp = c["expected"]
        ok = {
            "items": item_keys(r["items"]) == item_keys(exp["items"]),
            "options": option_keys(r["items"]) == option_keys(exp["items"]),
            "store": norm(r["store"]) == norm(exp["store"]),
            "category": r["category"] == exp["category"],
        }
        for k in m:
            m[k] += ok[k]
        print(("OK  " if all(ok.values()) else "FAIL"), f"[{c['id']}] {c['text']}  ({info['sec']}초)",
              "" if all(ok.values()) else f"\n      틀림: {[k for k in ok if not ok[k]]}  나옴: {json.dumps(r, ensure_ascii=False)}")
        rows.append({"id": c["id"], "got": r, "ok": ok})
        time.sleep(1)

    # 장소·시간
    p = {"building": 0, "room": 0, "arrival_time": 0}
    for c in place_cases:
        r, info = parse_request(c["text"], c["campus"], now=c["now"])
        times.append(info["sec"])
        fallbacks += r["status"] == "fallback"
        exp = c["expected"]
        got = {"building": r["place"]["building"], "room": r["place"]["room"], "arrival_time": r["arrival_time"]}
        ok = {k: norm(got[k]) == norm(exp[k]) for k in p}
        for k in p:
            p[k] += ok[k]
        print(("OK  " if all(ok.values()) else "FAIL"), f"[{c['id']}] {c['text']}  ({info['sec']}초)",
              "" if all(ok.values()) else f"\n      틀림: {[k for k in ok if not ok[k]]}  나옴: {got}  정답: {exp}")
        rows.append({"id": c["id"], "got": r, "ok": ok})
        time.sleep(1)

    nm, np_ = len(menu_cases), len(place_cases)
    print("\n=== 서버 방식 정답률 ===")
    for k, v in m.items():
        print(f"{k:13s} {v}/{nm} ({v / nm:.0%})")
    for k, v in p.items():
        print(f"{k:13s} {v}/{np_} ({v / np_:.0%})")
    print(f"\n응답 시간: 평균 {sum(times) / len(times):.1f}초 / 최대 {max(times):.1f}초 / fallback {fallbacks}건")

    out = AI_DIR / "eval" / f"result_combined_{datetime.now():%m%d_%H%M}.json"
    out.write_text(json.dumps(rows, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"자세한 결과: {out}")


if __name__ == "__main__":
    main()
