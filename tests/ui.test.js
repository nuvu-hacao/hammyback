// Chạy: (trong thư mục hammyback) python3 -m http.server 8123 & node tests/ui.test.js [thư-mục-ảnh]
// Kiểm tra: bản tiếng Anh, chuyển ngôn ngữ, chế độ tối, nhắc thanh toán qua Lịch.
const { chromium } = require('playwright');
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const BASE = 'http://localhost:8123/';
const SHOTS = process.argv[2];
let step = 0;
const log = (m) => console.log('✓ ' + (++step) + '. ' + m);
const VN = /[ạảãầấậẩẫằắặẳẵẹẻẽềếệểễịỉĩọỏõồốộổỗờớợởỡụủũừứựửữỳýỵỷỹđĐ]/;

// Chế độ thử tự đăng nhập; nếu đang ở màn đăng nhập thì bấm đăng nhập.
async function enter(page) {
  await page.waitForSelector('nav.tabs:visible, [data-act="login"]');
  if (await page.locator('[data-act="login"]').count()) await page.click('[data-act="login"]');
  await page.waitForSelector('nav.tabs:visible');
}
// Chữ tiếng Việt còn sót trên màn hình, trừ dữ liệu người dùng (tên thẻ, ngành tự đặt, cửa hàng, ghi chú thẻ).
async function leftovers(page) {
  return page.evaluate((src) => {
    const re = new RegExp(src);
    const skip = (el) => el.closest('.note, .cc, .mini, .cb .n, .name, .cardhead b, .hrow b, #today, [data-act="det"], select[data-det], [lang]');
    const out = [];
    const w = document.createTreeWalker(document.querySelector('#app'), NodeFilter.SHOW_TEXT);
    while (w.nextNode()) {
      const n = w.currentNode, t = n.textContent.trim(), el = n.parentElement;
      if (!t || !el || el.closest('[hidden]') || !el.getClientRects().length || skip(el)) continue;
      if (re.test(t)) out.push(t.slice(0, 60));
    }
    return out;
  }, VN.source);
}

