"""
메뉴·가게 평가 스크립트 (A 담당: 15 평가)

문장 → Gemini(menu_store.md 규칙) → menu_store.py 후처리 → 정답과 비교 → 항목별 정답률

실행 (ai 폴더에서):
  python3 eval/eval_menu_store.py                              # 개발용 20문장
  python3 eval/eval_menu_store.py eval/final_menu_store.json   # 평가용 (일요일에만!)

준비:
  ai/.env 에 GEMINI_API_KEY=... 한 줄
  외부 패키지 필요 없음 (파이썬 기본 모듈만 사용)
"""

import json
import os
import sys
import time
import urllib.error
import urllib.request
from collections import Counter
from datetime import datetime
from pathlib import Path

AI_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(AI_DIR))
from menu_store import resolve_menu_store  # noqa: E402

# 모델·생각 수준은 실행할 때 바꿀 수 있음:
#   GEMINI_MODEL=gemini-4-hydrogen GEMINI_THINKING=minimal python3 eval/eval_menu_store.py
#   (GEMINI_THINKING=none 이면 생각 설정을 넣지 않음)
MODEL = os.environ.get("GEMINI_MODEL", "gemini-3.5-flash-lite")
URL_FMT = "https://generativelanguage.googleapis.com/v1beta/models/{}:generateContent"

# 단순 추출이라 생각을 짧게 → 응답이 빨라짐. 이 모델이 지원하지 않으면 자동으로 빼고 다시 호출.
# (temperature는 3.6 Flash부터 지원 중단이라 넣지 않음)
_t = os.environ.get("GEMINI_THINKING", "none").strip().lower()
THINKING_LEVEL = None if _t in ("", "none") else _t
TIMEOUT_SEC = int(os.environ.get("GEMINI_TIMEOUT", "30"))

LLM_SCHEMA = {
    "type": "object",
    "properties": {
        "category": {"type": ["string", "null"], "enum": ["커피·음료", "식사", "편의점·간식", "기타", None]},
        "items": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "name": {"type": "string"},
                    "qty": {"type": "integer"},
                    "options": {"type": "array", "items": {"type": "string"}},
                },
                "required": ["name", "qty", "options"],
            },
        },
        "store_raw": {"type": ["string", "null"]},
    },
    "required": ["category", "items", "store_raw"],
}


def load_key():
    for line in (AI_DIR / ".env").read_text(encoding="utf-8").splitlines():
        if line.strip().startswith("GEMINI_API_KEY="):
            return line.split("=", 1)[1].strip()
    raise SystemExit("ai/.env 에 GEMINI_API_KEY 가 없어요")


def call_gemini(key, rules, text, retries=2, model=None, thinking="default", timeout=None):
    global THINKING_LEVEL
    model = model or MODEL
    use_default = thinking == "default"
    level = THINKING_LEVEL if use_default else thinking
    attempt = -1
    while attempt < retries - 1:
        attempt += 1
        gen = {"responseMimeType": "application/json", "responseJsonSchema": LLM_SCHEMA}
        if level:
            gen["thinkingConfig"] = {"thinkingLevel": level}
        body = {
            "systemInstruction": {"parts": [{"text": rules}]},
            "contents": [{"parts": [{"text": f"입력: {text}\n출력:"}]}],
            "generationConfig": gen,
        }
        req = urllib.request.Request(
            URL_FMT.format(model), data=json.dumps(body, ensure_ascii=False).encode("utf-8"), method="POST",
            headers={"Content-Type": "application/json; charset=utf-8", "x-goog-api-key": key},
        )
        try:
            with urllib.request.urlopen(req, timeout=timeout or TIMEOUT_SEC) as r:
                res = json.loads(r.read().decode("utf-8"))
            return json.loads(res["candidates"][0]["content"]["parts"][0]["text"])
        except urllib.error.HTTPError as e:
            msg = e.read().decode("utf-8", "replace")[:300]
            if e.code == 400 and level and "thinking" in msg.lower():
                print(f"   (thinkingLevel={level} 미지원 → 빼고 다시 호출)")
                level = None
                if use_default:
                    THINKING_LEVEL = None
                attempt -= 1  # 설정을 빼고 다시 부르는 건 재시도 횟수에 넣지 않음
                continue
            if e.code in (429, 500, 503) and attempt < retries - 1:
                time.sleep(3 * (attempt + 1))
                continue
            return {"_error": f"HTTP {e.code}: {msg}"}
        except Exception as e:  # 연결 끊김, JSON 깨짐 등
            if attempt < retries - 1:
                time.sleep(3 * (attempt + 1))
                continue
            return {"_error": f"{type(e).__name__}: {e}"}
    return {"_error": "재시도 횟수 초과"}


