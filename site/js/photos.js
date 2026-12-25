// 📷 보고서 사진·자료 보관함 (IndexedDB, 이 기기에만 저장). 사진은 줄여서 저장하고 위치 정보는 지워져요.
export const MAX_FILES = 12;
let db = null, NAME = 'hello-photos';
export const setPhotoStore = n => { NAME = n; db = null; };
const open = () => (db = db || new Promise((ok, no) => { const r = indexedDB.open(NAME, 1);
  r.onupgradeneeded = () => r.result.createObjectStore('f', { keyPath: 'id' }).createIndex('rep', 'rep'); r.onsuccess = () => ok(r.result); r.onerror = () => { db = null; no(r.error); }; }));
const tx = async (mode, fn) => { const d = await open(); return new Promise((ok, no) => { const t = d.transaction('f', mode), q = fn(t.objectStore('f')); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); }); };
export const listFiles = async rep => (await tx('readonly', s => s.index('rep').getAll(rep))).sort((a, b) => a.t - b.t);
export const putFile = f => tx('readwrite', s => s.put(f));
export const delFile = id => tx('readwrite', s => s.delete(id));
export const delFilesOf = async rep => { for (const f of await listFiles(rep)) await delFile(f.id); };
export const clearFiles = () => tx('readwrite', s => s.clear());

async function shrink(file, max = 1600) {
  const url = URL.createObjectURL(file);
  try { const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(Error('img')); i.src = url; });
    const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
    return await new Promise((ok, no) => c.toBlob(b => (b ? ok(b) : no(Error('img'))), 'image/jpeg', 0.82));
  } finally { URL.revokeObjectURL(url); }
}
/** 파일 하나를 정리해서 저장. 이유가 있으면 문장으로 던져요 */
export async function addFile(rep, file) {
  const pdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
  if (pdf && file.size > 10e6) throw Error('PDF는 10MB까지 넣을 수 있어요');
  let blob; try { blob = pdf ? new Blob([await file.arrayBuffer()], { type: 'application/pdf' }) : await shrink(file); } catch { throw Error('읽을 수 없는 파일이에요. 사진이나 PDF를 골라 주세요'); }
  const f = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), rep, t: Date.now() + Math.random(), kind: pdf ? 'pdf' : 'img', name: file.name || '사진', cap: '', blob };
  try { await putFile(f); } catch { throw Error('저장 공간이 부족하거나 저장할 수 없는 환경이에요'); }
  return f;
}
