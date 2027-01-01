/* ================= 06d player · 이야기 재생기: 영상 · 대화 · 표정 · 작은 인물의 연기 =================
   06b_story.js 의 대본(STORY)을 한 줄씩 읽어 영상과 대화를 오가며 보여 준다. 줄의 모양:
   '|글' 해설 · 'hero.sad|글' 인물.표정 (표정 뒤에 ? 이름을 ??? 로, =소녀 이름을 바꿔 적기, < 왼쪽에 세우기) · '=이름|글' 그림 없는 목소리 · '*gobchief|글' 몬스터의 말
   '~컷' 영상 build/film/<컷>.webp·mp4 (이어지는 말은 자막이 되고 저절로 넘어간다. 끝의 ! 는 한 번만 틀고 멈추기, * 는 추억처럼 바랜 빛)
   '@temple' 배경 그림 앞의 대화 화면 · '@' 지금 지도 위에서 · '^…' 작은 인물의 연기(stageRun) · '&글' 작은 제목 · '+4' 말없이 4초
   '#win|글' 상태창, #stone 비문, #letter 편지, #memo 쪽지, #phone 휴대전화 · '!evo2' 효과음 · '$town' 음악('$' 만 있으면 고요)
   '/곳 · 때' 여기가 어디인지 왼쪽 위에 잠깐 · '%uni' 교복, '%cas' 집에서 입는 옷, '%gear' 지금 차림 */
const STY = { on: false, sc: null, i: 0, uni: '', place: '', era: 1, txt: '', n: 0, t: 0, raf: 0, last: 0, tt: 0, wait: 0, bg: '', film: false, done: null, replay: false, cut: -1e9 };
function wag(el, frames, ms, opt) { if (!FEEL.calm && el.animate) return el.animate(frames, Object.assign({ duration: ms, easing: 'ease-in-out' }, opt)); }      // 짧은 몸짓. 움직임 줄이기를 켠 기기에서는 하지 않는다
const PICS = {};
/* claude.ai 의 게임 페이지에는 파일을 512개까지만 올릴 수 있다. tools/page.py 가 그림은 큰 그림 한 장에 모아 붙이고 영상은 하나로 이어 붙인 뒤, 그 자리를 PACK 에 적는다. 여느 빌드에서는 비어 있어 파일을 바로 읽는다 */
const PACK = {}, PACKS = new Map();      // PACK: 그림 [모음, x, y, 너비, 높이] · 영상 [모음, 시작(초), 길이(초)] · PACKS: 받은 모음, 오래된 것부터
function fileUrl(src, ok, no) {      // ok(주소, 영상의 시작, 길이)
  const p = PACK[src]; if (!p) { ok(src, 0, 0); return; } const [n, x, y, w, h] = p, clip = /mp4$/.test(n), f = 'pack/' + n; let b = PACKS.get(n);
  if (!b) { b = { url: {}, get: clip ? fetch(f).then(r => r.ok ? r.blob() : Promise.reject(r.status)) : new Promise((y, n) => { const im = new Image(); im.onload = () => y(im); im.onerror = n; im.src = f; }) }; b.get.catch(() => { if (PACKS.get(n) === b) PACKS.delete(n); }); }
  PACKS.delete(n); PACKS.set(n, b); for (const [k, o] of PACKS) { if (PACKS.size <= 20) break; PACKS.delete(k); for (const u in o.url) o.url[u].then(URL.revokeObjectURL, () => { }); }
  const key = clip ? n : src; if (!b.url[key]) b.url[key] = b.get.then(d => clip ? URL.createObjectURL(d) : new Promise((y2, n2) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(d, x, y, w, h, 0, 0, w, h); c.toBlob(q => q ? y2(URL.createObjectURL(q)) : n2(), 'image/webp', .95); }));
  b.url[key].then(u => ok(u, clip ? x : 0, clip ? y : 0), no);
}
function picAgain(im, src, drop) {      // 받다가 끊긴 그림은 조금씩 쉬며 세 번 더 받는다
  let n = 0; im.path = src; const mine = () => im.path === src, go = () => fileUrl(src, u => { if (mine()) im.src = u; }, again);
  function again() { if (!mine()) return; if (++n < 4) setTimeout(() => { if (mine()) { im.removeAttribute('src'); go(); } }, 1500 * n); else drop(); }
  im.onerror = again; if (PACK[src]) im.removeAttribute('src'); go();
}
function picGet(src) { let im = PICS[src]; if (!im) { im = PICS[src] = new Image(); im.onload = () => { im.ok = true; }; picAgain(im, src, () => { delete PICS[src]; }); } return im; }

