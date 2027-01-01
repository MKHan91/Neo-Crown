/* ================= 06 ui · HUD, 메뉴, 상점, 타이틀 ================= */
const UI = { stack: [], sel: 0, rec: null, cr: null };
const HUD = { dirty: true, last: {}, miniT: 0, denyTm: 0, banners: [], bannerT: 0, mh: [], faceKey: '', sk: [], pk: '', pm: [], pre: [] };
function josa(w, a, b) { const c = w.charCodeAt(w.length - 1); if (c < 0xAC00 || c > 0xD7A3) return w + b; return w + (((c - 0xAC00) % 28) ? a : b); }
function iconEl(spr, scale) {
  let k = scale || 2; if (spr.soft) k = Math.min(k, (spr.h > 22 ? 64 : 34) / Math.max(spr.w, spr.h));      // 일러스트 그림은 여백이 넓어 칸에 맞춰 줄인다
  const c = mkCanvas(spr.c.width, spr.c.height); c.getContext('2d').drawImage(spr.c, 0, 0);
  c.className = 'ico'; c.style.width = spr.w * k + 'px'; c.style.height = spr.h * k + 'px'; return c;
}
function unitPic(sp, px) { const f = sp.get('idle', 0), H = sp.top || sp.h, k = px / H, el = iconEl(f, 2); el.style.width = f.w * k + 'px'; el.style.height = f.h * k + 'px'; el.style.margin = (H - f.ay) * k + 'px 0 ' + (f.ay - f.h) * k + 'px'; return el; }      // 여백이 아니라 인물 키(투구 꼭대기까지)를 px에 맞춘다
const USE_ICON = ['potR', 'potR2', 'potR3', 'potB', 'potB2', 'fruit', 'scroll', 'egg_ember', 'egg_dew', 'egg_pebble'], ONE_ICON = Object.keys(ACC);      // art/gear/use.webp, one.webp 의 차례 (tools/gear-icons.py)
function artIcon(file, k, n, cls) { return h('span', { class: 'gi ' + (cls || ''), style: 'background-image:url(art/gear/' + file + '.webp);background-size:' + n * 100 + '% 100%;background-position:' + k / (n - 1) * 100 + '% 0' }); }
function gearIcon(g, it) { const one = ONE_ICON.indexOf(g.id), c = 'b' + (it ? it.q | 0 : 0); return one >= 0 ? artIcon('one', one, ONE_ICON.length, c) : artIcon(g.id.replace(/_\d+$/, ''), g.tier, NT, c); }
const useIcon = k => artIcon('use', USE_ICON.indexOf(k), USE_ICON.length);
function gearLabel(it) { return h('span', { class: 'q' + (it.q | 0) }, gearName(it)); }      // 희귀도 색 이름
function gearDesc(it) { const o = gearOps(it); return h('span', null, gearStat(it), o ? h('span', { class: 'q1' }, h('br'), o) : null); }
function powTag(d) { return h('span', { class: d > 0 ? 'good' : (d < 0 ? 'bad' : 'muted') }, '전투력 ' + (d > 0 ? '▲ ' + d : (d < 0 ? '▼ ' + -d : '그대로'))); }
function cmdChips(M) {
  const s = G.s; if (UI.sel >= s.cmd.length) UI.sel = 0; if (s.cmd.length < 2) return null;
  const box = h('div', { class: 'cmds' }, s.cmd.map((cm, k) => h('button', { class: 'cmd-chip' + (k === UI.sel ? ' on' : '') + (cm.sp || skCan(cm) ? ' pt' : '') + (cm.bench ? ' away' : ''), onclick: () => { UI.sel = k; M.refresh(); sfx('ui'); } }, faceCanvas(cm, 32), h('span', null, cm.name, h('small', null, 'Lv.' + cm.lv + ' · Exp ' + expPct(cm) + '%' + (cm.bench ? ' · 대기' : ''))))));
  requestAnimationFrame(() => { const on = box.children[UI.sel]; if (on) box.scrollLeft = on.offsetLeft - box.offsetLeft - 40; });      // 고른 사람이 화면 밖에 있지 않게
  return box;
}
function faceCanvas(c, css) {
  const spec = cmdSprite(c.cls, c.tier, c.who, c.sex), sp = spec.fr[0], cv = mkCanvas(96, 96), g = cv.getContext('2d');
  const f = spec.face, r = f[2] * 1.1; g.drawImage(sp.c, (sp.ax + f[0] - r) * SK, (sp.ay + f[1] - .8 - r) * SK, r * 2 * SK, r * 2 * SK, 0, 0, 96, 96);
  if (css) { cv.style.width = css + 'px'; cv.style.height = css + 'px'; cv.style.background = '#f6dfcf'; }
  return cv;
}
function expPct(c, d) { return c.lv >= MAXLV ? '100' : (Math.floor(c.exp / expNeed(c.lv) * 100 * Math.pow(10, d || 0)) / Math.pow(10, d || 0)).toFixed(d || 0); }      // 다음 레벨까지 온 만큼(내림: 99.9 가 100 으로 보이지 않게)
const skCan = c => skPts(c) > 0 && skAll(c).some(b => skOpen(c, b) && skLv(c, b) < b.max);      // 올릴 수 있는 스킬이 있나
/* ---------- HUD ---------- */
function hudDirty() { HUD.dirty = true; }
function hudInit() {
  $('modal-root').addEventListener('pointerdown', () => { UI.hold = 1; }); for (const e of ['pointerup', 'pointercancel']) window.addEventListener(e, () => { UI.hold = 0; }); $('modal-root').addEventListener('scroll', () => { UI.moved = performance.now(); }, true);      // menuTick 이 본다
  $('btn-menu').onclick = () => openMenu('cmd');
  $('me-face').onclick = () => openMenu('cmd');
  const mk = (key, fn) => { const o = { ic: h('u'), name: h('span'), cost: h('em'), lv: h('b'), fill: h('i') }; o.el = h('button', { class: 'act sk', onclick: fn }, h('kbd', null, key), o.ic, o.name, o.cost, o.lv, o.fill); $('bsk').append(o.el); return o; };
  HUD.basic = mk('0', () => bBasic()); HUD.basic.el.id = 'sk-basic'; for (let i = 0; i < SK_SLOT; i++) { HUD.sk[i] = mk(String(i + 1), () => bSkill(i)); HUD.sk[i].el.id = 'sk' + i; }
  for (const b of document.querySelectorAll('.rate')) b.onclick = () => openRate(); $('exp').onclick = () => openMenu('cmd');
  $('btn-hp').onclick = () => usePotion('hp'); $('btn-mp').onclick = () => usePotion('mp');
  $('btn-auto').onclick = () => toggleAuto();
  $('btn-wait').onclick = () => bWait(); $('btn-end').onclick = () => bEndTurn(); $('btn-undo').onclick = () => bUndo(); $('btn-flee').onclick = () => bFlee();
  $('quest').onclick = () => openMenu('quest'); for (const k of ['mini', 'zone']) $(k).onclick = () => { if (W.map && !B.on) openMap(); };
  hudIcons();
}
function hudIcons() { for (const [id, k] of [['btn-hp', 'potR'], ['btn-mp', 'potB']]) { const b = $(id), old = b.querySelector('.gi'); if (old) old.remove(); b.prepend(useIcon(k)); } }
function setLeader(i) {      // 필드에서 앞장설 지휘관을 바꾼다
  const s = G.s, old = W.ctrl, c = s.cmd[i];
  if (B.on || !old || old.ci === i || old.mv) return false;
  if (!c || c.hp <= 0) { uiDeny('쓰러진 지휘관입니다. 여관에서 쉬게 하세요.'); return false; } if (c.bench) { uiDeny('마을에서 쉬고 있습니다. 먼저 출전시키세요.'); return false; }
  syncCmd(old); freeOcc(old); old.swapped = true; W.units = W.units.filter(v => v !== old);
  const u = cmdUnit(i); place(u, old.x, old.y); u.face = old.face; W.units.push(u); W.ctrl = u; s.active = i; W.intent = null;
  setupPet(); fxPuff(u.x, u.y, '#ffe9a0'); sfx('swap'); hudDirty(); return true;
}
function partyTap(i) {
  if (!B.on) { setLeader(i); return; }
  const u = W.units.find(v => v.kind === 'cmd' && v.ci === i && !v.dead);
  if (!u) uiDeny('쓰러진 지휘관입니다'); else if (B.phase === 'player' && !W.auto && !battleBusy()) { bSelect(u); sfx('ui'); }
}
function hudUnit() { return (B.on && B.sel && !B.sel.dead) ? B.sel : W.ctrl; }
function uiBattle(on) { $('hud').classList.toggle('battle', !!on); if (!on) $('turnb').hidden = true; HUD.faceKey = ''; hudDirty(); }
function uiTurnBanner(a, b, kind) {      // 화면을 가로지르는 차례 알림
  const el = $('turnb'); el.className = kind || ''; el.querySelector('b').textContent = a; el.querySelector('span').textContent = b || '';
  el.hidden = false; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
  clearTimeout(HUD.turnTm); HUD.turnTm = setTimeout(() => { el.hidden = true; }, kind === 'start' || kind === 'win' ? 1500 : 950);
}
function uiVictory(sum) {
  uiTurnBanner('승리!', 'EXP +' + fmt(sum.exp) + ' · +' + fmt(sum.gold) + 'G', 'win');
  if (sum.items.length) uiLog('획득: ' + sum.items.slice(0, 4).join(', ') + (sum.items.length > 4 ? ' 외 ' + (sum.items.length - 4) : ''), 'item');
}
function hudRebuild() {
  const s = G.s; if (!s) return;
  const u = hudUnit(), c = u ? u.c : s.cmd[s.active]; if (!c) return;
  const inB = B.on, my = inB && B.phase === 'player' && !W.auto;
  $('hud').classList.toggle('battle', inB);
  $('me-name').textContent = c.name; $('me-lv').textContent = 'Lv.' + c.lv + ' ' + tierName(c);
  const fk = c.cls + c.tier + c.who + c.sex; if (HUD.faceKey !== fk) { HUD.faceKey = fk; $('me-face').replaceChildren(faceCanvas(c)); $('mini-me').replaceChildren(mePin(c)); }
  $('exp-fill').style.width = expPct(c, 1) + '%'; $('exp-txt').textContent = 'Exp ' + expPct(c, 2) + '%';
  $('gold').textContent = fmt(s.gold) + ' G'; $('btn-menu').classList.toggle('pt', s.cmd.some(x => x.sp > 0 || skCan(x)));
  $('zone').textContent = W.map ? W.map.name + (W.map.def.lv ? ' · Lv.' + W.map.def.lv : W.map.fine ? ' · 지도' : '') : '';
  const q = curQuest();
  $('quest').textContent = q ? ('▶ ' + q.t + (q.type === 'kill' ? ' ' + Math.min(s.q.n, q.n) + '/' + q.n : '')) : '▶ 모든 퀘스트 완료';
  const pe = $('party');
  const team = s.cmd.length < 2 ? [] : s.cmd.map((cm, i) => [cm, i]).filter(([cm]) => !cm.bench), pk = team.map(([cm, i]) => i + cm.cls + cm.tier + cm.who + cm.sex).join();
  if (HUD.pk !== pk) {      // 얼굴 칸은 사람이 바뀔 때만 새로 만든다. 만든 그림을 옮겨 붙이면 기기에 따라 얼굴이 비어 보인다
    HUD.pk = pk; HUD.pm = team.map(([cm, i]) => { const o = { xp: h('i'), lv: h('b'), ex: h('span') }; o.btn = h('button', { onclick: () => partyTap(i) }, faceCanvas(cm), h('u', null, h('i', { id: 'pm-hp' + i })), h('u', { class: 'xp' }, o.xp)); o.el = h('div', { class: 'pmw' }, o.btn, h('small', null, o.lv, o.ex)); return o; });
    pe.replaceChildren(...HUD.pm.map(o => o.el));
  }
  team.forEach(([cm, i], k) => {
    HUD.mh[i] = calcStats(cm).maxHp; const o = HUD.pm[k], un = W.units.find(v => v.kind === 'cmd' && v.ci === i && !v.dead), down = inB ? !un : cm.hp <= 0, x = expPct(cm) + '%';
    o.btn.className = 'pm' + (u && u.ci === i ? ' on' : '') + (down ? ' down' : '') + (inB && un && un.done && B.phase === 'player' ? ' bench' : ''); o.btn.setAttribute('aria-label', cm.name + ' 선택 · 레벨 ' + cm.lv + ' · 경험치 ' + x);
    o.xp.style.width = x; o.lv.textContent = 'Lv.' + cm.lv; o.ex.textContent = 'Exp ' + x;
  });
  const slots = skSlots(c), know = skLoad(c).length, two = know > 4, hud = $('hud'); HUD.two = two; hud.classList.toggle('two', two);
  const icon = (o, key, make) => { if (o.key !== key) { o.key = key; o.ic.replaceChildren(make()); } };
  icon(HUD.basic, 'b' + c.cls, () => skIcon(basicSk(c), 28)); HUD.basic.name.textContent = '평타'; HUD.basic.cost.textContent = atkCost(u); HUD.basic.lv.textContent = '';
  HUD.basic.el.classList.toggle('q', my && B.mode !== 'skill'); HUD.basic.el.setAttribute('aria-label', '평타 · 틱 ' + atkCost(u));
  for (let i = 0; i < SK_SLOT; i++) {
    const k = HUD.sk[i], sk = slots[i], open = i < know, cd = sk && open && u && u.cd ? u.cd[sk.id] : 0; k.el.hidden = i >= (two ? SK_SLOT : 4);
    if (!sk) { icon(k, '', () => h('span')); k.name.textContent = ''; k.cost.textContent = ''; k.lv.textContent = ''; k.el.classList.add('lock'); k.el.classList.remove('ready', 'q'); k.fill.style.width = '0%'; k.el.setAttribute('aria-label', '빈 칸'); continue; }
    icon(k, sk.id + sk.alted + open, () => skIcon(sk, 28, !open)); k.name.textContent = sk.name.split(' · ')[0]; k.cost.textContent = !open ? 'Lv.' + TIER_LV[sk.tier - 1] : (cd ? cd + '턴' : (u ? skCost(u, sk) : sk.cost)); k.lv.textContent = open ? sk.lv : '';
    k.el.classList.toggle('lock', !open || !!cd); k.el.classList.toggle('q', inB && B.mode === 'skill' && B.sk === sk);
    k.el.setAttribute('aria-label', sk.name + (open ? ' ' + sk.lv + '레벨 · 틱 ' + sk.cost + ' · MP ' + sk.mp : ' (잠김)')); if (!open) { k.el.classList.remove('ready'); k.fill.style.width = '0%'; }
  }
  { const L = [...new Set(crew().map(autoPct))]; for (const b of document.querySelectorAll('.rate')) b.textContent = L.length === 1 ? '스킬 ' + L[0] + '%' : '스킬 비율'; }
  $('hp-n').textContent = (s.inv.hp1 || 0) + (s.inv.hp2 || 0) + (s.inv.hp3 || 0);
  $('mp-n').textContent = (s.inv.mp1 || 0) + (s.inv.mp2 || 0);
  const ab = $('btn-auto'); ab.classList.toggle('on', W.auto); ab.textContent = inB ? (W.auto ? '자동 전투 중' : '자동 전투') : (W.auto ? '자동 사냥 중' : '자동 사냥');
  $('btn-undo').disabled = !(my && B.undo); $('btn-wait').disabled = !(my && B.sel && !B.sel.done); $('btn-end').disabled = !my; $('btn-flee').disabled = !my;
  $('btn-end').classList.toggle('pulse', !!my && !!B.endMax); $('btn-end').textContent = my && B.endMax ? '턴 종료 ' + Math.max(1, Math.ceil(B.endLeft)) : '턴 종료';
  $('turn').textContent = inB ? ((B.turn || 1) + '턴 · ' + (B.phase === 'enemy' ? '적 차례' : (W.auto ? '자동 전투' : (B.mode === 'skill' ? B.sk.name + (B.sk.tgt === 'enemy' ? ' · 대상을 누르세요' : (B.sk.tgt === 'tile' ? ' · 갈 칸을 누르세요' : ' · 한 번 더 누르면 시전')) : '아군 차례')))) : '';
  const t = W.target, te = $('target');
  if (t && !t.dead && u && t.kind === 'mon') {
    te.hidden = false; $('tg-name').textContent = t.name;
    const tags = ['Lv.' + t.lv, ARM_FULL[t.arm]]; if (t.fly) tags.push('비행'); if (t.undead) tags.push('언데드');
    for (const k in t.buffs) if (ST[k]) tags.push(ST[k].n + ' ' + t.buffs[k]);
    $('tg-tags').textContent = tags.join(' · ');
    const out = affinity(u, t, u.dtype), inn = affinity(t, u, t.dtype), af = $('tg-aff'); af.replaceChildren();
    if (out > 1.05) af.append(h('span', { class: 'up' }, '▲ 공격 유리')); else if (out < 0.95) af.append(h('span', { class: 'dn' }, '▼ 공격 불리'));
    if (inn > 1.05) af.append(h('span', { class: 'dn' }, '피격 주의')); else if (inn < 0.95) af.append(h('span', { class: 'up' }, '피격 유리'));
    if (!af.childNodes.length) af.append(h('span', { class: 'muted' }, '상성 보통'));
    af.append(h('span', { class: 'muted' }, '사거리 ' + t.range + ' · 이동 ' + Math.floor((t.maxTick - t.ac) / t.mvc) + '칸'));
  } else te.hidden = true;
  HUD.miniT = 0;
}
function setW(el, key, v) { v = Math.round(v * 100); if (HUD.last[key] !== v) { HUD.last[key] = v; el.style.width = v + '%'; } }
function setT(el, key, t) { if (HUD.last[key] !== t) { HUD.last[key] = t; el.textContent = t; } }
function hudUpdate(dt) {
  if (HUD.pre.length) skIcon(HUD.pre.pop());      // 스킬 아이콘은 시작할 때 한 프레임에 하나씩 미리 굽는다: 첫 전투에서 한꺼번에 구우면 멈칫한다
  if (HUD.dirty) { HUD.dirty = false; HUD.last = {}; hudRebuild(); }
  const u = hudUnit(), s = G.s; if (!u || !s) return;
  setW($('hp-fill'), 'hp', clamp(u.hp / u.maxHp, 0, 1)); setT($('hp-txt'), 'hpt', Math.ceil(Math.max(0, u.hp)) + '/' + u.maxHp);
  setW($('mp-fill'), 'mp', clamp(u.mp / u.maxMp, 0, 1)); setT($('mp-txt'), 'mpt', Math.floor(u.mp) + '/' + u.maxMp);
  const tk = B.on ? u.tick : u.maxTick;
  setW($('tick-fill'), 'tk', clamp(tk / 100, 0, 1)); setT($('tick-txt'), 'tkt', String(Math.floor(tk)));
  for (let i = 0; i < s.cmd.length; i++) {
    const el = $('pm-hp' + i); if (!el) continue;
    const un = W.units.find(v => v.kind === 'cmd' && v.ci === i && !v.dead);
    setW(el, 'pm' + i, un ? clamp(un.hp / un.maxHp, 0, 1) : (B.on ? 0 : clamp(s.cmd[i].hp / (HUD.mh[i] || 1), 0, 1)));
  }
  const my = B.on && B.phase === 'player' && !W.auto, L = skLoad(u.c);
  { const ok = my && !u.done && u.tick >= atkCost(u); if (HUD.last.skb !== ok) { HUD.last.skb = ok; HUD.basic.el.classList.toggle('ready', ok); } setW(HUD.basic.fill, 'skfb', clamp(tk / atkCost(u), 0, 1)); }
  for (let i = 0; i < L.length; i++) {
    const k = HUD.sk[i], sk = L[i];
    const ok = my && !u.done && canCast(u, sk);
    if (HUD.last['skr' + i] !== ok) { HUD.last['skr' + i] = ok; k.el.classList.toggle('ready', ok); }
    setW(k.fill, 'skf' + i, clamp(tk / skCost(u, sk), 0, 1));
  }
  const t = W.target;
  if (t && !t.dead) { setW($('tg-hp'), 'tgh', clamp(t.hp / t.maxHp, 0, 1)); setT($('tg-hptxt'), 'tgt', Math.ceil(Math.max(0, t.hp)) + '/' + t.maxHp); }
  HUD.miniT -= dt; if (HUD.miniT <= 0) { HUD.miniT = 0.25; drawMini(); HUD.rc = W.map.fine && !B.on ? [...document.querySelectorAll('#me,.pmw,#gold,#btn-menu,#mini,#zone,#quest,#quick>*')].map(e => e.getBoundingClientRect()) : null; }      // rc: 이름표가 피할 자리
  if (W.ctrl) { const [x, y] = mapAt(...feet(W.ctrl)), k = x + '%,' + y + '%'; if (HUD.last.me !== k) { HUD.last.me = k; $('mini-me').style.transform = 'translate(' + k + ')'; $('mini-me').classList.toggle('dn', y < 30); } }
}
function placePic(q, px) {      // 큰 지도 목록의 그림. 얼굴: 서 있는 그림에서 머리와 어깨만. 사물은 통째로, 나가는 길은 화살표
  const cv = mkCanvas(96, 96), g = cv.getContext('2d'); cv.style.width = cv.style.height = px + 'px'; g.imageSmoothingQuality = 'high';
  if (q.p) { g.strokeStyle = '#fbf5e3'; g.lineWidth = 9; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(24, 48); g.lineTo(70, 48); g.moveTo(52, 28); g.lineTo(72, 48); g.lineTo(52, 68); g.stroke(); return cv; }
  const a = q.n.isObj ? null : picOf('n_' + q.id), z = NPC_BUST[q.id] || .51; if (a) { const [x, y, w, H, ax, , p] = a.f.idle, k = 96 / (a.h * p * z); g.drawImage(a.im, x, y, w, H, 48 - ax * k, 6, w * k, H * k); return cv; }
  const f = q.n.spr.get ? q.n.spr.get('idle', 0) : q.n.spr.fr[0], W0 = f.c.width, H0 = f.c.height, k = q.n.isObj ? 86 / Math.max(W0, H0) : 96 / (q.n.spr.h * z * H0 / f.h); g.drawImage(f.c, 48 - W0 * k / 2, q.n.isObj ? 92 - H0 * k : 6 - (f.ay - q.n.spr.h) * H0 / f.h * k, W0 * k, H0 * k); return cv;
}
const NPC_BUST = { shop: .42, moss: .42, glow: .42, miner: .42, book: .42, trainer: .44, ferry: .47, fisher: .47, pet: .53, chief: .54, gem: .54, coal: .56, guard: .58 };      // 얼굴 칸에 담을 크기(키에 견주어). 모자가 큰 사람은 넓게
function openMap() {      // 지금 있는 곳의 큰 지도: 그림 위의 번호와 아래 목록. 누르면 그리로 간다
  const m = W.map, L = townPlaces(), go = q => { closeModal(); townVisit(q); }, at = (X, Y) => { const [x, y] = mapAt(X, Y); return 'left:' + x + '%;top:' + y + '%'; };
  openModal({
    title: m.name + ' 지도', cls: 'tmap', body: () => {
      const [hx, hy] = feet(W.ctrl), put = [], spot = L.map(q => { const [X, Y] = q.n ? feet(q.n) : m.fine ? [q.p.X, q.p.Y] : [q.p.x * 16 + 8, q.p.y * 16 + 8]; return [X, Y - (q.n ? q.n.spr.h * .5 * TOWN_K : 0)]; }), up = {};      // up: 이름표를 번호 위에 다는 곳. 아래에 달면 다른 번호나 그림 끝에 걸리는 곳이다
      const hit = (x, y) => y > m.h * 16 - 24 || spot.some(q => Math.abs(q[0] - x) < 52 && Math.abs(q[1] - y) < 19) || put.some(q => Math.abs(q[0] - x) < 74 && Math.abs(q[1] - y) < 17); spot.map((q, i) => i).sort((a, b) => spot[b][1] - spot[a][1]).forEach(i => { const [x, y] = spot[i]; if (hit(x, y + 26)) up[i] = 1; put.push([x, y + (up[i] ? -26 : 26)]); });
      const nx = spot.filter(q => Math.hypot(q[0] - hx, q[1] - hy) < m.w * 1.4).map(q => q[0])[0], side = nx == null ? '' : hx >= nx ? ' r' : ' l', me = mePin(W.ctrl.c); me.className += side; me.style.cssText = at(hx, hy);      // 곁의 번호를 가리지 않게 비켜 선다
      const im = m.fine ? h('img', { src: 'art/' + m.pic + '.webp', alt: '' }) : h('canvas'); if (!m.fine) drawMap(im, MAP_K, MAP_K * .4);
      const pic = h('div', { class: 'tm-pic' + (m.fine ? '' : ' wide'), style: 'aspect-ratio:' + m.w + '/' + m.h + ';--r:' + m.w / m.h }, im, L.map((q, i) => { const [x] = mapAt(...spot[i]), dy = (hy - spot[i][1]) * (up[i] ? -1 : 1); return h('button', { class: 'tm-pin' + (q.p ? ' out' : '') + (q.p && gateShut(q.p) ? ' shut' : '') + (up[i] ? ' up' : '') + (x < 15 ? ' l' : x > 85 ? ' r' : '') + (dy > 24 && dy < 150 && Math.abs(hx - spot[i][0]) < 90 ? ' q' : ''), style: at(...spot[i]), 'aria-label': q.name, onclick: () => go(q) }, i + 1, h('span', null, q.p ? q.name : q.role)); }), me);
      return h('div', { class: 'tm' }, pic, h('div', { class: 'tm-list' }, L.map((q, i) => { const k = q.n ? npcMark(q.n) : ''; return h('button', { class: 'tm-row', onclick: () => go(q) }, h('b', null, i + 1), h('i', null, placePic(q, 30)), h('span', null, q.name, h('small', null, q.role)), k ? h('em', null, k) : null); })));
    }
  });
}
/* 지도: 작은 지도와 큰 지도가 같은 그림(02e 의 mapBase)을 쓴다. 내 자리는 그 위에 얹은 mePin 이 맡는다 */
const mapAt = (X, Y) => [X / W.map.w / .16, Y / W.map.h / .16].map(v => +v.toFixed(1));      // 단위 → 지도에서의 %
const mePin = c => h('div', { class: 'me-pin' }, h('b', null, faceCanvas(c, 20)));      // 점이 서 있는 곳, 얼굴은 그 곁
function drawMap(cv, k, r) {      // k: 한 칸의 px, r: 점의 반지름 px. 줄인 그림(b.s)은 한 번만 만들어 두고, 점만 그때그때 찍는다
  const m = W.map, b = mapBase(m); if (!b) return; const w = Math.round(m.w * k), H = Math.round(m.h * k), g = cv.getContext('2d'); if (cv.width !== w || cv.height !== H) { cv.width = w; cv.height = H; }
  if (w !== b.width && !(b.s && b.s.width === w)) { b.s = mkCanvas(w, H); const q = b.s.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(b, 0, 0, w, H); }
  const dot = (x, y, q, col) => { g.beginPath(); g.arc((x + .5) * k, (y + .5) * k, q, 0, 7); g.fillStyle = col; g.fill(); g.lineWidth = r * .45; g.strokeStyle = '#2a2440'; g.stroke(); };
  g.drawImage(w === b.width ? b : b.s, 0, 0);
  for (const u of W.units) { if (u.dead) continue; if (u.kind === 'npc') dot(u.fx, u.fy, r, '#ffd23f'); else if (u.kind === 'mon') { const big = u.d.elite || u.d.boss; dot(u.fx, u.fy, big ? r * 1.5 : r, big ? '#ffb347' : '#ef4a50'); } }
  for (const p of m.portals) dot(p.x, p.y, r * 1.9, gateShut(p) ? '#ff7a6b' : '#59d0ff');
}
const gateLock = p => !!(p.need && !G.s.flags[p.need]) || !!(p.tale && !G.s.story[p.tale]), gateShut = p => p.red || gateLock(p);      // 보스를 이기거나(need) 이야기를 보아야(tale) 열리는 길
function drawMini() { const cv = $('mini'), w = cv.clientWidth, d = Math.min(3, window.devicePixelRatio || 1); if (W.map && w) drawMap(cv, w * d / W.map.w, w * d / 72); }      // 화면 해상도 그대로. 전투 중에는 숨어 있어 그리지 않는다
function uiLog(msg, cls) {
  const el = $('log'), d = h('div', { class: cls || '' }, msg); el.append(d);
  while (el.childNodes.length > 5) el.firstChild.remove();
  setTimeout(() => d.remove(), 5600);
}
function uiDeny(msg) {
  const el = $('deny'); (UI.stack.length ? $('modal-root') : $('hud')).append(el); el.textContent = msg; el.classList.add('on');      // 창이 열려 있으면 창 위로: #hud 안에 두면 창에 가려 안 보인다
  clearTimeout(HUD.denyTm); HUD.denyTm = setTimeout(() => el.classList.remove('on'), 1100); sfx('deny');
}
function uiBanner(a, b) { HUD.banners.push([a, b || '']); if (HUD.banners.length > 4) HUD.banners.shift(); }
function bannerTick(dt) {
  const el = $('banner');
  if (HUD.bannerT > 0) { HUD.bannerT -= dt; if (HUD.bannerT <= 0) el.hidden = true; return; }
  const n = HUD.banners.shift(); if (!n) return;
  el.style.top = UI.stack.length ? '9%' : '';      // 창이 열려 있으면 위로 비켜서 글을 가리지 않는다
  el.querySelector('.bn-a').textContent = n[0]; el.querySelector('.bn-b').textContent = n[1];
  el.hidden = false; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; HUD.bannerT = 2.2;
}
function fadeTo(fn) {
  const el = $('fade'); G.paused++; el.classList.add('on');
  setTimeout(() => { try { fn(); } catch (e) { console.error(e); } el.classList.remove('on'); G.paused = Math.max(0, G.paused - 1); }, 210);
}

