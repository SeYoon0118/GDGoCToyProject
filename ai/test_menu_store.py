from menu_store import resolve_menu_store


def it(name, qty=1, options=None):
    return {"name": name, "qty": qty, "options": options or []}


cases = [
  ("기본: 메가 아아 두 잔",
     {"category": "커피·음료", "items": [it("아이스 아메리카노", 2)], "store_raw": "메가"},
     {"category": "커피·음료", "items": [it("아이스 아메리카노", 2)], "store": "메가커피", "missing": []}),
  ("LLM이 줄임말을 안 풀었을 때",
     {"category": "커피·음료", "items": [it("아아", 1)], "store_raw": "스벅"},
     {"category": "커피·음료", "items": [it("아이스 아메리카노", 1)], "store": "스타벅스", "missing": []}),
  ("아샷추 → 아이스티 + 샷추가, 시럽 표현 통일",
     {"category": "커피·음료", "items": [it("아샷추", 1, ["시럽 빼고"])], "store_raw": "컴포즈"},
     {"category": "커피·음료", "items": [it("아이스티", 1, ["샷추가", "시럽 X"])], "store": "컴포즈커피", "missing": []}),
  ("옵션 중복 제거",
     {"category": "커피·음료", "items": [it("아샷추", 1, ["샷 추가"])], "store_raw": None},
     {"category": "커피·음료", "items": [it("아이스티", 1, ["샷추가"])], "store": None, "missing": ["store"]}),
  ("온도가 옵션에 들어옴 → 이름 앞으로",
     {"category": "커피·음료", "items": [it("딸기라떼", 1, ["아이스"]), it("아이스 아메리카노", 1, ["ice"])], "store_raw": "투썸"},
     {"category": "커피·음료", "items": [it("아이스 딸기라떼"), it("아이스 아메리카노")], "store": "투썸플레이스", "missing": []}),
  ("지점명 붙은 가게",
     {"category": "커피·음료", "items": [it("메가리카노")], "store_raw": "메가커피 성신여대점"},
     {"category": "커피·음료", "items": [it("메가리카노")], "store": "메가커피", "missing": []}),
  ("사전에 없는 가게는 원문 그대로",
     {"category": "식사", "items": [it("돈까스")], "store_raw": "학식"},
     {"category": "식사", "items": [it("돈까스")], "store": "학식", "missing": []}),
  ("메뉴 여러 개 + 편의점",
     {"category": "편의점·간식", "items": [it("삼각김밥", 2), it("바나나우유")], "store_raw": "편의점"},
     {"category": "편의점·간식", "items": [it("삼각김밥", 2), it("바나나우유")], "store": "편의점", "missing": []}),
  ("수량이 문자열 / 0 / 없음",
     {"category": "편의점·간식", "items": [{"name": "콜라", "qty": "2", "options": []}, {"name": "컵라면", "qty": 0}, {"name": "과자"}], "store_raw": "씨유"},
     {"category": "편의점·간식", "items": [it("콜라", 2), it("컵라면"), it("과자")], "store": "CU", "missing": []}),
  ("메뉴 없음 → category도 null",
     {"category": "커피·음료", "items": [], "store_raw": None},
     {"category": None, "items": [], "store": None, "missing": ["menu", "store"]}),
  ("이름 빈 항목은 버림",
     {"category": "커피·음료", "items": [{"name": "  ", "qty": 1, "options": []}], "store_raw": "메가"},
     {"category": None, "items": [], "store": "메가커피", "missing": ["menu"]}),
  ("이상한 category",
     {"category": "디저트", "items": [it("케이크")], "store_raw": "투썸"},
     {"category": None, "items": [it("케이크")], "store": "투썸플레이스", "missing": []}),
  ("LLM 출력 없음", None,
     {"category": None, "items": [], "store": None, "missing": ["menu", "store"]}),
]

ok = 0
for name, llm, exp in cases:
    got = resolve_menu_store(llm)
    good = got == exp
    ok += good
    print(("OK  " if good else "FAIL"), name, "" if good else f"\n   got={got}\n   exp={exp}")
print(f"{ok}/{len(cases)}")