/* ---------- 큰 인물: art/talk/<이름>-<표정>.webp 를 세우고, art/face/<이름>.webp 의 조각으로 눈을 깜박인다. 입은 표정 그림 그대로 둔다: 대사와 맞지 않는 입 움직임은 어색하다 ---------- */
const BUST = { l: {}, r: {} };
const GEST = {      // 표정마다의 몸짓: [움직임, 걸리는 시간]
  wow: [{ translate: ['0 0', '0 -16px', '0 0', '0 -4px', '0 0'] }, 420], joy: [{ translate: ['0 0', '0 -11px', '0 0', '0 -11px', '0 0'] }, 640], smile: [{ translate: ['0 0', '0 -5px', '0 0'] }, 620],
  scared: [{ translate: ['0 0', '-4px 0', '4px 0', '-4px 0', '4px 0', '-2px 0', '0 0'] }, 480], sad: [{ translate: ['0 0', '0 9px', '0 7px', '0 0'] }, 1700], cry: [{ translate: ['0 0', '0 6px', '0 1px', '0 6px', '0 1px', '0 6px', '0 0'] }, 1500],
  brave: [{ scale: ['1', '1.035', '1.02', '1'] }, 900], angry: [{ translate: ['0 0', '9px 0', '-5px 0', '4px 0', '0 0'], scale: ['1', '1.03', '1.01', '1.01', '1'] }, 420], blush: [{ translate: ['0 0', '5px 3px', '3px 2px', '0 0'] }, 1200], shut: [{ translate: ['0 0', '0 6px', '0 0'] }, 900]
};
const talkName = (who, sex, era) => who === 'girl' ? 'girl' + (era > 1 ? '2' : '') : who + (who === 'leon' && era < 2 ? 'b' : '') + (sex === 'f' ? 'f' : '') + (era > 1 || who === 'siel' ? '2' : '');      // 큰 인물 그림의 이름. 2 = 왕도에서 새로 갖춘 옷, leonb = 검은 갑옷의 더사이더
const bustName = who => who === 'hero' ? STY.uni || (STY.era > 2 ? 'regal' : 'hero' + (STY.era > 1 ? '2' : '')) : CAST[who] ? talkName(who, storySex(who), STY.era) : who;
const saidBy = l => { const m = l.match(/^(\w+)\.(\w+)(\?|=[^<|]+)?(<)?\|/); return m && Object.assign(m, { bust: m[1] === 'adel' && m[3] === '?' ? 'adelm' : m[1] }); };      // '인물.표정' 줄: bust 는 세울 그림. 이름을 감춘 동안의 레스카는 가면을 쓰고 있다
function bustKey(who, ex) { const n = bustName(who), L = TALK_ART[n]; return L ? n + '-' + (L.includes(ex) ? ex : L.includes('calm') ? 'calm' : L[0]) : ''; }
function bustFetch(k) { if (!k) return null; const n = k.split('-')[0]; if (TALK_FACE[n]) picGet('art/face/' + n + '.webp'); return picGet('art/talk/' + k + '.webp'); }
function bustSet(q, who, ex) {
  const b = BUST[q], cv = $('st-' + q), k = bustKey(who, ex), fresh = b.who !== who || cv.hidden, im = bustFetch(k);
  if (k !== b.k || fresh) { b.old = fresh || !b.im || !b.im.ok ? null : b.im; b.f = b.old ? 0 : 1; }
  if (fresh) b.dim = 0; Object.assign(b, { who, ex, k, im, mon: 0, dirty: true, shut: 0, blink: 1.2 + Math.random() * 2.5 }); cv.hidden = !k; cv.className = 'talk'; if (fresh) cv.width = cv.width;      // 앞사람의 그림을 지운다
  if (fresh) wag(cv, { opacity: [0, 1], translate: [(q === 'l' ? -46 : 46) + 'px 0', '0 0'] }, 260, { easing: 'ease-out' });
  else if (GEST[ex]) wag(cv, GEST[ex][0], GEST[ex][1]);
}
function bustMon(q, id) {      // 몬스터는 전투 그림을 크게
  const b = BUST[q], cv = $('st-' + q), fresh = b.mon !== id || cv.hidden; if (fresh) b.dim = 0; Object.assign(b, { who: '', k: 'm_' + id, mon: id, im: null, old: null, f: 1, dirty: true, shut: 0, blink: 99 }); cv.hidden = false; cv.className = 'mon';
  if (fresh) wag(cv, { opacity: [0, 1], translate: ['60px 0', '0 0'] }, 300, { easing: 'ease-out' }); wag(cv, { scale: ['1', '1.05', '1'], rotate: ['0deg', '1.5deg', '0deg'] }, 700);
}
function bustPaint(q) {      // 듣는 사람은 조금 어둡게 칠한다. CSS 의 filter 를 서서히 바꾸면 사파리와 같은 엔진(WebKit)이 화면째 죽을 때가 있다
  const b = BUST[q], cv = $('st-' + q), g = cv.getContext('2d'); if (bustDraw(q, b, cv, g)) return true; if (!b.dim) return false;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = .26 * b.dim; g.fillStyle = '#100c1a'; g.fillRect(0, 0, cv.width, cv.height); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; return false;
}
const LOOK_R = new Set(['uni', 'cas', 'hero', 'hero2', 'regal', 'fin', 'fin2', 'noa', 'noa2', 'siel2', 'chief', 'trainer', 'boss', 'maou', 'seonho']);      // 오른쪽을 보는 그림. 나머지는 모두 왼쪽을 본다
const bustFlip = (q, k) => (q === 'r') === LOOK_R.has(k.split('-')[0]);      // 어느 쪽에 서든 상대를 본다
function bustDraw(q, b, cv, g) {
  if (b.mon) {
    const a = picOf('m_' + b.mon); if (!a) return true; const [x, y, w, hh] = a.f.idle, k = Math.min(640 / w, 640 / hh); cv.width = 640; cv.height = 700; g.imageSmoothingQuality = 'high';
    if (q === 'r') g.setTransform(-1, 0, 0, 1, 640, 0); g.drawImage(a.im, x, y, w, hh, (640 - w * k) / 2, 700 - hh * k, w * k, hh * k); return false;
  }
  const im = b.im; if (!im || !im.ok) return true;
  if (cv.width !== im.width || cv.height !== im.height) { cv.width = im.width; cv.height = im.height; } else { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); }
  if (bustFlip(q, b.k)) g.setTransform(-1, 0, 0, 1, cv.width, 0);
  if (b.f < 1 && b.old) { g.drawImage(b.old, 0, 0); g.globalAlpha = b.f; } g.drawImage(im, 0, 0); g.globalAlpha = 1;
  const [n, ex] = b.k.split('-'), F = TALK_FACE[n] && TALK_FACE[n][ex], a = F && picGet('art/face/' + n + '.webp'); if (!F || !a.ok || b.f < 1) return false;
  if (b.shut && F.e) g.drawImage(a, F.e[0], F.e[1], F.e[2], F.e[3], F.e[4], F.e[5], F.e[2], F.e[3]);
  return false;
}
function bustTick(dt) {
  for (const q of ['l', 'r']) {
    const b = BUST[q], cv = $('st-' + q); if (cv.hidden || !b.k) continue; const s = b.shut;
    if (b.f < 1) { b.f = Math.min(1, b.f + dt / .16); b.dirty = true; }
    const dim = cv.classList.contains('on') ? 0 : 1; if (b.dim !== dim) { b.dim = FEEL.calm ? dim : clamp((b.dim || 0) + (dim ? dt : -dt) / .22, 0, 1); b.dirty = true; }
    if (!FEEL.calm) { b.blink -= dt; if (b.blink < -.13) b.blink = Math.random() < .16 ? .16 : 1.8 + Math.random() * 3.4; b.shut = b.blink < 0 ? 1 : 0; }      // 이따금 두 번 잇따라 깜박인다
    if (b.dirty || s !== b.shut) b.dirty = bustPaint(q);
  }
}