/* ---------- 모달 ---------- */
function openModal(o) {
  G.paused++; if (!UI.stack.length) UI.was = 0;
  const wrap = h('div', { class: 'modal-wrap' }), box = h('div', { class: 'modal frame' + (o.cls ? ' ' + o.cls : ''), role: 'dialog', 'aria-label': o.title });
  const run = h('span', { class: 'm-run', role: 'status' }), head = h('div', { class: 'm-head' }, h('h2', null, o.title), run, o.noClose ? null : h('button', { class: 'btn m-x', 'aria-label': '닫기', onclick: () => closeModal() }, '×'));
  const tabs = o.tabs ? h('div', { class: 'm-tabs' }) : null, body = h('div', { class: 'm-body' });
  const M = {
    o, wrap, body, run, refresh() {
      if (tabs) tabs.replaceChildren(...o.tabs.map(t => h('button', { class: 'tab' + (t.id === o.tab ? ' on' : ''), onclick: () => { o.tab = t.id; body.scrollTop = 0; M.refresh(); sfx('ui'); } }, t.label)));
      const sc = body.scrollTop; body.replaceChildren(o.body(M)); body.scrollTop = sc;
    }
  };
  box.append(head); if (tabs) box.append(tabs); box.append(body); wrap.append(box); $('modal-root').append(wrap);
  wrap.addEventListener('pointerdown', e => { if (e.target === wrap && !o.noClose) closeModal(); });
  UI.stack.push(M); M.refresh(); return M;
}
/* 자동으로 싸우는 동안에는 메뉴를 열어 두어도 게임이 흐른다. o.live 인 창만 그렇고, 보상·확인처럼 답을 기다리는 창은 멈춘다 */
function held() { return G.paused > (W.auto ? UI.stack.filter(M => M.o.live).length : 0); }
function closeLive() { while (UI.stack.length && UI.stack[UI.stack.length - 1].o.live) closeModal(); }
function menuTick(dt) {      // 뒤에서 바뀐 경험치·돈·가방을 1초에 한 번 맞춘다. 누르거나 굴리는 중에는 미뤄서 단추가 손끝에서 바뀌지 않게 한다
  const M = UI.stack[UI.stack.length - 1]; if (!M || !M.o.live) return;
  const t = W.auto ? '자동 전투 진행 중' : (UI.was ? '자동 전투가 멈췄습니다' : ''); if (W.auto) UI.was = 1; if (M.run.textContent !== t) M.run.textContent = t;
  UI.tk = (UI.tk || 0) + dt; if (UI.tk < 1 || UI.hold || performance.now() - (UI.moved || 0) < 700 || M.o.tab === 'sys' || M.body.querySelector(':focus-visible')) return; UI.tk = 0;
  W.units.forEach(syncCmd); const s = G.s, g = JSON.stringify([B.on, W.auto, s.gold, s.kills, s.gear.length, s.inv, s.eggs, s.egg, s.cmd.map(c => [c.lv, c.exp, /cmd|bag/.test(M.o.tab) ? [c.hp, c.mp] : 0])]);
  if (M.sig && M.sig !== g) M.refresh(); M.sig = g;
}
function closeModal() {
  const M = UI.stack.pop(); if (!M) return;
  M.wrap.remove(); G.paused = Math.max(0, G.paused - 1); hudDirty(); sfx('ui');
  if (M.o.onClose) M.o.onClose();
}
function uiNotice(title, lines, btn, fn, noClose) {
  openModal({
    title, cls: 'small', noClose: !!noClose, body: () => h('div', null, lines.map(l => typeof l === 'string' ? h('p', null, l) : l),
      h('div', { class: 'm-foot' }, h('button', { class: 'btn gold', onclick: () => { closeModal(); if (fn) fn(); } }, btn || '확인')))
  });
}
function uiConfirm(title, text, okLabel, fn) {
  openModal({
    title, cls: 'small', body: () => h('div', null, h('p', null, text),
      h('div', { class: 'm-foot' }, h('button', { class: 'btn', onclick: () => closeModal() }, '취소'), h('button', { class: 'btn gold', onclick: () => { closeModal(); fn(); } }, okLabel)))
  });
}
function goldLine() { return h('p', null, '가진 돈 ', h('b', { class: 'gold' }, fmt(G.s.gold) + ' G')); }
function rowEl(icon, name, desc, right, noIcon) {
  return h('div', { class: 'row', style: noIcon ? 'grid-template-columns:minmax(0,1fr) auto' : null }, noIcon ? null : h('div', { class: 'ic' }, icon),
    h('div', null, h('div', { class: 'nm' }, name), desc ? h('div', { class: 'ds' }, desc) : null), h('div', { class: 'bt' }, right));
}