def norm(v):
    return None if v is None else "".join(str(v).split()).lower()


def item_keys(items):
    """메뉴 이름+수량 비교용 (순서 무관)"""
    return Counter((norm(i["name"]), i["qty"]) for i in items)


def option_keys(items):
    """메뉴별 옵션 비교용 (순서 무관)"""
    return sorted((norm(i["name"]), tuple(sorted(norm(o) for o in i["options"]))) for i in items)


def main():
    cases_path = Path(sys.argv[1]) if len(sys.argv) > 1 else AI_DIR / "eval" / "dev_menu_store.json"
    cases = json.loads(cases_path.read_text(encoding="utf-8"))
    rules = (AI_DIR / "prompts" / "menu_store.md").read_text(encoding="utf-8")
    key = load_key()
    print(f"모델: {MODEL} / 생각 수준: {THINKING_LEVEL or '기본값'} / 제한 시간: {TIMEOUT_SEC}초\n")

    fields = ["items", "options", "store", "category"]
    correct = {f: 0 for f in fields}
    core_ok = 0
    errors = 0
    times = []
    rows = []

    for c in cases:
        t0 = time.perf_counter()
        llm = call_gemini(key, rules, c["text"])
        times.append(time.perf_counter() - t0)
        if "_error" in llm:
            errors += 1
        r = resolve_menu_store(llm if "_error" not in llm else {})
        exp = c["expected"]
        ok = {
            "items": item_keys(r["items"]) == item_keys(exp["items"]),
            "options": option_keys(r["items"]) == option_keys(exp["items"]),
            "store": norm(r["store"]) == norm(exp["store"]),
            "category": r["category"] == exp["category"],
        }
        for f in fields:
            correct[f] += ok[f]
        core = ok["items"] and ok["store"]
        core_ok += core
        rows.append({"id": c["id"], "text": c["text"], "llm": llm, "got": r, "expected": exp,
                     "ok": ok, "sec": round(times[-1], 1)})

        mark = "OK  " if all(ok.values()) else ("CORE" if core else "FAIL")
        print(f"{mark} [{c['id']}] {c['text']}  ({times[-1]:.1f}초)")
        if not all(ok.values()):
            for f in fields:
                if not ok[f]:
                    got_v = r["items"] if f in ("items", "options") else r[f]
                    exp_v = exp["items"] if f in ("items", "options") else exp[f]
                    print(f"      {f}: 나옴={json.dumps(got_v, ensure_ascii=False)}  정답={json.dumps(exp_v, ensure_ascii=False)}")
            print(f"      LLM 원본: {json.dumps(llm, ensure_ascii=False)}")
        time.sleep(1)  # 무료 한도 아끼기

    n = len(cases)
    print("\n=== 정답률 ===")
    for f in fields:
        print(f"{f:10s} {correct[f]}/{n} ({correct[f] / n:.0%})")
    print(f"{'메뉴+가게':10s} {core_ok}/{n} ({core_ok / n:.0%})   ← P0 핵심")
    print(f"\n응답 시간: 평균 {sum(times) / n:.1f}초 / 최대 {max(times):.1f}초")
    if errors:
        print(f"(API 오류 {errors}건 — 서버가 바빴던 것일 수 있으니 다시 돌려보기)")

    out = AI_DIR / "eval" / f"result_{cases_path.stem}_{datetime.now():%m%d_%H%M}.json"
    out.write_text(json.dumps(rows, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\n자세한 결과: {out}")


if __name__ == "__main__":
    main()
