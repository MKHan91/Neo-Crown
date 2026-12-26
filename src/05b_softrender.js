/* ================= 05b soft render · 일러스트풍은 화면 해상도 그대로, 부드럽게 그린다 =================
   좌표계는 도트판과 같다(아트 px, 타일 = 16). 캔버스에 배율 변환을 걸어 두고 소수 좌표 그대로 그린다. */
const SFONT = '"Jua","Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif';
function softWhite(fr, col) {      // 맞았을 때 번쩍이는 단색 실루엣
  const cache = fr.tint || (fr.tint = {});
  if (!cache[col]) { const c = mkCanvas(fr.c.width, fr.c.height), g = c.getContext('2d'); g.drawImage(fr.c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); cache[col] = c; }
  return cache[col];
}
function softBar(c, x, y, w, hgt, k, col, back) {
  sPoly(c, [x - .5, y - .5, x + w + .5, y - .5, x + w + .5, y + hgt + .5, x - .5, y + hgt + .5], (hgt + 1) / 2); c.fillStyle = 'rgba(27,21,38,.92)'; c.fill();
  c.fillStyle = back; c.fillRect(x, y, w, hgt);
  if (k > 0) { c.fillStyle = col; c.fillRect(x, y, Math.max(.6, w * Math.min(1, k)), hgt); c.fillStyle = 'rgba(255,255,255,.32)'; c.fillRect(x, y, Math.max(.6, w * Math.min(1, k)), hgt * .4); }
}
function softUnit(c, u) {
  const sp = u.spr, px = u.fx * 16 + 8, py = u.fy * 16 + 14, fr = unitFrame(u);
  if (!u.isObj && !u.dead) { c.fillStyle = 'rgba(22,14,44,.26)'; sEll(c, px, py + .3, sp.big ? 10.5 : 5.4, sp.big ? 3.4 : 1.9); c.fill(); }
  let dx = 0, dy = 0, rot = 0, sx = 1, sy = 1, alpha = 1; const a = u.act;
  if (a && a.lunge) { const k = Math.sin(Math.min(1, a.t / a.dur) * Math.PI); dx = clamp(a.tx - u.x, -1, 1) * 5 * k; dy = clamp(a.ty - u.y, -1, 1) * 5 * k; rot = u.face * .16 * k; }
  if (sp.fly) dy -= 5 + Math.sin(u.anim * 4) * 1.5;
  else if (!u.isObj) {
    if (u.mv) { const ph = u.anim * 14.1; dy -= Math.abs(Math.sin(ph)) * (sp.mode === 'ride' ? .9 : 1.3); rot += Math.sin(ph) * (sp.mode === 'walk' || sp.mode === 'one' ? .05 : .02); }
    else { const b = Math.sin(u.anim * 2.6) * (sp.mode === 'two' ? .034 : .013); sy = 1 + b; sx = 1 - b * .6; }
  }
  if (u.buffs.stun) dx += Math.sin(W.t * 40) * .8;
  if (u.dead) { alpha = Math.max(0, 1 - u.deadT / 0.45); dy -= u.deadT * 9; sy *= 1 - u.deadT * .5; }
  c.save(); c.translate(px + dx, py + dy); if (rot) c.rotate(rot); c.scale((u.face < 0 && !u.isObj ? -1 : 1) * sx, sy); c.globalAlpha = alpha;
  if (u.d && u.d.elite && !u.dead) { c.shadowColor = 'rgba(255,214,90,' + (0.6 + 0.3 * Math.sin(W.t * 6)).toFixed(2) + ')'; c.shadowBlur = 9 * R.dpr; }
  c.drawImage(fr.c, -fr.ax, -fr.ay, fr.w, fr.h);
  c.shadowBlur = 0; c.shadowColor = 'rgba(0,0,0,0)';
  if (u.flash > 0) { c.globalAlpha = alpha * .82; c.drawImage(softWhite(fr, '#ffffff'), -fr.ax, -fr.ay, fr.w, fr.h); }
  else if (u.buffs.freeze && !u.dead) { c.globalAlpha = .5; c.drawImage(softWhite(fr, '#a8e4ff'), -fr.ax, -fr.ay, fr.w, fr.h); }
  c.restore();
  if (u.dead) return;
  const top = py - sp.h - (sp.fly ? 6 : 0) - 2.5;
  if (u.buffs.stun) { c.fillStyle = '#ffd23f'; const an = W.t * 8; for (let i = 0; i < 3; i++) softStar(c, px + Math.cos(an + i * 2.09) * 5, top + 4 + Math.sin(an + i * 2.09) * 2, 1.3); }
  if (u.kind === 'mon') {
    if (u.hp < u.maxHp || u === W.target || u.ai.state === 'aggro') {
      const bw = sp.big ? 26 : 14, x0 = px - bw / 2;
      softBar(c, x0, top, bw, 1.9, u.hp / u.maxHp, (u.d.elite || u.d.boss) ? '#ffb347' : '#ef5a5f', '#4a1a22');
      if (u.ai.state === 'aggro') { c.fillStyle = 'rgba(27,21,38,.8)'; c.fillRect(x0, top + 2.6, bw, .9); c.fillStyle = '#ffd23f'; c.fillRect(x0, top + 2.6, bw * Math.min(1, u.tick / 100), .9); }
    }
  } else if (u.kind === 'cmd') {
    let bx = px - 5;
    for (const [on, col] of [[u.buffs.guard, '#8fb8ff'], [u.buffs.haste || u.buffs.fruit, '#ffd23f'], [u.buffs.bless, '#fff2a8'], [u.buffs.slow, '#7a8cff']]) if (on) { sEll(c, bx + 1.4, top + 6.2, 1.5, 1.5); c.fillStyle = col; c.fill(); c.strokeStyle = 'rgba(27,21,38,.8)'; c.lineWidth = .4; c.stroke(); bx += 3.8; }
    if (W.mode === 'scn') {
      softBar(c, px - 7, top, 14, 1.9, u.hp / u.maxHp, '#7ce38b', '#1f4a2b');
      if (u === W.ctrl) { const ay = top - 3.6 + Math.sin(W.t * 6); sPoly(c, [px - 2.4, ay - 2.2, px + 2.4, ay - 2.2, px, ay + 1], .5); c.fillStyle = '#ffd23f'; c.fill(); c.strokeStyle = 'rgba(27,21,38,.85)'; c.lineWidth = .45; c.stroke(); }
    }
  }
}
function softStar(c, x, y, r) { c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * .7854 - 1.571, rr = i % 2 ? r * .42 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fill(); }
function softPetDraw(c) {
  const pet = W.pet; if (!pet) return;
  const sp = G.spr.pet[pet.p.kind][petStage(pet.p) - 1], px = pet.x * 16 + 8, py = pet.y * 16 + 12 + Math.sin(W.t * 5) * 1.4;
  c.fillStyle = 'rgba(22,14,44,.2)'; sEll(c, px, pet.y * 16 + 13.6, 4.2, 1.5); c.fill();
  c.save(); c.translate(px, py); const b = Math.sin(W.t * 5) * .04; c.scale(pet.face < 0 ? -(1 - b) : 1 - b, 1 + b); c.drawImage(sp.c, -sp.ax, -sp.ay, sp.w, sp.h); c.restore();
}
function softTelegraphs(c) {
  for (const cs of W.casts) {
    const k = Math.min(1, cs.t / cs.dur), s = 14 * k;
    for (const p of cs.tiles) {
      const x = p.x * 16, y = p.y * 16;
      sPoly(c, [x + .6, y + .6, x + 15.4, y + .6, x + 15.4, y + 15.4, x + .6, y + 15.4], 3); c.fillStyle = 'rgba(255,60,60,' + (0.18 + 0.3 * k).toFixed(2) + ')'; c.fill(); c.strokeStyle = 'rgba(255,96,96,.95)'; c.lineWidth = .8; c.stroke();
      if (s > 1) { sPoly(c, [x + 8 - s / 2, y + 8 - s / 2, x + 8 + s / 2, y + 8 - s / 2, x + 8 + s / 2, y + 8 + s / 2, x + 8 - s / 2, y + 8 + s / 2], Math.min(3, s / 3)); c.fillStyle = 'rgba(255,200,120,' + (0.25 + 0.4 * k).toFixed(2) + ')'; c.fill(); }
    }
  }
  const t = W.target;
  if (t && !t.dead) { const px = t.fx * 16 + 8, py = t.fy * 16 + 13.6, big = t.spr && t.spr.big, pu = 1 + .08 * Math.sin(W.t * 8); c.globalAlpha = .7 + .3 * Math.sin(W.t * 8); sEll(c, px, py, (big ? 12 : 7) * pu, (big ? 4.6 : 3) * pu); c.strokeStyle = 'rgba(120,10,20,.6)'; c.lineWidth = 2; c.stroke(); c.strokeStyle = '#ff6464'; c.lineWidth = 1.1; c.stroke(); c.globalAlpha = 1; }
  const u = W.ctrl;
  if (u && !u.dead && W.mode === 'scn') { sEll(c, u.fx * 16 + 8, u.fy * 16 + 13.6, 7, 3); c.strokeStyle = 'rgba(90,60,0,.6)'; c.lineWidth = 1.9; c.stroke(); c.strokeStyle = '#ffd23f'; c.lineWidth = 1; c.stroke(); }
}
function softProj(c) {
  for (const p of W.proj) {
    const x = p.x * 16, y = p.y * 16, col = PROJ_COL[p.kind] || '#ffffff';
    c.save(); c.translate(x, y); c.rotate(p.ang);
    if (p.kind === 'arrow') { const n = p.o.big ? 9 : 6.5; sLine(c, [-n, 0, 0, 0], 'rgba(60,40,20,.7)', 1.3); sLine(c, [-n, 0, -.4, 0], '#d2a56e', .7); sPoly(c, [1.6, 0, -.8, -1.1, -.8, 1.1]); c.fillStyle = '#f4f7fb'; c.fill(); sLine(c, [-n, 0, -n - 1.2, -1.1], '#f4ead2', .5); sLine(c, [-n, 0, -n - 1.2, 1.1], '#f4ead2', .5); }
    else { for (let i = 3; i >= 1; i--) { c.globalAlpha = .22 * (4 - i); sGlow(c, -i * 2.6, 0, 3.2 - i * .5, col, .9); } c.globalAlpha = 1; sGlow(c, 0, 0, 5, col, .95); sEll(c, 0, 0, 1.3, 1.3); c.fillStyle = '#ffffff'; c.fill(); }
    c.restore();
  }
}
function softFx(c) {
  for (const f of W.fx) {
    if (f.delay > 0) continue;
    const k = f.t / f.dur; let x = f.x * 16 + 8, y = f.y * 16 + 8; const col = f.col || '#ffffff';
    if (f.u && !f.u.gone && f.type !== 'slash') { x = f.u.fx * 16 + 8; y = f.u.fy * 16 + 8; }
    c.save();
    switch (f.type) {
      case 'slash': {
        const r = f.big ? 10.5 : 7.5, dir = f.face > 0 ? 1 : -1, a0 = f.face > 0 ? -1.3 : Math.PI + 1.3, t1 = Math.min(1, k * 1.7), t0 = Math.max(0, k * 1.7 - .55);
        const A = a0 + dir * t0 * 2.5, B = a0 + dir * t1 * 2.5; c.globalAlpha = 1 - k * .5;
        for (const [w, cl] of [[3.4, 'rgba(143,184,255,.45)'], [1.9, 'rgba(207,232,255,.85)'], [.8, '#ffffff']]) { c.beginPath(); c.ellipse(x, y - 2, r, r * .9, 0, A, B, dir < 0); c.strokeStyle = cl; c.lineWidth = w * (1 - k * .6); c.stroke(); }
        break;
      }
      case 'spark': { c.globalAlpha = 1 - k; const d = 2 + k * 6.5; for (let i = 0; i < 6; i++) { const an = i * 1.047 + .3; sLine(c, [x + Math.cos(an) * d, y - 3 + Math.sin(an) * d, x + Math.cos(an) * (d + 2.2), y - 3 + Math.sin(an) * (d + 2.2)], col, .9); } if (k < .5) sGlow(c, x, y - 3, 4, col, .8); break; }
      case 'puff': { c.globalAlpha = (1 - k) * .85; c.fillStyle = col === '#ffffff' ? '#ece7f5' : col; const d = 3 + k * 7; for (let i = 0; i < 7; i++) { const an = i * .9; sEll(c, x + Math.cos(an) * d, y - 2 + Math.sin(an) * d * .7 - k * 4, 2.3 * (1 - k * .5), 2.3 * (1 - k * .5)); c.fill(); } break; }
      case 'ring': { const r = (f.r || 1.4) * 16 * (.3 + .7 * k); c.globalAlpha = 1 - k * .8; sEll(c, x, y, r, r * .8); c.strokeStyle = col; c.lineWidth = 1.6 * (1 - k * .5); c.stroke(); c.globalAlpha *= .25; c.fillStyle = col; c.fill(); break; }
      case 'boom': { const r = 5 + k * 16; c.globalAlpha = 1 - k * k; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,250,210,' + (k < .5 ? 1 : .2) + ')'); g.addColorStop(.45, rgba(f.col || '#ff8a3c', .9)); g.addColorStop(1, rgba(f.col || '#ff8a3c', 0)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); break; }
      case 'burst': { const tx = f.x * 16 + 8, ty = f.y * 16 + 8; c.globalAlpha = 1 - k; sGlow(c, tx, ty, 5 + k * 9, f.col || '#ff8a3c', .95); if (k < .35) sGlow(c, tx, ty, 4, '#ffffff', .9); break; }
      case 'frost': {
        c.globalAlpha = (1 - k) * .45; sPoly(c, [f.x * 16 - 16, f.y * 16 - 16, f.x * 16 + 32, f.y * 16 - 16, f.x * 16 + 32, f.y * 16 + 32, f.x * 16 - 16, f.y * 16 + 32], 6); c.fillStyle = '#a8e4ff'; c.fill();
        c.globalAlpha = 1 - k; c.fillStyle = '#ffffff'; for (let i = 0; i < 9; i++) softStar(c, x + ((i % 3) - 1) * 16 + ((i * 7) % 5) - 2, y + (Math.floor(i / 3) - 1) * 16 + ((i * 5) % 7) - 3 - k * 4, 2.2);
        break;
      }
      case 'bolt': {
        c.globalAlpha = 1 - k * .6; const pts = [x, y - 2]; for (let i = 1; i < 13; i++) pts.push(x + (((i * 37 + (f.x | 0) * 11) % 9) - 4), y - 2 - i * 6.2);
        sLine(c, pts, 'rgba(255,240,150,.45)', 3.6); sLine(c, pts, '#fff7c2', 1.6); sLine(c, pts, '#ffffff', .7); c.globalAlpha = (1 - k) * .7; sGlow(c, x, y, 11, '#fff7c2', .9); break;
      }
      case 'smite': { c.globalAlpha = (1 - k) * .9; const g = c.createLinearGradient(x - 4, 0, x + 4, 0); g.addColorStop(0, 'rgba(255,241,168,0)'); g.addColorStop(.5, '#ffffff'); g.addColorStop(1, 'rgba(255,241,168,0)'); c.fillStyle = g; c.fillRect(x - 4, y - 72, 8, 76); sEll(c, x, y + 2, 8, 2.6); c.fillStyle = 'rgba(255,250,210,.8)'; c.fill(); break; }
      case 'heal': { c.globalAlpha = 1 - k; for (let i = 0; i < 4; i++) { const sx = x + [-6, 5, -2, 7][i], sy = y - 2 - i * 3 - k * 12; sLine(c, [sx - 1.5, sy, sx + 1.5, sy], '#2f8a4a', 1.5); sLine(c, [sx, sy - 1.5, sx, sy + 1.5], '#2f8a4a', 1.5); sLine(c, [sx - 1.3, sy, sx + 1.3, sy], '#8ff0a0', .8); sLine(c, [sx, sy - 1.3, sx, sy + 1.3], '#8ff0a0', .8); } break; }
      case 'buff': { c.globalAlpha = 1 - k; c.strokeStyle = col; c.lineWidth = .9; for (let j = 0; j < 2; j++) { sEll(c, x, y + 4 - (k + j * .3) * 18, 8, 3); c.stroke(); } break; }
      case 'levelup': {
        c.globalAlpha = (1 - k) * .6; const g = c.createLinearGradient(x - 6, 0, x + 6, 0); g.addColorStop(0, 'rgba(255,210,63,0)'); g.addColorStop(.5, '#fff7c2'); g.addColorStop(1, 'rgba(255,210,63,0)'); c.fillStyle = g; c.fillRect(x - 6, y - 62, 12, 68);
        c.globalAlpha = 1 - k; c.fillStyle = '#fff7c2'; for (let i = 0; i < 8; i++) { const an = i * .785 + k * 3, d = 6 + k * 12; softStar(c, x + Math.cos(an) * d, y - 6 - k * 22 + Math.sin(an) * 4, 1.6); }
        break;
      }
      case 'arrowfall': { const yy = y - 26 + k * 26; sLine(c, [x, yy - 6.5, x, yy], '#d2a56e', .8); sPoly(c, [x, yy + 1.6, x - 1, yy - .6, x + 1, yy - .6]); c.fillStyle = '#f4f7fb'; c.fill(); if (k > .85) { sEll(c, x, y + 1, 3.4, 1.1); c.fillStyle = 'rgba(255,255,255,.7)'; c.fill(); } break; }
      case 'mark': { const s = 7 - k * 3, tx = f.x * 16 + 8, ty = f.y * 16 + 8; c.globalAlpha = 1 - k; for (const [qx, qy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) sLine(c, [tx + qx * s, ty + qy * (s - 2.6), tx + qx * s, ty + qy * s, tx + qx * (s - 2.6), ty + qy * s], '#ffd23f', .9); break; }
      case 'alert': { const hh = (f.u && f.u.spr) ? f.u.spr.h : 16, yy = y + 6 - hh - 9 - Math.sin(k * 3.14) * 3; sPoly(c, [x - 1.1, yy - 1, x + 1.1, yy - 1, x + .8, yy + 4, x - .8, yy + 4], .7); c.fillStyle = '#ff5a5a'; c.fill(); c.strokeStyle = 'rgba(27,21,38,.9)'; c.lineWidth = .6; c.stroke(); sEll(c, x, yy + 6, 1, 1); c.fill(); c.stroke(); break; }
      case 'trail': { const x2 = f.x2 * 16 + 8, y2 = f.y2 * 16 + 8; c.globalAlpha = (1 - k) * .75; sLine(c, [x, y - 2, x2, y2 - 2], 'rgba(255,233,160,.5)', 4); sLine(c, [x, y - 2, x2, y2 - 2], '#fff7c2', 1.6); break; }
    }
    c.restore();
  }
}
function softLight(c, ox, oy) {
  const cw = R.cv.width, ch = R.cv.height, S = R.S, q = 4, lw = Math.ceil(cw / q), lh = Math.ceil(ch / q);
  if (!R.lightS || R.lightS.width !== lw || R.lightS.height !== lh) R.lightS = mkCanvas(lw, lh);
  const L = R.lightS.getContext('2d'), m = W.map, k = S / q;
  L.globalCompositeOperation = 'source-over'; L.clearRect(0, 0, lw, lh); L.fillStyle = 'rgba(8,6,18,0.74)'; L.fillRect(0, 0, lw, lh);
  L.globalCompositeOperation = 'destination-out';
  const hole = (ax, ay, ar) => { const x = (ax - ox) * k, y = (ay - oy) * k, r = ar * k; if (x < -r || y < -r || x > lw + r || y > lh + r) return; const g = L.createRadialGradient(x, y, r * .2, x, y, r); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); L.fillStyle = g; L.fillRect(x - r, y - r, r * 2, r * 2); };
  for (const u of W.units) if (u.kind === 'cmd' && !u.dead) hole(u.fx * 16 + 8, u.fy * 16 + 6, u === W.ctrl ? 84 : 54);
  for (const l of m.lights) hole(l.x * 16 + 8, l.y * 16 + 4, l.r * 16 * (.94 + .06 * Math.sin(W.t * 5 + l.x)));
  for (const p of W.proj) hole(p.x * 16, p.y * 16, 18);
  for (const cs of W.casts) for (const p of cs.tiles) hole(p.x * 16 + 8, p.y * 16 + 8, 15);
  c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(R.lightS, 0, 0, lw, lh, 0, 0, lw * q, lh * q);
}
function softText(c, txt, x, y, col, px) {
  c.font = px + 'px ' + SFONT; c.lineJoin = 'round'; c.strokeStyle = 'rgba(27,21,38,.92)'; c.lineWidth = Math.max(2, px * .3);
  c.strokeText(txt, x, y); c.fillStyle = col; c.fillText(txt, x, y);
}
const TXT_SOFT = { dmg: ['#ffffff', 16], crit: ['#ffd23f', 24], hurt: ['#ff7a7a', 16], heal: ['#8ff0a0', 16], mp: ['#8ab6ff', 15], gold: ['#ffc85a', 13], exp: ['#8fe8c8', 13], skill: ['#ffe9a0', 16], adv: ['#8ff0a0', 13], dis: ['#b9b3d6', 13], miss: ['#d6d1e6', 13], lv: ['#ffd23f', 24] };
function softHi(c, ox, oy) {      // 화면 px 로 그리는 것: 색조, 안개, 글자
  const S = R.S, m = W.map, cw = R.cv.width, ch = R.cv.height, d = R.dpr;
  if (m.theme.night) { c.fillStyle = G.s.flags.s4 ? 'rgba(255,196,120,0.08)' : 'rgba(34,36,104,0.16)'; c.fillRect(0, 0, cw, ch); }
  if (m.theme.fog) { for (let i = 0; i < 4; i++) { const y = ((i * .27 + W.t * .012 * (i % 2 ? 1 : -1)) % 1 + 1) % 1 * ch, g = c.createLinearGradient(0, y, 0, y + ch * .16); g.addColorStop(0, 'rgba(210,235,225,0)'); g.addColorStop(.5, 'rgba(210,235,225,.1)'); g.addColorStop(1, 'rgba(210,235,225,0)'); c.fillStyle = g; c.fillRect(0, y, cw, ch * .16); } }
  if (!R.vg) { const g = c.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * .35, cw / 2, ch / 2, Math.max(cw, ch) * .72); g.addColorStop(0, 'rgba(10,8,24,0)'); g.addColorStop(1, 'rgba(10,8,24,0.36)'); R.vg = g; }
  c.fillStyle = R.vg; c.fillRect(0, 0, cw, ch);
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  for (const u of W.units) {
    if (u.kind !== 'npc') continue;
    const x = (u.fx * 16 + 8 - ox) * S, y = (u.fy * 16 + 14 - oy - u.spr.h - 2.5) * S;
    if (x < -200 || y < -50 || x > cw + 200 || y > ch + 50) continue;
    softText(c, u.name, x, y, '#fff6e0', 13 * d); softText(c, u.role, x, y - 14.5 * d, '#ffc85a', 11.5 * d);
  }
  for (const p of m.portals) {
    const x = (p.x * 16 + 8 - ox) * S, y = (p.y * 16 - 8 - oy) * S; if (x < -200 || y < -50 || x > cw + 200 || y > ch + 50) continue;
    const lock = p.need && !G.s.flags[p.need];
    softText(c, (lock ? '잠김 · ' : '') + p.label, x, y, p.red || lock ? '#ffa596' : '#cdf4ff', 13 * d);
  }
  const q = curQuest();
  if (q && q.type === 'talk') { const n = W.units.find(v => v.kind === 'npc' && v.nid === q.npc); if (n) softText(c, '!', (n.fx * 16 + 8 - ox) * S, (n.fy * 16 + 14 - oy - n.spr.h - 19 + Math.sin(W.t * 5) * 2) * S, '#ffd23f', 26 * d); }
  for (const f of W.texts) {
    const k = f.t / f.dur, st = TXT_SOFT[f.cls] || TXT_SOFT.dmg;
    const x = ((f.x + .5 + f.ox) * 16 - ox) * S, y = ((f.y + .3) * 16 - oy - (f.cls === 'skill' ? 4 + k * 6 : k * 16)) * S;
    c.globalAlpha = k > .7 ? Math.max(0, (1 - k) / .3) : 1;
    const pop = (f.cls === 'crit' || f.cls === 'lv') ? 1 + .35 * Math.max(0, 1 - k * 5) : 1;
    softText(c, f.txt, x, y, st[0], st[1] * d * pop);
  }
  c.globalAlpha = 1;
}
const SWAY = { tree: 1, tree2: 1, treeD: 1, pine: .6, pine2: .6, bush: .8, bushD: .8, reed: 1.6 };
function renderSoft() {
  const m = W.map, c = R.ctx; if (!m || !c) return;
  camCalc();
  const S = R.S, cw = R.cv.width, ch = R.cv.height, vw = cw / S, vh = ch / S;
  let ox = R.ox, oy = R.oy;
  if (W.shake > 0) { ox += (Math.random() - .5) * W.shake * 2; oy += (Math.random() - .5) * W.shake * 2; }
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.imageSmoothingEnabled = true; c.lineJoin = 'round'; c.lineCap = 'round';
  c.fillStyle = m.theme.bg; c.fillRect(0, 0, cw, ch);
  c.setTransform(S, 0, 0, S, -ox * S, -oy * S);
  if (!m.groundS) bakeGroundSoft(m);
  const gx = Math.max(0, ox), gy = Math.max(0, oy), gw = Math.min(m.w * 16 - gx, vw + 1 - (gx - ox)), gh = Math.min(m.h * 16 - gy, vh + 1 - (gy - oy));
  if (gw > 0 && gh > 0) c.drawImage(m.groundS, gx * GS, gy * GS, gw * GS, gh * GS, gx, gy, gw, gh);
  const y0 = Math.max(0, Math.floor(oy / 16) - 1), y1 = Math.min(m.h - 1, Math.floor((oy + vh) / 16) + 3), x0 = Math.floor(ox / 16) - 2, x1 = Math.floor((ox + vw) / 16) + 2;
  if (m.theme.water) {      // 물결 반짝임
    c.strokeStyle = '#ffffff'; c.lineWidth = .5;
    for (let y = Math.max(0, y0); y <= y1; y++) for (let x = Math.max(0, x0); x <= Math.min(m.w - 1, x1); x++) {
      if (m.tiles[y * m.w + x] !== T_WATER) continue;
      const ph = W.t * 1.3 + x * 2.1 + y * 3.7, a = (Math.sin(ph) + 1) * .2; if (a < .04) continue;
      const wx = x * 16 + 3 + ((x * 7 + y * 13) % 8) + Math.sin(ph * .5) * 1.2, wy = y * 16 + 5 + ((x * 5 + y * 3) % 8);
      c.globalAlpha = a; c.beginPath(); c.moveTo(wx, wy); c.quadraticCurveTo(wx + 1.8, wy - 1, wx + 3.6, wy); c.stroke();
    }
    c.globalAlpha = 1;
  }
  softTelegraphs(c);
  const rows = R.rows; for (let y = y0; y <= y1; y++) { if (rows[y]) rows[y].length = 0; else rows[y] = []; }
  for (const u of W.units) { const ry = clamp(Math.round(u.fy), y0, y1); if (u.fx >= x0 - 1 && u.fx <= x1 + 1 && Math.round(u.fy) >= y0 && Math.round(u.fy) <= y1) rows[ry].push(u); }
  if (W.pet && W.ctrl && !W.ctrl.dead) { const ry = Math.round(W.pet.y); if (ry >= y0 && ry <= y1) rows[ry].push(W.pet); }
  const O = G.spr.obj, at = Math.floor(W.t * 7), wk = m.wallKey;
  for (let y = y0; y <= y1; y++) {
    const objs = m.objs[y];
    for (let i = 0; i < objs.length; i++) {
      const ob = objs[i]; if (ob.x < x0 || ob.x > x1) continue;
      let sp = O[ob.k === wk && tileAt(m, ob.x, y + 1) === T_WALL ? wk + 'T' : ob.k]; if (!sp) continue;
      if (sp.length) sp = ob.anim ? sp[at % sp.length] : sp[ob.v || 0];
      const X = ob.x * 16 + 8, Y = y * 16 + 16, sw = SWAY[ob.k];
      if (sw) { c.save(); c.translate(X, Y); c.rotate(Math.sin(W.t * 1.1 + ob.x * .9 + y * .5) * .016 * sw); c.drawImage(sp.c, -sp.ax, -sp.ay, sp.w, sp.h); c.restore(); }
      else c.drawImage(sp.c, X - sp.ax, Y - sp.ay, sp.w, sp.h);
    }
    const us = rows[y]; if (us.length > 1) us.sort((a, b) => (a.fy === undefined ? a.y : a.fy) - (b.fy === undefined ? b.y : b.fy));
    for (const u of us) { if (u.p) softPetDraw(c); else softUnit(c, u); }
  }
  softProj(c); softFx(c);
  if (m.dark) softLight(c, ox, oy);
  c.setTransform(1, 0, 0, 1, 0, 0);
  softHi(c, ox, oy);
}
