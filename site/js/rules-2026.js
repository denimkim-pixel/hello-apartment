// 헬로! 아파트 — 세금·대출 규칙 (수도권 기준)
// 규칙이 바뀌면 이 파일만 고친다. 모든 값은 참고용.
export const RULES_AS_OF = '2026-12-25';

export const EOK = 100_000_000; // 1억
export const MAN = 10_000;      // 1만

// ── 대출 (2025.10.15 대책 이후 수도권·규제지역) ──
export const LOAN = {
  ltv: 0.40,            // 서울 전역 규제지역 LTV
  ltvFirstHome: 0.70,   // 생애최초
  // 주택가격별 주담대 상한
  caps: [
    { upTo: 15 * EOK, cap: 6 * EOK },
    { upTo: 25 * EOK, cap: 4 * EOK },
    { upTo: Infinity, cap: 2 * EOK },
  ],
  dsr: 0.40,            // 은행권 DSR
  stressAdd: 3.0,       // 수도권 주담대 스트레스 금리 가산(%p)
  disposeMonths: 6,     // 1주택자 처분조건부 대출: 기존 집 처분 기한
};

// ── 취득세 (1주택·일시적 2주택 유상거래, 지방세법 §11) ──
export function acquisitionTaxRate(price) {
  const eok = price / EOK;
  if (eok <= 6) return 0.01;
  if (eok <= 9) return (eok * 2 / 3 - 3) / 100;
  return 0.03;
}
export const ACQ = {
  eduRatio: 0.10,       // 지방교육세 = 취득세의 10%
  ruralRate: 0.002,     // 농어촌특별세 (전용 85㎡ 초과)
  ruralArea: 85,
};

// ── 중개보수 상한 (매매, 서울시 조례) + 부가세 ──
export const BROKER_TABLE = [
  { under: 0.5 * EOK, rate: 0.006, max: 250_000 },
  { under: 2 * EOK, rate: 0.005, max: 800_000 },
  { under: 9 * EOK, rate: 0.004 },
  { under: 12 * EOK, rate: 0.005 },
  { under: 15 * EOK, rate: 0.006 },
  { under: Infinity, rate: 0.007 },
];
export const BROKER_VAT = 0.10;

// ── 양도소득세 (1세대1주택) ──
export const CGT = {
  exemptLimit: 12 * EOK,   // 고가주택 기준 (이하 비과세)
  minHoldYears: 2,         // 비과세 보유 요건
  basicDeduction: 2_500_000,
  localTaxRatio: 0.10,     // 지방소득세
  shortRates: { under1: 0.70, under2: 0.60 }, // 주택 단기 보유
  // 1세대1주택 장기보유특별공제 (거주 2년 이상): 보유 연4% + 거주 연4%, 각 최대 40%
  // 판 해 기준: 2027년까지 보유4%+거주4%, 2028년 보유2%+거주6%, 2029년부터 거주8% (2026.12.22 공포)
  oneHome: y => (y <= 2027 ? { hold: 0.04, live: 0.04 } : y === 2028 ? { hold: 0.02, live: 0.06 } : { hold: 0, live: 0.08 }),
  // 일반 장기보유특별공제 (거주 2년 미만): 3년부터 연 2%, 최대 30%
  general: { startYears: 3, perYear: 0.02, cap: 0.30 },
  // 종합 누진세율표 [과세표준 상한, 세율, 누진공제]
  brackets: [
    [14_000_000, 0.06, 0],
    [50_000_000, 0.15, 1_260_000],
    [88_000_000, 0.24, 5_760_000],
    [150_000_000, 0.35, 15_440_000],
    [300_000_000, 0.38, 19_940_000],
    [500_000_000, 0.40, 25_940_000],
    [1_000_000_000, 0.42, 35_940_000],
    [Infinity, 0.45, 65_940_000],
  ],
};

// ── 기한·경고 문구 ──
export const DEADLINES = {
  tempTwoHomeYears: 2,     // 조정지역 일시적 2주택 처분기한 (2026.10.1~)
  tohMoveInMonths: 4,      // 토지거래허가 후 입주
  tohLiveYears: 2,         // 토허 실거주 의무
};

export const WARNINGS = {
  taxReform: '1주택 장기보유특별공제가 2028년에 파는 집부터 거주 기간 중심으로 바뀌어요(2026.12.22 공포). 매도 전에 세무사에게 확인하세요.',
  tenantSale: '세입자 있는 집을 팔 때 매수자는 2026.5.12부터 계속 무주택이어야 하고, 2027.12.31까지 토지거래허가를 신청해야 실거주가 유예돼요.',
  over12: '매도가가 12억을 넘어 초과분에 양도세가 붙어요.',
  near15: '매수가가 15억을 넘으면 대출 상한이 6억에서 4억으로 떨어져요.',
  multiHome: '팔 집 말고 다른 집이 더 있으면 취득세가 8% 이상으로 중과될 수 있어요. 이 계산에는 반영하지 않았어요.',
};
