# 헬로! 내집마련

헬로 시리즈 세 번째 앱. 시세 앱이 아니라 **"내 돈으로 어디까지 갈 수 있나"**를 계산하는 결정 도구.

- 첫 질문 "지금 집이 있나요?" → **첫 집**(살 수 있는 최대 집값) / **갈아타기**(팔고 사면 남나·모자라나)
- 결과: 결론 숫자, 돈의 흐름, 대출 자물쇠 3개(LTV·가격대별 상한·DSR), 금리 스트레스, 기한 타임라인, 방송용 1:1 카드
- 수도권(서울 규제지역) 기준, 참고용 계산. 집 추천은 하지 않음.

## 구조 (빌드 없음, ES 모듈)
```
site/
  index.html            껍데기
  css/app.css           헬로 시리즈 공통 팔레트
  js/rules-2026.js      세율·대출 규칙 — 규칙 바뀌면 이 파일만 수정
  js/calc/              loan.js · buy.js · sell.js · plan.js (순수 계산)
  js/screens/           start · steps(입력 정의) · form · result · broadcast
  js/app.js             상태·화면 전환·localStorage
tests/calc.test.mjs     node tests/calc.test.mjs
```

## 배포
Netlify에서 이 저장소 연결 → publish 디렉터리 `site` (netlify.toml에 설정됨), 빌드 명령 없음.

## 로드맵
1. 1차(지금): 계산기
2. 2차: 서울 지도(예산 색칠), 필터·프리셋, 단지 카드, 임장 체크리스트 — 국토부 실거래가 + 카카오맵
3. 3차: 경기·인천, 청약 vs 매매, 부동산 사이클
