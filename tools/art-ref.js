// 코드로 그린 몬스터·마을 사람·건물·사물·바닥을 크게 뽑아 tools/ref/ 에 둔다. art-gen.py look 이 밑그림으로 쓴다: node tools/art-ref.js
const { open } = require('../test/lib'), fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'ref');
const SAY = {      // 그림 모델에게 이것이 무엇인지 알려 주는 말
  mon: {
    blob: 'a green slime', kingblob: 'a giant golden king slime wearing a crown', slimelord: 'the huge slime overlord, a giant crowned slime', rabbit: 'a white horned rabbit', acorn: 'a small acorn creature holding a spear', leafsw: 'a small forest spirit swordsman with leafy green hair', bee: 'a giant honey bee',
    shroom: 'a red poisonous mushroom creature', wolf: 'a grey forest wolf', gobS: 'a goblin with a dagger and a round wooden shield', gobP: 'a goblin with a spear and a red headband', bat: 'a purple forest bat', gobM: 'a hooded goblin shaman with a magic staff', wolfking: 'a huge silver wolf king with blue eyes', gobchief: 'a huge goblin chieftain with a horned helmet, a red cape and a heavy club',
    cbat: 'a blue-grey cave bat', skelS: 'a skeleton miner with a sword', skelP: 'a skeleton with a spear', golem: 'a mossy stone golem', wisp: 'a floating blue will-o-the-wisp flame spirit', skelR: 'a skeleton lancer riding a pale horse', cgolem: 'a huge blue crystal golem', wraith: 'a ghostly spectral knight in blue-grey armor riding a phantom horse',
    lizP: 'a teal lizardman with a spear', toad: 'a green swamp toad', lizR: 'a teal lizardman lancer riding a green beast', moth: 'a poisonous moth with patterned wings', lizS: 'a teal lizardman gladiator with a bronze helmet, a sword and a shield', witch: 'a swamp witch with a pointed hat and a staff with a green orb', gtoad: 'a giant purple swamp toad', marshlord: 'a gigantic crowned toad, the lord of the swamp',
    dkS: 'a black-iron knight with a full helmet, a sword and a shield', dkP: 'a black-iron knight with a full helmet and a spear', dkR: 'a black-iron cavalry knight riding a dark horse', dkA: 'a hooded black-iron archer with a bow', dkH: 'a dark priest in a crimson hood with a staff', garg: 'a stone gargoyle with red eyes and wide wings', dkcap: 'a black-iron guard captain with gold trim, a red cape, a sword and a golden shield', darklord: 'the dark overlord in black horned full armor with crimson trim and a greatsword', nox: 'the final boss, the night eater: a floating mass of living darkness with one huge eye in the middle',
  },
  npc: {
    chief: 'an old village chief with a white beard, a purple robe and a staff', shop: 'a red-haired merchant man in green clothes', smith: 'a bearded muscular blacksmith with a hammer', trainer: 'a stern training master with a sword and a cape', pet: 'a gentle pink-haired animal keeper woman in a yellow robe', inn: 'a friendly innkeeper woman with a brown ponytail',
    kid: 'a cheerful little boy in orange clothes', girl2: 'a little girl with a purple ponytail in a light blue dress', granpa: 'a kind old man with a cane',
  },
  house: { shop: 'a potion and general store with a display window', smith: 'a blacksmith forge house with a glowing furnace', inn: 'a cozy two-story inn', trainer: 'a warrior training hall with flags', chief: 'the village chief\'s manor' },
  obj: {
    tree: 'a leafy green tree', tree2: 'a light green round tree', treeD: 'a dark forest tree', pine: 'a dark pine tree', pine2: 'a green pine tree', bush: 'a green bush', bushD: 'a dark bush', rock: 'a grey boulder', rockD: 'a dark boulder', stump: 'a tree stump', fence: 'a piece of wooden fence', lamp: 'a street lamp', well: 'a stone water well', anvil: 'an anvil on a wooden block', crate: 'wooden crates',
    board: 'a wooden notice board with papers', way: 'an ancient glowing waystone', crystal: 'a cluster of blue crystals', crystalV: 'a cluster of violet crystals', stal: 'a cave stalagmite', dead: 'a bare dead tree', reed: 'swamp reeds', pillar: 'a dark stone pillar', dummy: 'a straw training dummy', nest: 'a nest with eggs', bones: 'a pile of old bones', mush: 'small forest mushrooms', brazier: 'an iron brazier with fire', portal: 'a blue swirling magic portal', portalR: 'a red swirling magic portal',
  },
};
const GROUND = { grass: [0, 'grass'], path: [2, 'a dirt path'], water: [3, 'calm water'], stone: [4, 'stone paving'], cave: [5, 'a rocky cave floor'], floor: [6, 'dark castle floor tiles'], carpet: [7, 'a royal carpet'] };

