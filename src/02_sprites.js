/* ================= 02 looks · 지휘관의 차림 (병종 6 × 전직 12단) =================
   그림은 모두 코드로 그린다. 여기서는 단마다 무엇을 걸치는지만 정하고, 실제 그리기는 02b 가 한다. */
function mkCanvas(w, h) {      // 구워 두고 다시 쓰는 그림판. 일반 메모리에 둔다(willReadFrequently): 그래픽 메모리에 두면 브라우저가 그래픽 장치를 초기화할 때 내용이 지워져 캐릭터가 사라진다
  const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d', { willReadFrequently: true }); return c;
}
function shade(hex, f) {
  if (f == null) f = 0.72;
  const n = parseInt(hex.slice(1, 7), 16); let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  if (f <= 1) { r = r * f | 0; g = g * f | 0; b = b * f | 0; }
  else { const k = f - 1; r = r + (255 - r) * k | 0; g = g + (255 - g) * k | 0; b = b + (255 - b) * k | 0; }
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}
/* 단마다 갖추는 것: 갑옷(arm 0 천옷 → 6 기사단 예복) · 견갑(pad) · 망토(cape 0 없음 → 4 예복 망토) · 무기(wl) · 방패(sl) · 머리 장식(hd)
   10단(그랜드마스터)은 9단과 차림이 같고, 11단은 금빛 기운이 감돌며, 12단(챌린저기사단)은 흰 금장 예복에 빛의 날개를 단다. */
