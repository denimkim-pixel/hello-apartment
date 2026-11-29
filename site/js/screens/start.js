export function renderStart(root, nav) {
  root.innerHTML = `
    <section class="screen start">
      <div class="hero-pixel" aria-hidden="true">🏠</div>
      <h1>헬로! 내집마련</h1>
      <p class="lead">시세 말고, <b>내 돈으로 어디까지 갈 수 있는지</b> 계산해 드려요.</p>
      <h2 class="q">지금 집이 있나요?</h2>
      <button class="choice" data-mode="afford">
        <span class="big">아니요, 첫 집이에요</span>
        <small>모은 돈 + 대출로 얼마짜리까지 살 수 있나</small>
      </button>
      <button class="choice" data-mode="tradeup">
        <span class="big">네, 갈아타고 싶어요</span>
        <small>지금 집 팔고 새 집 사면 얼마 남나·모자라나</small>
      </button>
      <button class="choice alt" data-act="look">
        <span class="big">🗺 일단 둘러볼래요</span>
        <small>예산만 정하고 서울 지도부터 보기</small>
      </button>
      <p class="fine">수도권(서울 규제지역) 기준 · 입력한 숫자만 계산하고 집을 추천하지 않아요.</p>
    </section>`;
  root.querySelectorAll('[data-mode]').forEach(b => (b.onclick = () => nav.start(b.dataset.mode)));
  root.querySelector('[data-act="look"]').onclick = () => nav.openMap(false);
}
