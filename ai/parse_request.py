"""
오는길에 AI - 요청글 자동 정리 본체 (10번)

문장 → Gemini 1번 호출(메뉴·가게 규칙 + 장소·시간 규칙을 합친 프롬프트)
     → resolve_menu_store (A)  +  resolve_place_time (B)
     → parse_request_schema.json 의 Response 형식

실패하면 1번 다시 시도하고, 그래도 안 되면 status "fallback" 빈 결과를 돌려준다.
(AI가 실패해도 사용자는 직접 입력해서 요청을 올릴 수 있어야 하니까)

사용:
  from parse_request import parse_request
  parse_request("9시까지 수정관 301 앞으로 메가 아아 두 잔", campus="수정")
"""

import time
from datetime import datetime

from gemini_client import AI_DIR, GeminiError, call_gemini
from menu_store import resolve_menu_store
from place_time import KST, resolve_place_time

CAMPUSES = ["수정", "운정그린"]
MISSING_ORDER = ["menu", "store", "place", "time"]
ATTEMPTS = 2           # 처음 1번 + 재시도 1번
TIMEOUT_SEC = 15       # 한 번 호출 제한 시간 (평가 때 최대 14초 정도)

# 두 규칙의 LLM 출력 형식을 합친 것.
# eval/eval_menu_store.py, eval/eval_place_time.py 의 LLM_SCHEMA 와 같게 유지할 것.
LLM_SCHEMA = {
    "type": "object",
    "properties": {
        # 메뉴·가게 (A)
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
        # 장소·시간 (B)
        "building_raw": {"type": ["string", "null"]},
        "room": {"type": ["string", "null"]},
        "time_expr": {
            "type": "object",
            "properties": {
                "type": {"type": ["string", "null"], "enum": ["absolute", "relative", None]},
                "hour": {"type": ["integer", "null"]},
                "minute": {"type": ["integer", "null"]},
                "ampm": {"type": ["string", "null"], "enum": ["am", "pm", None]},
                "offset_min": {"type": ["integer", "null"]},
            },
            "required": ["type", "hour", "minute", "ampm", "offset_min"],
        },
    },
    "required": ["category", "items", "store_raw", "building_raw", "room", "time_expr"],
}

_HEADER = """너는 교내 배달 앱 "오는길에"의 요청글 정리 도우미다.
사용자 문장 하나에 아래 두 규칙(메뉴·가게, 장소·시간)을 모두 적용해서 **JSON 객체 하나**로 답한다.
출력 필드: category, items, store_raw, building_raw, room, time_expr
각 규칙의 예시는 그 규칙이 맡은 필드만 보여 준다. 실제 출력에는 모든 필드를 함께 넣는다.
"""


def build_prompt():
    """프롬프트 파일 두 개를 이어 붙인다. (파일을 고치면 서버 재시작 없이도 다음 요청부터 반영)"""
    menu = (AI_DIR / "prompts" / "menu_store.md").read_text(encoding="utf-8")
    place = (AI_DIR / "prompts" / "place_time.md").read_text(encoding="utf-8")
    return f"{_HEADER}\n---\n\n{menu}\n\n---\n\n{place}"


def _kst(now):
    if now is None:
        return datetime.now(KST)
    if isinstance(now, str):
        now = datetime.fromisoformat(now)
    return now.replace(tzinfo=KST) if now.tzinfo is None else now.astimezone(KST)


def fallback_response():
    return {
        "status": "fallback",
        "category": None,
        "items": [],
        "store": None,
        "place": {"building": None, "building_raw": None, "room": None},
        "arrival_time": None,
        "missing": list(MISSING_ORDER),
        "warnings": [],
    }


def assemble(llm_out, campus, now):
    """LLM 출력(dict) → API 응답. 두 담당의 후처리를 그대로 부른다."""
    ms = resolve_menu_store(llm_out)                 # A: category, items, store, missing
    pt = resolve_place_time(llm_out, campus, now)    # B: place, arrival_time, missing, warnings
    missing = set(ms["missing"]) | set(pt["missing"])
    return {
        "status": "ok",
        "category": ms["category"],
        "items": ms["items"],
        "store": ms["store"],
        "place": pt["place"],
        "arrival_time": pt["arrival_time"],
        "missing": [m for m in MISSING_ORDER if m in missing],
        "warnings": pt["warnings"],
    }


def parse_request(text, campus, now=None, llm=None):
    """
    text: 사용자 문장 / campus: "수정" 또는 "운정그린"
    now: 테스트용 기준 시각(ISO 문자열 또는 datetime). 없으면 서버 KST 현재 시각.
    llm: 테스트용으로 Gemini 대신 쓸 함수 (system_prompt, text, schema) -> dict
    반환: (응답 dict, 정보 dict)  정보 = {"attempts", "sec", "error"}
    """
    now = _kst(now)
    call = llm or (lambda sp, t, sc: call_gemini(sp, t, sc, timeout=TIMEOUT_SEC))
    prompt = build_prompt()
    started = time.perf_counter()
    error = None

    for attempt in range(1, ATTEMPTS + 1):
        try:
            llm_out = call(prompt, text, LLM_SCHEMA)
            result = assemble(llm_out, campus, now)
            return result, {"attempts": attempt, "sec": round(time.perf_counter() - started, 1), "error": None}
        except GeminiError as e:
            error = str(e)
        except Exception as e:  # 후처리 중 예상 못 한 오류도 fallback으로
            error = f"{type(e).__name__}: {e}"

    return fallback_response(), {"attempts": ATTEMPTS, "sec": round(time.perf_counter() - started, 1), "error": error}


if __name__ == "__main__":
    # 빠른 확인용:  python3 parse_request.py "9시까지 수정관 301 앞으로 메가 아아 두 잔"
    import json
    import sys

    sentence = " ".join(sys.argv[1:]) or "9시까지 수정관 301 앞으로 메가 아아 두 잔"
    res, info = parse_request(sentence, "수정")
    print(json.dumps(res, ensure_ascii=False, indent=2))
    print(info)