const TIER_GEAR = [
  { arm: 0, pad: 0, cape: 0, wl: 0, sl: 0, hd: 0 },
  { arm: 1, pad: 0, cape: 0, wl: 0, sl: 0, hd: 1 },
  { arm: 2, pad: 1, cape: 0, wl: 1, sl: 1, hd: 1 },
  { arm: 3, pad: 1, cape: 1, wl: 1, sl: 1, hd: 2 },
  { arm: 3, pad: 2, cape: 1, wl: 2, sl: 2, hd: 2 },
  { arm: 4, pad: 2, cape: 2, wl: 2, sl: 2, hd: 3 },
  { arm: 4, pad: 3, cape: 2, wl: 3, sl: 2, hd: 3, fur: 1 },
  { arm: 5, pad: 3, cape: 3, wl: 3, sl: 3, hd: 4, fur: 1 },
  { arm: 5, pad: 4, cape: 3, wl: 4, sl: 3, hd: 4, fur: 1, glow: 1 },
  { arm: 5, pad: 4, cape: 3, wl: 4, sl: 3, hd: 4, fur: 1, glow: 1 },
  { arm: 5, pad: 4, cape: 3, wl: 4, sl: 3, hd: 4, fur: 1, glow: 2 },
  { arm: 6, pad: 4, cape: 4, wl: 4, sl: 3, hd: 5, glow: 2, wings: 1 },
];
const TIER_COL = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 4, 5];      // 단 → 색 단계(6단계)
const STEEL = ['#93a0b3', '#a9b5c7', '#bfcbdc', '#d3dceb', '#e8dfc0', '#fbf6e6'];
const CLASS_LOOK = {
  inf: {
    hair: '#6b3f26', hairStyle: 'spiky', eye: '#3f6fb0', weapon: 'sword',
    cloth: ['#4f78b8', '#466cab', '#3c5c9c', '#32508c', '#293f74', '#f4f0e4'], trim: ['#e9d8a6', '#e9d8a6', '#f0b541', '#f0b541', '#ffd23f', '#f0c75a'],
    metal: STEEL, cape: ['#3f5fa8', '#3f5fa8', '#3f5fa8', '#a8323f', '#8e1f2f', '#2c4fa8'], shield: ['#b33a3a', '#b33a3a', '#3f5fa8', '#a8323f', '#8e1f2f', '#2c4fa8'],
    plume: ['#e5484d', '#e5484d', '#4c8dff', '#e5484d', '#ffffff', '#ffd23f'], glow: '#ffe9a0', gem: '#59d0ff',
    head: [[], ['helm'], ['helm'], ['helm', 'crest'], ['circlet'], ['crown']]
  },
  pike: {
    hair: '#2f5d50', hairStyle: 'short', eye: '#2f7d54', weapon: 'spear',
    cloth: ['#4e9a63', '#44895a', '#3a7a52', '#2f6a4a', '#24583e', '#f0f4e4'], trim: ['#e9d8a6', '#e9d8a6', '#f0b541', '#f0b541', '#ffd23f', '#f0c75a'],
    metal: ['#a0ad9c', '#b1bfad', '#c5d3c5', '#d6e4d6', '#e6e0bc', '#fbf6e6'], cape: ['#2f7d54', '#2f7d54', '#2f7d54', '#1f6a5a', '#17544a', '#1f7a5a'],
    plume: ['#4e9a63', '#4e9a63', '#1f9d74', '#7ce38b', '#ffffff', '#ffd23f'], glow: '#9ff0c8', gem: '#7ce38b',
    head: [['band'], ['helm'], ['helm'], ['helm', 'crest'], ['circlet'], ['crown']]
  },
  cav: {
    hair: '#c8553d', hairStyle: 'spiky', eye: '#a84a2a', rider: 1,
    cloth: ['#c96a3a', '#b85c32', '#a84c2c', '#983c2a', '#7a2a24', '#f6f0e2'], trim: ['#e9d8a6', '#e9d8a6', '#f0b541', '#f0b541', '#ffd23f', '#f0c75a'],
    metal: STEEL, cape: ['#a8323f', '#a8323f', '#a8323f', '#8e1f2f', '#6a1f3a', '#c7343f'],
    plume: ['#f08a3c', '#f08a3c', '#e5484d', '#e5484d', '#ffffff', '#ffd23f'], glow: '#ffd27a', gem: '#ff8a3c',
    coat: ['#b88a5a', '#a67a4e', '#8d6b4a', '#6a5a50', '#e8e4da', '#fbf8f0'], mane: ['#5a3d24', '#4a3220', '#3a2a1a', '#2a2228', '#b8b2a6', '#f0c75a'],
    pennant: ['#f08a3c', '#f08a3c', '#e5484d', '#4c8dff', '#c7343f', '#f0b541'], saddle: ['#8a2a3a', '#8a2a3a', '#3f5fa8', '#3f5fa8', '#6a1f3a', '#c7343f'],
    head: [[], ['helm'], ['helm'], ['helm', 'crest'], ['circlet'], ['crown']]
  },
  arc: {
    hair: '#e3c15a', hairStyle: 'pony', eye: '#3f8a47', weapon: 'bow', light: 1,
    cloth: ['#8a6a3f', '#4a7d48', '#3a6b3a', '#2c6f62', '#235a58', '#f0f4e0'], trim: ['#4e9a63', '#e9d8a6', '#e9d8a6', '#f0b541', '#ffd23f', '#f0c75a'],
    metal: ['#a89a72', '#b8a878', '#c8b888', '#d8c898', '#e8dca8', '#fbf6e6'], cape: ['#3a6b3a', '#3a6b3a', '#2f6b3a', '#1f6a5a', '#17544a', '#3f8a6f'],
    hood: ['#4e8a50', '#3a7a44', '#2f6b3a', '#226a5c', '#1a5650', '#ffffff'], plume: ['#7ce38b', '#7ce38b', '#7ce38b', '#59d0ff', '#ffffff', '#ffd23f'], glow: '#b6f2a8', gem: '#7ce38b',
    head: [[], ['hood'], ['hood'], ['band', 'feather'], ['circlet', 'feather'], ['crown']]
  },
  mage: {
    hair: '#8c5bd6', hairStyle: 'long', eye: '#7a4fd0', weapon: 'staff', robe: 1,
    cloth: ['#6a4fb0', '#5c41a4', '#41509e', '#7a2c62', '#3a2a70', '#f3ecff'], trim: ['#f0b541', '#f0b541', '#ffd23f', '#f0b541', '#ffd23f', '#f0c75a'],
    metal: STEEL, cape: ['#3a2a70', '#3a2a70', '#2c3a80', '#5a1f4a', '#241a50', '#6a4fd0'],
    hat: ['#4a3690', '#43308a', '#2f3f8a', '#621f4c', '#2a1f5c', '#7a5fe0'], orb: ['#7ad7ff', '#7ad7ff', '#ffd23f', '#ff8a3c', '#c9a2ff', '#ffffff'], glow: '#c9a2ff', gem: '#c9a2ff',
    head: [[], ['hat'], ['hat'], ['hat', 'hatgem'], ['hat', 'hatgem'], ['crown']]
  },
  priest: {
    hair: '#dfe6f0', hairStyle: 'long', eye: '#4c97c9', weapon: 'mace', robe: 1,
    cloth: ['#f2efe6', '#f2efe6', '#f6f2e2', '#fdf6d8', '#fffaf0', '#ffffff'], trim: ['#59a7d9', '#4c97c9', '#f0b541', '#e5484d', '#c7343f', '#f0b541'],
    metal: STEEL, cape: ['#4c97c9', '#4c97c9', '#4c97c9', '#c7343f', '#a82a3a', '#f0c75a'],
    glow: '#fff2a8', gem: '#59d0ff', orb: ['#fff2a8', '#fff2a8', '#fff2a8', '#fff2a8', '#fff7c2', '#ffffff'],
    head: [[], ['circlet'], ['mitre'], ['mitre'], ['circlet', 'halo'], ['crown', 'halo']]
  },
};
const WHO_LOOK = {      // 이야기의 세 사람은 병종이 달라도 같은 얼굴이다
  hero: { hair: '#2f2833', hairStyle: 'spiky', eye: '#7a5236' },
  girl: { hair: '#f2b0c6', hairStyle: 'long', eye: '#8a5fd0', lash: 1 },
  kai: { hair: '#dc6a2e', hairStyle: 'spiky', eye: '#3f8f5c' },
  fin: { hair: '#e6c26a', hairStyle: 'short', eye: '#4f9a5a' }, noa: { hair: '#5a3f8c', hairStyle: 'spiky', eye: '#5a6ad0' }, leon: { hair: '#7a2a30', hairStyle: 'short', eye: '#a05a30' }, siel: { hair: '#e2e6f0', hairStyle: 'short', eye: '#6a9ac9' },
};
const SEX_OF = cls => cls === 'mage' || cls === 'priest' ? 'f' : 'm';      // 처음 만날 때의 모습: 마법사와 신관은 여자, 나머지는 남자. 동료가 될 때 고를 수 있다
function sexLook(o, who, sex) {      // 원래 모습과 다른 성별을 골랐을 때의 머리와 눈매 (주인공은 sex 가 없다)
  if (!sex || (who === 'girl' ? sex === 'f' : who && sex === 'm')) return;
  if (sex === 'f') { o.lash = 1; if (o.hairStyle !== 'pony') o.hairStyle = 'long'; } else { o.lash = 0; if (o.hairStyle !== 'spiky') o.hairStyle = 'short'; }
}
function cmdLook(cls, tier, who, sex) {
  const t = clamp(tier | 0, 1, NT) - 1, L = CLASS_LOOK[cls] || CLASS_LOOK.inf, T = TIER_GEAR[t], ci = TIER_COL[t], at = a => a ? a[ci] : undefined;
  const o = {
    hair: L.hair, hairStyle: L.hairStyle, eye: L.eye, weapon: L.weapon, robe: L.robe, rider: L.rider, hero: 1, tier: t + 1,
    cloth: at(L.cloth), trim: at(L.trim), metal: at(L.metal), plume: at(L.plume), hood: at(L.hood), hat: at(L.hat), orb: at(L.orb), gem: L.gem,
    coat: at(L.coat), mane: at(L.mane), pennant: at(L.pennant), saddle: at(L.saddle),
    arm: L.light ? Math.min(T.arm, 2) + (T.arm >= 4 ? 1 : 0) : T.arm, pad: L.robe ? Math.max(0, T.pad - 2) : (L.light ? Math.max(0, T.pad - 1) : T.pad), robeLv: T.arm,
    capeLv: T.cape, cape: T.cape ? at(L.cape) : null, wl: T.wl, sl: T.sl, fur: T.fur && !L.light, head: L.head[Math.min(L.head.length - 1, T.hd)].slice(),
    wglow: T.glow ? L.glow : null, glowLv: T.glow || 0, wings: T.wings ? '#fff6d0' : null, legs: T.arm >= 2 ? '#3f3a52' : '#4a4458'
  };
  if (cls === 'inf') o.shield = at(L.shield);
  if (L.rider) { o.barding = T.arm >= 4; o.capar = T.arm >= 3 ? at(L.saddle) : null; }
  if (t === 10) { o.metal = mixHex(o.metal, '#f0c040', .5); o.capeIn = '#ffd23f'; if (o.cape) o.cape = mixHex(o.cape, '#1a1430', .25); }      // 11단 레전드마스터: 금빛으로 물든 갑옷
  if (T.arm >= 6) { o.trim = '#f0c75a'; o.capeIn = '#f0c75a'; o.legs = '#d9d2bc'; }
  Object.assign(o, WHO_LOOK[who]); sexLook(o, who, sex);
  o.art = artOf(cls, t + 1, who, sex);
  if (who === 'girl' && sex !== 'm') o.head = o.head.map(k => k === 'mitre' ? 'circlet' : k).concat('ribbon');
  return o;
}
function cmdSprite(cls, tier, who, sex) { return softCmd(cls, tier, who, sex); }
