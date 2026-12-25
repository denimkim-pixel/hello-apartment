# 헬로! 내집마련
내 돈으로 살 수 있는 집값과 동네를 쉽게 알려 주는 앱 (빌드 도구 없는 ES 모듈)

- 공개판: `node tools/build-public.mjs` → `dist/` (입구 `site/js/public.js`, 빈 상태에서 시작)
- Netlify: 저장소를 연결하면 `netlify.toml`대로 공개판만 올라가요
- 손으로 갱신하는 시장 지표: `site/js/data/extra.js`
- 실거래가 갱신: `tools/rt/` (국토교통부 API 키는 환경변수 `MOLIT_KEY`)
- 테스트: `node --test tests/calc.test.mjs`
