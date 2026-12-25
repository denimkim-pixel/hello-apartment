// 공개판 묶기: js/public.js가 실제로 쓰는 파일만 dist/에 복사해요. 개인 값(me.js)과 로드맵은 들어가지 않아요.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, rmSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
const S = 'site', D = 'dist'; rmSync(D, { recursive: true, force: true });
const put = f => { mkdirSync(dirname(join(D, f)), { recursive: true }); copyFileSync(join(S, f), join(D, f)); };
const seen = new Set(), walk = f => { if (seen.has(f)) return; seen.add(f);
  for (const m of readFileSync(join(S, f), 'utf8').matchAll(/(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]/g)) walk(normalize(join(dirname(f), m[1]))); };
walk('js/public.js'); walk('js/splash.js');
const bad = [...seen].filter(f => /data\/me|screens\/(road|ready|me|my)\.js|js\/app\.js/.test(f)); if (bad.length) throw Error('개인용 파일이 섞였어요: ' + bad);
seen.forEach(put);
['seoul', 'gyeonggi', 'incheon', 'areas', 'cycle', 'map', 'dong-seoul', 'dong-gyeonggi', 'dong-incheon'].forEach(n => put(`js/data/real/${n}.json`));
readdirSync(join(S, 'img')).forEach(f => put('img/' + f));
['css/app.css', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', '_headers'].forEach(put);
const html = readFileSync(join(S, 'index.html'), 'utf8').replace('js/app.js', 'js/public.js').replace('내집맵</button>', '집 찾기</button>').replace('Mr.부동산</button>', '시장</button>').replace('MY</button>', '내 정보</button>')
  .replace(/content="내 자산에서[^"]*"/, 'content="내 돈으로 살 수 있는 집값과 동네를 쉽게 알려 드려요"').replace(/<button id="fab"[^\n]*\n/, '').replace(/<div id="toast"[^\n]*\n/, '');
if (!html.includes('js/public.js')) throw Error('index.html 바꾸기 실패');
writeFileSync(join(D, 'index.html'), html);
writeFileSync(join(D, 'manifest.webmanifest'), readFileSync(join(S, 'manifest.webmanifest'), 'utf8'));
console.log('파일', seen.size + 12, existsSync(join(D, 'js/data/me.js')) ? '⚠️ me.js 있음' : 'me.js 없음');
