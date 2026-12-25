// 내 상황 기본값 (공개용 예시). 실제 값은 me.js에 넣고 me.js는 커밋하지 않아요.
const EOK = 1e8, MAN = 1e4;
export const ME = {
  name: '나',
  home: { name: '보유 아파트', area: 59, lastDeal: 7 * EOK, lastDealYm: '2026-04', jeonseNow: 4 * EOK, note: '' },
  v: {
    sellPrice: 8 * EOK,      // 예상 매도가
    jeonse: 4 * EOK,         // 돌려줄 전세금
    secured: 0,              // 집 담보로 잡힌 다른 대출
    stocks: 1 * EOK,         // 주식에서 넣을 돈
    gym: 0,                  // 사업체 정리 자금
    income: 6000 * MAN,      // 연소득(대출 심사용)
    sibCash: 0, sibIncome: 0,// 공동명의 상대
    goal: 8 * EOK,           // 목표 집값
  },
  dates: [],
  watch: [],
};