(async () => {
  const t = await open(), meta = {}, list = {};
  const save = (id, r, say) => { const f = path.join(OUT, id + '.webp'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, Buffer.from(r.url.split(',')[1], 'base64')); meta[id] = [...r.at, say]; };
  await t.page.evaluate(() => { const o = sprS; sprS = (a, b, c, d, f, k) => o(a, b, c, d, f, k, 24); });      // 게임은 6배로 굽는다
  for (const g in SAY) {
    const keys = list[g] = await t.page.evaluate(g => ({ mon: Object.keys(SMDEF).concat(Object.keys(SLOOK)).filter(k => MON[k]), npc: Object.keys(SNPC), house: Object.keys(HOUSE), obj: Object.keys(SOBJ).concat('brazier', 'portal', 'portalR') })[g], g);
    const odd = keys.filter(k => !SAY[g][k]).concat(Object.keys(SAY[g]).filter(k => !keys.includes(k))); if (odd.length) throw new Error(g + ' 목록이 게임과 다름: ' + odd);
  }
  fs.rmSync(OUT, { recursive: true, force: true });
  for (const g in SAY) {
    for (const k of list[g]) save(g + '/' + k, await t.page.evaluate(([g, k]) => {
      let f = g === 'mon' ? softMon(k).get('idle', 0) : g === 'npc' ? softNpc(k).get('idle', 0) : softObj(g === 'house' ? 'house_' + k : k); if (Array.isArray(f)) f = f[0];
      const w = f.c.width, h = f.c.height, d = f.c.getContext('2d').getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = 0, y1 = 0;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
      const s = Math.min(760 / (y1 - y0), 860 / (x1 - x0)), c = mkCanvas(1024, 1024), q = c.getContext('2d'), X = (1024 - (x1 - x0) * s) / 2, Y = (1024 - (y1 - y0) * s) / 2, px = w / f.w; q.imageSmoothingQuality = 'high';
      q.drawImage(f.c, x0, y0, x1 - x0, y1 - y0, X, Y, (x1 - x0) * s, (y1 - y0) * s);
      return { url: c.toDataURL('image/webp', .9), at: [px * s, X + (f.ax * px - x0) * s, Y + (f.ay * px - y0) * s].map(v => +v.toFixed(2)) };      // 게임 1px 의 크기, 발 자리
    }, [g, k]), SAY[g][k]);
  }
  for (const th of await t.page.evaluate(() => Object.keys(THEMES))) for (const g in GROUND) {
    const r = await t.page.evaluate(([th, g, T]) => {
      if (!THEMES[th][g]) return null; const m = { w: 12, h: 12, theme: THEMES[th], tiles: new Uint8Array(144).fill(T), solid: new Uint8Array(144), objs: Array.from({ length: 12 }, () => []), def: { seed: 5 } }; bakeGroundSoft(m);
      const c = mkCanvas(1024, 1024), q = c.getContext('2d'), k = m.groundS.width / 12; q.imageSmoothingQuality = 'high'; q.drawImage(m.groundS, k * 2, k * 2, k * 8, k * 8, 0, 0, 1024, 1024); return { url: c.toDataURL('image/webp', .85), at: [8, 0, 0] };      // 여덟 칸 × 여덟 칸
    }, [th, g, GROUND[g][0]]);
    if (r) save('floor/' + th + '-' + g, r, GROUND[g][1]);
  }
  fs.writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify(meta, null, 0).replace(/\],/g, '],\n') + '\n'); console.log(Object.keys(meta).length + '장'); await t.done();
})();
