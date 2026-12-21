"""
장소·시간 평가 스크립트 (B 담당: 15 평가)

문장 → Gemini(place_time.md 규칙) → place_time.py 후처리 → 정답과 비교 → 항목별 정답률

실행 (ai 폴더에서):
  python eval/eval_place_time.py                         # 개발용 20문장
  python eval/eval_place_time.py eval/final_place_time.json   # 평가용 (일요일에만!)

준비:
  ai/.env 에 GEMINI_API_KEY=... 한 줄
  모델은 서버와 같음 (gemini_client.MODEL, 기본 gemini-3.5-flash-lite / 환경 변수 GEMINI_MODEL)
  외부 패키지 필요 없음 (파이썬 기본 모듈만 사용)
"""

import json
import sys
import time
from datetime import datetime
from pathlib import Path

AI_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(AI_DIR))
from gemini_client import MODEL, GeminiError, call_gemini  # noqa: E402  서버와 같은 호출 방식·모델
from parse_request import LLM_SCHEMA  # noqa: E402  서버와 같은 LLM 출력 형식
from place_time import resolve_place_time  # noqa: E402

RETRIES = 3


def ask(rules, text):
    """서버와 같은 call_gemini. 429·503·시간 초과는 잠깐 쉬고 다시 시도."""
    last = None
    for attempt in range(RETRIES):
        try:
            return call_gemini(rules, text, LLM_SCHEMA, timeout=30)
        except GeminiError as e:
            last = str(e)
            if attempt < RETRIES - 1:
                time.sleep(3 * (attempt + 1))
    return {"_error": last}


def norm(v):
    return None if v is None else "".join(str(v).split())


def main():
    cases_path = Path(sys.argv[1]) if len(sys.argv) > 1 else AI_DIR / "eval" / "dev_place_time.json"
    cases = json.loads(cases_path.read_text(encoding="utf-8"))
    rules = (AI_DIR / "prompts" / "place_time.md").read_text(encoding="utf-8")

    fields = ["building", "room", "arrival_time"]
    correct = {f: 0 for f in fields}
    all_ok = 0
    errors = 0
    rows = []

    for c in cases:
        llm = ask(rules, c["text"])
        if "_error" in llm:
            errors += 1
        now = datetime.fromisoformat(c["now"])
        r = resolve_place_time(llm if "_error" not in llm else {}, c["campus"], now)
        got = {"building": r["place"]["building"], "room": r["place"]["room"], "arrival_time": r["arrival_time"]}
        exp = c["expected"]
        ok = {f: norm(got[f]) == norm(exp[f]) for f in fields}
        for f in fields:
            correct[f] += ok[f]
        all_ok += all(ok.values())
        rows.append({"id": c["id"], "text": c["text"], "llm": llm, "got": got, "expected": exp, "ok": ok})

        mark = "OK  " if all(ok.values()) else "FAIL"
        print(f"{mark} [{c['id']}] {c['text']}")
        if not all(ok.values()):
            for f in fields:
                if not ok[f]:
                    print(f"      {f}: 나옴={got[f]!r}  정답={exp[f]!r}")
            print(f"      LLM 원본: {json.dumps(llm, ensure_ascii=False)}")
        time.sleep(1)  # 무료 한도 아끼기

    n = len(cases)
    print(f"\n=== 정답률 (모델 {MODEL}) ===")
    for f in fields:
        print(f"{f:13s} {correct[f]}/{n} ({correct[f] / n:.0%})")
    print(f"{'세 항목 모두':13s} {all_ok}/{n} ({all_ok / n:.0%})")
    if errors:
        print(f"(API 오류 {errors}건 — 서버가 바빴던 것일 수 있으니 다시 돌려보기)")

    out = AI_DIR / "eval" / f"result_{cases_path.stem}_{datetime.now():%m%d_%H%M}.json"
    out.write_text(json.dumps(rows, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\n자세한 결과: {out}")


if __name__ == "__main__":
    main()
