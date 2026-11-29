// node tests/calc.test.mjs
import assert from 'node:assert/strict';
import { EOK } from '../site/js/rules-2026.js';
import { monthlyPayment, loanLimit } from '../site/js/calc/loan.js';
import { acquisitionTax, brokerFee } from '../site/js/calc/buy.js';
import { capitalGainsTax } from '../site/js/calc/sell.js';
import { tradeUp, affordable } from '../site/js/calc/plan.js';

const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);

// 월 상환액: 6억, 4.5%, 30년 ≈ 304만
near(monthlyPayment(6 * EOK, 4.5, 30), 3_040_112, 2, '월 상환');

// 취득세
assert.equal(acquisitionTax(15 * EOK, 59).total, 49_500_000);        // 3% + 0.3%
assert.equal(acquisitionTax(15 * EOK, 100).total, 52_500_000);       // + 농특 0.2%
assert.equal(acquisitionTax(6 * EOK, 59).total, 6_600_000);          // 1.1%
near(acquisitionTax(7.5 * EOK, 59).rate, 0.02, 1e-9, '7.5억 세율 2%');

// 중개보수 (VAT 포함)
assert.equal(brokerFee(11 * EOK), 6_050_000);
assert.equal(brokerFee(15 * EOK), 11_550_000);
assert.equal(brokerFee(1 * EOK), 550_000);

// 대출: 소득 0 → DSR 자물쇠로 0원
assert.equal(loanLimit({ price: 15 * EOK, income: 0, ratePct: 4.5, years: 30 }).amount, 0);
// 소득 충분 → 6억 상한
const rich = loanLimit({ price: 15 * EOK, income: 2 * EOK, ratePct: 4.5, years: 30 });
assert.equal(rich.amount, 6 * EOK);
assert.equal(rich.binding, 'ltv'); // 15억×40% = 6억 = 상한 (동률은 LTV 표시)
near(rich.needIncome, 125_858_612, 10, '6억 받으려면 필요한 연소득');
// 16억 → 4억 상한
assert.equal(loanLimit({ price: 16 * EOK, income: 3 * EOK, ratePct: 4.5, years: 30 }).amount, 4 * EOK);

// 양도세: 12억 이하 비과세
assert.equal(capitalGainsTax({ sale: 11 * EOK, cost: 8 * EOK, acquired: '2025-01-21', sold: '2029-02-01' }).tax, 0);
// 2년 미만 보유 → 60%
const short = capitalGainsTax({ sale: 10 * EOK, cost: 9 * EOK, acquired: '2025-01-21', sold: '2026-06-01' });
assert.equal(short.mode, '비과세 요건 미충족');
near(short.tax, (1 * EOK - 2_500_000) * 0.6 * 1.1, 1, '단기 60%');
// 12억 초과: 13억 매도, 차익 3억, 4년 보유·거주 0 → 일반 장특공 8%
const over = capitalGainsTax({ sale: 13 * EOK, cost: 10 * EOK, acquired: '2025-01-21', sold: '2029-02-01' });
assert.equal(over.mode, '12억 초과분 과세');
near(over.taxableGain, 3 * EOK / 13, 1, '과세 차익');
assert.equal(over.deductionRate, 0.08);

// 갈아타기 예시: 11억 매도(전세 4.62억) → 15억·59㎡, 대출 6억
const t = tradeUp({
  salePrice: 11 * EOK, saleCost: 8 * EOK, acquired: '2025-01-21', soldDate: '2029-02-01', livedYears: 0,
  deposit: 4.62 * EOK, saleDebt: 0, buyPrice: 15 * EOK, area: 59, legal: 3_000_000, moving: 3_000_000, interior: 0,
  income: 1.3 * EOK, existingAnnual: 0, ratePct: 4.5, years: 30, extraCash: 0,
});
assert.equal(t.sell.net, 631_950_000);
assert.equal(t.need, 967_050_000);
assert.equal(t.gap, -335_100_000);

// 무주택: 현금 3억, 연소득 8천, 4.5%/30년
const a = affordable({ cash: 3 * EOK, income: 0.8 * EOK, existingAnnual: 0, ratePct: 4.5, years: 30, area: 59, legal: 2_000_000, moving: 2_000_000, interior: 0, firstHome: false });
assert.ok(a.maxPrice > 4.5 * EOK && a.maxPrice < 5 * EOK, `무주택 상한 ${a.maxPrice}`);
near(3 * EOK + a.loan.amount - a.buy.total, 0, 2_000_000, '상한 가격에서 돈이 딱 맞음');

console.log('ok — 모든 계산 테스트 통과', { 무주택상한: a.maxPrice, 대출: a.loan.amount, 자물쇠: a.loan.binding });
// 생애최초 LTV 70% → 더 비싼 집 가능
const f = affordable({ cash: 3 * EOK, income: 0.8 * EOK, existingAnnual: 0, ratePct: 4.5, years: 30, area: 59, legal: 2_000_000, moving: 2_000_000, interior: 0, firstHome: true });
assert.ok(f.maxPrice > a.maxPrice, '생애최초가 더 높음');
console.log('생애최초', { 상한: f.maxPrice, 대출: f.loan.amount, 자물쇠: f.loan.binding });
