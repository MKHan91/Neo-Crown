// 메뉴 > 설정 탭: '공유' 제목은 공유 단추가 실제로 그려질 때만 보인다
const { open } = require('./lib');
(async () => {
  const t = await open();
  await t.step('start', async () => t.page.evaluate(() => dbgParty(8, ['inf', 'arc'])));
  await t.step('open system tab', async () => {
    await t.page.evaluate(() => { while (UI.stack.length) closeModal(); openMenu('sys'); });
    await t.sleep(400);
    return t.page.evaluate(() => { const hs = [...document.querySelectorAll('.modal h3')].map(e => e.textContent + (e.hidden ? '(숨김)' : '')); return hs; });
  });
  await t.shot('sys-1-hidden');
  await t.step('share control appears -> heading shows', async () => {
    await t.page.evaluate(() => { const e = document.querySelector('.modal claude-share'); e.style.cssText = 'display:inline-block;width:28px;height:28px;background:#f0b541;border-radius:6px'; });
    await t.sleep(300);
    const r = await t.page.evaluate(() => [...document.querySelectorAll('.modal h3')].filter(e => e.textContent === '공유').map(e => e.hidden));
    if (r.length !== 1 || r[0] !== false) throw new Error('heading still hidden: ' + JSON.stringify(r));
    return r;
  });
  await t.shot('sys-2-shown');
  await t.step('share control hides again -> heading hides', async () => {
    await t.page.evaluate(() => { const e = document.querySelector('.modal claude-share'); e.style.cssText = 'display:none'; });
    await t.sleep(300);
    const r = await t.page.evaluate(() => [...document.querySelectorAll('.modal h3')].filter(e => e.textContent === '공유').map(e => e.hidden));
    if (r[0] !== true) throw new Error('heading still shown');
    return r;
  });
  await t.step('toggle refresh keeps working', async () => {
    await t.page.evaluate(() => { [...document.querySelectorAll('.modal button')].find(b => b.textContent === '켬').click(); });
    await t.sleep(200);
    return t.page.evaluate(() => ({ heads: [...document.querySelectorAll('.modal h3')].map(e => e.textContent + (e.hidden ? '(숨김)' : '')), modal: UI.stack.length }));
  });
  await t.done();
})();