/* ---------- 배경과 공기: 천천히 흐르는 배경 그림 위에 꽃잎·반딧불·불티가 떠다닌다 ---------- */
const AIR = { temple: 'dust', mural: 'dust', mirror: 'dust', forge: 'dust', hut: 'dust', hideout: 'dust', throne: 'dust', citadel: 'dust', citroom: 'dust', citwhite: 'dust', mine: 'dust', minedoor: 'dust', meadow: 'petal', fence: 'petal', village: 'petal', gatesky: 'petal', square: 'petal', castlegate: 'petal', armygate: 'petal', abyssday: 'petal', gatedawn: 'petal', train: 'petal', wall: 'petal', dining: 'dust', class: 'dust', room: 'dust', roomday: 'dust', roomoff: 'dust', fogroom: 'dust', stair: 'dust', castlenight: 'fly', gatenight: 'fly', hutout: 'fly', citsleep: 'ember', abyssdoor: 'ash', abyssroom: 'ash', abysslight: 'petal', forest: 'leaf', road: 'leaf', totem: 'leaf', camp: 'ember', swamp: 'fly', lake: 'fly', corridor: 'ash', abyss: 'ash' };
const AIR_DO = {      // 몇 개, 색, 세로 빠르기, 흔들림, 크기, 빛나는지
  dust: [16, ['#fff6d8', '#ffffff'], -.012, .02, .0024, 1], petal: [15, ['#ffd3e2', '#ffffff', '#ffe9b8'], .05, .05, .0062, 0], leaf: [11, ['#a8d46a', '#7fbf5a', '#e2d27a'], .05, .06, .0062, 0],
  ember: [20, ['#ffb04a', '#ff7a3c', '#ffe08a'], -.11, .03, .0026, 1], fly: [14, ['#d8ff8a', '#f6ffb0'], -.008, .05, .0034, 1], ash: [18, ['#9a8ae0', '#c8b8ff'], -.03, .03, .0026, 1]
};
function airDraw(g, w, h, t) {
  const A = AIR_DO[AIR[STY.bg]]; if (!A || FEEL.calm) return; const [n, cols, vy, sway, size, glow] = A, r = mulberry32(31), u = Math.max(w, h), wrap = v => ((v % 1) + 1) % 1 * 1.1 - .05;
  for (let i = 0; i < n; i++) {
    const a = r(), b = r(), c = r(), k = .6 + r() * .8, x = wrap(a + Math.sin(t * .5 * k + b * 6.28) * sway + t * .008 * (c - .3)) * w, y = wrap(b + t * vy * k) * h, q = size * u * k, col = cols[i % cols.length];
    if (glow) { g.globalAlpha = .2 + .7 * Math.abs(Math.sin(t * (.6 + c) + a * 6.28)); sGlow(g, x, y, q * 3.4, col, .9); g.fillStyle = '#fff'; sEll(g, x, y, q * .5, q * .5); g.fill(); }
    else { g.globalAlpha = .9; g.fillStyle = col; sEll(g, x, y, q, q * (.3 + .35 * Math.abs(Math.sin(t * k * 2 + a * 6))), t * k + a * 6); g.fill(); }
  }
  g.globalAlpha = 1;
}
function storyBg(id) {      // 빈 이름이거나 그림이 없으면 지금 지도 위에서
  const el = $('st-bg'), on = !!(id && ART_META['b_' + id]); filmOff(); for (const q of ['l', 'r']) { $('st-' + q).hidden = true; BUST[q].who = ''; } ACT.L.length = ACT.q.length = 0;      // 자리가 바뀌면 인물도 새로 등장한다
  STY.bg = on ? id : ''; $('story').classList.toggle('map', !on); const L = [...el.children], was = L.find(x => x.classList.contains('on')); if (was) was.classList.remove('on'); if (!on) return;
  const im = L.find(x => x.dataset.k === id) || L.find(x => x !== was); if (im.dataset.k !== id) { im.dataset.k = id; picAgain(im, 'art/b_' + id + '.webp', () => { im.dataset.k = ''; }); } im.classList.add('on');      // 두 장이 번갈아 녹아든다
}

