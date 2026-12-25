# 헬로! 내집마련
내 돈으로 살 수 있는 집값과 동네를 쉽게 알려 주는 앱. 빌드 도구 없는 ES 모듈이라 `site/`를 그대로 올리면 돼요.

- 앱은 하나예요. 누구나 빈 상태에서 시작하고, 넣은 숫자는 그 사람 기기에만 저장돼요. 코드에 개인 값을 넣지 않아요.
- 입구 `site/js/main.js`, 화면 `site/js/screens/`, 계산 `site/js/calc/`, 규칙 `site/js/rules-2026.js`
- Netlify: 저장소를 연결하면 `netlify.toml`대로 `site/`가 올라가요
- 손으로 갱신하는 시장 지표: `site/js/data/extra.js`
- 실거래가 갱신: `tools/rt/` (국토교통부 API 키는 환경변수 `MOLIT_KEY`), 지도 경계: `tools/map/build.py`
- 테스트: `node --test tests/calc.test.mjs`
