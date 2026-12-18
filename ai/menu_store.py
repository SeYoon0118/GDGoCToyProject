"""
오는길에 AI - 메뉴·가게 후처리 (A 담당: 5 메뉴, 6 가게, 9 빈 항목, 13 줄임말 사전)

LLM은 메뉴와 구매처 표현을 뽑고, 줄임말 정리·가게 이름 정규화·검증은 이 코드가 한다.
  LLM 출력 예: {"category": "커피·음료",
                "items": [{"name": "아아", "qty": 2, "options": ["시럽 빼고"]}],
                "store_raw": "메가"}

사용:
  from menu_store import resolve_menu_store
  result = resolve_menu_store(llm_out)
  result -> {"category": ..., "items": [...], "store": ..., "missing": [...]}
"""

import json
from pathlib import Path

CATEGORIES = ["커피·음료", "식사", "편의점·간식", "기타"]

_DIR = Path(__file__).parent


def _load_json(name, default):
    try:
        with open(_DIR / name, encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        return default


def _norm(s):
    return "".join(str(s).split()).lower()


# store_aliases.json: {"메가커피": ["메가", ...], ...}
_STORES = _load_json("store_aliases.json", {})
# menu_aliases.json: {"menu": {...}, "menu_with_options": {...}, "options": {...}}
_MENU = _load_json("menu_aliases.json", {})

_MENU_ALIAS = {_norm(a): name for name, alist in _MENU.get("menu", {}).items() for a in alist}
_MENU_PLUS = {_norm(a): v for a, v in _MENU.get("menu_with_options", {}).items()}
_OPTION_ALIAS = {_norm(a): opt for opt, alist in _MENU.get("options", {}).items() for a in [opt, *alist]}
_TEMP_ALIAS = {_norm(a): t for t, alist in _MENU.get("temperature", {}).items() for a in [t, *alist]}


def _int(v):
    """LLM이 "2"처럼 문자열로 줘도 정수로. 숫자가 아니면 None."""
    if v is None or isinstance(v, bool):
        return None
    try:
        return int(v)
    except (TypeError, ValueError):
        return None


# ---------- 6. 가게 이름 정규화 ----------
def normalize_store(store_raw):
    """원문 구매처 → 정식 이름. 사전에 없으면 원문을 다듬어서 그대로. 없으면 None."""
    if not store_raw or not str(store_raw).strip():
        return None
    raw = _norm(store_raw)
    # 1) 별칭과 완전 일치
    for name, alist in _STORES.items():
        if raw == _norm(name) or any(raw == _norm(a) for a in alist):
            return name
    # 2) 원문 안에 정식 이름이 들어 있음 (예: "메가커피 성신여대점") — 긴 이름부터
    for name in sorted(_STORES, key=len, reverse=True):
        if len(_norm(name)) >= 2 and _norm(name) in raw:
            return name
    return " ".join(str(store_raw).split())


# ---------- 13. 메뉴·옵션 줄임말 ----------
def normalize_option(opt):
    key = _norm(opt)
    return _OPTION_ALIAS.get(key, " ".join(str(opt).split()))


def normalize_item(item):
    """LLM 메뉴 항목 하나 → {"name", "qty", "options"}. 이름이 없으면 None."""
    if not isinstance(item, dict):
        return None
    name = " ".join(str(item.get("name") or "").split())
    if not name:
        return None

    options = item.get("options") or []
    if isinstance(options, str):
        options = [options]
    options = [normalize_option(o) for o in options if str(o).strip()]

    key = _norm(name)
    if key in _MENU_PLUS:  # 아샷추 → 아이스티 + 샷추가
        name = _MENU_PLUS[key]["name"]
        options = _MENU_PLUS[key].get("options", []) + options
    elif key in _MENU_ALIAS:  # 아아 → 아이스 아메리카노
        name = _MENU_ALIAS[key]

    # 온도가 옵션에 들어왔으면 메뉴 이름 앞으로 (["아이스"] + "딸기라떼" → "아이스 딸기라떼")
    temps = [_TEMP_ALIAS[_norm(o)] for o in options if _norm(o) in _TEMP_ALIAS]
    options = [o for o in options if _norm(o) not in _TEMP_ALIAS]
    if temps and not any(name.startswith(t) for t in _TEMP_ALIAS.values()):
        name = f"{temps[0]} {name}"

    # 옵션 중복 제거 (순서 유지)
    seen, uniq = set(), []
    for o in options:
        if _norm(o) not in seen:
            seen.add(_norm(o))
            uniq.append(o)

    # 5. 수량 검증: 없거나 1보다 작으면 1
    qty = _int(item.get("qty"))
    if qty is None or qty < 1:
        qty = 1

    return {"name": name, "qty": qty, "options": uniq}


# ---------- 5 + 6 + 9. 전체 ----------
def resolve_menu_store(llm_out):
    if not isinstance(llm_out, dict):
        llm_out = {}
    missing = []

    raw_items = llm_out.get("items")
    if not isinstance(raw_items, list):
        raw_items = []
    items = [it for it in (normalize_item(x) for x in raw_items) if it]
    if not items:
        missing.append("menu")

    store = normalize_store(llm_out.get("store_raw"))
    if store is None:
        missing.append("store")

    category = llm_out.get("category")
    if category not in CATEGORIES or not items:
        category = None

    return {"category": category, "items": items, "store": store, "missing": missing}