/* ---------- 작은 인물의 연기: '^누구=배우:몸짓:자리:걸음, +.5:…' 배우는 kai·hero 같은 일행, m:몬스터, n:주민. 자리는 화면 너비에서의 비율 ---------- */
const ACT = { L: [], q: [], t: 0, who: {} };      // who: 한 번 나온 배우는 나갔다 와도 누구인지 기억한다
function stageRun(cmd) { for (const p of cmd.split(',')) { const m = p.match(/^(?:\+([\d.]+):)?(\w+)(?:=((?:[mn]:)?\w+))?:([\w-]+)(?::([\d.]+))?(?::(\w+))?$/); if (m) ACT.q.push({ at: ACT.t + (+m[1] || 0), id: m[2], what: m[3], verb: m[4], x: m[5] == null ? null : +m[5], gait: m[6] || 'walk' }); } }
function actorArt(a) {      // [그림, 사람 꼴인지]
  const s = G.s; if (a.k === 'n') return [picOf('n_' + a.n), 1]; if (a.k === 'm') return [picOf('m_' + a.n), SLOOK[a.n]];
  if (a.n === 'hero' && STY.uni) { artFetch('uni'); return [ART.uni && ART.uni.ok ? ART.uni : null, 1]; }
  const c = a.n === 'hero' ? s.cmd[0] : s.cmd.find(x => x.who === a.n), cls = c ? c.cls : CAST[a.n].cls(s.cmd[0]); return [artOf(cls, c && !STY.replay ? c.tier : STY.era > 1 ? 7 : 1, a.n, c ? c.sex : SEX_OF(cls)), 1];      // 처음 만날 때와 다시 볼 때는 그 무렵의 차림
}
function stageTick(dt) {
  ACT.t += dt;
  for (let i = 0; i < ACT.q.length; i++) {
    const e = ACT.q[i]; if (e.at > ACT.t) continue; ACT.q.splice(i--, 1); let a = ACT.L.find(x => x.id === e.id);
    if (!a) { const w = ACT.who[e.id] = e.what || ACT.who[e.id] || e.id, [k, n] = /^[mn]:/.test(w) ? w.split(':') : ['c', w]; ACT.L.push(a = { id: e.id, k, n, x: .5, to: null, f: 1, step: 0, hop: 0, shake: 0, sq: 0, row: ACT.L.length }); }
    const side = e.verb.slice(-1) === 'l' ? -1 : 1, v = e.verb.slice(0, 2);
    if (v === 'in') { a.x = side < 0 ? -.14 : 1.14; a.to = e.x == null ? .5 : e.x; a.gait = e.gait; } else if (v === 'ou') { a.to = side < 0 ? -.3 : 1.3; a.gait = e.gait; } else if (e.verb === 'at') { a.x = e.x; a.to = null; } else if (e.verb === 'to') { a.to = e.x; a.gait = e.gait; } else a[e.verb === 'blink' ? 'sq' : e.verb] = e.verb === 'hop' ? .9 : e.verb === 'shake' ? .8 : .7;
    if (a.to != null) a.f = a.to < a.x ? -1 : 1;
  }
}
function stageDraw(g, w, h, dt) {
  const U = Math.min(h * .23, w * .3) / 30, F = h * (w > h ? .765 : .735); let run = false;
  for (const a of ACT.L.slice().sort((p, q) => q.row - p.row)) {
    const go = a.to != null, hop = a.gait === 'hop', fast = a.gait === 'run'; run = run || go;
    if (go) { const d = (fast ? 74 : hop ? 30 : 30) * U / w * dt; a.x += clamp(a.to - a.x, -d, d); a.step += dt * (fast ? 17 : 11); if (Math.abs(a.to - a.x) < 1e-4) { a.to = null; if (a.x < -.12 || a.x > 1.12) a.gone = true; } } else a.step += dt * 5;
    for (const k of ['hop', 'shake', 'sq']) if (a[k] > 0) a[k] = Math.max(0, a[k] - dt);
    const [art, hum] = actorArt(a); if (!art || a.gone) continue; const [x, y, rw, rh, ax, ay, px] = art.f.idle, tall = rh / px;
    let jy = 0, sx = 1, sy = 1, jx = 0; if (a.hop) jy -= Math.abs(Math.sin(a.hop / .45 * 3.1416)) * 7; if (a.shake) jx = Math.sin(a.shake * 60) * 1.4; if (a.sq) sy = 1 - .16 * Math.sin((.7 - a.sq) / .7 * 6.2832) ** 2;
    if (!hum) { const p = a.step * (go ? .75 : .5), b = go ? Math.abs(Math.sin(p)) : 0; jy -= b * tall * .42; sy *= go ? 1 + .13 * Math.cos(p * 2 + 3.1416) : 1 + .03 * Math.sin(p); }
    sx = 1 + (1 - sy) * .7; g.save(); g.translate(a.x * w + jx * U, F + a.row * h * .006); g.scale(U, U);
    g.globalAlpha = .26; g.fillStyle = '#1a1230'; sEll(g, 0, 0, Math.min(15, rw / px * .34) * (1 + jy * .02), 2.6); g.fill(); g.globalAlpha = 1; g.translate(0, jy); g.scale(sx * a.f, sy);
    if (hum) artDraw(g, art, artPose(go ? 'walk' : 'idle', Math.floor(a.step) % (go ? RIG_N.walk : RIG_N.idle), art), 'none'); else { g.imageSmoothingQuality = 'high'; g.drawImage(art.im, x, y, rw, rh, -ax / px, -ay / px, rw / px, rh / px); }
    g.restore();
  }
  ACT.L = ACT.L.filter(a => !a.gone); return run;
}
function sceneTick(dt) {      // 공기와 작은 인물을 한 장에 그린다
  const cv = $('st-act'); stageTick(dt); const need = !STY.film && (ACT.L.length || (AIR[STY.bg] && !FEEL.calm)); if (cv.hidden === !!need) cv.hidden = !need; if (!need) return;
  const d = Math.min(window.devicePixelRatio || 1, 1.5), el = $('story'), w = Math.round(el.clientWidth * d), h = Math.round(el.clientHeight * d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); if (ACT.L.length) stageDraw(g, w, h, dt); airDraw(g, w, h, STY.t);
}

/* ---------- 영상: 정지 그림 위에 같은 그림에서 시작하는 5초 영상을 얹는다. 말이 더 길면 뒤에 붙인 토막을 되풀이하거나 마지막 모습에 머문다.
   장은 다섯 장을 돌려쓴다: 두 사람이 번갈아 말하는 장면에서 같은 컷이 되풀이되기 때문이다 ---------- */
