/* ================= 06c web · 별자리판 화면 =================
   한 손가락으로 끌고, 두 손가락(또는 휠)으로 키운다. 별을 누르면 아래에 설명이 나오고 거기까지 한 번에 켤 수 있다. */
const WV = { x: 0, y: 0, z: .5, sel: null, who: null, path: [], find: '' }, WEB_HUE = { inf: '#e07a5f', pike: '#7fb069', cav: '#6c8ebf', arc: '#d9b44a', mage: '#9b7fd1', priest: '#e8dcc0' };
const _wg = {}, _wf = {};
function webGlyph(ic, el) { return _wg[ic + el] || (_wg[ic + el] = (() => { const cv = mkCanvas(64, 64), g = cv.getContext('2d'), E = EL[el] || EL.steel; g.translate(32, 32); g.scale(2.4, 2.4); skGlyph(g, ic, E[0], E[1]); return cv; })()); }
function webFace(cls) { const own = WV.who && WV.who.cls === cls ? WV.who : { cls, tier: 1 }, k = cls + own.tier + (own.who || '') + (own.sex || ''); return _wf[k] || (_wf[k] = faceCanvas(own)); }
function webWin(ci) {
  const c = G.s.cmd[ci], M0 = webMap(), N = M0.N; if (WV.who !== c) { WV.who = c; WV.sel = null; WV.path = []; WV.find = ''; const o = N[webHome(c)]; WV.x = o.x * 1.75; WV.y = o.y * 1.75; WV.z = .46; }
  let cv, g, info, sum, raf = 0, dead = false;
  const lock = B.on && !W.auto, redo = () => { refreshCmdUnits(); hudDirty(); G.dirty = true; draw(); panel(); };
  const draw = () => { if (!raf && !dead) raf = requestAnimationFrame(paint); };
  const fit = () => { const r = cv.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1); if (r.width && (cv.width !== Math.round(r.width * d) || cv.height !== Math.round(r.height * d))) { cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); } cv._d = d; };
  function paint() {
    raf = 0; if (dead) return; fit(); const w = cv.width, hh = cv.height, k = WV.z * cv._d, on = new Set(c.web), path = new Set(WV.path), home = webHome(c), X = x => (x - WV.x) * k + w / 2, Y = y => (y - WV.y) * k + hh / 2, seen = (o, m) => { const x = X(o.x), y = Y(o.y); return x > -m && y > -m && x < w + m && y < hh + m; };
    const lit = id => on.has(id) || id === home, q = WV.find.trim(), hit = o => q && ((o.name || '').includes(q) || webFmt(o.e).some(t => t.includes(q)));
    let gr = g.createRadialGradient(w / 2, hh / 2, 0, w / 2, hh / 2, Math.max(w, hh) * .75); gr.addColorStop(0, '#2b3352'); gr.addColorStop(1, '#171b30'); g.fillStyle = gr; g.fillRect(0, 0, w, hh);
    CLASS_ORDER.forEach((cl, i) => { const a = (i * 60 - 90) * Math.PI / 180, x = X(Math.cos(a) * 1500), y = Y(Math.sin(a) * 1500), r = 1150 * k; gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, WEB_HUE[cl] + '2e'); gr.addColorStop(1, WEB_HUE[cl] + '00'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); });
    g.lineCap = 'round'; const seg = (a, b) => { g.moveTo(X(a.x), Y(a.y)); g.lineTo(X(b.x), Y(b.y)); }, lines = (col, lw, f) => { g.strokeStyle = col; g.lineWidth = lw * k; g.beginPath(); for (const [a, b] of M0.E) if (f(a, b)) { const p = N[a], r = N[b]; if (seen(p, 260 * k) || seen(r, 260 * k)) seg(p, r); } g.stroke(); };
    lines('#4d5880', 3, (a, b) => !(lit(a) && lit(b))); lines('#8fd3ff', 4, (a, b) => (path.has(a) && (path.has(b) || lit(b))) || (path.has(b) && lit(a))); lines('#ffe08a', 6, (a, b) => lit(a) && lit(b));
    for (const o of M0.L) {
      const R = { t: 9, s: 12, n: 21, k: 30, o: 38 }[o.t], r = R * k; if (!seen(o, r + 30)) continue; const x = X(o.x), y = Y(o.y), L = lit(o.id), P = path.has(o.id), E = EL[o.el] || EL.steel, hue = WEB_HUE[o.cls] || '#ffe08a';
      if (L || hit(o)) { const gl = r * (hit(o) && !L ? 3 : 2); gr = g.createRadialGradient(x, y, r * .5, x, y, gl); gr.addColorStop(0, L ? '#ffe08a88' : '#7ff0ffcc'); gr.addColorStop(1, '#ffe08a00'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, gl, 0, 7); g.fill(); }
      g.beginPath(); if (o.t === 'k') { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q2 = i % 2 ? r * .8 : r * 1.12; g.lineTo(x + Math.cos(a) * q2, y + Math.sin(a) * q2); } g.closePath(); } else if (o.t === 'n') { g.moveTo(x, y - r * 1.15); g.lineTo(x + r * 1.15, y); g.lineTo(x, y + r * 1.15); g.lineTo(x - r * 1.15, y); g.closePath(); } else g.arc(x, y, r, 0, 7);
      g.fillStyle = L ? (o.t === 't' ? '#ffe9ae' : mixHex(E[1], '#1a1230', .1)) : (o.t === 't' ? '#39425f' : '#262d47'); g.fill(); g.lineWidth = Math.max(1, (o.t === 's' || o.t === 't' ? 2.5 : 4) * k); g.strokeStyle = o.id === WV.sel ? '#ffffff' : (L ? '#ffe08a' : (P ? '#8fd3ff' : (o.t === 't' ? '#5d6990' : mixHex(hue, '#39425f', .45)))); g.stroke();
      if (o.ic && r > 6) { const q3 = r * (o.t === 's' ? .82 : .95); g.globalAlpha = L ? 1 : (P ? .85 : .5); g.drawImage(webGlyph(o.ic, o.el), x - q3, y - q3, q3 * 2, q3 * 2); g.globalAlpha = 1; }
      if (o.t === 'o') { g.save(); g.beginPath(); g.arc(x, y, r * .9, 0, 7); g.clip(); g.fillStyle = '#f6dfcf'; g.fillRect(x - r, y - r, r * 2, r * 2); g.drawImage(webFace(o.cls), x - r * .9, y - r * .9, r * 1.8, r * 1.8); g.restore(); }
      if ((o.t === 'n' && WV.z > .62) || (o.t === 'k' && WV.z > .3) || (o.t === 'o' && WV.z > .16)) { g.font = `600 ${Math.round((o.t === 'n' ? 11 : 13) * cv._d)}px "Gowun Batang", serif`; g.textAlign = 'center'; g.lineWidth = 3 * cv._d; g.strokeStyle = '#171b30'; g.fillStyle = L ? '#ffe9ae' : '#c9cfe6'; const ty = y + r * 1.2 + 13 * cv._d; g.strokeText(o.name, x, ty); g.fillText(o.name, x, ty); }
    }
    if (WV.z <= .16) { g.font = `700 ${15 * cv._d}px "Gowun Batang", serif`; g.textAlign = 'center'; g.fillStyle = '#f4ecd4'; CLASS_ORDER.forEach((cl, i) => { const a = (i * 60 - 90) * Math.PI / 180; g.fillText(WEB_SRC[cl].nm, X(Math.cos(a) * 1500), Y(Math.sin(a) * 1500)); }); }
  }
  function pick(id) { WV.sel = id; WV.path = id && !c.web.includes(id) ? webPath(c, id) : []; draw(); panel(); }
  function panel() {
    const left = webLeft(c), o = WV.sel && N[WV.sel]; $('web-left').textContent = left; $('web-left').className = left ? 'pts' : 'muted';
    if (!o) { const S = webSum(c), L = webFmt(S); info.replaceChildren(h('b', null, '켠 별 ' + c.web.length + '개의 힘'), h('div', { class: 'web-sum' }, L.length ? L.map(t => h('span', null, t)) : h('span', { class: 'muted' }, '아직 켠 별이 없습니다. 밝게 빛나는 시작 별 옆부터 켜 보세요.'))); return; }
    const has = c.web.includes(o.id), n = WV.path.length, drop = has ? webDrops(c, o.id) : [], fee = webFee(c) * drop.length, big = o.t === 'n' || o.t === 'k';
    info.replaceChildren(h('div', { class: 'web-t' }, h('b', null, o.name), h('small', null, { t: '길', s: '작은 별', n: '이름 있는 별', k: '운명의 별', o: '시작 별' }[o.t] + (o.cls ? ' · ' + WEB_SRC[o.cls].nm : ''))), h('div', { class: 'web-e' + (big ? ' big' : '') }, o.t === 'o' ? h('span', null, CLASSES[o.cls].name + '의 길이 여기서 시작됩니다.') : webFmt(o.e).map(t => h('span', null, t))),
      h('div', { class: 'web-b' }, h('button', { class: 'btn sm', onclick: () => pick(null) }, '전체 보기'), o.t === 'o' ? null : has ? h('button', { class: 'btn sm', id: 'web-off', disabled: lock || G.s.gold < fee, onclick: () => { if (G.s.gold < fee) return; G.s.gold -= fee; const D = new Set(drop); c.web = c.web.filter(k => !D.has(k)); sfx('ui'); pick(o.id); redo(); } }, '끄기' + (drop.length > 1 ? ' (이어진 ' + drop.length + '개)' : '') + ' · ' + fmt(fee) + 'G')
        : h('button', { class: 'btn sm gold', id: 'web-on', disabled: lock || !n || n > left, onclick: () => { if (webTake(c, o.id)) { sfx('level'); pick(o.id); redo(); } } }, !n ? '길이 없습니다' : (n > left ? '별 ' + n + '점 필요' : (n > 1 ? '여기까지 켜기' : '켜기') + ' · ' + n + '점'))));
  }
  const zoom = (f, px, py) => { const r = cv.getBoundingClientRect(), dx = (px === undefined ? 0 : px - r.left - r.width / 2), dy = (py === undefined ? 0 : py - r.top - r.height / 2), z = clamp(WV.z * f, .09, 1.6), k = 1 / WV.z - 1 / z; WV.x += dx * k; WV.y += dy * k; WV.z = z; draw(); };
  const P = new Map(); let moved = 0, gap = 0;
  const wire = () => {
    cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 1) moved = 0; gap = 0; e.preventDefault(); };
    cv.onpointermove = e => { const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; moved += Math.abs(dx) + Math.abs(dy); if (P.size === 1) { WV.x = clamp(WV.x - dx / WV.z, -2700, 2700); WV.y = clamp(WV.y - dy / WV.z, -2700, 2700); draw(); } else { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoom(d / gap, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); gap = d; moved = 99; } };
    cv.onpointerup = cv.onpointercancel = e => { const was = P.delete(e.pointerId); gap = 0; if (!was || P.size || moved > 9 || e.type !== 'pointerup') return; const r = cv.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / WV.z + WV.x, y = (e.clientY - r.top - r.height / 2) / WV.z + WV.y; let b = null, bd = 24 / WV.z; for (const o of M0.L) { const d = Math.hypot(o.x - x, o.y - y) - (o.t === 'k' || o.t === 'n' ? 9 : 0); if (d < bd) { bd = d; b = o.id; } } sfx('ui'); pick(b); };
    cv.onwheel = e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * .0015), e.clientX, e.clientY); };
  };
  openModal({
    live: 1, title: c.name + '의 별자리판', cls: 'web', onClose: () => { dead = true; if (raf) cancelAnimationFrame(raf); removeEventListener('resize', draw); if (UI.stack.length) UI.stack[UI.stack.length - 1].refresh(); }, body: () => {
      cv = h('canvas', { class: 'web-cv', 'aria-label': '별자리판. 끌어서 움직이고 별을 누릅니다' }); g = cv.getContext('2d'); info = h('div', { class: 'web-info', 'aria-live': 'polite' }); wire();
      const find = h('input', { class: 'web-find', type: 'search', placeholder: '찾기: 치명타, 불…', 'aria-label': '별 찾기', oninput: e => { WV.find = e.target.value; draw(); } }); find.value = WV.find;
      const back = () => {
        const n = c.web.length; if (!n) { uiDeny('켠 별이 없습니다'); return; } const fee = webFee(c) * n >> 1, lack = fee - G.s.gold;
        if (lack > 0) { uiNotice('골드가 부족합니다', ['켠 별 ' + n + '개를 모두 끄려면 ' + fmt(fee) + 'G가 듭니다.', '가진 돈은 ' + fmt(G.s.gold) + 'G라 ' + fmt(lack) + 'G가 더 필요합니다.'], '확인'); return; }
        uiConfirm('별을 모두 끌까요?', '켠 별 ' + n + '개를 모두 끄고 점수를 돌려받습니다. ' + fmt(fee) + 'G가 듭니다.', '모두 끄기', () => { G.s.gold -= fee; c.web = []; pick(null); redo(); });
      };
      setTimeout(() => { if (!dead) { draw(); panel(); } }, 0);
      return h('div', { class: 'web-box' }, h('div', { class: 'web-top' }, h('span', null, '남은 별 ', h('b', { id: 'web-left' }, '')), find, h('button', { class: 'btn sm', id: 'web-auto', disabled: lock, onclick: () => { const n = webAuto(c); if (n) uiLog(c.name + ': 별 ' + n + '개를 추천대로 켰습니다.', 'good'); sfx(n ? 'level' : 'ui'); pick(null); redo(); } }, '추천대로'), h('button', { class: 'btn sm', id: 'web-clear', disabled: lock, onclick: back }, '모두 끄기')),
        h('div', { class: 'web-mid' }, cv, h('div', { class: 'web-z' }, h('button', { class: 'btn sm', 'aria-label': '크게', onclick: () => zoom(1.35) }, '+'), h('button', { class: 'btn sm', 'aria-label': '작게', onclick: () => zoom(1 / 1.35) }, '−'), h('button', { class: 'btn sm', 'aria-label': '내 자리로', onclick: () => { const o = N[webHome(c)]; WV.x = o.x * 1.75; WV.y = o.y * 1.75; WV.z = .46; draw(); } }, '⌂'))), info);
    }
  }); addEventListener('resize', draw);
}
