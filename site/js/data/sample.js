// ⚠️ 예시 데이터 — 화면 설계용. 실제 시세가 아님. 실거래가 연결 시 이 파일만 교체.
import { EOK } from '../rules-2026.js';

export const IS_SAMPLE = true;
export const YEARS = [2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026];

// 서울 25개 구 타일 지도 [이름, 열, 행, 84㎡ 대표가(억, 예시)]
export const GU = [
  ['은평', 2, 0, 10], ['강북', 4, 0, 8], ['도봉', 5, 0, 7.5], ['노원', 6, 0, 8.5],
  ['서대문', 2, 1, 12], ['종로', 3, 1, 14], ['성북', 4, 1, 11], ['동대문', 5, 1, 11], ['중랑', 6, 1, 8.5],
  ['강서', 0, 2, 11], ['마포', 1, 2, 18], ['중구', 3, 2, 15], ['성동', 4, 2, 20], ['광진', 5, 2, 17],
  ['양천', 0, 3, 17], ['영등포', 1, 3, 15], ['동작', 2, 3, 16], ['용산', 3, 3, 24],
  ['구로', 0, 4, 9.5], ['금천', 1, 4, 8], ['관악', 2, 4, 9.5], ['서초', 3, 4, 32], ['강남', 4, 4, 30], ['송파', 5, 4, 22], ['강동', 6, 4, 15],
].map(([name, col, row, p84]) => ({ name, col, row, p84: p84 * EOK, p59: Math.round(p84 * 0.78 * 10) / 10 * EOK }));

// 서울 평균 흐름(2021 고점=1)
const CURVE = [0.55, 0.65, 0.72, 0.85, 1.0, 0.92, 0.82, 0.88, 0.97, 1.03];

function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

const SUFFIX = ['한강', '센트럴', '파크', '역앞', '숲속', '리버'];

export const COMPLEXES = GU.flatMap((g, gi) => {
  const r = rng(gi * 97 + 13);
  return SUFFIX.map((sfx, i) => {
    const level = 0.72 + r() * 0.6;              // 구 대표가 대비
    const year = 1988 + Math.floor(r() * 36);      // 준공
    const households = [300, 600, 900, 1300, 2000, 3200][Math.floor(r() * 6)];
    const walk = 2 + Math.floor(r() * 14);         // 역 도보 분
    const dip = 0.85 + r() * 0.3;                  // 하락장 민감도
    const now84 = Math.round(g.p84 * level / 1e7) * 1e7;
    const hist = CURVE.map((c, k) => {
      const cc = k === 6 ? 1 - (1 - c) * dip : c;   // 2023 저점 깊이만 단지마다 다르게
      return Math.round(now84 * (cc / CURVE[9]) * (0.97 + r() * 0.06) / 1e6) * 1e6;
    });
    hist[9] = now84;
    return {
      id: `${g.name}-${i}`, gu: g.name, name: `${g.name} 예시${sfx}`,
      year, households, walk,
      price: { 59: Math.round(now84 * 0.78 / 1e7) * 1e7, 84: now84 },
      hist,                                         // 84㎡ 기준, YEARS와 같은 순서
    };
  });
});

export const guComplexes = gu => COMPLEXES.filter(c => c.gu === gu);