const FILM = { L: [], cur: null, t: 0, c: 0, hit: -1 };
const FILM_COL = { hero: '#ffe08a', girl: '#ffc2d8', little: '#ffc2d8', kai: '#ffc48a', fin: '#cdf0a8', noa: '#d6c2ff', leon: '#ffb0a4', siel: '#e2ecff', king: '#cfd6ff', bishop: '#dff0ff', mom: '#ffd9b8', teacher: '#e8e0d0', seonho: '#c8e4ff', sunwoo: '#bfe0ff', son: '#bfe0ff', serena: '#ffc8d8', bram: '#d8e8b0', melda: '#c0f0c0', melda2: '#c0f0c0', ghost: '#bfe8ff', trainer: '#e0d8c8', chief: '#e8dcc0', guard: '#cfe0ff', kid: '#ffe0a8', uni: '#e8e0b8', maou: '#ff9a9a', boss: '#ff9a9a', foe: '#ff9a9a' };
const filmTime = t => Math.max(2.2, 1.15 + t.length * .098);      // 자막 한 줄이 머무는 시간(초)
function filmKey(raw) { const n = storyText(raw), b = raw.replace(/\{.*$/, ''), k = FILM_ART[n] ? n : FILM_ART[b] ? b : ''; return filmMix(k) === 1 ? k + 'x' : k; }      // 성별이 다른 짝이 없으면 기본 컷
function filmMix(k) {      // 동료가 여럿 나오는 컷: 그려진 성별과 다른 사람만 짝 그림(…x)으로 바꾼다. '' 그대로 · 1 모두 짝 · 그 밖에는 바꿀 사람 자리만 뚫린 가림막
  const m = (FILM_ART[k] || [])[2]; if (!m || !FILM_ART[k + 'x']) return ''; const W = Object.keys(m), o = W.filter(w => storySex(w) !== m[w][0]); if (!o.length || o.length === W.length) return o.length ? 1 : '';
  const R = o.flatMap(w => m[w].slice(1)).map(([a, b, c, d]) => `<rect x="${a * 12.8}" y="${b * 7.2}" width="${(c - a) * 12.8}" height="${(d - b) * 7.2}"/>`).join('');
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><filter id="b" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="7"/></filter><g filter="url(#b)">${R}</g></svg>`)}")`;
}
function filmLayer(k, keep) {
  const two = () => { const v = h('video', { preload: 'auto' }); v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); return [h('img', { alt: '' }), v]; };
  if (!FILM.L.length) $('film').append(h('canvas', { id: 'film-back', width: 18, height: 32 })); if (!FILM.L.length) for (let i = 0; i < 5; i++) { const [im, v] = two(), [im2, v2] = two(), mx = h('div', { class: 'mx' }, im2, v2), el = h('div', { class: 'fl' }, h('div', { class: 'pan' }, im, v, mx), h('i')); v.onerror = v2.onerror = () => el.classList.remove('live'); $('film').append(el); FILM.L.push({ el, im, v, im2, v2, mx, V: [v], k: '', m: '', used: 0 }); }
  const m = filmMix(k); let e = FILM.L.find(x => x.k === k && x.m === m); if (e) { e.used = ++FILM.c; return e; }
  e = FILM.L.filter(x => x !== FILM.cur && x !== FILM.prev && !(keep || []).includes(x.k)).sort((a, b) => a.used - b.used)[0]; if (!e) return null;
  const [d, x] = FILM_ART[k], w = Array.isArray(x), at = (w ? 50 : x || 50) + '% 50%'; Object.assign(e, { k, m, w, used: ++FILM.c, loop: FILM_ART[k][3] || 0, sec: 0, V: m ? [e.v, e.v2] : [e.v] }); e.el.className = 'fl';
  if (w) ['--a', '--b', '--t'].forEach((n, i) => e.el.style.setProperty(n, i < 2 ? -x[i] * .4375 + '%' : x[2] + 's'));      // 여럿이 늘어선 넓은 컷: 세로 화면에서는 [처음, 끝, 초] 대로 옆으로 천천히 훑는다
  picAgain(e.im, 'film/' + k + '.webp', () => { e.k = ''; }); for (const n of [e.im, e.v, e.im2, e.v2]) n.style.objectPosition = at;
  e.mx.hidden = !m; if (m) { picAgain(e.im2, 'film/' + k + 'x.webp', () => { e.k = ''; }); e.mx.style.webkitMask = e.mx.style.mask = `${m} ${at} / cover no-repeat`; }      // 가림막도 그림과 똑같이 잘리고 똑같이 놓인다
  for (const v of [e.v, e.v2]) if (v.getAttribute('src')) { v.removeAttribute('src'); v.load(); } e.job = null; e.wait = false; e.want = d && G.s.opt.film && (!m || FILM_ART[k + 'x'][0]) ? 'film/' + k + '.mp4' : ''; return e;
}
const filmPos = v => v.currentTime - (v.at || 0), filmLen = v => v.len || v.duration, filmOver = v => v.ended || !!v.len && filmPos(v) > v.len - .1;      // 이어 붙인 영상에서는 제 토막 안에서만 논다
function filmFetch(e) {      // 둘을 섞는 컷은 두 영상의 자리가 모두 정해진 다음에 함께 튼다
  const job = e.job = {}, w = e.want, L = e.V.map((v, i) => i ? w.replace('.mp4', 'x.mp4') : w), U = []; e.want = ''; e.from = STY.t; e.wait = true;
  L.forEach((p, i) => fileUrl(p, (...a) => { U[i] = a; if (e.job !== job || U.filter(Boolean).length < L.length) return; e.wait = false; e.V.forEach((v, j) => { [v.src, v.at, v.len] = U[j]; v.onloadedmetadata = () => { if (filmPos(v) < -.1) v.currentTime = v.at + .01; }; v.load(); }); if (e === FILM.cur) filmPlay(e); }, () => { if (e.job !== job) return; e.wait = false; const again = e.job = {}; setTimeout(() => { if (e.job === again) e.want = w; }, 3000); }));      // 받다가 끊긴 모음은 3초 쉬고 다시 받는다
}
function filmGet() {      // 영상은 한 줄에 잠깐이라도 머물 때 지금 컷부터 하나씩 받는다. 급히 넘기면 그림만 받아 데이터를 아끼고, 느린 망에서도 지금 컷이 먼저 움직인다
  if (!FILM.L.some(x => x.want)) return; const c = FILM.cur;
  for (const e of FILM.L.filter(x => x === c || x.used > (c ? c.used : 0)).sort((a, b) => a.used - b.used)) {
    if (e.want) { filmFetch(e); return; }
    if (filmLoading(e, 8)) return;      // 앞의 것이 아직 오는 중
  }
}
const filmLoading = (e, most) => !!e.want || ((e.wait || e.V.some(v => v.getAttribute('src') && v.readyState < 4 && !v.error)) && STY.t - e.from < most);
const filmBusy = () => STY.on && STY.film && FILM.L.some(e => e === FILM.cur ? filmLoading(e, 8) : FILM.cur && e.used > FILM.cur.used && filmLoading(e, 3));      // 아이폰은 틀지 않은 영상을 미리 받아 두지 않으므로 다음 컷은 3초만 기다린다
function filmPlay(e) {
  if (!e.v.getAttribute('src')) return; for (const v of e.V) if (v.error) v.load(); const zero = () => { for (const v of e.V) try { v.currentTime = v.at ? v.at + .01 : 0; } catch (x) { } }; zero();
  Promise.all(e.V.map(v => v.play())).then(() => { if (FILM.cur !== e) return; if (e.V[1] && Math.abs(filmPos(e.v) - filmPos(e.v2)) > .08) zero(); e.el.classList.add('live'); }, () => { });      // 못 트는 기기에서는 정지 그림이 그대로 있다. 둘을 섞는 컷은 함께 시작한다
}
function filmShow(raw) {
  const m = raw.match(/^(.*?)([!*]*)$/), k = filmKey(m[1]); if (!k) { if (STY.film) storyBg(''); return; }      // 그림이 없는 컷은 대화로 나온다
  if (!STY.film) { STY.film = true; $('story').classList.add('film'); if (FILM.out) FILM.out.cancel(); FILM.out = null; $('film').hidden = false; for (const x of FILM.L) x.el.classList.remove('on', 'live'); ACT.L.length = ACT.q.length = 0; }
  const e = filmLayer(k), p = FILM.cur; e.once = m[2].includes('!'); if (e === p) return; if (p) p.sec += FILM.t; const back = e.sec > 0 && !e.once && e.V.every(v => v.readyState > 1); FILM.prev = p; FILM.cur = e; FILM.t = e.tint = 0; FILM.at = STY.i; e.el.style.setProperty('--d', .3 - e.sec + 's');      // back: 이 장면에서 이미 나온 컷은 멈춘 자리에서 이어서 튼다(filmTick). 같은 몸짓이 되풀이되지 않게 한다
  e.el.className = 'fl'; void e.el.offsetWidth; e.el.className = 'fl on go' + (e.w ? ' wide' : '') + (m[2].includes('*') ? ' mem' : '') + (FILM.hit === STY.i ? ' cut' : '') + (back ? ' live' : ''); if (p) p.el.classList.remove('on'); if (FILM.hit === STY.i) filmHit(); if (!back) filmPlay(e);
}
function filmHit() { if (FILM.cur && G.s.opt.shake) wag(FILM.cur.el.lastChild, { opacity: [.6, 0] }, 140); }      // 쾅 소리가 나는 컷은 겹치지 않고 바로 바뀌며 번쩍인다. 영상이 나올 때는 화면을 흔들거나 천천히 확대하지 않는다: 확대하면 그림이 장마다 조금씩 떨린다
function filmOff() {
  if (!STY.film) return; const el = $('film'); STY.film = false; if (FILM.cur) FILM.cur.sec += FILM.t; $('story').classList.remove('film'); filmSub(); for (const e of FILM.L) { for (const v of e.V) v.pause(); if (e.want) e.k = e.want = ''; } FILM.cur = FILM.prev = null; if (ART_Q.on) artNext();
  FILM.out = wag(el, { opacity: [1, 0] }, 420) || null; if (FILM.out) FILM.out.onfinish = () => { if (!STY.film) el.hidden = true; }; else el.hidden = true;      // 영상이 걷히며 대화 화면이 드러난다
}
function filmDrop() { filmOff(); $('film').hidden = true; for (const e of FILM.L) { for (const n of [e.v, e.v2, e.im, e.im2]) { n.path = ''; n.removeAttribute('src'); } for (const v of e.V) v.load(); e.k = e.want = ''; e.job = null; e.wait = false; } }
function filmSub(who, name, t) { const el = $('film-sub'); el.replaceChildren(name ? h('b', { style: 'color:' + (FILM_COL[who] || '#fff') }, name) : '', t ? h('span', null, t) : ''); el.hidden = !STY.film || !t; $('story').classList.toggle('sub', !el.hidden); if (t) wag(el, { opacity: [0, 1] }, 220); }
function filmBack(e) {      // 화면이 그림보다 길거나 넓으면 남는 자리를 그 컷의 빛깔로 은은하게 채운다: 아주 작은 그림을 크게 늘이면 저절로 흐려진다
  const c = $('film-back'), g = c.getContext('2d'), w = e.im.naturalWidth, h = e.im.naturalHeight; g.globalAlpha = e.tint || FILM.prev ? .16 : 1; g.drawImage(e.im, (w - h) / 2, 0, h, h, 0, 0, c.width, c.height);
}
function filmTick(dt) {
  if (!STY.film || !FILM.cur) return; const e = FILM.cur; FILM.t += dt; if (e.tint < 1.2 && e.im.naturalWidth) { filmBack(e); e.tint += dt; } for (const l of FILM.L) for (const x of l.V) if (!x.paused && (x.len && filmOver(x) || l !== e && FILM.t > .6)) x.pause();      // 물러난 컷은 다 걷힌 뒤에 멈춰 둔다
  if (!e.el.classList.contains('live')) return;
  if (e.loop && e.V.every(filmOver)) { for (const x of e.V) x.currentTime = (x.at || 0) + e.loop + .01; }      // 말이 영상보다 길면 처음으로 되돌아가지 않는다: 뒤에 붙인 토막(처음과 끝이 같은 모습)만 되풀이하고, 토막이 없으면 마지막 모습에 머문다
  for (const x of e.V) if (x.paused && !filmOver(x)) { const p = x.play(); if (p) p.catch(() => e.el.classList.remove('live')); }      // 화면을 껐다 켜면 기기가 영상을 멈춰 둔다: 이어서 튼다
}

