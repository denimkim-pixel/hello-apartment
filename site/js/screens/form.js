import { FLOWS, UNIT } from './steps.js';
import { esc } from '../format.js';

function fieldHTML(f, v) {
  const hint = f.hint ? `<small>${esc(f.hint)}</small>` : '';
  if (f.type === 'toggle') {
    return `<label class="field toggle"><span>${esc(f.label)}${hint}</span>
      <input type="checkbox" data-key="${f.key}" ${v ? 'checked' : ''}><i></i></label>`;
  }
  if (f.type === 'select') {
    const opts = f.options.map(([val, txt]) => `<option value="${val}" ${String(val) === String(v) ? 'selected' : ''}>${esc(txt)}</option>`).join('');
    return `<label class="field"><span>${esc(f.label)}${hint}</span><select data-key="${f.key}">${opts}</select></label>`;
  }
  if (f.type === 'date') {
    return `<label class="field"><span>${esc(f.label)}${hint}</span><input type="date" data-key="${f.key}" value="${esc(v)}"></label>`;
  }
  const u = UNIT[f.unit];
  const shown = Math.round((v / u.div) * 100) / 100;
  return `<label class="field"><span>${esc(f.label)}${hint}</span>
    <div class="num"><input type="number" inputmode="decimal" step="${f.step ?? u.step}" min="0"
      data-key="${f.key}" data-unit="${f.unit}" value="${shown}"><em>${u.suffix}</em></div></label>`;
}

export function renderForm(root, { mode, step, values }, nav) {
  const flow = FLOWS[mode];
  const s = flow.steps[step];
  const total = flow.steps.length;
  const dots = flow.steps.map((_, i) => `<b class="${i === step ? 'on' : i < step ? 'done' : ''}"></b>`).join('');

  root.innerHTML = `
    <section class="screen form">
      <p class="crumb">${esc(flow.title)}</p>
      <div class="dots">${dots}</div>
      <h2>${s.emoji} ${esc(s.title)} <span class="count">${step + 1}/${total}</span></h2>
      <p class="lead">${esc(s.lead)}</p>
      <div class="fields">${s.fields.map(f => fieldHTML(f, values[f.key])).join('')}</div>
      <div class="actions">
        <button class="ghost" data-act="back">← ${step === 0 ? '처음' : '이전'}</button>
        <button class="primary" data-act="next">${step === total - 1 ? '결과 보기 →' : '다음 →'}</button>
      </div>
    </section>`;

  root.querySelectorAll('[data-key]').forEach(el => {
    const ev = el.type === 'number' ? 'input' : 'change';
    el.addEventListener(ev, () => {
      const k = el.dataset.key;
      let val;
      if (el.type === 'checkbox') val = el.checked;
      else if (el.type === 'number') {
        const n = parseFloat(el.value);
        val = isNaN(n) ? 0 : n * UNIT[el.dataset.unit].div;
      } else if (el.tagName === 'SELECT') val = isNaN(+el.value) ? el.value : +el.value;
      else val = el.value;
      nav.set(k, val);
    });
  });
  root.querySelector('[data-act="back"]').onclick = () => nav.back();
  root.querySelector('[data-act="next"]').onclick = () => {
    document.activeElement?.blur?.();
    nav.next();
  };
}
