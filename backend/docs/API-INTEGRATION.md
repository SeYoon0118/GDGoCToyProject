# 프론트·AI 팀 공유용 API 연동 안내
기준: 2026-12-18 오는길에 API 명세서 + campus_buildings.json + parse_request_schema.json.

## Base URL 및 공통 응답
로컬 PC: http://localhost:8080 (Expo 실제 휴대폰은 PC의 localhost가 아님). GCP 배포 후 HTTPS URL로 변경.
Content-Type: application/json, 인증 API 외 Authorization: Bearer <JWT>. JWT 24시간, Refresh Token 없음. 응답 공통: {"success":true,"message":"...","data":{...}}. 실패: success=false, data=null.
회원가입/요청 등록/신고 POST는 HTTP 201, 나머지 성공은 200. 400 입력, 401 로그인, 403 권한, 404 대상 없음, 409 중복·상태 충돌, 429 발송 제한, 503 SMTP 연결 오류.
캠퍼스 응답은 "수정"/"운정그린" (입력 SUJEONG/UNJEONG도 허용).
KST 시간은 ISO-8601 +09:00이며 절대 시각 비교는 서버에서 함.

## 반드시 확인할 변경/추가 필드
- 이메일 verify: data.verificationToken (10분 유효, 한 번 사용). signup POST body에 verificationToken 필수. 인증한 이메일과 토큰이 일치해야 함.
- 요청 등록: menuCategory (COFFEE/MEAL/SNACK/ETC) 필수. 요청 목록·상세·내 거래에도 포함.
- 상세: myRole (REQUESTER/COURIER/null), requesterNickname, courierNickname, deliveryBuildingId, deliveryCustomPlace.
- 계좌번호: courierAccountNumber 필드는 거래 중(ACCEPTED/PICKED_UP/DELIVERY_REQUESTED) 요청자의 상세 응답에만 존재. 수락 Body도 courierAccountNumber.
- 상태: cancellationStatus NONE/REQUESTED/AGREED, cancelRequestedBy REQUESTER/COURIER/null (사용자 ID가 아닌 역할), cancelRequestedAt, cancellationReason, myRole, deliveryRequestedAt, autoCompleteAt, autoCompletionBlocked, serverTime, completedAt, canceledAt. 취소 요청 상대방에게만 동의/거절 표시.
- 비밀번호 변경 후 다시 로그인 필요(기존 JWT 무효화).
- 포인트 HOLD amount=-보상, 적립/환불은 양수. 승인/취소 상태에 따른 중복 지급 방지.
- 요청 목록에는 본인 요청 및 마감 경과 요청 제외. 목록 조회는 DB 쓰기를 하지 않음.
- 요청 상세는 공개 REQUESTED 요청 또는 당사자만 조회. status는 당사자만.
- 내 거래: view=ACTIVE/HISTORY, role=REQUESTER/COURIER, status, page(0부터), size(1~100). 음식값 정산은 완료된 거래에서도 가능하므로 HISTORY의 paymentStatus=PENDING인 거래에서 입금 확인 UI 유지.
- 자동 완료는 30분이며 NO_SHOW 신고된 요청은 보류. 못 받았어요 버튼은 POST /api/reports reason=NO_SHOW를 호출하도록 팀 협의. 수동 수령은 가능.
- 도착 알림은 상태 변경/폴링 방식(푸시 알림 미포함). 프론트는 5초 간격 status 조회, 완료·취소 후 거래 폴링 중단.
- 메뉴 카테고리와 향후 캠퍼스 수락 정책은 팀 최종 합의 필요. 현재 마지막 조회 캠퍼스로 수락 캠퍼스를 임시 검사.
- 희망 도착 시간은 현재보다 15분 초과해야 등록 가능.

## 25개 endpoint
| API | Method | Route | 인증 | Body / Query 핵심 |
|---|---|---|---|---|
| 1 | POST | /api/auth/email/send | X | email |
| 2 | POST | /api/auth/email/verify | X | email, verificationCode |
| 3 | POST | /api/auth/signup | X | email, password, nickname, defaultCampus, verificationToken |
| 4 | POST | /api/auth/login | X | email, password |
| 5 | GET | /api/users/me | O | - |
| 6 | PATCH | /api/users/me/nickname | O | nickname |
| 7 | PATCH | /api/users/me/campus | O | defaultCampus |
| 8 | PATCH | /api/users/me/password | O | currentPassword, newPassword |
| 9 | GET | /api/campuses/{campus}/buildings | X | - |
| 10 | GET | /api/requests | O | campus, buildingId? |
| 11 | GET | /api/requests/{requestId} | O | - |
| 12 | POST | /api/requests | O | requestTitle, menuCategory, menuName, storeName, requestMemo?, foodPrice, deliveryCampus, deliveryBuildingId 또는 deliveryCustomPlace, deliveryDetail?, desiredArrivalAt, rewardPoints |
| 13 | POST | /api/requests/{requestId}/accept | O | courierAccountNumber |
| 14 | PATCH | /api/requests/{requestId}/pickup | O | actualFoodPrice |
| 15 | PATCH | /api/requests/{requestId}/arrival | O | - |
| 16 | GET | /api/requests/{requestId}/status | O | - |
| 17 | PATCH | /api/requests/{requestId}/receipt | O | - |
| 18 | PATCH | /api/requests/{requestId}/food-payment/confirm | O | - |
| 19 | POST | /api/requests/{requestId}/cancellation | O | reason? |
| 20 | PATCH | /api/requests/{requestId}/cancellation | O | agree |
| 21 | GET | /api/requests/my | O | role?, view?, status?, page?, size? |
| 22 | GET | /api/points/balance | O | - |
| 23 | GET | /api/points/history | O | type?, page?, size? |
| 24 | POST | /api/reports | O | requestId, reason, detail? |
| 25 | POST | /api/ai/parse-request | O | text, campus |

## 거래 상태 흐름
REQUESTED → ACCEPTED → PICKED_UP → DELIVERY_REQUESTED → COMPLETED.
CANCELED는 픽업 전 취소만 가능. REQUESTED 마감 시 자동 환불. ACCEPTED 상태에서 상대방 동의 전까지 취소 대기, 거절 시 NONE 초기화. 희망 도착 시간이 지났는데 아직 픽업하지 않았다면 요청자가 단독 취소.
음식값은 앱 외부 송금(결제 연동 없음), 픽업 시 PENDING, 배달원 확인 시 COMPLETED. 거래 상태와 독립.
신고 사유: NO_SHOW, WRONG_OR_MISSING_FOOD, FOOD_PAYMENT_NOT_SENT, INAPPROPRIATE_REQUEST, OTHER. OTHER 상세 필수.

## AI 카테고리 매핑
AI가 반환하는 category 값과 요청 등록 menuCategory는 서로 다른 계약:
커피·음료 → COFFEE, 식사 → MEAL, 편의점·간식 → SNACK, 기타 → ETC, null → 사용자가 선택.
AI 응답은 첨부 스키마대로 status/category/items/store/place/arrival_time/missing/warnings를 data에 넣어 반환한다.
building 정식 이름을 GET /api/campuses/{campus}/buildings 결과와 매핑해 ID로 변환하고, 최종 확인 후 요청 등록.