/* ---------- 카드와 제목 ---------- */
function cardShow(kind, t) {
  const m = t.match(/^([^:\n「]{1,8}): ?/), el = $('st-card'); el.className = kind + (t.length > 190 ? ' long' : ''); el.replaceChildren(h('div', null, m ? h('b', null, m[1]) : null, ...t.slice(m ? m[0].length : 0).split('\n').map(r => h('p', null, r)))); el.hidden = false; el.scrollTop = 0;
  wag(el.firstChild, kind === 'win' ? { scale: ['.6 .02', '1.03 1', '1 1'], opacity: [.4, 1, 1] } : { opacity: [0, 1], translate: ['0 26px', '0 0'] }, kind === 'win' ? 340 : 480, { easing: 'ease-out' });
}
function titleShow(t, sub, more) {      // 장 이름 · 제목. sub: 장면 안의 작은 제목
  const el = $('st-title'), p = sub ? [t] : t.split(' · '); el.className = sub ? 'sub' : ''; el.replaceChildren(p[1] ? h('small', null, p[0]) : '', h('span', null, p[1] || p[0]), more ? h('em', null, more) : ''); el.hidden = false; STY.tt = FEEL.calm ? 1.4 : sub ? 2.2 : 3; $('story').classList.add('titled'); wag(el, { opacity: [0, 1, 1, 0] }, STY.tt * 1000, { fill: 'forwards', easing: 'linear' });
}
const storyWear = l => l === '%gear' ? '' : l.slice(1);
function placeShow(t) { STY.place = t; const el = $('st-place'); if (!STY.t) { el.hidden = true; return; } el.textContent = t; el.hidden = false; wag(el, { opacity: [0, 1, 1, 0], translate: ['-14px 0', '0 0', '0 0', '0 0'] }, 3600, { fill: 'forwards', easing: 'linear' }); }      // 장면이 열릴 때의 곳은 제목 아래에 나온다
function titleOff() { STY.tt = 0; $('st-title').hidden = true; $('story').classList.remove('titled'); if (STY.sub) { STY.sub = false; storyNext(); } }