/* ---------- 메뉴 ---------- */
const MENU_TABS = [{ id: 'cmd', label: '지휘관' }, { id: 'tree', label: '스킬 트리' }, { id: 'bag', label: '가방' }, { id: 'pet', label: '펫' }, { id: 'quest', label: '퀘스트' }, { id: 'sys', label: '설정' }];
function openMenu(tab) {
  if (UI.stack.length || !G.started) return;
  UI.sel = W.ctrl ? W.ctrl.ci : G.s.active; W.units.forEach(syncCmd); sfx('ui');
  openModal({ live: 1, title: '메뉴', tabs: MENU_TABS, tab: tab || 'cmd', body: M => ({ cmd: tabCmd, tree: tabTree, bag: tabBag, pet: tabPet, quest: tabQuest, sys: tabSys }[M.o.tab])(M) });
}
function afterCmdChange(M) { refreshCmdUnits(); G.dirty = true; M.refresh(); sfx('ui'); }
function tabCmd(M) {
  const s = G.s; if (UI.sel >= s.cmd.length) UI.sel = 0;
  const i = UI.sel, c = s.cmd[i], cl = CLASSES[c.cls], st = calcStats(c), frag = h('div', null);
  const unit = W.units.find(v => v.kind === 'cmd' && v.ci === i && !v.dead), hp = unit ? Math.ceil(unit.hp) : c.hp, mp = unit ? Math.floor(unit.mp) : c.mp;
  const chips = cmdChips(M); if (chips) frag.append(chips);
  frag.append(h('div', { class: 'hero' }, h('div', { class: 'pic' }, unitPic(cmdSprite(c.cls, c.tier, c.who, c.sex), 60)), h('div', null,
    h('div', null, h('b', null, c.name), ' ', h('span', { class: 'tag' }, cl.name + ' · ' + ARM_FULL[cl.arm])),
    h('div', { class: 'small muted' }, 'Lv.' + c.lv + ' ' + cl.tiers[c.tier - 1] + (c.lv >= MAXLV ? ' · 최고 레벨' : '')),
    h('div', { class: 'xbar' }, h('i', { style: 'width:' + expPct(c, 1) + '%' }), h('b', null, c.lv >= MAXLV ? '경험치 MAX' : '경험치 ' + expPct(c, 2) + '%')),
    c.lv >= MAXLV ? null : h('div', { class: 'small muted' }, fmt(c.exp) + ' / ' + fmt(expNeed(c.lv)) + ' · 다음 레벨까지 ' + fmt(expNeed(c.lv) - c.exp)),
    h('div', { class: 'small', style: 'margin-top:4px' }, cl.tip, h('br'), c.tier < NT ? '레벨 ' + TIER_LV[c.tier] + '에 성장 ▶ ' + cl.tiers[c.tier] : '더 오를 곳이 없는 경지'))));
  if (i > 0 && c.who !== 'girl') frag.append(h('div', { class: 'm-foot', style: 'justify-content:flex-start;margin-top:4px' }, h('button', { class: 'btn sm', id: 'btn-sex', onclick: () => sexWin(c, () => M.refresh()) }, '모습 바꾸기 · 지금 ' + (c.sex === 'f' ? '여자' : '남자'))));
  const cell = sl => { const it = c.eq[sl]; return h('button', { class: 'eq' + (it ? ' b' + (it.q | 0) : ''), 'aria-label': slotName(c.cls, sl) + ' ' + (it ? gearName(it) : '비어 있음'), onclick: () => equipPicker(i, sl, M) }, h('i', null, it ? gearIcon(gearInfo(it.id), it) : h('span', { class: 'muted' }, '+')), h('span', null, h('small', null, slotName(c.cls, sl)), it ? gearLabel(it) : h('span', { class: 'muted' }, '비어 있음'))); };
  frag.append(h('h3', null, '장비 · 전투력 ' + fmt(cmdPower(c))), h('div', { class: 'doll' }, h('div', null, ['h', 'w', 'g', 'l'].map(cell)), h('div', null, ['a', 'o', 'b', 'r'].map(cell))));
  frag.append(h('div', { class: 'm-foot', style: 'justify-content:flex-start;margin-top:8px' }, h('button', { class: 'btn sm', disabled: !s.gear.length, onclick: () => { const n = wearBest(c); uiLog(n ? c.name + ': 더 좋은 장비 ' + n + '개로 갈아입었습니다.' : '가방에 더 좋은 장비가 없습니다.', n ? 'good' : 'tip'); afterCmdChange(M); } }, '가방에서 가장 좋은 것으로')));
  frag.append(h('h3', null, '능력치'), h('div', { class: 'stats' }, [['HP', hp + ' / ' + st.maxHp], ['MP', mp + ' / ' + st.maxMp], ['공격', Math.round(st.atk)], ['마법 공격', Math.round(st.matk)], ['방어', Math.round(st.def)], ['마법 방어', Math.round(st.mdef)], ['치명타', Math.round(st.crit * 100) + '%'], ['턴당 틱', st.maxTick], ['이동', '한 칸에 틱 ' + cl.mv]]
    .map(([k, v]) => h('div', null, h('span', null, k), h('b', null, v)))));
  frag.append(h('h3', null, '능력 분배 · 남은 포인트 ', h('span', { class: c.sp ? 'pts' : 'muted' }, String(c.sp))));
  const add = (k, n) => { n = Math.min(n, c.sp); if (n > 0) { c.st[k] += n; c.sp -= n; afterCmdChange(M); } };
  frag.append(h('div', { class: 'alloc' }, ['str', 'dex', 'int', 'vit'].map(k => h('div', null, h('span', null, STAT_NAME[k] + ' ', h('b', null, st.st[k]), cl.main.includes(k) ? h('em', null, '직업 능력') : null, h('small', null, STAT_DO[k])),
    [1, 5].map(n => h('button', { class: 'btn sm', disabled: c.sp <= 0, 'aria-label': STAT_NAME[k] + ' ' + n + ' 올리기', onclick: () => add(k, n) }, '+' + n))))));
  frag.append(h('div', { class: 'm-foot', style: 'justify-content:flex-start;margin-top:8px' },
    h('button', { class: 'btn sm', disabled: c.sp <= 0, onclick: () => { autoAlloc(c); afterCmdChange(M); } }, '남은 것 추천대로'),
    h('button', { class: 'btn sm', onclick: () => { c.auto = !c.auto; if (c.auto) autoAlloc(c); afterCmdChange(M); } }, '레벨업 때 자동 분배: ' + (c.auto ? '켬' : '끔'))));
  frag.append(h('h3', null, '스킬 · 남은 스킬 포인트 ', h('span', { class: skPts(c) ? 'pts' : 'muted' }, String(skPts(c)))), h('div', { class: 'sk-strip' }, skLoad(c).map(k => skIcon(k, 34))),
    h('div', { class: 'm-foot', style: 'justify-content:flex-start;margin-top:8px' }, h('button', { class: 'btn sm gold', onclick: () => { M.o.tab = 'tree'; M.body.scrollTop = 0; M.refresh(); sfx('ui'); } }, '스킬 트리 보기'), h('button', { class: 'btn sm', onclick: () => openRate() }, '자동 전투 스킬 비율 ' + autoPct(c) + '%')));
  if (i > 0 && s.cmd.length > 2) {      // 출전 편성: 주인공은 늘 나간다
    const can = !B.on && W.mode !== 'scn', n = crew().length;
    frag.append(h('h3', null, '출전 ' + n + '/' + CREW), h('p', { class: 'small muted' }, '전투에는 넷까지 나갑니다. 대기하는 사람은 경험치를 받지 않습니다.'), h('div', { class: 'm-foot', style: 'justify-content:flex-start;margin-top:0' }, h('button', { class: 'btn sm' + (c.bench ? ' gold' : ''), id: 'btn-crew', disabled: !can || (c.bench ? n >= CREW : n <= 1), onclick: () => { setBench(i, !c.bench); M.refresh(); } }, c.bench ? (n >= CREW ? '자리가 없습니다. 먼저 한 명을 대기시키세요' : '출전시키기') : '대기시키기')));
  }
  if (!B.on && W.mode !== 'scn' && W.ctrl && W.ctrl.ci !== i && !c.bench) frag.append(h('div', { class: 'm-foot' }, h('button', { class: 'btn gold', disabled: c.hp <= 0, onclick: () => { closeModal(); setLeader(i); } }, c.hp > 0 ? '이 지휘관을 선두로' : '쓰러져 있음 (여관에서 회복)')));
  return frag;
}
function setBench(i, away) {
  const s = G.s, c = s.cmd[i]; if (B.on || W.mode === 'scn' || !i || !c || (!away && crew().length >= CREW)) return false;
  if (away) { if (W.ctrl && W.ctrl.ci === i) { const k = s.cmd.findIndex(x => x !== c && !x.bench && x.hp > 0); if (k < 0 || !setLeader(k)) { uiDeny('먼저 다른 사람을 선두로 세우세요'); return false; } } c.bench = 1; } else delete c.bench;
  uiLog(c.name + (away ? ': 마을에서 쉽니다.' : ': 출전합니다.'), 'tip'); hudDirty(); G.dirty = true; sfx('ui'); return true;
}
function basicSk(c) { const cl = CLASSES[c.cls]; return { id: 'basic_' + c.cls, name: '평타', el: { magic: 'arc', holy: 'holy' }[cl.dtype] || 'steel', ic: { sword: 'sword', spear: 'spear', lance: 'lance', bow: 'arrow', staff: 'orb', mace: 'star' }[cl.wtype] }; }
/* ---------- 스킬 트리 ---------- */
function tabTree(M) {
  const s = G.s; if (UI.sel >= s.cmd.length) UI.sel = 0; const i = UI.sel, c = s.cmd[i], cl = CLASSES[c.cls], L = skLoad(c), pts = skPts(c), frag = h('div', null, cmdChips(M));
  frag.append(h('div', { class: 'tree-top' }, h('div', null, h('b', null, cl.name + ' 스킬 트리'), h('div', { class: 'small muted' }, '배운 스킬 ' + skAll(c).filter(b => skLv(c, b)).length + '/' + skAll(c).length)), h('div', null, h('span', { class: 'small muted' }, '스킬 포인트 '), h('span', { class: pts ? 'pts' : 'muted', id: 'tree-pts' }, String(pts)))));
  frag.append(h('button', { class: 'btn web-go' + (webLeft(c) ? ' gold' : ''), id: 'btn-web', onclick: () => webWin(i) }, h('b', null, '별자리판'), h('small', null, '별 ' + webMap().L.length.toLocaleString() + '개로 이어진 큰 트리 · 켠 별 ' + c.web.length), h('span', { class: webLeft(c) ? 'pts' : 'muted' }, webLeft(c) ? webLeft(c) + '점 남음' : '')));
  frag.append(h('p', { class: 'small muted' }, '레벨이 오를 때마다 스킬 포인트를 1점 받습니다. 스킬을 누르면 설명을 보고 올릴 수 있습니다. 전투에는 아홉까지 들고 나갑니다.'));
  frag.append(h('div', { class: 'sk-strip nine' }, Array.from({ length: SK_SLOT }, (_, k) => h('button', { class: 'slot', 'aria-label': (k + 1) + '번 칸 ' + (L[k] ? L[k].name : '비어 있음'), onclick: () => { if (L[k]) skDetail(i, L[k].base, M); } }, L[k] ? skIcon(L[k], 34) : null, h('small', null, k + 1)))));
  frag.append(h('div', { class: 'm-foot', style: 'justify-content:flex-start;margin:6px 0 4px' }, h('button', { class: 'btn sm', disabled: !skCan(c), onclick: () => { const n = skAuto(c); uiLog(c.name + ': 스킬 포인트 ' + n + '점을 추천대로 썼습니다.', 'good'); afterCmdChange(M); } }, '남은 것 추천대로'), c.sk ? h('button', { class: 'btn sm', disabled: B.on, onclick: () => { delete c.sk; afterCmdChange(M); } }, '장착을 추천대로') : null));
  const node = b => {
    const l = skLv(c, b), open = skOpen(c, b), f = skForm(b, Math.max(1, l), c.alt && c.alt[b.id]), at = L.indexOf(f), up = open && l < b.max && pts > 0;
    return h('button', { class: 'node' + (l ? ' on' : (open ? ' can' : ' off')) + (up ? ' up' : '') + (l >= b.max ? ' top' : ''), 'data-id': b.id, 'aria-label': f.name + (l ? ' ' + l + '레벨' : (open ? ' 배울 수 있음' : ' 잠김')), onclick: () => skDetail(i, b, M) }, h('i', null, skIcon(f, 40, !open), at >= 0 ? h('em', null, at + 1) : null), h('span', null, f.name, h('small', null, l ? 'Lv.' + l + ' / ' + b.max : (open ? '배울 수 있음' : '잠김')), h('u', null, h('s', { style: 'width:' + l / b.max * 100 + '%' }))));
  };
  const row = (label, sub, open, A, B2) => h('div', { class: 'trow' + (open ? '' : ' off') }, h('div', { class: 'tl' }, h('b', null, label), h('small', null, sub)), h('div', { class: 'tc' }, A.map(node)), h('div', { class: 'tc' }, B2.map(node)));
  const T = h('div', { class: 'tree' }, h('div', { class: 'trow head' }, h('div', { class: 'tl' }), h('div', { class: 'tc' }, h('b', null, '주 계열'), h('small', null, '단이 오르면 저절로 배움')), h('div', { class: 'tc' }, h('b', null, '부 계열'), h('small', null, '포인트로 배움')))), of = (t, br) => skAll(c).filter(b => b.tier === t && b.br === br);
  for (let t = 1; t <= NT; t++) { T.append(row(t + '단', 'Lv.' + TIER_LV[t - 1], c.tier >= t, of(t, 'a'), of(t, 'b'))); if (t === 10) { const P = of(10, 'p'); T.append(row('패시브', 'Lv.' + P[0].lv, c.lv >= P[0].lv, [P[0]], [P[1]])); } }
  frag.append(T); return frag;
}
function skFacts(f) {      // 한 줄로 보는 숫자
  if (f.pas) return '늘 켜져 있습니다';
  return ['틱 ' + f.cost, 'MP ' + f.mp, f.tgt === 'self' ? (f.range ? '둘레 ' + f.range + '칸 아군' : '나에게') : (f.tgt === 'around' ? '둘레 ' + f.range + '칸' : '사거리 ' + f.range), f.area ? '범위 ' + f.area + '칸' : '', f.cd ? f.cd + '턴마다' : ''].filter(Boolean).join(' · ');
}
function skDetail(i, b, M) {
  const c = G.s.cmd[i];
  openModal({
    live: 1, title: b.name, cls: 'small', onClose: () => M.refresh(), body: D => {
      const l = skLv(c, b), open = skOpen(c, b), alt = c.alt && c.alt[b.id], f = skForm(b, Math.max(1, l), alt), nx = l && l < b.max ? skForm(b, l + 1, alt) : null, at = skLoad(c).indexOf(f), lim = b.br === 'p' ? b.lv : TIER_LV[b.tier - 1], redo = () => { refreshCmdUnits(); hudDirty(); G.dirty = true; D.refresh(); };
      return h('div', null, h('div', { class: 'sk-head' }, skIcon(f, 58, !open), h('div', null, h('b', null, f.name), h('div', { class: 'small muted' }, (b.br === 'p' ? '패시브' : b.tier + '단 · ' + (b.br === 'a' ? '주 계열' : '부 계열')) + ' · Lv.' + lim), h('div', { class: 'small' + (l ? ' gold' : ' muted') }, l ? '스킬 레벨 ' + l + ' / ' + b.max : (open ? '아직 배우지 않음' : '레벨 ' + lim + '이 되면 열립니다')))),
        h('p', null, f.desc), h('div', { class: 'note small' }, h('div', null, skFacts(f)), f.info ? h('div', { class: 'gold' }, f.info) : null, nx ? h('div', { class: 'good' }, '다음 레벨 · ' + (nx.pas ? nx.desc : [nx.info !== f.info ? nx.info : '', nx.up > 1 && b.hp ? '회복 +' + Math.round((nx.up - 1) * 100) + '%' : '', 'MP ' + nx.mp].filter(Boolean).join(' · '))) : null),
        b.alt ? h('div', { class: 'note small' }, h('b', null, '스킬 변환 · ' + b.alt.name), h('div', null, b.alt.desc), l >= b.max ? h('button', { class: 'btn sm' + (alt ? ' gold' : ''), id: 'btn-alt', style: 'margin-top:6px', disabled: B.on && !W.auto, onclick: () => { (c.alt = c.alt || {})[b.id] = alt ? 0 : 1; sfx('swap'); redo(); } }, alt ? '원래대로 되돌리기' : '변환하기') : h('div', { class: 'muted' }, '마스터(' + b.max + '레벨)하면 바꿀 수 있습니다')) : null,
        h('div', { class: 'm-foot' },
          l && b.br !== 'p' && (!B.on || W.auto) ? h('button', { class: 'btn', id: 'btn-slot', onclick: () => skillPicker(i, f, D) }, at >= 0 ? (at + 1) + '번 칸 · 옮기기' : '장착') : null,
          h('button', { class: 'btn gold', id: 'btn-raise', disabled: !open || l >= b.max || skPts(c) < 1, onclick: () => { if (skRaise(c, b)) { sfx('level'); redo(); } } }, l >= b.max ? '마스터' : (!open ? '잠김' : (skPts(c) < 1 ? '포인트 없음' : (l ? '레벨 올리기' : '배우기') + ' (1점 / 남은 ' + skPts(c) + '점)')))));
    }
  });
}
function skillPicker(ci, sk, M) {      // 고른 스킬을 몇 번 단추에 둘지. 그 자리에 있던 것과 맞바꾼다
  const c = G.s.cmd[ci];
  openModal({
    live: 1, title: sk.name + ' 장착', cls: 'small', body: () => h('div', null, h('p', { class: 'small muted' }, '어느 칸에 둘까요? 그 칸에 있던 스킬과 자리를 바꿉니다.'),
      skLoad(c).map((o, k) => rowEl(skIcon(o, 30), (k + 1) + '번 · ' + o.name, skFacts(o), h('button', { class: 'btn sm gold', disabled: o === sk, onclick: () => {
        const L = skLoad(c).map(x => x.id), j = L.indexOf(sk.id); if (j >= 0) L[j] = L[k]; L[k] = sk.id; c.sk = L; closeModal(); hudDirty(); G.dirty = true; M.refresh(); sfx('ui');
      } }, o === sk ? '지금 자리' : '여기에'))))
  });
}
function openRate() {      // 자동 전투에서 스킬을 섞는 비율
  openModal({
    live: 1, title: '자동 전투 스킬 비율', cls: 'small', body: D => {
      const set = (L, v) => { L.forEach(c => { c.ar = v; }); G.dirty = true; hudDirty(); D.refresh(); sfx('ui'); }, bar = (L, cur) => h('div', { class: 'pcts' }, AUTO_PCT.map(v => h('button', { class: 'btn sm' + (cur === v ? ' gold' : ''), 'aria-pressed': String(cur === v), onclick: () => set(L, v) }, v + '%')));
      const L = crew(), same = L.every(c => autoPct(c) === autoPct(L[0])) ? autoPct(L[0]) : 0;
      return h('div', null, h('p', { class: 'small muted' }, '자동으로 싸울 때 행동 가운데 스킬이 차지하는 비율입니다. 나머지는 평타로 칩니다. 비율이 높을수록 세지만 마력을 많이 씁니다. 회복 스킬은 급하면 비율과 상관없이 씁니다.'),
        h('h3', null, '모두 한꺼번에'), bar(L, same), h('h3', null, '한 사람씩'), L.map(c => h('div', { class: 'rate-row' }, faceCanvas(c, 32), h('span', null, c.name, h('small', { class: 'muted' }, CLASSES[c.cls].name)), bar([c], autoPct(c)))));
    }
  });
}
function equipPicker(ci, slot, M) {
  const s = G.s, c = s.cmd[ci], nm = slotName(c.cls, slot), done = () => { refreshCmdUnits(); G.dirty = true; closeModal(); M.refresh(); sfx('ui'); };
  openModal({
    live: 1, title: nm + ' 바꾸기', cls: 'small', body: () => {
      const frag = h('div', null), cur = c.eq[slot], p0 = cmdPower(c);
      frag.append(cur ? rowEl(gearIcon(gearInfo(cur.id), cur), h('span', null, h('span', { class: 'muted small' }, '지금 '), gearLabel(cur)), gearDesc(cur), slot === 'w' ? null : h('button', { class: 'btn sm', onclick: () => { s.gear.push(cur); c.eq[slot] = null; done(); } }, '벗기')) : h('p', { class: 'small muted' }, c.name + '의 ' + nm + ' 칸이 비어 있습니다.'));
      const all = s.gear.map((it, idx) => ({ it, idx, g: gearInfo(it.id) })).filter(o => o.g && fits(slot, o.g)), list = all.filter(o => !o.g.cls || o.g.cls.includes(c.cls)).map(o => Object.assign(o, { d: powerWith(c, slot, o.it) - p0 })).sort((a, b) => b.d - a.d);
      frag.append(h('h3', null, '가방에 있는 ' + nm + ' ' + list.length + '개'));
      if (!list.length) frag.append(h('p', { class: 'small' }, '바꿔 낄 것이 없습니다. 마을 대장장이에게서 사거나 몬스터에게서 얻을 수 있습니다.'));
      list.forEach(o => { const ok = canEquip(c, o.g); frag.append(rowEl(gearIcon(o.g, o.it), gearLabel(o.it), h('span', null, gearDesc(o.it), h('br'), ok ? powTag(o.d) : h('span', { class: 'bad' }, 'Lv.' + o.g.lv + '부터')), h('button', { class: 'btn sm gold', disabled: !ok, onclick: () => { const k = s.gear.indexOf(o.it); if (k >= 0) putOn(c, slot, k); done(); } }, '장착'))); });
      if (all.length > list.length) frag.append(h('p', { class: 'small muted' }, josa(CLASSES[c.cls].name, '이', '가') + ' 쓸 수 없는 ' + (all.length - list.length) + '개는 가렸습니다.'));
      return frag;
    }
  });
}
function bagSorted() { return G.s.gear.slice().sort((a, b) => (b.q | 0) - (a.q | 0) || gearInfo(b.id).tier - gearInfo(a.id).tier); }
function tabBag(M) {
  const s = G.s, frag = h('div', null);
  frag.append(h('p', null, h('b', { class: 'gold' }, fmt(s.gold) + ' G'), h('span', { class: 'muted small' }, ' · 물약은 가장 지친 지휘관에게 씁니다. 저절로 낫지는 않으니 여관도 들르세요')));
  frag.append(h('h3', null, '소모품'));
  let any = false;
  for (const id of ITEM_ORDER) {
    const n = s.inv[id] || 0; if (!n) continue; any = true; const it = ITEMS[id];
    frag.append(rowEl(useIcon(it.icon), it.name + ' ×' + n, it.desc, h('button', { class: 'btn sm', disabled: B.on && W.auto, onclick: () => { if (id === 'scroll') { closeModal(); useItem(id); } else { useItem(id); W.units.forEach(syncCmd); M.refresh(); } } }, B.on && W.auto ? '전투 뒤에' : '사용')));
  }
  if (!any) frag.append(h('p', { class: 'muted' }, '소모품이 없습니다.'));
  frag.append(h('h3', null, '남는 장비 ' + s.gear.length + '/' + BAG));
  if (!s.gear.length) frag.append(h('p', { class: 'muted' }, '남는 장비가 없습니다. 장착은 지휘관 탭, 판매는 마을 상점에서 합니다.'));
  bagSorted().forEach(it => { const g = gearInfo(it.id); frag.append(rowEl(gearIcon(g, it), gearLabel(it), h('span', null, gearDesc(it), h('br'), gearWho(g) + ' · Lv.' + g.lv), h('span', { class: 'ds' }, fmt(sellPrice(it)) + 'G'))); });
  return frag;
}
function petEffect(p) {
  const st = petStage(p);
  if (p.kind === 'ember') return '아군 턴이 끝날 때 가까운 적에게 불꽃';
  if (p.kind === 'dew') return '아군 턴마다 가장 지친 아군 HP ' + (5 + 2 * st) + '% 회복';
  return '방어력 +' + (10 * st) + '%' + (st >= 2 ? ' · ' + (5 - st) + '턴마다 곁의 적 기절' : '');
}
function tabPet(M) {
  const s = G.s, frag = h('div', null);
  const card = (p, active) => {
    const idx = s.pets.indexOf(p);
    return rowEl(iconEl(G.spr.pet[p.kind][petStage(p) - 1], 2), petName(p) + ' · ' + petStage(p) + '단 Lv.' + p.lv, petEffect(p) + (p.lv < PET_MAXLV ? ' · 성장 ' + p.exp + '/' + petNeed(p.lv) : ' · 다 자람'),
      h('button', { class: 'btn sm' + (active ? '' : ' gold'), onclick: () => { s.petActive = active ? -1 : idx; setupPet(); G.dirty = true; M.refresh(); sfx('ui'); } }, active ? '쉬게 하기' : '데려가기'));
  };
  frag.append(h('h3', null, '내 펫'));
  if (!s.pets.length) frag.append(h('p', { class: 'muted' }, '아직 펫이 없습니다. 알을 품어 부화시켜 보세요.'));
  s.pets.forEach((p, i) => frag.append(card(p, i === s.petActive)));
  frag.append(h('h3', null, '알 품기'));
  if (s.egg) frag.append(rowEl(useIcon('egg_' + s.egg.kind), PETS[s.egg.kind].egg + ' 품는 중 ' + s.egg.warm + '/' + EGG_NEED, '몬스터를 처치할 때마다 따뜻해집니다', h('div', { class: 'mbar', style: 'width:64px' }, h('i', { style: 'width:' + Math.floor(s.egg.warm / EGG_NEED * 100) + '%;background:var(--coral)' }))));
  let anyEgg = false;
  PET_ORDER.forEach(k => {
    const n = s.eggs[k] || 0; if (!n) return; anyEgg = true;
    frag.append(rowEl(useIcon('egg_' + k), PETS[k].egg + ' ×' + n, PETS[k].names[0] + ' · ' + PETS[k].desc,
      h('button', { class: 'btn sm gold', disabled: !!s.egg, onclick: () => { if (s.egg) return; s.eggs[k]--; s.egg = { kind: k, warm: 0 }; G.dirty = true; hudDirty(); M.refresh(); sfx('ui'); uiLog(PETS[k].egg + '을 품었습니다. 사냥하면 부화합니다.', 'tip'); } }, '품기')));
  });
  if (!s.egg && !anyEgg) frag.append(h('p', { class: 'muted' }, '알이 없습니다. 퀘스트 보상이나 강적에게서 얻고, 마을의 펫지기 솜이에게서 살 수 있습니다.'));
  return frag;
}
function rewardText(rw) {
  const a = []; if (!rw) return '없음';
  if (rw.gold) a.push(fmt(rw.gold) + 'G'); if (rw.items) for (const id in rw.items) a.push(ITEMS[id].name + ' ×' + rw.items[id]); if (rw.egg) a.push(PETS[rw.egg].egg);
  return a.join(' · ') || '없음';
}
function questNote(q) {
  const s = G.s;
  return h('div', { class: 'note' }, h('b', null, '목표 · ' + q.t), h('div', null, q.d + (q.type === 'kill' ? ' (' + Math.min(s.q.n, q.n) + '/' + q.n + ')' : '')), h('div', { class: 'small gold' }, '보상: ' + rewardText(q.rw)));
}
function tabQuest() {
  const s = G.s, q = curQuest(), frag = h('div', null);
  frag.append(h('h3', null, '지금 목표'));
  frag.append(q ? questNote(q) : h('div', { class: 'note' }, '모든 퀘스트를 마쳤습니다. 이제 이 세계를 마음껏 누비세요.'));
  { const L = Object.keys(s.asks).filter(t => s.asks[t].on && askOf(t)[1]); if (L.length) frag.append(h('h3', null, '마을 부탁'), ...L.map(askNote)); }
  frag.append(h('h3', null, '이야기'), rowEl(null, '이야기 다시 보기', '지나온 장면 ' + STORY.filter(x => s.story[x.id]).length + ' / ' + STORY.length, h('button', { class: 'btn sm gold', id: 'btn-story', onclick: () => storyList() }, '열기'), true));
  frag.append(h('h3', null, '시나리오'));
  SCN_ORDER.forEach(id => { const sc = SCN[id]; frag.append(rowEl(null, '제' + sc.ch + '장 · ' + sc.name, '권장 Lv.' + sc.rec + ' · 보스 ' + MON[sc.boss].name, h('span', { class: 'ds ' + (s.flags[id] ? 'good' : '') }, s.flags[id] ? '클리어' : '미클리어'), true)); });
  frag.append(h('h3', null, '지역'));
  FIELD_ORDER.forEach(id => { const z = ZONES[id]; frag.append(rowEl(null, z.name, null, h('span', { class: 'ds' }, 'Lv.' + z.lv + (s.seen[id] ? '' : ' · 가 보지 않음')), true)); });
  frag.append(h('h3', null, '기록'), h('p', { class: 'small muted' }, '퀘스트 ' + Math.min(s.q.i, QUESTS.length) + '/' + QUESTS.length + ' · 처치 ' + fmt(s.kills) + ' · 플레이 ' + fmtTime(s.play)));
  return frag;
}
function helpBlock() {
  return h('div', null,
    h('div', { class: 'keys' }, [['필드', '빈 땅 = 이동 · 몬스터 = 다가가 전투 · 사람 = 대화'], ['내 차례', '지휘관을 고르고 파란 칸 = 이동 · 적 = 공격'], ['스킬', '아래 단추를 누르고 대상을 누른다 (자기·주변 스킬은 한 번 더)'], ['턴 종료', '할 일이 끝나면 저절로 넘어간다(화면을 누르면 더 기다린다). 붉은 칸은 다음 적 턴에 터진다'], ['방향키·WASD', '한 칸씩 이동'], ['성장', '레벨 6, 16, 26…에 닿으면 저절로 모습이 바뀌고 새 스킬을 배운다. 직업을 바꾸는 전직만 교관을 찾아간다'], ['메뉴 ▶ 지휘관', '능력 포인트를 나누고(남아 있으면 메뉴에 붉은 점), 장비 여덟 칸을 고르고, 출전할 네 명을 정한다'], ['메뉴 ▶ 스킬 트리', '스킬 포인트로 스킬을 배우고 올린다. 마스터하면 모습이 바뀌는 스킬도 있다'], ['자동 전투', '평타를 기본으로 하고 스킬은 정해 둔 비율(10~50%)만큼 섞는다'], ['장비', '무기부터 신발, 왼팔·오른팔 장신구까지. 마법·희귀·전설 장비는 몬스터가 떨어뜨린다'], ['0 · 1~9', '평타 · 스킬'], ['Q E', '빨간 물약 · 파란 물약 (전투 중 틱 20)'], ['Tab', '다음 지휘관'], ['Enter', '턴 종료'], ['Z · X', '이동 되돌리기 · 대기'], ['F', '자동'], ['M · Esc', '메뉴 열기 · 닫기']]
      .flatMap(([k, v]) => [h('kbd', null, k), h('span', { class: 'small' }, v)])),
    h('div', { class: 'note small' }, h('b', null, '틱 '), '지휘관마다 턴마다 틱 100쯤을 받아 나눠 씁니다. 이동은 한 칸에 15(기병 8, 마법사 20), 공격은 40, 스킬은 그보다 많이 듭니다.'),
    h('div', { class: 'tri' }, h('b', null, '검'), '▶', h('b', null, '창'), '▶', h('b', null, '기'), '▶', h('b', null, '검')),
    h('div', { class: 'small muted', style: 'text-align:center' }, '화살표 쪽으로 강합니다(주는 피해 +30%, 받는 피해 −20%). 궁병은 비행형, 신관은 언데드에 특효. 적 옆에 다른 아군이 붙어 있으면 포위로 피해 +15%.'));
}
function tabSys(M) {
  const s = G.s, o = s.opt, frag = h('div', null);
  const tog = (label, key, fn, note) => rowEl(null, label, note || null, h('button', { class: 'btn sm' + (o[key] ? ' gold' : ''), onclick: () => { o[key] = !o[key]; if (fn) fn(); G.dirty = true; M.refresh(); sfx('ui'); } }, o[key] ? '켬' : '끔'), true);
  frag.append(h('h3', null, '저장'), h('p', { class: 'small muted' }, saveStatusText()),
    h('div', { class: 'm-foot', style: 'justify-content:flex-start;margin:0 0 6px' },
      h('button', { class: 'btn sm gold', onclick: () => { saveGame(true); M.refresh(); uiLog('저장했습니다.', 'good'); } }, '지금 저장'),
      h('button', { class: 'btn sm', onclick: () => { saveGame(true); toTitle(); } }, '저장하고 첫 화면으로'),
      W.mode === 'field' ? h('button', { class: 'btn sm', onclick: () => { if ((s.inv.scroll || 0) > 0) { closeModal(); useItem('scroll'); } else uiDeny('귀환 주문서가 없습니다'); } }, '마을로 귀환 (주문서 ' + (s.inv.scroll || 0) + ')') : null));
  frag.append(h('h3', null, '저장 칸'), ...slotRows('sys', () => M.refresh()));
  frag.append(h('h3', null, '소리와 편의'), tog('효과음', 'sfx'), tog('배경 음악', 'bgm', () => bgmPlay(W.map && W.map.def.bgm)), tog('타격 때 화면 흔들림', 'shake'), tog('타격 때 번쩍임', 'flash'), tog('전투 2배속', 'fast'), tog('이야기 영상', 'film', null, '끄면 그림만 받아 데이터를 아낍니다'));
  frag.append(h('h3', null, '조작법'), helpBlock());
  // 공유·댓글 단추는 뷰어가 내어 줄 때만 그려진다. 그려졌을 때만 제목을 보여서 빈 칸이 남지 않게 한다
  const shareRow = h('div', { style: 'display:flex;gap:8px;align-items:center' }, h('claude-share'), h('claude-comment')), shareHead = h('h3', { hidden: true }, '공유');
  frag.append(shareHead, shareRow);
  try {
    if (UI.shareRO) UI.shareRO.disconnect();
    UI.shareRO = new ResizeObserver(() => { shareHead.hidden = ![...shareRow.children].some(e => e.offsetWidth > 0); });
    for (const e of shareRow.children) UI.shareRO.observe(e);
  } catch (e) { shareHead.hidden = false; }
  frag.append(h('h3', null, '처음부터'), h('div', { class: 'm-foot', style: 'justify-content:flex-start;margin:0' },
    h('button', { class: 'btn sm red', onclick: () => uiConfirm('처음부터 다시', (SAVE.slot + 1) + '번 칸에 있는 지금 모험의 기록이 지워집니다. 다른 칸은 그대로 남습니다. 정말 지울까요?', '기록 지우기', () => resetGame()) }, '기록 지우고 처음으로')));
  return frag;
}

