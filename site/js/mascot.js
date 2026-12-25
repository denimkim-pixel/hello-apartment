// 🦀 마스코트 '내집이' — 등에 집을 지고 다니는 소라게. 준비가 될수록 등에 진 집이 자라요.
// 그림을 바꿀 때는 site/img/*.svg만 같은 이름으로 갈아 끼우면 돼요(200×200 정사각형, 투명 배경, 발 위치 같게).
// 자세: hello happy worry money look note market empty key · 성장: home1(상자) home2(텐트) home3(작은 집) home4(아파트) · 얼굴: face
export const MASCOT = '내집이';
const src = n => new URL(`../img/${n}.svg`, import.meta.url).href;
export const mascot = (pose = 'hello', size = 140, alt = '') => `<img class="mascot" src="${src(pose)}" width="${size}" height="${size}" alt="${alt}" decoding="async" draggable="false">`;
/** 얼굴만 (머리글 로고) */
export const mascotFace = (size = 36) => mascot('face', size);
/** 캐릭터 + 말풍선 한마디 */
export const say = (pose, text, size = 92) => `<div class="mc-say">${mascot(pose, size)}<p>${text}</p></div>`;

const HOMES = [['home1', '종이상자'], ['home2', '텐트'], ['home3', '작은 집'], ['home4', '아파트']];
/** 끝낸 개수 → 집 단계(0~3). 모두 끝내야 아파트 */
export const homeLevel = (done, total) => (done >= total ? 3 : Math.min(2, Math.floor(done / total * 3)));
/** 준비가 될수록 자라는 집 */
export function growth(done, total) {
  const lv = homeLevel(done, total);
  let need = 0; for (let d = done; d < total && homeLevel(d, total) === lv; d++) need++;
  const msg = lv === 3 ? '아파트로 이사했어요! 끝까지 같이 온 덕분이에요.' : `${need}개만 더 하면 ${HOMES[lv + 1][1]}${lv + 1 === 1 ? '로' : lv + 1 === 2 ? '으로' : '로'} 이사할게요!`;
  return `<div class="mc-grow"><div class="mc-now">${mascot(HOMES[lv][0], 150, `${HOMES[lv][1]}${lv === 0 || lv === 1 || lv === 3 ? '를' : '을'} 진 내집이`)}<div><small>지금 내집이 집</small><b>${HOMES[lv][1]}</b><p>${msg}</p></div></div>
    <div class="mc-steps" role="img" aria-label="${total}개 중 ${done}개 끝냄, 집 ${lv + 1}단계">${HOMES.map(([p, n], i) => `<span class="${i < lv ? 'past' : i === lv ? 'on' : ''}">${mascot(p, 46)}<small>${n}</small></span>`).join('')}</div></div>`;
}
