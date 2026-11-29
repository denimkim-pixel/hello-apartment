// 입력 단계 정의 + 기본값. 값은 내부적으로 '원' 단위로 저장.
import { EOK, MAN } from '../rules-2026.js';

const today = new Date();
const plusMonths = m => { const d = new Date(today); d.setMonth(d.getMonth() + m); return d.toISOString().slice(0, 10); };

const AREA = { type: 'select', options: [[59, '59㎡ 이하 (25평)'], [84, '84㎡ (34평)'], [100, '85㎡ 초과']] };

const LOAN_STEP = {
  title: '대출', emoji: '🏦', lead: '은행이 보는 건 집값과 내 소득, 두 가지예요.',
  fields: [
    { key: 'income', label: '연소득 (세전, 부부 합산)', unit: 'man', hint: '소득이 없으면 0. DSR 때문에 대출이 거의 안 나와요.' },
    { key: 'existingAnnual', label: '다른 대출 1년 원리금', unit: 'man', hint: '신용대출·자동차 할부 등' },
    { key: 'ratePct', label: '대출 금리', unit: 'pct', step: 0.1 },
    { key: 'years', label: '만기', unit: 'years', step: 5 },
  ],
};

export const FLOWS = {
  afford: {
    title: '첫 집 — 얼마짜리까지 살 수 있나',
    defaults: {
      cash: 3 * EOK, extraCash: 0, firstHome: true, targetPrice: 0,
      income: 7000 * MAN, existingAnnual: 0, ratePct: 4.5, years: 30,
      area: 59, legal: 200 * MAN, moving: 200 * MAN, interior: 0,
    },
    steps: [
      {
        title: '내 돈', emoji: '💰', lead: '지금 바로 쓸 수 있는 돈만 넣어요. 전세 보증금도 돌려받을 거면 포함!',
        fields: [
          { key: 'cash', label: '모은 돈 (예금·주식·전세금)', unit: 'eok' },
          { key: 'extraCash', label: '보탤 돈 (가족 지원 등)', unit: 'eok' },
          { key: 'firstHome', label: '생애 첫 집이에요', type: 'toggle', hint: '생애최초는 LTV 70%까지 (상한 6억은 같아요)' },
          { key: 'targetPrice', label: '마음에 둔 집값 (선택)', unit: 'eok', hint: '넣으면 그 집까지 얼마 모자란지도 보여 줘요' },
        ],
      },
      LOAN_STEP,
      {
        title: '부대비용', emoji: '🧾', lead: '집값 말고도 나가는 돈이 꽤 돼요.',
        fields: [
          { key: 'area', label: '전용면적', ...AREA },
          { key: 'legal', label: '법무사·채권 할인', unit: 'man' },
          { key: 'moving', label: '이사·입주청소', unit: 'man' },
          { key: 'interior', label: '인테리어', unit: 'man' },
        ],
      },
    ],
  },

  tradeup: {
    title: '갈아타기 — 팔고 사면 얼마 남나',
    defaults: {
      salePrice: 10 * EOK, saleCost: 7 * EOK, acquired: '2021-03-01', soldDate: plusMonths(6),
      livedYears: 2, needLive: false, deposit: 0, saleDebt: 0, tenantSale: false,
      buyPrice: 14 * EOK, area: 84, order: 'sellFirst',
      income: 9000 * MAN, existingAnnual: 0, ratePct: 4.5, years: 30,
      extraCash: 0, legal: 300 * MAN, moving: 300 * MAN, interior: 0,
    },
    steps: [
      {
        title: '팔 집', emoji: '🏠', lead: '지금 집을 팔면 손에 얼마가 남는지부터 봐요.',
        fields: [
          { key: 'salePrice', label: '예상 매도가', unit: 'eok' },
          { key: 'saleCost', label: '산 가격 + 필요경비', unit: 'eok', hint: '취득세·중개비·확장공사비 등 포함' },
          { key: 'acquired', label: '산 날 (잔금일)', type: 'date' },
          { key: 'soldDate', label: '팔 날 (예상 잔금일)', type: 'date' },
          { key: 'livedYears', label: '실제로 산 기간', unit: 'years', step: 1 },
          { key: 'needLive', label: '살 때 조정대상지역이었어요', type: 'toggle', hint: '그러면 비과세에 2년 거주도 필요해요' },
          { key: 'deposit', label: '돌려줄 전세 보증금', unit: 'eok' },
          { key: 'saleDebt', label: '이 집에 묶인 대출', unit: 'eok' },
          { key: 'tenantSale', label: '세입자 있는 채로 팔 거예요', type: 'toggle' },
        ],
      },
      {
        title: '살 집', emoji: '🏢', lead: '서울(규제지역) 아파트 기준으로 계산해요.',
        fields: [
          { key: 'buyPrice', label: '살 집 가격', unit: 'eok' },
          { key: 'area', label: '전용면적', ...AREA },
          { key: 'order', label: '순서', type: 'select', options: [['sellFirst', '먼저 팔고 사기'], ['buyFirst', '먼저 사고 팔기']] },
        ],
      },
      LOAN_STEP,
      {
        title: '보탤 돈 · 부대비용', emoji: '🧾', lead: '주식 정리, 가게 매각 같은 돈이 있으면 여기에.',
        fields: [
          { key: 'extraCash', label: '보탤 돈', unit: 'eok' },
          { key: 'legal', label: '법무사·채권 할인', unit: 'man' },
          { key: 'moving', label: '이사·입주청소', unit: 'man' },
          { key: 'interior', label: '인테리어', unit: 'man' },
        ],
      },
    ],
  },
};

export const UNIT = {
  eok: { div: EOK, suffix: '억', step: 0.1 },
  man: { div: MAN, suffix: '만원', step: 100 },
  pct: { div: 1, suffix: '%', step: 0.1 },
  years: { div: 1, suffix: '년', step: 1 },
};