/* ---------- 마을 사람들 ---------- */
function uiNpc(id) {
  if (UI.stack.length) return;
  W.units.forEach(syncCmd); W.intent = null; sfx('ui');
  ({ chief: npcChief, ask: npcAsk, talk: npcTalk, shop: npcShop, gem: npcGem, smith: npcSmith, trainer: npcTrainer, pet: npcPet, inn: npcInn, board: npcBoard, way: npcWay }[NPCS[id].do || id])(id);
}
/* 마을 부탁 */
function askOf(t) { const L = TOWN_ASK[t], A = G.s.asks, a = A[t] || { i: 0, n: 0, on: 0 }; return L ? [a, L[a.i]] : [a]; }
function askNote(t) { const [a, q] = askOf(t); return h('div', { class: 'note' }, h('b', null, ZONES[t].name + ' · ' + q.t), h('div', null, MON[q.mon].name + ' ' + q.n + '마리' + (a.on ? ' (' + a.n + '/' + q.n + ')' : '')), h('div', { class: 'small gold' }, '보상: ' + rewardText(q.rw))); }
function askKill(mon) { for (const t in G.s.asks) { const [a, q] = askOf(t); if (!a.on || !q || q.mon !== mon || a.n >= q.n) continue; a.n++; G.dirty = true; if (a.n === q.n) uiLog(ZONES[t].name + '의 부탁 · ' + q.t + ' 완료! 마을에 돌아가 알려 주세요.', 'gold'); } }
function npcAsk(id) {
  const t = W.map.id, [a, q] = askOf(t), who = NPCS[id].name, s = G.s; if (!q) { uiNotice(who, [NPCS[id].bye], '또 올게요'); return; }
  if (a.on && a.n >= q.n) {
    giveReward(q.rw, '부탁 해결 · ' + q.t); s.asks[t] = { i: a.i + 1, n: 0, on: 0 }; G.dirty = true; hudDirty(); saveGame(); uiNotice(who, ['정말 해냈군요! 온 마을이 고마워하고 있어요. 약속한 것을 받아 주세요.'], '고맙습니다'); return;
  }
  if (a.on) { uiNotice(who, [q.say, askNote(t)], '알겠습니다'); return; }
  openModal({ title: who, cls: 'small', body: () => h('div', null, h('p', null, q.say), askNote(t), h('div', { class: 'm-foot' }, h('button', { class: 'btn', onclick: () => closeModal() }, '다음에'), h('button', { class: 'btn gold', id: 'btn-ask', onclick: () => { closeModal(); s.asks[t] = { i: a.i, n: 0, on: 1 }; G.dirty = true; saveGame(); uiLog('부탁을 맡았습니다 · ' + q.t, 'tip'); } }, '맡는다'))) });
}
function npcTalk(id) { const n = NPCS[id], k = 'say_' + id, i = G.s.tips[k] | 0; G.s.tips[k] = (i + 1) % n.say.length || 0; uiNotice(n.name, [n.say[i % n.say.length]], '그렇군요'); }
function npcMark(n) {      // 머리 위의 표시: 할 말이 있으면 !, 부탁을 마쳤으면 ?
  const q = curQuest(); if (q && q.type === 'talk' && q.npc === n.nid) return '!'; if (NPCS[n.nid].do !== 'ask') return ''; const [a, k] = askOf(W.map.id); return !k ? '' : (!a.on ? '!' : (a.n >= k.n ? '?' : ''));
}
function npcChief() {
  const q0 = curQuest(), first = q0 && q0.type === 'talk'; if (first) questEvent('talk', 'chief');
  const q = curQuest(), s = G.s, lines = [];
  if (first) lines.push('레이나와 함께 온 친구로구먼. 빵은 먹었나? 든든히 먹고, 우선 가까운 초원부터 천천히 둘러보게.');
  else lines.push(s.flags.s5 ? '하늘이 참 맑구먼. 자네들이 지켜 준 하늘일세.' : '검은 성채에서 번진 어둠을 마시고 마물이 부쩍 사나워졌네. 서두르지 말고, 한 턴 한 턴 틱을 아껴 쓰며 나아가게.');
  lines.push(q ? questNote(q) : '자네에게 더 맡길 일은 없네. 고맙네.');
  uiNotice(NPCS.chief.name, lines, '알겠습니다');
}
function buyItem(id, n) {
  const s = G.s, cost = ITEMS[id].price * n; if (s.gold < cost) { uiDeny('골드가 부족합니다'); return false; }
  s.gold -= cost; s.inv[id] = (s.inv[id] || 0) + n; G.dirty = true; hudDirty(); sfx('coin'); return true;
}
function buyGear(id, c, slot) {      // slot 을 주면 그 자리에 바로 입는다
  const s = G.s, g = gearInfo(id); if (s.gold < g.price) { uiDeny('골드가 부족합니다'); return false; }
  s.gold -= g.price; const it = { id, plus: 0 };
  if (slot) { const old = c.eq[slot]; c.eq[slot] = it; if (old) s.gear.push(old); refreshCmdUnits(); uiLog(c.name + ': ' + g.name + ' 장착', 'item'); }
  else { s.gear.push(it); uiLog(g.name + ' 구매 · 메뉴 ▶ 지휘관에서 장착하세요.', 'item'); }
  G.dirty = true; hudDirty(); sfx('coin'); return true;
}
const armFor = c => powerWith(c, 'l', null) >= powerWith(c, 'r', null) ? 'l' : 'r';      // 새 팔 장신구는 덜 아쉬운 팔에
function gearRow(id, c, slot, M) {      // 진열된 장비 한 줄. 지금 낀 것과 견줘 보여 준다
  const s = G.s, g = gearInfo(id), ok = canEquip(c, g), d = powerWith(c, slot, { id, plus: 0 }) - cmdPower(c), poor = s.gold < g.price;
  return rowEl(gearIcon(g), g.name, h('span', null, gearStat({ id }), h('br'), ok ? powTag(d) : h('span', { class: 'bad' }, 'Lv.' + g.lv + '부터'), ' · ' + fmt(g.price) + 'G'), [
    ok && d > 0 ? h('button', { class: 'btn sm gold', disabled: poor, onclick: () => { if (buyGear(id, c, slot)) M.refresh(); } }, '사서 장착') : null,
    h('button', { class: 'btn sm', disabled: poor, onclick: () => { if (buyGear(id, c)) M.refresh(); } }, '구매')]);
}
function shopBuy(M, list) {
  const s = G.s, frag = h('div', null, goldLine());
  for (const id of list) {
    const it = ITEMS[id];
    frag.append(rowEl(useIcon(it.icon), [it.name + ' ', h('span', { class: 'muted small' }, '보유 ' + (s.inv[id] || 0))], it.desc + ' · ' + it.price + 'G',
      [1, 10].map(n => h('button', { class: 'btn sm', disabled: s.gold < it.price * n, onclick: () => { if (buyItem(id, n)) M.refresh(); } }, n + '개'))));
  }
  return frag;
}
function shopSell(M) {
  const s = G.s, frag = h('div', null, goldLine()), sell = L => { L.forEach(it => { s.gold += sellPrice(it); s.gear.splice(s.gear.indexOf(it), 1); }); G.dirty = true; hudDirty(); sfx('coin'); M.refresh(); };
  if (!s.gear.length) frag.append(h('p', { class: 'muted' }, '팔 장비가 없습니다.'));
  else frag.append(h('div', { class: 'm-foot', style: 'justify-content:flex-start;margin:0 0 6px' }, [0, 1].map(q => { const L = s.gear.filter(it => (it.q | 0) <= q && !it.plus); return h('button', { class: 'btn sm', disabled: !L.length, onclick: () => uiConfirm('한꺼번에 팔기', RARITY[q] + (q ? ' 등급까지' : ' 등급') + ' 장비 ' + L.length + '개를 ' + fmt(L.reduce((a, it) => a + sellPrice(it), 0)) + 'G에 팝니다. 강화한 것과 낀 것은 팔지 않습니다.', '판다', () => sell(L)) }, RARITY[q] + (q ? '까지' : '') + ' 모두 팔기 ' + L.length); })));
  bagSorted().forEach(it => { const g = gearInfo(it.id); frag.append(rowEl(gearIcon(g, it), gearLabel(it), h('span', null, gearDesc(it), h('br'), gearWho(g) + ' · Lv.' + g.lv), h('button', { class: 'btn sm', onclick: () => sell([it]) }, fmt(sellPrice(it)) + 'G 판매'))); });
  return frag;
}
function npcGem(id) {
  openModal({ title: NPCS[id].name, tabs: [{ id: 'acc', label: '장신구' }, { id: 'sell', label: '장비 판매' }], tab: 'acc', body: M => {
    if (M.o.tab === 'sell') return shopSell(M); const chips = cmdChips(M), c = G.s.cmd[UI.sel]; let top = 0; while (top < NT - 1 && c.lv >= TIER_LV[top + 1]) top++;
    return h('div', null, goldLine(), chips, h('p', { class: 'small muted' }, '왼팔과 오른팔에 하나씩 낍니다. 힘이 다른 돌을 짝지어 보세요.'), ['c_crit', 'c_tick'].concat(['str', 'dex', 'int', 'vit'].flatMap(k => [top, top + 1].filter(t => t < NT).map(t => 'c_' + k + '_' + t))).map(g => gearRow(g, c, armFor(c), M)));
  } });
}
function npcShop(id) {
  const own = NPCS[id].stock; openModal({ title: NPCS[id].name, tabs: [{ id: 'buy', label: '물약·도구' }, own ? null : { id: 'acc', label: '특별한 장신구' }, { id: 'sell', label: '장비 판매' }].filter(Boolean), tab: 'buy', body: M => {
    if (M.o.tab === 'buy') return shopBuy(M, own || ITEM_ORDER); if (M.o.tab === 'sell') return shopSell(M);
    const chips = cmdChips(M), c = G.s.cmd[UI.sel];
    return h('div', null, goldLine(), chips, h('p', { class: 'small muted' }, '직업을 가리지 않는 팔 장신구입니다. 왼팔과 오른팔에 하나씩 낍니다.'), ['c_crit', 'c_tick'].map(id => gearRow(id, c, armFor(c), M)));
  } });
}
function smithPlus(M) {
  const s = G.s, frag = h('div', null, goldLine(), h('p', { class: 'small muted' }, '장착한 장비를 강화합니다. 한 단계마다 기본 성능이 10% 오르고, 실패해도 장비는 그대로입니다. (최대 +' + MAX_PLUS + ')'));
  const chips = cmdChips(M), c = s.cmd[UI.sel]; if (chips) frag.append(chips);
  const items = SLOTS.filter(sl => c.eq[sl] && gearInfo(c.eq[sl].id).type !== 'one').map(sl => ({ it: c.eq[sl], who: slotName(c.cls, sl) }));
  items.forEach(o => {
    const it = o.it, g = gearInfo(it.id), p = it.plus || 0, max = p >= MAX_PLUS, cost = max ? 0 : plusCost(it);
    frag.append(rowEl(gearIcon(g, it), [gearLabel(it), ' ', h('span', { class: 'muted small' }, o.who)], max ? '더 강화할 수 없습니다' : gearStat(it) + ' · 성공률 ' + Math.round(PLUS_RATE[p] * 100) + '%',
      h('button', { class: 'btn sm', disabled: max || s.gold < cost, onclick: () => {
        if (max || s.gold < cost) return; s.gold -= cost;
        if (Math.random() < PLUS_RATE[p]) { it.plus = p + 1; sfx('level'); uiLog(gearName(it) + ' 강화 성공!', 'good'); } else { sfx('deny'); uiLog('강화 실패… 장비는 무사합니다.', 'bad'); }
        refreshCmdUnits(); G.dirty = true; M.refresh();
      } }, max ? '최대' : fmt(cost) + 'G')));
  });
  return frag;
}
function npcSmith(id) {
  openModal({
    title: NPCS[id].name, tabs: [{ id: 'buy', label: '장비 구매' }, { id: 'plus', label: '강화' }, { id: 'sell', label: '판매' }], tab: 'buy', body: M => {
      if (M.o.tab === 'plus') return smithPlus(M); if (M.o.tab === 'sell') return shopSell(M);
      const chips = cmdChips(M), c = G.s.cmd[UI.sel], frag = h('div', null, goldLine(), chips, h('p', { class: 'small muted' }, josa(CLASSES[c.cls].name, '이', '가') + ' 쓰는 장비만 보여 드립니다. 마법·희귀·전설 장비는 몬스터에게서만 나옵니다.'));
      let top = 0; while (top < NT - 1 && c.lv >= TIER_LV[top + 1]) top++;      // 지금 레벨에 맞는 등급과 그 다음 등급
      for (const sl of ['w', 'o', 'h', 'a', 'g', 'b']) { frag.append(h('h3', null, slotName(c.cls, sl))); for (const t of [top, top + 1]) if (t < NT) frag.append(gearRow(slotId(c.cls, sl, t), c, sl, M)); }
      frag.append(h('h3', null, '팔 장신구 (왼팔·오른팔에 하나씩)')); for (const k of ['str', 'dex', 'int', 'vit']) frag.append(gearRow('c_' + k + '_' + top, c, armFor(c), M));
      return frag;
    }
  });
}
function growCheck() {      // 손이 빈 순간마다: 레벨이 찬 지휘관은 그 자리에서 성장한다. 교관을 찾아갈 필요가 없다
  if (EVO.on || EVO.wait) return true; if (B.on || W.mode === 'scn' || STY.on || UI.stack.length || !W.ctrl) return false;
  const i = G.s.cmd.findIndex(c => c.tier < tierForLv(c.lv)); if (i >= 0) doTierUp(i); return i >= 0;
}
function changeClass(i, cls) {      // 전직: 레벨과 단은 그대로, 능력 포인트는 돌려받고 장비는 같은 급의 새 직업 것으로
  const s = G.s, c = s.cmd[i], old = c.cls; c.cls = cls; c.st = Object.assign({}, CLASSES[cls].base); c.sp = (c.lv - 1) * 3; c.ai = 0; c.auto = false; c.web = []; delete c.sk; delete c.sl; delete c.alt;
  for (const sl of SLOTS) c.eq[sl] = reclassGear(c.eq[sl], cls) || null;
  const st = calcStats(c); c.hp = st.maxHp; c.mp = st.maxMp; const u = W.units.find(v => v.kind === 'cmd' && v.ci === i && !v.dead); if (u) { applyCmdStats(u); u.hp = u.maxHp; u.mp = u.maxMp; }
  hudDirty(); G.dirty = true; saveGame(); evoStart(c, c.tier, false, old);
}
function doTierUp(i) {
  const c = G.s.cmd[i]; if (B.on || c.tier >= tierForLv(c.lv)) return;
  c.tier++;
  const st = calcStats(c); c.hp = st.maxHp; c.mp = st.maxMp;
  const u = W.units.find(v => v.kind === 'cmd' && v.ci === i && !v.dead);
  if (u) { applyCmdStats(u); u.hp = u.maxHp; u.mp = u.maxMp; fx('levelup', u.x, u.y, { dur: 1, u }); }
  hudDirty(); G.dirty = true; questCheck(); saveGame();
  const nw = skAll(c).filter(b => b.tier === c.tier && b.br === 'a'); if (nw.length) uiLog(nw.map(b => b.name).join(', ') + ' 습득! 메뉴의 스킬 트리에서 올리고 장착할 수 있습니다.', 'gold');
  evoStart(c, c.tier - 1);
}
/* ---------- 성장·전직 연출: 빛이 모여들고 → 번쩍 → 새 모습 ---------- */
const EVO = { on: false, t: 0, raf: 0, last: 0, g: null, w: 0, h: 0, dpr: 1, A: null, B: null, parts: [], sparks: [], swapped: false, canClose: false, closing: false, calm: false, col: '#ffd23f', u: 6, up: 10 };
const EVO_T1 = 1.15;      // 빛을 모으는 시간(초)
function evoSprite(c0, tier, res) {
  const sp = rigBig(cmdLook(c0.cls, tier, c0.who, c0.sex), res), c = mkCanvas(sp.c.width, sp.c.height), g = c.getContext('2d'); g.drawImage(sp.c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height); sp.wh = c;
  return sp;
}
function evoSize() {
  const el = $('evo'), cv = $('evo-cv'), w = el.clientWidth || window.innerWidth, h = el.clientHeight || window.innerHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  EVO.w = w; EVO.h = h; EVO.dpr = dpr; EVO.g = cv.getContext('2d');
}
function evoStart(c, oldTier, late, oldCls) {      // oldCls 를 주면 직업이 바뀌는 연출
  const was = oldCls || c.cls, miss = late ? [] : [artName(was, oldTier, c.who, c.sex), artName(c.cls, c.tier, c.who, c.sex)].filter(k => ART_META[k] && !(ART[k] && ART[k].ok));      // 느린 연결: 새 모습이 올 때까지 2초까지만 기다렸다가 튼다
  if (miss.length) { Promise.race([Promise.all(miss.map(artFetch)), new Promise(ok => setTimeout(ok, 2000))]).then(() => { EVO.wait = false; if (G.s && G.s.cmd.includes(c) && !STY.on) evoStart(c, oldTier, true, oldCls); }); EVO.wait = true; return; }
  const el = $('evo'), cl = CLASSES[c.cls], pix = false, rider = !!cmdLook(c.cls, c.tier).rider;
  if (EVO.on) evoEnd();
  el.hidden = false; el.className = ''; evoSize();
  const m = Math.min(EVO.w, EVO.h), r = Math.random;
  const fit = Math.min(EVO.w * .62, EVO.h * (EVO.h < 480 ? .4 : .44));      // 가운데 그림이 차지할 높이
  EVO.u = pix ? Math.max(3, Math.round(fit / 30)) : clamp(fit / 38, 3.2, 13); EVO.up = (pix ? 9 : 11.5) + (rider ? 4 : 0);
  EVO.A = evoSprite({ cls: was, who: c.who, sex: c.sex }, oldTier, EVO.u * EVO.dpr); EVO.B = evoSprite(c, c.tier, EVO.u * EVO.dpr);
  EVO.col = cmdLook(c.cls, c.tier).cloth || '#ffd23f';
  EVO.calm = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);      // 움직임 줄이기를 켠 사람에게는 번쩍임 없이 결과만
  EVO.parts = []; EVO.sparks = [];
  for (let i = 0; i < 48; i++) EVO.parts.push({ a: r() * 6.283, r: m * (.4 + r() * .34), t0: r() * .78, dur: .32 + r() * .3, sw: (r() - .5) * 1.3, s: 2 + r() * 3.4, c: r() < .5 ? '#fff7c2' : (r() < .5 ? '#ffd23f' : '#ffffff') });
  $('evo-name').textContent = c.name; $('evo-from').textContent = CLASSES[was].tiers[oldTier - 1]; $('evo-title').textContent = oldCls ? '전직!' : '성장!'; $('evo-to').textContent = cl.tiers[c.tier - 1];
  $('evo-gain').textContent = oldCls ? CLASSES[was].name + ' ▶ ' + cl.name + '\n능력 포인트 ' + c.sp + '점을 다시 나눌 수 있습니다' : tierGain(c.cls, c.tier); $('evo-step').textContent = c.tier + '단';
  EVO.on = true; EVO.t = EVO.calm ? EVO_T1 + .55 : 0; EVO.last = 0; EVO.swapped = false; EVO.canClose = false; EVO.closing = false; G.paused++;
  if (!EVO.calm) sfx('evo1');
  EVO.raf = requestAnimationFrame(evoFrame);
}
function evoBurst() {
  const m = Math.min(EVO.w, EVO.h), r = Math.random; EVO.swapped = true; $('evo').classList.add('on'); sfx('evo2');
  if (EVO.calm) return;
  for (let i = 0; i < 46; i++) { const a = r() * 6.283, v = m * (.45 + r() * 1.25); EVO.sparks.push({ x: 0, y: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v - m * .2, life: 0, max: .8 + r() * .8, s: 3 + r() * 5.5, c: ['#fff7c2', '#ffd23f', '#ffffff', EVO.col][i % 4] }); }
}
function evoFrame(ts) {
  if (!EVO.on) return;
  EVO.raf = requestAnimationFrame(evoFrame);
  let dt = EVO.last ? (ts - EVO.last) / 1000 : 0.016; EVO.last = ts; if (!(dt > 0)) dt = 0.016; if (dt > 0.05) dt = 0.05;
  evoStep(dt);
}
function evoStep(dt) {
  EVO.t += dt; evoSize();
  if (!EVO.swapped && EVO.t >= EVO_T1) evoBurst();
  const tau = EVO.t - EVO_T1, m = Math.min(EVO.w, EVO.h);
  if (!EVO.canClose && tau > .95) { EVO.canClose = true; $('evo').classList.add('tap'); }
  if (tau > 7 && !EVO.closing) evoClose();
  for (const p of EVO.sparks) { p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 2.2 * dt; p.vy = p.vy * (1 - 2.2 * dt) + m * .9 * dt; }
  evoDraw();
}
function evoDraw() {
  const g = EVO.g, w = EVO.w, h = EVO.h, t = EVO.t, d = EVO.dpr, cx = w / 2, cy = h * (h < 480 ? .45 : .5), m = Math.min(w, h), pix = G.gfx === 'pixel', u = EVO.u, tau = t - EVO_T1;
  g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); g.globalAlpha = 1; g.imageSmoothingEnabled = !pix; g.lineCap = 'round';
  const a0 = Math.min(1, t / .22);
  let gr = g.createRadialGradient(cx, cy, m * .05, cx, cy, Math.max(w, h) * .75); for (const [q, col] of [[0, '255,240,214'], [.45, '247,200,178'], [1, '168,146,204']]) gr.addColorStop(q, 'rgba(' + col + ',' + a0.toFixed(3) + ')'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const glow = (rad, col, a) => { const q = g.createRadialGradient(cx, cy, 0, cx, cy, rad); q.addColorStop(0, 'rgba(' + col + ',' + a.toFixed(3) + ')'); q.addColorStop(1, 'rgba(' + col + ',0)'); g.fillStyle = q; g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2); };
  const dot = (x, y, s, col) => { g.fillStyle = col; if (pix) g.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), Math.ceil(s), Math.ceil(s)); else { g.beginPath(); g.arc(x, y, s / 2, 0, 6.2832); g.fill(); } };
  const draw = (sp, sc, wa, ox, oy) => {      // 몸 가운데가 화면 가운데에 오게
    const k = u * sc, x = cx + ox - sp.ax * k, y = cy + EVO.up * k + oy - sp.ay * k;
    g.globalAlpha = .35; g.fillStyle = '#4a2c46'; g.beginPath(); g.ellipse(cx, cy + EVO.up * k + k * .4, 8 * k, 2.2 * k, 0, 0, 6.2832); g.fill(); g.globalAlpha = 1;
    g.drawImage(sp.c, x, y, sp.w * k, sp.h * k);
    if (wa > 0) { g.globalAlpha = Math.min(1, wa); g.drawImage(sp.wh, x, y, sp.w * k, sp.h * k); g.globalAlpha = 1; }
  };
  if (tau < 0) {      // 1막: 빛을 모은다
    const k = t / EVO_T1, pulse = 1 + .05 * Math.sin(t * 22) * k;
    glow(m * (.2 + .17 * k) * pulse, '255,214,120', .12 + .5 * k);
    for (let i = 0; i < 2; i++) { const q = (t * 1.5 + i * .5) % 1, rr = m * .46 * (1 - q); g.globalAlpha = q * .5 * (.4 + k); g.strokeStyle = '#ffd98a'; g.lineWidth = 2; g.beginPath(); g.ellipse(cx, cy, rr, rr * .92, 0, 0, 6.2832); g.stroke(); }
    for (const p of EVO.parts) {
      const lt = (t - p.t0) / p.dur; if (lt <= 0 || lt >= 1) continue;
      const rr = p.r * (1 - lt * lt), an = p.a + lt * p.sw, x = cx + Math.cos(an) * rr, y = cy + Math.sin(an) * rr * .92, r2 = Math.min(p.r, rr + m * .07);
      g.globalAlpha = Math.min(1, lt / .15); g.strokeStyle = p.c; g.lineWidth = p.s * .55; g.beginPath(); g.moveTo(cx + Math.cos(an) * r2, cy + Math.sin(an) * r2 * .92); g.lineTo(x, y); g.stroke(); dot(x, y, p.s, p.c);
    }
    g.globalAlpha = 1; const sh = k * k * 3.2;
    draw(EVO.A, pulse, Math.pow(k, 2.4), (Math.random() - .5) * sh, (Math.random() - .5) * sh);
  } else {      // 2막: 새 모습
    const ain = Math.min(1, tau / .25), rot = EVO.calm ? .2 : tau * .32;
    for (let L = 0; L < 2; L++) {
      const n = L ? 9 : 14, R0 = m * (L ? .62 : .84), wd = L ? .1 : .15, q = g.createRadialGradient(cx, cy, m * .04, cx, cy, R0);
      q.addColorStop(0, L ? 'rgba(255,255,255,' + (.3 * ain).toFixed(3) + ')' : 'rgba(255,232,170,' + (.9 * ain).toFixed(3) + ')'); q.addColorStop(1, L ? 'rgba(255,255,255,0)' : 'rgba(255,232,170,0)'); g.fillStyle = q;
      g.beginPath(); for (let i = 0; i < n; i++) { const an = (L ? -rot * 1.4 : rot) + i * 6.2832 / n; g.moveTo(cx, cy); g.arc(cx, cy, R0, an - wd, an + wd); g.closePath(); } g.fill();
    }
    glow(m * .37, '255,236,170', .55 * ain);
    if (tau < .7 && !EVO.calm) { const q = tau / .7, e = 1 - (1 - q) * (1 - q); g.globalAlpha = 1 - q; g.strokeStyle = '#ffffff'; g.lineWidth = m * .035 * (1 - q) + 1; g.beginPath(); g.arc(cx, cy, m * (.12 + .95 * e), 0, 6.2832); g.stroke(); g.globalAlpha = 1; }
    draw(EVO.B, EVO.calm ? 1 : 1 + .3 * Math.pow(Math.max(0, 1 - tau / .42), 2), EVO.calm ? 0 : Math.max(0, 1 - tau / .5), 0, 0);
    for (const p of EVO.sparks) { const q = p.life / p.max; if (q >= 1) continue; g.globalAlpha = 1 - q * q; g.fillStyle = p.c; if (pix) g.fillRect(Math.round(cx + p.x - p.s / 2), Math.round(cy + p.y - p.s / 2), Math.ceil(p.s), Math.ceil(p.s)); else softStar(g, cx + p.x, cy + p.y, p.s * (1 - q * .4)); }
    if (!EVO.calm) for (let i = 0; i < 16; i++) { const ph = (tau * (.16 + (i % 5) * .03) + i * .137) % 1, x = cx + Math.sin(i * 2.4 + tau * .6) * m * (.14 + (i % 4) * .07), y = cy + m * .3 - ph * m * .62; g.globalAlpha = Math.sin(ph * 3.1416) * .8 * ain; dot(x, y, 2 + (i % 3), i % 3 ? '#fff7c2' : EVO.col); }
    g.globalAlpha = 1;
  }
  const f = EVO.calm ? 0 : (tau < 0 ? clamp((t - (EVO_T1 - .14)) / .14, 0, 1) : Math.max(0, 1 - tau / .42));      // 번쩍
  if (f > 0) { g.globalAlpha = f; g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.globalAlpha = 1; }
}
function evoClose() { if (!EVO.on || EVO.closing || !EVO.canClose) return; EVO.closing = true; $('evo').classList.add('out'); sfx('ui'); setTimeout(evoEnd, 230); }
function evoEnd() {
  if (!EVO.on) return;
  EVO.on = false; cancelAnimationFrame(EVO.raf); const el = $('evo'); el.hidden = true; el.className = ''; EVO.A = EVO.B = null; EVO.parts = []; EVO.sparks = []; G.paused = Math.max(0, G.paused - 1);
}
function trClass(M) {      // 전직: 직업 자체를 바꾼다
  const s = G.s, chips = cmdChips(M), c = s.cmd[UI.sel], frag = h('div', null, goldLine(), chips), cl = CLASSES[c.cls], fee = 300 + c.lv * 80;
  if (CAST[c.who]) { frag.append(h('p', null, josa(c.name, '은', '는') + ' 지금의 길을 스스로 고른 사람입니다. 다른 직업으로 바꿀 수 없습니다.')); return frag; }
  if (!CLASSES[UI.cc] || UI.cc === c.cls) UI.cc = CLASS_ORDER.find(k => k !== c.cls); const to = UI.cc;
  frag.append(h('p', { class: 'small muted' }, '직업을 바꿉니다. 레벨과 단은 그대로이고, 능력 포인트는 모두 돌려받아 새로 나눕니다. 장비는 같은 급의 새 직업 것으로 바꿔 드립니다. 모습이 자라는 성장은 레벨만 되면 저절로 일어납니다.'),
    classCards(to, k => { if (k === c.cls) { uiDeny('지금 직업입니다'); return; } UI.cc = k; M.refresh(); }), classNote(to),
    h('div', { class: 'm-foot' }, h('button', { class: 'btn gold', disabled: s.gold < fee, onclick: () => uiConfirm('전직', c.name + '의 직업을 ' + cl.name + '에서 ' + josa(CLASSES[to].name, '으로', '로') + ' 바꿉니다. (' + fmt(fee) + 'G)', '전직한다', () => { if (s.gold < fee) return; s.gold -= fee; while (UI.stack.length) closeModal(); changeClass(UI.sel, to); }) }, s.gold < fee ? '골드 부족 (' + fmt(fee) + 'G)' : cl.name + ' ▶ ' + CLASSES[to].name + ' 전직 (' + fmt(fee) + 'G)')));
  return frag;
}
function classCards(sel, onSel) {
  return h('div', { class: 'cards' }, CLASS_ORDER.map(k => {
    const cl = CLASSES[k];
    return h('button', { class: 'card' + (k === sel ? ' on' : ''), 'aria-pressed': k === sel ? 'true' : 'false', onclick: () => { sfx('ui'); onSel(k); } },
      h('div', { class: 'pic' }, unitPic(cmdSprite(k, 1), 56)), h('b', null, cl.name), h('small', null, ARM_FULL[cl.arm]));
  }));
}
/* 동료의 모습. 처음 만날 때는 직업을 따르고(SEX_OF), 함께하게 될 때와 메뉴 ▶ 지휘관에서 고른다. 주인공은 고르지 않는다 */
function sexCards(c, pick) {      // c: { cls, tier, who, sex }
  return h('div', { class: 'cards two' }, ['f', 'm'].map(x => {
    const n = c.who && talkName(c.who, x, G.s && G.s.story.square ? 2 : 1), L = n && TALK_ART[n];
    const im = L && h('img', { class: 'talk', alt: '' }); if (im) picAgain(im, 'art/talk/' + n + '-' + (L.includes('smile') ? 'smile' : 'calm') + '.webp', () => { });
    return h('button', { class: 'card' + (x === c.sex ? ' on' : ''), 'aria-pressed': x === c.sex ? 'true' : 'false', 'data-sex': x, onclick: () => { sfx('ui'); pick(x); } },
      im, h('div', { class: 'pic' }, unitPic(cmdSprite(c.cls, c.tier, c.who, x), 72)), h('b', null, x === 'f' ? '여자' : '남자'));
  }));
}
function sexWin(c, after, title) {
  openModal({ title: title || c.name + '의 모습', cls: 'small', body: M => h('div', null, h('p', { class: 'small muted' }, '함께 다닐 모습을 골라 주세요. 능력은 똑같고, 메뉴 ▶ 지휘관에서 언제든 바꿀 수 있습니다.'),
    sexCards(c, x => { c.sex = x; refreshCmdUnits(); G.dirty = true; M.refresh(); }), h('div', { class: 'm-foot' }, h('button', { class: 'btn gold', id: 'btn-sex-ok', onclick: () => { closeModal(); saveGame(true); sfx('ui'); if (after) after(); } }, '이 모습으로'))) });
}
function classNote(k) {
  const cl = CLASSES[k];
  return h('div', { class: 'note' }, h('b', null, cl.name), ' ', h('span', { class: 'tag' }, ARM_FULL[cl.arm]), h('span', { class: 'tag' }, '사거리 ' + cl.range + '칸'),
    h('div', null, cl.desc), h('div', { class: 'small gold' }, cl.tip + ' · 직업 능력 ' + cl.main.map(k => STAT_NAME[k]).join('·')), h('div', { class: 'small muted' }, '장비: ' + [NOUN.w[cl.wtype], NOUN.o[cl.otype]].concat(['h', 'a', 'g', 'b'].map(k => NOUN[k][cl.atype])).join(' · ')), h('div', { class: 'small muted' }, '스킬: ' + cl.skills.filter(b => b.br === 'a').map(b => b.name).join(' · ') + ' 외 ' + cl.skills.filter(b => b.br !== 'a').length + '개'));
}
function trRecruit(M) {      // 이야기의 동료 말고, 원하는 직업으로 한 명을 직접 고른다. 누구든 처음은 레벨 1
  const s = G.s, frag = h('div', null, goldLine()), main = s.cmd[0];
  if (s.hired || s.cmd.length >= ROSTER) { frag.append(h('p', null, s.hired ? '더 소개해 줄 사람이 없습니다. 이야기를 따라가면 장마다 새 동료를 만납니다.' : '더 데리고 다닐 수 없습니다.')); return frag; }
  frag.append(h('p', { class: 'small muted' }, '원하는 직업으로 한 명을 영입합니다 · 주지휘관 레벨 ' + HIRE_LV + ' 필요(지금 ' + main.lv + ') · ' + fmt(HIRE_FEE) + 'G. 새 동료는 누구나 레벨 1에서 시작하고, 강한 적과 함께 싸우면 금세 따라옵니다.'));
  if (!UI.rec) { const k = CLASS_ORDER.find(k => !s.cmd.some(c => c.cls === k)) || 'inf'; UI.rec = { cls: k, sex: SEX_OF(k), name: '' }; }
  const st = UI.rec, cl = CLASSES[st.cls];
  frag.append(classCards(st.cls, k => { st.cls = k; st.sex = SEX_OF(k); M.refresh(); }), classNote(st.cls), h('h3', null, '모습'), sexCards({ cls: st.cls, tier: 1, sex: st.sex }, x => { st.sex = x; M.refresh(); }));
  frag.append(h('div', { class: 'field' }, h('label', { for: 'rec-name' }, '이름'), h('input', { id: 'rec-name', type: 'text', maxlength: '8', placeholder: '비워 두면 자동', autocomplete: 'off', value: st.name, oninput: e => { st.name = e.target.value; } })));
  const ok = main.lv >= HIRE_LV && s.gold >= HIRE_FEE;
  frag.append(h('div', { class: 'm-foot' }, h('button', { class: 'btn gold', disabled: !ok, onclick: () => {
    if (!ok) return; const nm = (st.name || '').trim().slice(0, 8) || ('부관 ' + cl.name); s.gold -= HIRE_FEE; s.hired = 1; UI.rec = null;
    joinParty(Object.assign(freshCmd(nm, st.cls, 1), { sex: st.sex })); uiBanner('동료 영입', nm + ' · ' + cl.name + ' Lv.1'); sfx('level'); saveGame(); M.refresh();
  } }, ok ? '영입한다 (' + fmt(HIRE_FEE) + 'G)' : (main.lv < HIRE_LV ? '레벨 ' + HIRE_LV + ' 필요' : '골드 부족'))));
  return frag;
}
function joinParty(c) { const s = G.s; if (crew().length >= CREW) c.bench = 1; s.cmd.push(c); if (c.bench) uiLog(c.name + ': 출전 자리가 차서 대기합니다. 메뉴 ▶ 지휘관에서 바꿀 수 있습니다.', 'tip'); hudDirty(); G.dirty = true; questCheck(); }
function trReset(M) {
  const s = G.s, frag = h('div', null, goldLine(), h('p', { class: 'small muted' }, '찍어 둔 능력 포인트와 스킬 포인트를 모두 돌려받습니다. 다시 나누는 일은 메뉴 ▶ 지휘관과 스킬 트리에서 합니다.'));
  s.cmd.forEach(c => {
    const fee = c.free ? 0 : c.lv * 100, used = (c.lv - 1) * 3 - c.sp, us = skSpent(c);
    frag.append(rowEl(faceCanvas(c, 32), c.name + ' · Lv.' + c.lv, '쓴 포인트 능력 ' + used + ' · 스킬 ' + us + ' · ' + (c.free ? '이번 한 번은 무료' : fmt(fee) + 'G'),
      h('button', { class: 'btn sm', disabled: used + us <= 0 || s.gold < fee, onclick: () => { if (s.gold < fee) return; s.gold -= fee; delete c.free; delete c.sl; delete c.alt; c.st = Object.assign({}, CLASSES[c.cls].base); c.sp = (c.lv - 1) * 3; c.ai = 0; c.auto = false; refreshCmdUnits(); G.dirty = true; sfx('ui'); M.refresh(); uiLog(c.name + '의 포인트를 돌려받았습니다.', 'tip'); } }, '재분배')));
  });
  return frag;
}
function npcTrainer(id) {
  openModal({ title: NPCS[id].name, tabs: [{ id: 'cls', label: '전직' }, { id: 'rec', label: '영입' }, { id: 'reset', label: '포인트 재분배' }], tab: 'cls', body: M => ({ cls: trClass, rec: trRecruit, reset: trReset }[M.o.tab])(M) });
}
function npcPet() {
  openModal({
    title: NPCS.pet.name, tabs: [{ id: 'egg', label: '알 구매' }, { id: 'my', label: '내 펫' }], tab: 'egg', body: M => {
      if (M.o.tab === 'my') return tabPet(M);
      const s = G.s, frag = h('div', null, goldLine(), h('p', { class: 'small muted' }, '알을 품은 채 몬스터를 ' + EGG_NEED + '마리 처치하면 부화합니다. 펫은 6레벨과 12레벨에 진화합니다.'));
      PET_ORDER.forEach(k => {
        const p = PETS[k];
        frag.append(rowEl(useIcon('egg_' + k), [p.egg + ' ▶ ' + p.names[0] + ' ', h('span', { class: 'muted small' }, '보유 ' + (s.eggs[k] || 0))], p.desc + ' · ' + fmt(p.price) + 'G',
          h('button', { class: 'btn sm', disabled: s.gold < p.price, onclick: () => { if (s.gold < p.price) return; s.gold -= p.price; s.eggs[k] = (s.eggs[k] || 0) + 1; G.dirty = true; hudDirty(); sfx('coin'); M.refresh(); } }, '구매')));
      });
      return frag;
    }
  });
}
function npcInn(id) {
  const s = G.s, base = s.cmd.reduce((a, c) => a + c.lv, 0) * 4, cost = s.gold < 100 ? 0 : Math.min(base, s.gold);
  uiConfirm(NPCS[id].name, NPCS[id].bed + ' 모든 지휘관의 HP와 MP를 채우고, 쓰러진 지휘관도 일으켜 드립니다. ' + (cost ? '(' + fmt(cost) + 'G)' : '(형편이 어려워 보이니 이번엔 그냥 쉬어요.)'), '쉬어 간다', () => {
    s.gold -= cost; s.cmd.forEach(c => { const st = calcStats(c); c.hp = st.maxHp; c.mp = st.maxMp; });
    for (const u of W.units) if (u.kind === 'cmd' && !u.dead) { u.hp = u.maxHp; u.mp = u.maxMp; }
    fadeTo(() => { uiLog('푹 쉬었습니다. 모두 회복!', 'good'); sfx('heal'); hudDirty(); });
    G.dirty = true; saveGame();
  });
}
function scnWait(id) {      // 아직 못 가는 까닭. 앞 장의 보스와, 그 장에서 먼저 볼 이야기
  const s = G.s, i = SCN_ORDER.indexOf(id); if (s.flags[id]) return ''; if (i > 0 && !s.flags[SCN_ORDER[i - 1]]) return '앞선 시나리오를 먼저 끝내세요.';
  const [sc, z] = SCN_FIRST[id]; return s.story[sc] ? '' : josa(ZONES[z].name, '을', '를') + (s.seen[z] ? ' 조금 더 둘러보며 싸워 보세요. 아직 남은 일이 있습니다.' : ' 먼저 찾아가 보세요. 그곳에서 시작되는 이야기가 있습니다.');
}
const scnOpen = id => !scnWait(id);
function npcBoard() {
  openModal({
    title: NPCS.board.name, body: () => {
      const s = G.s, frag = h('div', null, h('p', { class: 'small muted' }, '시나리오는 전장 전체에서 치르는 큰 전투입니다. 멀리 있는 무리는 다가가기 전까지 움직이지 않습니다. 떠나기 전에 여관에서 쉬고 물약을 챙기세요.'));
      SCN_ORDER.forEach(id => {
        const sc = SCN[id], open = scnOpen(id), done = !!s.flags[id], mate = Object.keys(CAST).find(k => CAST[k].ch === sc.ch), met = s.cmd.some(c => c.who === mate);
        frag.append(rowEl(null, ['제' + sc.ch + '장 · ' + sc.name + ' ', h('span', { class: 'small ' + (done ? 'good' : 'muted') }, done ? '클리어' : (open ? '도전 가능' : '잠김'))], h('span', null, '권장 Lv.' + sc.rec + ' · 보스 ' + MON[sc.boss].name + ' · 중간 보스 ' + MON[scnMid(id)].name, h('br'), '이 장의 동료 · ' + (met ? CAST[mate].name : '아직 만나지 못함') + (done ? ' · 재도전 보상 30%' : ''), open ? null : h('br'), scnWait(id)),
          h('button', { class: 'btn sm gold', disabled: !open, onclick: () => { closeModal(); uiScnPrompt(id, false); } }, '살펴보기'), true));
      });
      return frag;
    }
  });
}
function uiScnPrompt(id, blocked) {
  const sc = SCN[id], s = G.s; if (UI.stack.length) return;
  W.intent = null;
  if (!scnOpen(id)) { uiNotice(sc.name, ['아직 이곳에 도전할 수 없습니다.', scnWait(id)], '돌아간다'); return; }
  const P = crew(), avg = Math.round(P.reduce((a, c) => a + c.lv, 0) / P.length);
  openModal({
    title: '시나리오 · ' + sc.name, cls: 'small', body: () => h('div', null,
      blocked ? h('p', { class: 'bad' }, '길이 막혀 있습니다. 이 시나리오를 클리어해야 지나갈 수 있습니다.') : null,
      h('p', null, sc.intro),
      h('div', { class: 'note small' }, '권장 Lv.' + sc.rec + ' · 우리 부대 ' + P.length + '명, 평균 Lv.' + avg + (avg < sc.rec - 2 ? ' · 조금 버거울 수 있습니다.' : '')),
      P.some(c => c.hp < calcStats(c).maxHp * 0.9) ? h('p', { class: 'bad small' }, '지친 지휘관이 있습니다. 쉬거나 물약을 쓰고 가세요.') : null,
      h('div', { class: 'm-foot' }, h('button', { class: 'btn', onclick: () => closeModal() }, '돌아간다'), h('button', { class: 'btn gold', id: 'btn-sortie', onclick: () => { closeModal(); startScenario(id); } }, '출전한다')))
  });
}
function uiScnResult(win, sn, first, gold, exp, got) {
  const sc = sn.sc; closeLive();
  openModal({
    title: win ? '승리!' : '패배…', cls: 'small', noClose: true, body: () => h('div', null,
      h('p', null, win ? josa(MON[sc.boss].name, '을', '를') + ' 쓰러뜨렸습니다.' : '부대가 전멸했습니다. 장비를 갖추고 레벨을 올려 다시 도전하세요.'),
      win ? h('div', { class: 'note' }, h('div', { class: 'gold' }, '골드 +' + fmt(gold) + ' · 전원 경험치 +' + fmt(exp)),
        h('div', null, '획득: ', got.map((it, k) => [k ? ', ' : '', gearLabel(it)])),
        first ? h('div', { class: 'good' }, sc.open) : h('div', { class: 'small muted' }, '재도전 보상(30%)입니다.')) : null,
      h('div', { class: 'm-foot' }, h('button', { class: 'btn gold', id: 'btn-scn-ok', onclick: () => { closeModal(); leaveScenario(); } }, '마을로 돌아간다')))
  });
}
function uiEnding() {
  uiNotice('1부 · 이어지는 역사 끝', ['마왕은 사라졌고, 게임만 잘하던 소년은 새로운 군주가 되었습니다. 함께해 주셔서 고맙습니다.',
    h('div', { class: 'note small' }, '플레이 ' + fmtTime(G.s.play) + ' · 처치 ' + fmt(G.s.kills) + ' · 「여명의 문장」을 얻었습니다. 모험은 계속할 수 있습니다.')], '계속 모험하기');
}
function npcWay(id) {
  openModal({
    title: NPCS[id].name, cls: 'small', body: () => {
      const s = G.s, frag = h('div', null, h('p', { class: 'small muted' }, NPCS[id].bed || '한 번 가 본 마을과 사냥터로 보내 줍니다.')); let any = false;
      const T = Object.keys(TOWNS).filter(t => townPic(t) && s.seen[t] && t !== W.map.id); if (T.length) frag.append(h('h3', null, '마을')); T.forEach(t => frag.append(rowEl(null, ZONES[t].name, TOWNS[t].sub, h('button', { class: 'btn sm gold', onclick: () => { closeModal(); travel(t); } }, '이동'), true))); if (T.length) frag.append(h('h3', null, '사냥터'));
      FIELD_ORDER.forEach(id => { if (!s.seen[id]) return; any = true; const z = ZONES[id]; frag.append(rowEl(null, z.name, '권장 Lv.' + z.lv, h('button', { class: 'btn sm gold', onclick: () => { closeModal(); travel(id); } }, '이동'), true)); });
      if (!any) frag.append(h('p', null, '아직 가 본 사냥터가 없습니다. 마을 아래쪽 길로 나가 보세요.'));
      return frag;
    }
  });
}
function zoneTips(to) {
  const s = G.s; if (ZONES[to].scn) return; if (ZONES[to].safe) { if (TOWNS[to] && !s.tips[to] && to !== 'town') { s.tips[to] = 1; uiBanner(ZONES[to].name, TOWNS[to].sub); sfx('quest'); } return; }
  if (!s.tips.map) { s.tips.map = 1; uiLog('작은 지도를 누르면 이곳 전체와 내 자리가 크게 보입니다.', 'tip'); }
  if (!s.tips.battle) {
    if (!s.story.first) return;      // 첫 필드 장면이 끝나면 다시 불린다
    s.tips.battle = 1;
    uiNotice('전투 안내', [h('div', { class: 'keys' }, [['시작', '필드의 몬스터를 누르면 다가가서 전투가 벌어지고, 지휘관 모두가 나옵니다.'], ['내 차례', '지휘관을 고르고 파란 칸을 눌러 이동, 적을 눌러 공격합니다.'], ['TICK', '행동마다 틱이 줄어듭니다. 이동은 한 칸에 15, 공격은 40. 더 칠 적이 없으면 차례가 저절로 넘어갑니다.'], ['붉은 칸', '적이 예고한 공격입니다. 다음 적 턴에 터지니 그 전에 벗어나세요.'], ['상성', '검 ▶ 창 ▶ 기 ▶ 검. 적 옆에 아군이 붙어 있으면 포위로 더 아픕니다.']]
      .flatMap(([k, v]) => [h('kbd', null, k), h('span', null, v)])), h('p', { class: 'small muted', style: 'margin-top:8px' }, '적을 눌렀는데 닿지 않으면, 그 적이 다음 차례에 닿을 수 있는 칸이 붉게 보입니다.')], '알겠다');
  } else if (!s.tips[to]) { s.tips[to] = 1; uiLog(ZONES[to].name + ' · 권장 레벨 ' + ZONES[to].lv, 'tip'); }
}
/* ---------- 타이틀 ---------- */
function paintTitleSoft() {      // 타이틀 그림: 새벽 하늘, 검은 성채, 언덕 위의 지휘관들
  const cv = $('title-bg'), K = 3; cv.width = cv.height = 320 * K;
  const g = cv.getContext('2d'), r = mulberry32(20260); g.setTransform(K, 0, 0, K, 0, 0); g.lineJoin = 'round'; g.lineCap = 'round';
  let gr = g.createLinearGradient(0, 0, 0, 232); for (const [t, c] of [[0, '#13112f'], [.28, '#2c1d58'], [.5, '#6d2f70'], [.68, '#cf5a68'], [.84, '#f7a05a'], [1, '#ffe08a']]) gr.addColorStop(t, c);
  g.fillStyle = gr; g.fillRect(0, 0, 320, 320);
  for (let i = 0; i < 90; i++) { const x = r() * 320, y = r() * 112, s = .3 + r() * .6; g.globalAlpha = .35 + r() * .65; g.fillStyle = r() < .3 ? '#ffe9a0' : '#ffffff'; if (r() < .12) softStar(g, x, y, 1.6 + s); else { sEll(g, x, y, s, s); g.fill(); } }
  g.globalAlpha = 1;
  for (let i = 0; i < 9; i++) { sEll(g, r() * 320, 118 + r() * 58, 26 + r() * 44, 3 + r() * 4); g.fillStyle = 'rgba(255,186,160,' + (.1 + r() * .14).toFixed(2) + ')'; g.fill(); }
  sGlow(g, 160, 200, 120, '#ffd27a', .6);
  gr = g.createRadialGradient(160, 196, 4, 160, 196, 36); gr.addColorStop(0, '#fffdf0'); gr.addColorStop(.7, '#fff0a8'); gr.addColorStop(1, '#ffd27a'); sEll(g, 160, 196, 36, 36); g.fillStyle = gr; g.fill();
  const hill = (base, amp, ph, c0, c1) => { g.beginPath(); g.moveTo(0, 320); for (let x = 0; x <= 320; x += 4) g.lineTo(x, base + Math.sin(x / 41 + ph) * amp + Math.sin(x / 15 + ph * 2) * amp * .35); g.lineTo(320, 320); g.closePath(); const q = g.createLinearGradient(0, base - amp, 0, base + 60); q.addColorStop(0, c0); q.addColorStop(1, c1); g.fillStyle = q; g.fill(); };
  hill(190, 6, 1.2, '#6a3478', '#3a2258'); hill(202, 5, 3.1, '#44286a', '#2a1a4a');
  // 검은 성채
  g.fillStyle = '#19112e';
  for (const [x, w, top] of [[203, 8, 158], [213, 11, 142], [226, 8, 164]]) { g.fillRect(x, top, w, 60); sPoly(g, [x - 1.2, top, x + w / 2, top - 9, x + w + 1.2, top]); g.fill(); }
  g.fillRect(198, 184, 42, 30); for (let x = 198; x < 240; x += 6) g.fillRect(x, 181, 3.4, 4);
  sLine(g, [218.5, 133, 218.5, 122], '#19112e', .8); sPoly(g, [218.8, 122, 225, 123.6, 218.8, 126]); g.fillStyle = '#e5484d'; g.fill();
  for (const [x, y] of [[218.5, 154], [207, 170], [230, 176], [218.5, 172]]) { sGlow(g, x, y, 5, '#ff7a5a', .7); sPoly(g, [x - .9, y - 1.6, x + .9, y - 1.6, x + .9, y + 1.6, x - .9, y + 1.6], .6); g.fillStyle = '#ffb38a'; g.fill(); }
  hill(226, 5, .4, '#2a1c4a', '#191230'); hill(264, 6, 2.2, '#191230', '#0f0b20');
  for (let i = 0; i < 14; i++) { const x = r() * 320, y = 150 + r() * 90; sGlow(g, x, y, 2.6 + r() * 2, '#ffe9a0', .5); }
  // 이야기의 세 사람
  for (const [cls, tier, x, who] of [['pike', 5, 116, 'kai'], ['priest', 8, 200, 'girl'], ['inf', 9, 158, 'hero']]) {
    const sp = softCmd(cls, tier, who).fr[0], y = 230 + Math.sin(x / 41 + .4) * 5;
    sEll(g, x, y + .5, 12, 3.4); g.fillStyle = 'rgba(10,6,24,.45)'; g.fill();
    g.drawImage(sp.c, x - sp.ax * 2, y - sp.ay * 2, sp.w * 2, sp.h * 2);
  }
  gr = g.createRadialGradient(160, 170, 90, 160, 170, 250); gr.addColorStop(0, 'rgba(12,8,28,0)'); gr.addColorStop(1, 'rgba(12,8,28,.5)'); g.fillStyle = gr; g.fillRect(0, 0, 320, 320);
}
function paintTitleBg() { paintTitleSoft(); }
function buildTitleMenu() {
  const el = $('t-menu'), at = lastSlot(), sv = at < 0 ? null : slotSave(at), kids = [];
  if (sv) {
    const c = sv.cmd[0];
    kids.push(h('button', { class: 't-item on', id: 'btn-continue', onclick: () => { auInit(); loadSlot(at); } }, h('span', null, '이어하기'),
      h('small', null, c.name + ' · Lv.' + c.lv + ' ' + CLASSES[c.cls].tiers[c.tier - 1] + ' · ' + fmtTime(sv.play || 0))));
    kids.push(h('button', { class: 't-item', id: 'btn-load', onclick: () => { auInit(); slotWin('load'); } }, h('span', null, '불러오기')));
  }
  kids.push(h('button', { class: 't-item' + (sv ? '' : ' on'), id: 'btn-new', onclick: () => { auInit(); const k = freeSlot(); if (k < 0) slotWin('new'); else openCreate(k); } }, h('span', null, '새로 시작')));
  el.replaceChildren(...kids);
}
function slotRows(mode, redo) {      // load: 첫 화면에서 고르기 · new: 셋 다 찼을 때 덮어쓸 칸 고르기 · sys: 게임 안 설정
  readSlots();
  return Array.from({ length: SAVES }, (_, i) => {
    const mine = mode === 'sys' && i === SAVE.slot, sv = mine ? G.s : slotSave(i), no = (i + 1) + '번 칸', c = sv && sv.cmd[0], B1 = (t, cls, fn) => h('button', { class: 'btn sm' + cls, onclick: fn }, t), acts = [];
    const load = () => { const go = () => { while (UI.stack.length) closeModal(); loadSlot(i); }; if (mode === 'sys') uiConfirm('불러오기', '지금 모험은 ' + (SAVE.slot + 1) + '번 칸에 저장하고, ' + no + ' ' + c.name + '의 모험을 이어 합니다.', '불러오기', go); else go(); };
    if (mode === 'sys' && !mine) acts.push(B1('여기에 복사', '', () => { const go = () => { saveGame(true); putSlot(i, Object.assign({}, G.s, { savedAt: G.s.savedAt - 1 })); sfx('ui'); uiLog(no + '에 지금 모험을 복사해 두었습니다.', 'good'); redo(); }; if (sv) uiConfirm('덮어쓸까요?', no + '에 있는 ' + c.name + ' · Lv.' + c.lv + ' 기록이 지금 모험으로 바뀝니다.', '덮어쓰기', go); else go(); }));
    if (mode === 'new') acts.push(B1('여기서 새로 시작', ' red', () => uiConfirm('새로 시작', no + '에 있는 ' + c.name + ' · Lv.' + c.lv + ' 기록을 지우고 처음부터 시작할까요?', '지우고 시작', () => { closeModal(); openCreate(i); })));
    else if (sv && !mine) acts.push(B1('불러오기', ' gold', load));
    if (mode === 'load' && sv) acts.push(B1('지우기', '', () => uiConfirm('기록 지우기', no + '에 있는 ' + c.name + ' · Lv.' + c.lv + ' 기록을 지울까요? 되돌릴 수 없습니다.', '지우기', () => { dropSlot(i); buildTitleMenu(); if (lastSlot() < 0) closeModal(); else redo(); })));
    const when = sv && new Date(sv.savedAt || 0), el = rowEl(sv ? faceCanvas(c, 32) : h('span', { class: 'slot-no' }, String(i + 1)), [no, sv ? ' · ' + c.name + ' Lv.' + c.lv : '', mine ? ' ' : '', mine ? h('span', { class: 'tag' }, '지금') : ''],
      sv ? CLASSES[c.cls].tiers[c.tier - 1] + ' · ' + (ZONES[sv.map] || ZONES.town).name + ' · ' + fmtTime(sv.play || 0) + (mine ? '' : ' · ' + (when.getMonth() + 1) + '월 ' + when.getDate() + '일 ' + String(when.getHours()).padStart(2, '0') + ':' + String(when.getMinutes()).padStart(2, '0')) : '비어 있음', h('div', { class: 'slot-b' }, acts), !sv);
    el.dataset.slot = i; return el;
  });
}
function slotWin(mode) {
  openModal({ title: mode === 'new' ? '어느 칸에서 시작할까요?' : '불러오기', cls: 'small', body: M => h('div', null, h('p', { class: 'small muted' }, mode === 'new' ? '저장 칸 셋이 모두 찼습니다. 고른 칸의 기록만 지워집니다.' : '모험은 세 칸까지 따로 저장됩니다.'), slotRows(mode, () => M.refresh())) });
}
function titleKey() {      // 첫 화면 풍경(세로·가로 한 장씩). head.html 이 흐린 미리보기를 먼저 깔고, 다 오면 선명해진다. 못 받았을 때만 코드로 그린 배경이 나온다
  const im = $('t-key').querySelector('img'), ok = () => { im.classList.add('on'); $('title').classList.add('key'); }, bad = () => { $('title').classList.remove('key'); paintTitleBg(); };
  im.onload = ok; im.onerror = bad; if (im.complete) (im.naturalWidth ? ok : bad)();
}
function showTitle() {
  G.started = false; readSlots(); $('hud').hidden = true; $('title').hidden = false; titleKey(); buildTitleMenu();
}
function openCreate(slot) {
  if (!UI.cr) UI.cr = { cls: 'inf', name: '' };
  const st = UI.cr;
  openModal({
    title: '주인공 정하기', body: M => h('div', null,
      h('div', { class: 'field' }, h('label', { for: 'cmd-name' }, '이름 (성은 빼고)'), h('input', { id: 'cmd-name', type: 'text', maxlength: '8', placeholder: '라무', autocomplete: 'off', value: st.name, oninput: e => { st.name = e.target.value; } })),
      h('p', { class: 'small muted' }, '열일곱 살, 고등학생. 공부도 운동도 보통이지만 게임만은 져 본 적이 없는 소년입니다.'), h('h3', null, '이세계에서 쥐게 될 무기'), classCards(st.cls, k => { st.cls = k; M.refresh(); }), classNote(st.cls),
      h('p', { class: 'small muted' }, '이야기마다 동료가 한 명씩 합류하고, 한 명은 직접 골라 영입할 수 있습니다. 새 동료는 모두 레벨 1에서 시작합니다.'),
      h('div', { class: 'm-foot' }, h('button', { class: 'btn gold', id: 'btn-start', onclick: () => { const nm = (st.name || '').trim().slice(0, 8) || '라무'; closeModal(); newGame(nm, st.cls, slot); } }, '모험 시작')))
  });
}
