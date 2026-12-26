/* ================= 05 render · 저해상도 버퍼에 그려서 정수배로 키운다 ================= */
const R = { cv: null, ctx: null, buf: null, b: null, light: null, lctx: null, S: 4, bw: 0, bh: 0, dpr: 1, ox: 0, oy: 0, rows: [], vg: null, cap: 2, slow: 0 };      // cap: 일러스트풍 해상도 상한(기기가 버거워하면 낮춘다)
function resize() {
  const cv = R.cv; if (!cv) return;
  const w = cv.clientWidth || window.innerWidth || 360, h = cv.clientHeight || window.innerHeight || 640;
  const soft = G.gfx === 'soft', dpr = Math.min(window.devicePixelRatio || 1, soft ? R.cap : 3);
  R.dpr = dpr; cv.width = Math.max(2, Math.round(w * dpr)); cv.height = Math.max(2, Math.round(h * dpr));
  const tileCss = clamp(Math.min(w, h) / 9.5, 34, 60);
  R.ctx = cv.getContext('2d'); R.vg = null;
  if (soft) { R.S = tileCss * dpr / 16; return; }      // 일러스트풍은 배율이 소수여도 된다
  R.S = Math.max(2, Math.round(tileCss * dpr / 16));
  R.bw = Math.ceil(cv.width / R.S) + 1; R.bh = Math.ceil(cv.height / R.S) + 1;
  if (!R.buf) { R.buf = mkCanvas(R.bw, R.bh); R.light = mkCanvas(R.bw, R.bh); } else { R.buf.width = R.bw; R.buf.height = R.bh; R.light.width = R.bw; R.light.height = R.bh; }
  R.b = R.buf.getContext('2d'); R.b.imageSmoothingEnabled = false; R.lctx = R.light.getContext('2d');
  R.ctx = cv.getContext('2d'); R.vg = null;
}
function camCalc() {
  const u = W.ctrl, m = W.map, mw = m.w * 16, mh = m.h * 16;
  if (G.gfx === 'soft') {      // 소수 좌표 그대로: 화면이 매끄럽게 따라간다
    const sw = R.cv.width / R.S, sh = R.cv.height / R.S; let sx = R.ox, sy = R.oy;
    if (u) { sx = u.fx * 16 + 8 - sw / 2; sy = u.fy * 16 + 8 - sh / 2; }
    R.ox = mw <= sw ? -(sw - mw) / 2 : clamp(sx, 0, mw - sw); R.oy = mh <= sh ? -(sh - mh) / 2 : clamp(sy, 0, mh - sh); return;
  }
  const vw = Math.floor(R.cv.width / R.S), vh = Math.floor(R.cv.height / R.S);
  let x = R.ox, y = R.oy;
  if (u) { x = Math.round(u.fx * 16) + 8 - (vw >> 1); y = Math.round(u.fy * 16) + 8 - (vh >> 1); }
  if (mw <= vw) x = -((vw - mw) >> 1); else x = clamp(x, 0, mw - vw);
  if (mh <= vh) y = -((vh - mh) >> 1); else y = clamp(y, 0, mh - vh);
  R.ox = x; R.oy = y;
}
function camSnap() { if (R.cv && W.map) camCalc(); }
function screenToTile(cx, cy) {      // CSS 좌표 → 타일 좌표(실수)
  const rect = R.cv.getBoundingClientRect();
  const ax = (cx - rect.left) * R.dpr / R.S + R.ox, ay = (cy - rect.top) * R.dpr / R.S + R.oy;
  return { x: ax / 16, y: ay / 16 };
}
function unitFrame(u) {
  const sp = u.spr, m = sp.mode; let i = 0;
  if (m === 'walk') { if (u.mv) i = [0, 1, 0, 2][Math.floor(u.anim * 9) % 4]; }
  else if (m === 'ride') { if (u.mv) i = Math.floor(u.anim * 9) % 2; }
  else if (m === 'two') i = Math.floor(u.anim * 2.4) % 2;
  else if (m === 'fly') i = Math.floor(u.anim * 9) % 2;
  return sp.fr[i] || sp.fr[0];
}
function drawUnit(b, u, ox, oy) {
  const sp = u.spr, px = Math.round(u.fx * 16) + 8 - ox, py = Math.round(u.fy * 16) + 14 - oy, O = G.spr.obj;
  const fr = unitFrame(u);
  if (!u.isObj && !u.dead) { b.drawImage(O.shadow.c, px - 5, py - 2); if (sp.big) { b.drawImage(O.shadow.c, px - 11, py - 2); b.drawImage(O.shadow.c, px + 1, py - 2); } }
  let dx = 0, dy = 0; const a = u.act;
  if (a && a.lunge) { const k = Math.sin(Math.min(1, a.t / a.dur) * Math.PI); dx = clamp(a.tx - u.x, -1, 1) * 5 * k; dy = clamp(a.ty - u.y, -1, 1) * 5 * k; }
  if (sp.fly) dy -= 5 + Math.round(Math.sin(u.anim * 4) * 1.5);
  if (sp.mode === 'walk' && u.mv && (Math.floor(u.anim * 9) % 2 === 1)) dy -= 1;
  if (u.buffs.stun) dx += Math.round(Math.sin(W.t * 40));
  if (u.dead) { b.globalAlpha = Math.max(0, 1 - u.deadT / 0.45); dy -= u.deadT * 10; }
  let img = fr; if (u.face < 0 && !u.isObj) img = sprFlip(fr);
  if (u.d && u.d.elite && !u.dead) { b.globalAlpha = 0.35 + 0.2 * Math.sin(W.t * 6); const wh = sprWhite(img); b.drawImage(wh.c, Math.round(px + dx - wh.ax) - 1, Math.round(py + dy - wh.ay)); b.drawImage(wh.c, Math.round(px + dx - wh.ax) + 1, Math.round(py + dy - wh.ay)); b.drawImage(wh.c, Math.round(px + dx - wh.ax), Math.round(py + dy - wh.ay) - 1); b.globalAlpha = 1; }
  blit(b, u.flash > 0 ? sprWhite(img) : img, px + dx, py + dy);
  if (u.buffs.freeze && !u.dead) { b.globalAlpha = 0.55; const wh = sprWhite(img); b.drawImage(wh.c, Math.round(px + dx - wh.ax), Math.round(py + dy - wh.ay)); b.globalAlpha = 0.5; b.fillStyle = '#7ad7ff'; b.fillRect(px - 6, py - 3, 2, 2); b.fillRect(px + 4, py - 5, 2, 2); b.fillRect(px - 1, py - sp.h + 2, 2, 2); }
  b.globalAlpha = 1;
  if (u.dead) return;
  const top = py - sp.h - (sp.fly ? 6 : 0) - 2;
  if (u.buffs.stun) { b.fillStyle = '#ffd23f'; const an = W.t * 8; for (let i = 0; i < 3; i++) b.fillRect(Math.round(px + Math.cos(an + i * 2.09) * 5), Math.round(top + 4 + Math.sin(an + i * 2.09) * 2), 2, 2); }
  if (u.kind === 'mon') {
    if (u.hp < u.maxHp || u === W.target || u.ai.state === 'aggro') {
      const bw = sp.big ? 26 : 14, x0 = px - (bw >> 1);
      b.fillStyle = '#1b1526'; b.fillRect(x0 - 1, top - 1, bw + 2, 5);
      b.fillStyle = '#4a1a22'; b.fillRect(x0, top, bw, 2);
      b.fillStyle = (u.d.elite || u.d.boss) ? '#ffb347' : '#e5484d'; b.fillRect(x0, top, Math.max(0, Math.ceil(bw * u.hp / u.maxHp)), 2);
      b.fillStyle = '#3a3320'; b.fillRect(x0, top + 2, bw, 1);
      if (u.ai.state === 'aggro') { b.fillStyle = '#ffd23f'; b.fillRect(x0, top + 2, Math.round(bw * Math.min(1, u.tick / 100)), 1); }
    }
  } else if (u.kind === 'cmd') {
    let px2 = px - 5;
    if (u.buffs.guard) { b.fillStyle = '#8fb8ff'; b.fillRect(px2, top + 5, 3, 3); px2 += 4; }
    if (u.buffs.haste || u.buffs.fruit) { b.fillStyle = '#ffd23f'; b.fillRect(px2, top + 5, 3, 3); px2 += 4; }
    if (u.buffs.bless) { b.fillStyle = '#fff2a8'; b.fillRect(px2, top + 5, 3, 3); px2 += 4; }
    if (u.buffs.slow) { b.fillStyle = '#7a8cff'; b.fillRect(px2, top + 5, 3, 3); }
    if (W.mode === 'scn') {
      b.fillStyle = '#1b1526'; b.fillRect(px - 8, top - 1, 16, 4); b.fillStyle = '#1f4a2b'; b.fillRect(px - 7, top, 14, 2);
      b.fillStyle = '#7ce38b'; b.fillRect(px - 7, top, Math.max(0, Math.ceil(14 * u.hp / u.maxHp)), 2);
      if (u === W.ctrl) blit(b, O.arrowDn, px, top - 3 + Math.round(Math.sin(W.t * 6)));
    }
  }
}
function drawPet(b, ox, oy) {
  const pet = W.pet; if (!pet) return;
  const sp = G.spr.pet[pet.p.kind][petStage(pet.p) - 1], px = Math.round(pet.x * 16) + 8 - ox, py = Math.round(pet.y * 16) + 12 - oy + Math.round(Math.sin(W.t * 5) * 1.5);
  b.globalAlpha = 0.6; b.drawImage(G.spr.obj.shadow.c, px - 5, Math.round(pet.y * 16) + 13 - oy); b.globalAlpha = 1;
  blit(b, pet.face < 0 ? sprFlip(sp) : sp, px, py);
}
function drawTelegraphs(b, ox, oy) {
  for (const c of W.casts) {
    const k = Math.min(1, c.t / c.dur), a = (0.2 + 0.3 * k).toFixed(2), s = Math.round(14 * k);
    for (const p of c.tiles) {
      const x = p.x * 16 - ox, y = p.y * 16 - oy;
      b.fillStyle = 'rgba(255,60,60,' + a + ')'; b.fillRect(x, y, 16, 16);
      b.fillStyle = 'rgba(255,200,120,' + (0.3 + 0.4 * k).toFixed(2) + ')'; b.fillRect(x + 8 - (s >> 1), y + 8 - (s >> 1), s, s);
      b.fillStyle = '#ff5a5a'; b.fillRect(x, y, 16, 1); b.fillRect(x, y + 15, 16, 1); b.fillRect(x, y, 1, 16); b.fillRect(x + 15, y, 1, 16);
    }
  }
  const t = W.target;
  if (t && !t.dead) { const px = Math.round(t.fx * 16) + 8 - ox, py = Math.round(t.fy * 16) + 13 - oy; b.globalAlpha = 0.6 + 0.4 * Math.sin(W.t * 8); blit(b, G.spr.obj.ringR, px, py); b.globalAlpha = 1; }
  const u = W.ctrl;
  if (u && !u.dead && W.mode === 'scn') { const px = Math.round(u.fx * 16) + 8 - ox, py = Math.round(u.fy * 16) + 13 - oy; blit(b, G.spr.obj.ringG, px, py); }
}
function drawProj(b, ox, oy) {
  for (const p of W.proj) {
    const x = Math.round(p.x * 16) - ox, y = Math.round(p.y * 16) - oy, cx = Math.cos(p.ang), sy = Math.sin(p.ang), col = PROJ_COL[p.kind] || '#ffffff';
    if (p.kind === 'arrow') { const n = p.o.big ? 9 : 6; for (let i = 0; i < n; i++) { b.fillStyle = i < 2 ? '#ffffff' : '#c9a06a'; b.fillRect(Math.round(x - cx * i), Math.round(y - sy * i), 1, 1); } }
    else {
      b.fillStyle = col; b.fillRect(x - 2, y - 1, 4, 2); b.fillRect(x - 1, y - 2, 2, 4); b.fillStyle = '#ffffff'; b.fillRect(x - 1, y - 1, 2, 2);
      b.fillStyle = col; b.globalAlpha = 0.55; b.fillRect(Math.round(x - cx * 4) - 1, Math.round(y - sy * 4) - 1, 2, 2); b.globalAlpha = 0.3; b.fillRect(Math.round(x - cx * 7), Math.round(y - sy * 7), 1, 1); b.globalAlpha = 1;
    }
  }
}
function drawFx(b, ox, oy) {
  for (const f of W.fx) {
    if (f.delay > 0) continue;
    const k = f.t / f.dur; let x = f.x * 16 + 8 - ox, y = f.y * 16 + 8 - oy;
    if (f.u && !f.u.gone && f.type !== 'slash') { x = Math.round(f.u.fx * 16) + 8 - ox; y = Math.round(f.u.fy * 16) + 8 - oy; }
    switch (f.type) {
      case 'slash': {
        const r = f.big ? 10 : 7, dir = f.face > 0 ? 1 : -1, a0 = f.face > 0 ? -1.3 : Math.PI + 1.3, n = f.big ? 14 : 10, s = f.big ? 2 : 1;
        for (let i = 0; i < n; i++) {
          const t = k * 1.5 - i * 0.055; if (t < 0 || t > 1) continue;
          const an = a0 + dir * t * 2.5; b.fillStyle = i < 3 ? '#ffffff' : (i < 7 ? '#cfe8ff' : '#8fb8ff');
          b.fillRect(Math.round(x + Math.cos(an) * r), Math.round(y - 2 + Math.sin(an) * r * 0.9), s, s);
          if (i < 5) b.fillRect(Math.round(x + Math.cos(an) * (r - 2)), Math.round(y - 2 + Math.sin(an) * (r - 2) * 0.9), 1, 1);
        }
        break;
      }
      case 'spark': { b.fillStyle = f.col || '#ffffff'; const d = 2 + k * 6; for (let i = 0; i < 6; i++) { const an = i * 1.047 + 0.3; b.fillRect(Math.round(x + Math.cos(an) * d), Math.round(y - 3 + Math.sin(an) * d), 1, 1); } if (k < 0.5) b.fillRect(x - 1, y - 4, 2, 2); break; }
      case 'puff': { b.globalAlpha = 1 - k; b.fillStyle = f.col || '#e6e1f0'; const d = 3 + k * 7, s = k < 0.5 ? 3 : 2; for (let i = 0; i < 7; i++) { const an = i * 0.9; b.fillRect(Math.round(x + Math.cos(an) * d) - 1, Math.round(y - 2 + Math.sin(an) * d * 0.7 - k * 4) - 1, s, s); } b.globalAlpha = 1; break; }
      case 'ring': { const r = (f.r || 1.4) * 16 * (0.3 + 0.7 * k), n = Math.max(16, Math.round(r * 1.3)); b.globalAlpha = 1 - k * 0.8; b.fillStyle = f.col || '#ffffff'; for (let i = 0; i < n; i++) { const an = i / n * 6.283; b.fillRect(Math.round(x + Math.cos(an) * r), Math.round(y + Math.sin(an) * r * 0.8), 2, 1); } b.globalAlpha = 1; break; }
      case 'boom': {
        const r = 4 + k * 15, r2 = r * r, ri2 = Math.max(0, r - 5) * Math.max(0, r - 5); b.globalAlpha = 1 - k * k;
        for (let dy = -Math.ceil(r); dy <= r; dy += 2) for (let dx = -Math.ceil(r); dx <= r; dx += 2) { const d = dx * dx + dy * dy; if (d > r2) continue; b.fillStyle = d < ri2 ? (k < 0.4 ? '#fff1a8' : 'rgba(0,0,0,0)') : (f.col || '#ff8a3c'); if (d >= ri2 || k < 0.4) b.fillRect(x + dx, y + dy, 2, 2); }
        b.globalAlpha = 1; break;
      }
      case 'burst': { const tx = f.x * 16 - ox, ty = f.y * 16 - oy, s = Math.round(4 + k * 12); b.globalAlpha = 1 - k; b.fillStyle = f.col || '#ff8a3c'; b.fillRect(tx + 8 - (s >> 1), ty + 8 - (s >> 1), s, s); if (k < 0.35) { b.fillStyle = '#ffffff'; b.fillRect(tx + 5, ty + 5, 6, 6); } b.globalAlpha = 1; break; }
      case 'frost': {
        b.globalAlpha = (1 - k) * 0.5; b.fillStyle = '#9fe0ff'; b.fillRect(f.x * 16 - 16 - ox, f.y * 16 - 16 - oy, 48, 48); b.globalAlpha = 1 - k; b.fillStyle = '#ffffff';
        for (let i = 0; i < 9; i++) { const sx = x + ((i % 3) - 1) * 16 + ((i * 7) % 5) - 2, sy = y + (Math.floor(i / 3) - 1) * 16 + ((i * 5) % 7) - 3 - Math.round(k * 4); b.fillRect(sx - 2, sy, 5, 1); b.fillRect(sx, sy - 2, 1, 5); }
        b.globalAlpha = 1; break;
      }
      case 'bolt': {
        b.globalAlpha = 1 - k * 0.6; let bx = x, by = y - 4;
        for (let i = 0; i < 14; i++) { const nx = x + (((i * 37 + (f.x | 0) * 11) % 9) - 4) * (i ? 1 : 0), ny = y - 4 - i * 6; b.fillStyle = '#fff7c2'; b.fillRect(Math.min(bx, nx) - 1, ny, Math.abs(nx - bx) + 3, 2); b.fillStyle = '#ffffff'; b.fillRect(nx, ny, 2, 7); bx = nx; by = ny; }
        b.fillStyle = '#fff7c2'; b.globalAlpha = (1 - k) * 0.5; b.fillRect(x - 9, y - 9, 18, 18); b.globalAlpha = 1; break;
      }
      case 'smite': { b.globalAlpha = (1 - k) * 0.9; b.fillStyle = '#fff1a8'; b.fillRect(x - 3, y - 70, 6, 74); b.fillStyle = '#ffffff'; b.fillRect(x - 1, y - 70, 2, 74); b.fillRect(x - 6, y + 1, 12, 2); b.globalAlpha = 1; break; }
      case 'heal': { b.fillStyle = '#7ce38b'; b.globalAlpha = 1 - k; for (let i = 0; i < 4; i++) { const sx = x + [-6, 5, -2, 7][i], sy = y - 2 - i * 3 - Math.round(k * 12); b.fillRect(sx - 1, sy, 3, 1); b.fillRect(sx, sy - 1, 1, 3); } b.globalAlpha = 1; break; }
      case 'buff': { b.fillStyle = f.col || '#ffffff'; b.globalAlpha = 1 - k; for (let j = 0; j < 2; j++) { const yy = y + 4 - Math.round((k + j * 0.3) * 18); for (let i = 0; i < 12; i++) { const an = i / 12 * 6.283 + W.t * 4; b.fillRect(Math.round(x + Math.cos(an) * 8), Math.round(yy + Math.sin(an) * 3), 1, 1); } } b.globalAlpha = 1; break; }
      case 'levelup': {
        b.globalAlpha = (1 - k) * 0.55; b.fillStyle = '#ffd23f'; b.fillRect(x - 5, y - 60, 10, 66); b.fillStyle = '#fff7c2'; b.fillRect(x - 2, y - 60, 4, 66); b.globalAlpha = 1 - k; b.fillStyle = '#ffffff';
        for (let i = 0; i < 8; i++) { const an = i * 0.785 + k * 3, d = 6 + k * 12; b.fillRect(Math.round(x + Math.cos(an) * d), Math.round(y - 6 - k * 22 + Math.sin(an) * 4), 2, 2); }
        b.globalAlpha = 1; break;
      }
      case 'arrowfall': { const yy = y - 26 + Math.round(k * 26); b.fillStyle = '#c9a06a'; b.fillRect(x, yy - 6, 1, 6); b.fillStyle = '#ffffff'; b.fillRect(x, yy, 1, 2); if (k > 0.85) { b.fillStyle = '#ffffff'; b.fillRect(x - 2, y, 5, 1); } break; }
      case 'mark': { const s = Math.round(7 - k * 3), tx = f.x * 16 + 8 - ox, ty = f.y * 16 + 8 - oy; b.globalAlpha = 1 - k; b.fillStyle = '#ffd23f'; for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { b.fillRect(tx + sx * s - (sx > 0 ? 2 : 0), ty + sy * s, 3, 1); b.fillRect(tx + sx * s, ty + sy * s - (sy > 0 ? 2 : 0), 1, 3); } b.globalAlpha = 1; break; }
      case 'alert': { const h = (f.u && f.u.spr) ? f.u.spr.h : 16, yy = y + 6 - h - 8 - Math.round(Math.sin(k * 3.14) * 3); b.fillStyle = '#1b1526'; b.fillRect(x - 2, yy - 1, 4, 9); b.fillStyle = '#ff5a5a'; b.fillRect(x - 1, yy, 2, 4); b.fillRect(x - 1, yy + 5, 2, 2); break; }
      case 'trail': { const x2 = f.x2 * 16 + 8 - ox, y2 = f.y2 * 16 + 8 - oy; b.fillStyle = '#ffe9a0'; b.globalAlpha = (1 - k) * 0.8; for (let i = 0; i <= 10; i++) b.fillRect(Math.round(x + (x2 - x) * i / 10) - 1, Math.round(y + (y2 - y) * i / 10) - 3, 3, 3); b.globalAlpha = 1; break; }
    }
  }
}
function drawLight(b, ox, oy) {
  const L = R.lctx, m = W.map;
  L.globalCompositeOperation = 'source-over'; L.clearRect(0, 0, R.bw, R.bh); L.fillStyle = 'rgba(8,6,18,0.72)'; L.fillRect(0, 0, R.bw, R.bh);
  L.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r) => { const g = L.createRadialGradient(x, y, r * 0.2, x, y, r); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); L.fillStyle = g; L.fillRect(x - r, y - r, r * 2, r * 2); };
  for (const u of W.units) if (u.kind === 'cmd' && !u.dead) hole(Math.round(u.fx * 16) + 8 - ox, Math.round(u.fy * 16) + 6 - oy, u === W.ctrl ? 84 : 54);
  for (const l of m.lights) { const x = l.x * 16 + 8 - ox, y = l.y * 16 + 4 - oy; if (x < -90 || y < -90 || x > R.bw + 90 || y > R.bh + 90) continue; hole(x, y, l.r * 16 * (0.94 + 0.06 * Math.sin(W.t * 5 + l.x))); }
  for (const p of W.proj) hole(Math.round(p.x * 16) - ox, Math.round(p.y * 16) - oy, 18);
  for (const c of W.casts) for (const p of c.tiles) hole(p.x * 16 + 8 - ox, p.y * 16 + 8 - oy, 15);
  b.drawImage(R.light, 0, 0);
}
function hiText(c, txt, x, y, col, px, bold) {
  const o = Math.max(1, Math.round(px / (bold ? 11 : (px % 14 === 0 ? 14 : 11))));
  c.font = (bold ? 'bold ' : '') + px + 'px ' + (bold || px % 14 !== 0 ? 'Galmuri11' : 'Galmuri14') + ', "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  c.fillStyle = '#1b1526';
  c.fillText(txt, x - o, y); c.fillText(txt, x + o, y); c.fillText(txt, x, y - o); c.fillText(txt, x, y + o);
  c.fillText(txt, x - o, y - o); c.fillText(txt, x + o, y - o); c.fillText(txt, x - o, y + o); c.fillText(txt, x + o, y + o);
  c.fillStyle = col; c.fillText(txt, x, y);
}
const TXT_STYLE = {
  dmg: ['#ffffff', 14, 0], crit: ['#ffd23f', 22, 1], hurt: ['#ff6b6b', 14, 0], heal: ['#7ce38b', 14, 0], mp: ['#74aef2', 14, 0], gold: ['#f0b541', 11, 0], exp: ['#8fe8c8', 11, 0],
  skill: ['#ffe9a0', 14, 0], adv: ['#7ce38b', 11, 0], dis: ['#a59fc4', 11, 0], miss: ['#c9c4dc', 11, 0], lv: ['#ffd23f', 22, 1]
};
function drawHi(c, ox, oy) {
  const S = R.S, m = W.map, cw = R.cv.width, ch = R.cv.height, u1 = Math.max(1, Math.round(R.dpr));
  if (m.theme.night) { c.fillStyle = G.s.flags.s4 ? 'rgba(255,196,120,0.07)' : 'rgba(28,30,96,0.17)'; c.fillRect(0, 0, cw, ch); }
  if (m.theme.fog) { c.fillStyle = 'rgba(210,235,225,0.07)'; for (let i = 0; i < 4; i++) { const y = ((i * 0.27 + W.t * 0.012 * (i % 2 ? 1 : -1)) % 1 + 1) % 1 * ch; c.fillRect(0, y, cw, ch * 0.12); } }
  if (!R.vg) { const g = c.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.35, cw / 2, ch / 2, Math.max(cw, ch) * 0.72); g.addColorStop(0, 'rgba(10,8,24,0)'); g.addColorStop(1, 'rgba(10,8,24,0.42)'); R.vg = g; }
  c.fillStyle = R.vg; c.fillRect(0, 0, cw, ch);
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  for (const u of W.units) {
    if (u.kind !== 'npc') continue;
    const x = (Math.round(u.fx * 16) + 8 - ox) * S, y = (Math.round(u.fy * 16) + 14 - oy - u.spr.h - 2) * S;
    if (x < -200 || y < -50 || x > cw + 200 || y > ch + 50) continue;
    hiText(c, u.name, x, y, '#f4ead2', 11 * u1, false); hiText(c, u.role, x, y - 12 * u1, '#f0b541', 11 * u1, false);
  }
  for (const p of m.portals) {
    const x = (p.x * 16 + 8 - ox) * S, y = (p.y * 16 - 5 - oy) * S; if (x < -200 || y < -50 || x > cw + 200 || y > ch + 50) continue;
    const lock = p.need && !G.s.flags[p.need];
    hiText(c, (lock ? '잠김 · ' : '') + p.label, x, y, p.red || lock ? '#ff9a8a' : '#c9f3ff', 11 * u1, false);
  }
  const q = curQuest();
  if (q && q.type === 'talk') { const n = W.units.find(v => v.kind === 'npc' && v.nid === q.npc); if (n) hiText(c, '!', (Math.round(n.fx * 16) + 8 - ox) * S, (Math.round(n.fy * 16) + 14 - oy - n.spr.h - 16 + Math.sin(W.t * 5) * 2) * S, '#ffd23f', 22 * u1, true); }
  for (const f of W.texts) {
    const k = f.t / f.dur, st = TXT_STYLE[f.cls] || TXT_STYLE.dmg;
    const x = ((f.x + 0.5 + f.ox) * 16 - ox) * S, y = ((f.y + 0.3) * 16 - oy - (f.cls === 'skill' ? 4 + k * 6 : k * 16)) * S;
    c.globalAlpha = k > 0.7 ? Math.max(0, (1 - k) / 0.3) : 1;
    hiText(c, f.txt, x, y, st[0], st[1] * u1, !!st[2]);
  }
  c.globalAlpha = 1;
}
function render() {
  if (G.gfx === 'soft') return renderSoft();
  const m = W.map; if (!m || !R.b) return;
  camCalc();
  const b = R.b; let ox = R.ox, oy = R.oy;
  if (W.shake > 0) { ox += Math.round((Math.random() - 0.5) * W.shake * 2); oy += Math.round((Math.random() - 0.5) * W.shake * 2); }
  b.globalAlpha = 1; b.fillStyle = m.theme.bg; b.fillRect(0, 0, R.bw, R.bh);
  b.drawImage(m.ground[Math.floor(W.t * 1.6) % 2], -ox, -oy);
  drawTelegraphs(b, ox, oy);
  const y0 = Math.max(0, Math.floor(oy / 16) - 1), y1 = Math.min(m.h - 1, Math.floor((oy + R.bh) / 16) + 3), x0 = Math.floor(ox / 16) - 2, x1 = Math.floor((ox + R.bw) / 16) + 2;
  const rows = R.rows; for (let y = y0; y <= y1; y++) { if (rows[y]) rows[y].length = 0; else rows[y] = []; }
  for (const u of W.units) { const ry = clamp(Math.round(u.fy), y0, y1); if (u.fx >= x0 - 1 && u.fx <= x1 + 1 && Math.round(u.fy) >= y0 && Math.round(u.fy) <= y1) rows[ry].push(u); }
  if (W.pet && W.ctrl && !W.ctrl.dead) { const ry = Math.round(W.pet.y); if (ry >= y0 && ry <= y1) rows[ry].push(W.pet); }
  const O = G.spr.obj, at = Math.floor(W.t * 7);
  for (let y = y0; y <= y1; y++) {
    const objs = m.objs[y];
    for (let i = 0; i < objs.length; i++) {
      const ob = objs[i]; if (ob.x < x0 || ob.x > x1) continue;
      let sp = O[ob.k]; if (!sp) continue; if (sp.length) sp = ob.anim ? sp[at % sp.length] : sp[ob.v || 0];
      blit(b, sp, ob.x * 16 + 8 - ox, y * 16 + 16 - oy);
    }
    const us = rows[y]; if (us.length > 1) us.sort((a, c) => (a.fy === undefined ? a.y : a.fy) - (c.fy === undefined ? c.y : c.fy));
    for (const u of us) { if (u.p) drawPet(b, ox, oy); else drawUnit(b, u, ox, oy); }
  }
  drawProj(b, ox, oy); drawFx(b, ox, oy);
  if (m.dark) drawLight(b, ox, oy);
  const c = R.ctx; c.imageSmoothingEnabled = false; c.globalAlpha = 1;
  c.drawImage(R.buf, 0, 0, R.bw, R.bh, 0, 0, R.bw * R.S, R.bh * R.S);
  drawHi(c, ox, oy);
}