(async () => {
  const browser = await chromium.launch();
  const errors = [];

  /* 1. Điện thoại tiếng Anh → tự hiện tiếng Anh */
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: SHOTS ? 2 : 1, locale: 'en-US', timezoneId: 'Asia/Ho_Chi_Minh' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' || /Content Security Policy/i.test(m.text())) errors.push(m.text()); });
  await page.goto(BASE + '?mock=1&seed=1');
  await enter(page);
  assert.equal(await page.evaluate(() => document.documentElement.lang), 'en');
  await page.click('[data-tab="cards"]'); await page.click('[data-act="logout"]');
  await page.waitForSelector('[data-act="login"]');
  assert.match(await page.locator('.state').innerText(), /Hi, I am Hammy!/);
  assert.match(await page.locator('.privacy a').getAttribute('href'), /privacy-en\.html/);
  assert.equal(await page.locator('[data-tab="chat"] span').innerText(), 'Add spending');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'en-01-login.png') });
  await enter(page);
  log('Điện thoại tiếng Anh → màn đăng nhập, tab, link quyền riêng tư đều tiếng Anh');

  /* 2. Các màn chính không còn chữ tiếng Việt (trừ dữ liệu người dùng) */
  for (const [tab, name] of [['dash', 'overview'], ['chat', 'add'], ['cards', 'cards']]) {
    await page.click('[data-tab="' + tab + '"]'); await page.waitForTimeout(250);
    if (tab === 'dash') { await page.click('.todohead').catch(() => {}); await page.click('[data-act="dv"][data-v="cat"]'); await page.waitForTimeout(150); }
    if (tab === 'chat') { await page.locator('.cb').first().click(); await page.fill('#amt', '250000'); await page.waitForTimeout(150); }
    const left = await leftovers(page);
    assert.deepEqual(left, [], 'còn chữ tiếng Việt ở tab ' + tab + ': ' + left.join(' | '));
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'en-0' + (step + 1) + '-' + name + '.png') });
    if (tab === 'dash') await page.click('[data-act="dv"][data-v="card"]');
  }
  await page.click('[data-tab="chat"]'); await page.click('[data-act="mode"][data-v="hist"]'); await page.waitForTimeout(150);
  assert.deepEqual(await leftovers(page), []);
  assert.match(await page.locator('.chatwrap').innerText(), /History/);
  await page.click('[data-tab="cards"]'); await page.click('[data-act="card-add"]'); await page.waitForSelector('.setupcard');
  await page.fill('#f-0-bank', 'VPBank'); await page.fill('#f-0-type', 'StepUp'); await page.fill('#f-0-closeDay', '20'); await page.fill('#f-0-dueDay', '5');
  await page.click('[data-act="su-fill"]'); await page.waitForTimeout(150);
  assert.deepEqual(await leftovers(page), [], 'màn thêm thẻ');
  assert.match(await page.locator('.rules .note').first().innerText(), /Terms updated 11\/2026 · from the bank terms document · 21\/11\/2025/);
  assert.equal(await page.inputValue('#p-0-g-0-name'), 'Online', 'tên nhóm preset tiếng Anh');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'en-05-add-card.png'), fullPage: false });
  await page.click('[data-act="su-cancel"]');
  await page.click('[data-tab="cards"]'); await page.click('[data-act="go-import"]'); await page.waitForSelector('#imp');
  await page.fill('#imp', '05/11/2026 | Woori Hype Point | Dining | Pho 24 | 120000\n1/1/2020 | ? | ? | x | abc');
  await page.click('[data-act="imp-parse"]'); await page.waitForTimeout(200);
  assert.deepEqual(await leftovers(page), [], 'màn nhập giao dịch cũ');
  const prompt = await page.inputValue('#impPrompt');
  assert.match(prompt, /Category: pick exactly one of: .*Dining/); assert.ok(!/[ạảãầấậẩẫằắặẳẵẹẻẽềếệểễịỉĩọỏõồốộổỗờớợởỡụủũừứựửữỳýỵỷỹ]/.test(prompt.replace(/Woori Hype Point|Shinhan Supreme|VPBank StepUp|Home Credit Sống số|Sống số/g, '')), 'prompt tiếng Anh');
  assert.match(await page.locator('.improw').first().innerText(), /Dining|Ăn uống/);
  await page.click('[data-act="imp-back"]').catch(() => {});
  log('Tổng quan, Ghi giao dịch, Lịch sử, Thẻ, Thêm thẻ, Nhập giao dịch cũ: không sót chữ tiếng Việt; ngành hàng hiện tên tiếng Anh');

  /* 3. Ghi giao dịch bằng tiếng Anh vẫn lưu ngành hàng tiếng Việt vào Sheet */
  await page.goto(BASE + '?mock=1&seed=1'); await enter(page); // thoát màn nhập giao dịch cũ
  await page.click('[data-tab="chat"]'); await page.click('[data-act="mode"][data-v="tx"]');
  await page.click('[data-act="cat"][data-v="Siêu thị"]');
  assert.equal((await page.locator('[data-act="cat"][data-v="Siêu thị"]').innerText()).trim(), 'Supermarket');
  await page.locator('.cb.cardc').first().click();
  await page.fill('#amt', '123000'); await page.click('.send');
  await page.waitForSelector('text=Saved to Google Sheet');
  const sheets = await page.evaluate(() => { const f = Object.values(window.HAMMY_MOCK.db.files)[0]; return JSON.parse(JSON.stringify(f.sheets)); });
  assert.deepEqual(sheets['Giao dịch'][0].slice(0, 5), ['Mã giao dịch', 'Ngày', 'Mã thẻ', 'Thẻ', 'Ngành hàng'], 'tiêu đề Sheet giữ tiếng Việt');
  assert.ok(sheets['Giao dịch'].some((r) => r[4] === 'Siêu thị' && r[6] === 123000), 'Sheet vẫn lưu "Siêu thị"');
  log('Ghi giao dịch ở bản tiếng Anh: màn hình "Supermarket", Sheet vẫn lưu "Siêu thị"');

  /* 4. Chuyển ngôn ngữ trong tab Cards → tải lại → tiếng Việt */
  await page.click('[data-tab="cards"]');
  await page.click('[data-act="lang"][data-v="vi"]');
  await page.waitForLoadState('load');
  await enter(page);
  assert.equal(await page.evaluate(() => document.documentElement.lang), 'vi');
  assert.equal(await page.locator('[data-tab="chat"] span').innerText(), 'Ghi giao dịch');
  assert.equal(await page.evaluate(() => localStorage.getItem('hb.lang')), 'vi');
  await page.click('[data-tab="cards"]');
  await page.click('[data-act="lang"][data-v="en"]');
  await page.waitForLoadState('load'); await enter(page);
  assert.equal(await page.evaluate(() => document.documentElement.lang), 'en');
  log('Chọn ngôn ngữ trong tab Thẻ: lưu trên máy, tải lại đúng ngôn ngữ (vi ↔ en)');

  /* 5. Chế độ tối: Tự động theo máy, chọn Tối/Sáng, giữ sau khi tải lại */
  const dctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'vi-VN', colorScheme: 'dark' });
  const dp = await dctx.newPage(); dp.on('pageerror', (e) => errors.push(e.message));
  await dp.goto(BASE + '?mock=1&seed=1');
  assert.equal(await dp.evaluate(() => document.documentElement.dataset.theme), 'dark', 'máy tối → app tối');
  assert.equal(await dp.evaluate(() => getComputedStyle(document.body).backgroundColor), 'rgb(30, 21, 16)');
  assert.equal(await dp.evaluate(() => document.querySelector('meta[name="theme-color"]').content), '#1E1510');
  await enter(dp); await dp.click('[data-tab="cards"]');
  await dp.click('[data-act="theme"][data-v="light"]');
  assert.equal(await dp.evaluate(() => document.documentElement.dataset.theme), 'light');
  await dp.reload(); await dp.waitForLoadState('load');
  assert.equal(await dp.evaluate(() => document.documentElement.dataset.theme), 'light', 'giữ lựa chọn Sáng sau khi tải lại');
  await enter(dp); await dp.click('[data-tab="cards"]');
  await dp.click('[data-act="theme"][data-v="auto"]');
  assert.equal(await dp.evaluate(() => document.documentElement.dataset.theme), 'dark');
  assert.equal(await dp.evaluate(() => localStorage.getItem('hb.theme')), null);
  await dp.emulateMedia({ colorScheme: 'light' });
  await dp.waitForFunction(() => document.documentElement.dataset.theme === 'light', null, { timeout: 3000 }); // Tự động đổi theo máy ngay
  await dctx.close();
  log('Chế độ tối: Tự động theo máy (đổi ngay khi máy đổi), chọn Sáng/Tối giữ sau khi tải lại');

  /* 6. Lời nhắc: link mở thẳng đúng màn, không chứa dữ liệu cá nhân */
  await page.click('[data-tab="cards"]');
  await page.click('[data-act="remind"]');
  assert.equal(await page.locator('#lk-today').innerText(), BASE + '?go=today');
  assert.equal(await page.locator('[data-act="copy-link"]').count(), 1, 'chỉ 1 lời nhắc');
  assert.match(await page.locator('.remind').innerText(), /one reminder at 9 pm every day[\s\S]*Tuesday and Friday[\s\S]*Google Keep/);
  assert.ok(!/calendar\.google|\.ics/.test(await page.locator('.remind').innerHTML()), 'không còn Lịch');
  if (SHOTS) { await page.locator('.remind').scrollIntoViewIfNeeded(); await page.screenshot({ path: path.join(SHOTS, 'en-06-reminder.png') }); }
  // ?go=today: thứ 3 & 6 → Tổng quan (mở sẵn việc cần để ý), ngày khác → màn phân loại
  for (const [day, sel] of [[new Date(2026, 11, 1), '.hero'], [new Date(2026, 11, 4), '.hero'], [new Date(2026, 11, 2), '#impPrompt'], [new Date(2026, 11, 6), '#impPrompt']]) {
    const lp = await ctx.newPage(); lp.on('pageerror', (e) => errors.push(e.message));
    await lp.addInitScript((t) => { const D = Date; class FD extends D { constructor(...a) { super(...(a.length ? a : [t])); } static now() { return t; } } window.Date = FD; }, Date.UTC(day.getFullYear(), day.getMonth(), day.getDate(), 12)); // 19:00 giờ VN, cùng ngày
    await lp.goto(BASE + '?mock=1&seed=1&go=today'); await lp.waitForSelector(sel, { state: 'attached' });
    if (sel === '.hero' && await lp.locator('.todohead').count()) assert.equal(await lp.locator('.todohead').getAttribute('aria-expanded'), 'true');
    assert.ok(!/go=/.test(lp.url()), 'xoá ?go= khỏi thanh địa chỉ');
    await lp.close();
  }
  log('Lời nhắc: 1 link mỗi tối; thứ 3 & 6 mở Tổng quan (việc cần để ý), ngày khác mở màn phân loại; không còn Lịch');

  /* 7. Không lỗi JS, không vi phạm CSP */
  assert.deepEqual(errors, []);
  log('Không lỗi JavaScript, không vi phạm CSP');

  await browser.close();
  console.log('\nTất cả ' + step + ' bước giao diện đều qua.');
})().catch((e) => { console.error('✗', e.message || e); process.exit(1); });
