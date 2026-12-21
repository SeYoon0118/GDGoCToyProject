# 오는길에 (Onway) - Backend

성신여자대학교 학생들을 위한 캠퍼스 배달 서비스의 백엔드입니다.

## 기술 스택

- Java 17, Spring Boot, Gradle
- MySQL, Spring Data JPA
- Spring Security, JWT, BCrypt
- Gmail SMTP
- GCP, Ubuntu, Caddy
- Python, Gemini API

## 주요 기능

- 학교 이메일 인증 및 회원가입·로그인
- 배달 요청 등록·조회·수락
- 배달 진행 상태 및 정산 관리
- 포인트 예약·보상·환불
- 거래 취소 및 신고
- AI 기반 배달 요청 자동 정리

## 실행 방법

1. 저장소 Clone 후 IntelliJ에서 backend 폴더 열기
2. JDK 17 및 Gradle 설정
3. MySQL 연결 및 환경설정
4. OnwayApplication 실행

## API 연동

- API 명세서: docs/API-INTEGRATION.md
- Postman: docs/Onway.postman_collection.json
- AI 중계 API: POST /api/ai/parse-request

## 배포 환경

- GCP Compute Engine
- Caddy 기반 HTTPS 통신
- Spring Boot, MySQL, Python AI 서버 연동
- systemd 기반 서비스 자동 실행

비밀번호 및 API 키는 환경변수와 별도 설정 파일로 관리합니다.

## 개발 현황

- 백엔드 구현 완료
- GCP 배포 완료
- 이메일 인증 및 Gemini 연동 완료
- 프론트엔드·백엔드·AI 통합 테스트 완료