/* ---------- 진행 ---------- */
function storyPlay(sc, done, replay) {
  STY.cut = performance.now();
  if (STY.on) { storyHide(); G.paused = Math.max(0, G.paused - 1); } Object.assign(STY, { on: true, sc, i: -1, uni: '', place: '', era: sc.era || 1, txt: '', n: 0, t: 0, wait: 0, sub: false, bg: '', done: done || null, replay: !!replay, last: performance.now() }); FILM.hit = -1; ACT.t = 0; ACT.who = {}; ACT.L.length = ACT.q.length = 0;
  G.paused++; W.intent = null; IN.down = false; const el = $('story'); el.hidden = false; el.classList.add('map'); el.classList.remove('film'); for (const x of $('st-bg').children) x.classList.remove('on'); $('hud').style.visibility = 'hidden'; $('turnb').hidden = true; $('st-l').hidden = $('st-r').hidden = $('st-card').hidden = $('film').hidden = $('film-sub').hidden = $('st-place').hidden = true; autoBtn();
  storyNext(); if (STY.on) { titleShow(storyText(sc.title), false, STY.sub ? STY.name : STY.place); cancelAnimationFrame(STY.raf); STY.raf = requestAnimationFrame(storyTick); }
}
function storyAhead() {      // 앞으로 나올 그림을 미리 받는다
  let cuts = 0, uni = STY.uni; const L = STY.sc.lines, seen = [];
  for (let i = STY.i + 1; i < L.length && i < STY.i + 26; i++) {
    const l = L[i], c = l[0]; if (c === '~') { const k = filmKey(l.slice(1).replace(/[!*]+$/, '')); if (k && !seen.includes(k) && seen.length < 3 && cuts < 12) { seen.push(k); filmLayer(k, seen); } cuts++; }
    else if (c === '@') { if (l[1]) picGet('art/b_' + l.slice(1) + '.webp'); } else if (c === '%') uni = storyWear(l); else if (c === '*') picOf('m_' + l.slice(1, l.indexOf('|'))); else { const m = saidBy(l), was = STY.uni; if (m && cuts < 2) { STY.uni = uni; bustFetch(bustKey(m.bust, m[2])); STY.uni = was; } }
  }
}
function storyNext() {      // 두드렸거나 때가 됐다: 다음 말까지 간다
  if (!STY.on) return; STY.go = STY.t; if (STY.tt > 0 && !STY.sub) { titleOff(); return; }
  if (!STY.film && STY.n < STY.txt.length) { STY.n = STY.txt.length; storyType(); return; }      // 글자가 나오는 중이면 한꺼번에 보여 준다
  $('st-card').hidden = true; STY.sub = false; if (STY.tt > 0) { STY.tt = 0; $('st-title').hidden = true; $('story').classList.remove('titled'); } let l; while ((l = STY.sc.lines[++STY.i]) != null) if (storyDo(l)) break; if (l == null) storyEnd(); else storyAhead();
}
function storyDo(l) {      // 한 줄을 한다. 기다려야 하는 줄이면 true
  const c = l[0], r = l.slice(1), v = $('film-sub'); STY.wait = 0;
  if (c === '~') { if (r) filmShow(r); else storyBg(''); return false; } if (c === '@') { storyBg(r); return false; } if (c === '^') { stageRun(r); return false; }
  if (c === '!') { sfx(r); if (/^(boom|hit|boss|ult)/.test(r)) { FILM.hit = STY.i + 1; if (STY.film) filmHit(); } return false; }
  if (c === '$') { bgmPlay(r || null); return false; } if (c === '%') { STY.uni = storyWear(l); return false; } if (c === '/') { placeShow(storyText(r)); return false; }
  STY.txt = ''; STY.n = 0; v.hidden = true; if (c === '+') { STY.wait = +r; storyQuiet(); return true; }
  if (c === '&') { storyQuiet(); STY.sub = true; titleShow(STY.name = storyText(r), true); return true; }
  const p = l.indexOf('|'), tag = l.slice(0, p), t = storyText(l.slice(p + 1)); if (c === '#') { storyQuiet(); cardShow(tag.slice(1), t); STY.wait = 1.8 + t.length * .07; return true; }
  const m = saidBy(l), foe = c === '*' && tag.slice(1), who = foe ? 'foe' : m ? m[1] : '', name = foe ? MON[foe].name : c === '=' ? tag.slice(1) : !m ? '' : m[3] === '?' ? '???' : m[3] ? m[3].slice(1) : storyName(who); STY.txt = t; STY.name = name;
  if (STY.film) { STY.n = t.length; STY.wait = filmTime(t) * (STY.sc.slow || 1); filmSub(who, name, t); storyQuiet(true); return true; }
  const side = foe ? 'r' : !m ? '' : who === 'hero' || m[4] ? 'l' : 'r'; if (foe) bustMon(side, foe); else if (m) bustSet(side, m.bust, m[2]); for (const q of ['l', 'r']) { $('st-' + q).classList.toggle('on', q === side); $('st-' + q).classList.toggle('off', !side && ACT.L.length + ACT.q.length > 0); }      // 작은 인물이 연기하는 해설에는 큰 인물이 비켜 선다
  $('st-box').hidden = false; $('st-name').textContent = name; $('st-name').hidden = !name; $('st-box').classList.toggle('narr', !tag); STY.n = FEEL.calm ? t.length : 0; STY.t0 = STY.t; STY.wait = .8 + t.length * .045; storyType(); return true;
}
function storyQuiet(film) { $('st-box').hidden = true; if (!film) for (const q of ['l', 'r']) $('st-' + q).classList.remove('on'); }
function storyType() { $('st-text').textContent = STY.txt.slice(0, STY.n); $('st-box').classList.toggle('full', STY.n >= STY.txt.length); }
function storyStay() {      // 이 컷의 마지막 말이면 그림을 볼 시간을 더 준다
  if (!STY.film || !FILM.cur) return false; const L = STY.sc.lines; let i = STY.i + 1, cut = i >= L.length; for (; i < L.length && !cut; i++) { if (/^[~@&]/.test(L[i])) cut = true; else if (!/^[!$%^]/.test(L[i])) break; } return cut && FILM.t < (FILM.cur.once && FILM.cur.v.duration ? (FILM.cur.loop > 1 ? FILM.cur.loop : filmLen(FILM.cur.v)) - .1 : STY.sc.slow ? 4.9 : 3.1);      // slow: 컷마다 영상 하나를 끝까지. loop 가 1초보다 작으면 토막 없이 통째로 되풀이하는 영상이다
}
function storyTick(now) {
  if (!STY.on) return; const dt = Math.min(.1, Math.max(0, (now - STY.last) / 1000)); STY.last = now; STY.t += dt; if (STY.t - STY.go > .3) filmGet();      // 창을 가려 두면 멈췄다가 이어진다
  if (STY.tt > 0 && (STY.tt -= dt) <= 0) titleOff(); if (!STY.on) return;
  if (!STY.tt) {
    if (!STY.film && STY.n < STY.txt.length) { STY.n = Math.min(STY.txt.length, Math.floor((STY.t - STY.t0) / .028)); storyType(); }
    else if (!UI.stack.length && (STY.film || G.s.opt.auto || (!STY.txt && STY.wait && $('st-card').hidden)) && (STY.wait -= dt) <= 0 && !storyStay()) storyNext();
  } else STY.t0 = STY.t;      // 제목이 걷힌 뒤에 말이 시작된다
  if (!STY.on) return; bustTick(dt); sceneTick(dt); filmTick(dt); STY.raf = requestAnimationFrame(storyTick);
}
function autoBtn() { const on = !!(G.s && G.s.opt.auto); $('st-auto').setAttribute('aria-pressed', on); $('st-auto').textContent = on ? '자동 켬' : '자동'; }
function storyClick(e) { const id = e.target.id; if (id === 'st-skip') storyEnd(); else if (id === 'st-auto') { G.s.opt.auto = G.s.opt.auto ? 0 : 1; G.dirty = true; autoBtn(); e.target.blur(); sfx('ui'); } else storyNext(); }
function storyHide() { STY.on = false; STY.tt = 0; STY.sub = false; STY.txt = ''; STY.n = 0; cancelAnimationFrame(STY.raf); filmDrop(); ACT.L.length = ACT.q.length = 0; for (const q of ['l', 'r']) { $('st-' + q).hidden = true; BUST[q].who = ''; } $('story').hidden = true; $('story').classList.remove('titled'); $('hud').style.visibility = ''; }
function storyEnd() {
  if (!STY.on) return; const { sc, done, replay } = STY; storyHide(); STY.cut = performance.now(); G.paused = Math.max(0, G.paused - 1);
  if (!replay) G.s.story[sc.id] = Math.max(1, G.s.kills | 0);      // 본 때의 처치 수: '몇 번 더 싸운 뒤'의 잣대가 된다
  const nx = !replay && sc.next && !G.s.story[sc.next] && STORY.find(x => x.id === sc.next); if (!nx && W.map) bgmPlay(W.map.def.bgm);
  if (!replay) questCheck(); if (!replay && sc.after) sc.after(); if (done) done(); hudDirty(); G.dirty = true; saveGame(true); if (nx && !STY.on) storyPlay(nx);
}
