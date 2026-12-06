// Chạy: (trong thư mục hammyback) python3 -m http.server 8123 & node tests/cr1b.test.js [thư-mục-ảnh]
// Kiểm tra góp ý sau khi dùng thử: chip kỳ + khoảng ngày từng thẻ, bộ lọc Lịch sử, tên thẻ đầy đủ,
// nút ẩn số tiền, giữ vị trí cuộn ngành hàng, ô nhập 16px, phân loại giao dịch từ thông báo.
const { chromium } = require('playwright');
const assert = require('assert');
const path = require('path');
const BASE = 'http://localhost:8123/?mock=1&seed=1';
const SHOTS = process.argv[2];
let step = 0;
const log = (m) => console.log('✓ ' + (++step) + '. ' + m);

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 560 }, deviceScaleFactor: SHOTS ? 2 : 1, locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' || /Content Security Policy/i.test(m.text())) errors.push(m.text()); });
  const shot = (n) => SHOTS ? page.screenshot({ path: path.join(SHOTS, n + '.png') }) : null;
  const db = () => page.evaluate(() => JSON.parse(JSON.stringify(Object.values(window.HAMMY_MOCK.db.files)[0].sheets)));
  // Đóng băng "hôm nay" = 29/11/2026 để kỳ từng thẻ cố định
  await page.addInitScript(() => { const T = new Date(2026, 10, 29, 10, 0, 0).getTime(), D = Date; class FD extends D { constructor(...a) { super(...(a.length ? a : [T])); } static now() { return T; } } window.Date = FD; });
  await page.goto(BASE);
  await page.waitForSelector('nav.tabs:visible, [data-act="login"]');
  if (await page.locator('[data-act="login"]').count()) await page.click('[data-act="login"]');
  await page.waitForSelector('nav.tabs:visible');

  /* 1. Chip kỳ + sổ xuống có khoảng ngày từng thẻ */
  // Giống dữ liệu thật: giao dịch trải 12 tháng → menu có nhiều kỳ
  await page.evaluate(() => { const sh = Object.values(window.HAMMY_MOCK.db.files)[0].sheets; const tx = sh['Giao dịch'], cid = sh['Thẻ'][1][0];
    for (let m = 0; m < 12; m++) { const d = new Date(2025, 11 + m, 10); const iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-10'; tx.push(['tx-old-' + m, iso, cid, sh['Thẻ'][1][3], 'Siêu thị', 'Test', 100000, 0, '', iso + 'T10:00:00Z']); } });
  await page.click('#refresh'); await page.waitForTimeout(600);
  assert.equal(await page.locator('#ky').innerText(), 'Kỳ hiện tại');
  await page.click('#kyBtn');
  const cur = await page.locator('#kyMenu button').first().innerText();
  const cards = await db().then((s) => s['Thẻ'].slice(1).map((r) => ({ name: r[3], close: r[5] })));
  const range = (close, y, m) => { const dim = (yy, mm) => new Date(yy, mm + 1, 0).getDate(); const to = Math.min(close, dim(y, m)); const pm = m ? m - 1 : 11, py = m ? y : y - 1; const fromD = Math.min(close, dim(py, pm)) + 1; const f = fromD > dim(py, pm) ? '01/' + String(m + 1).padStart(2, '0') : String(fromD).padStart(2, '0') + '/' + String(pm + 1).padStart(2, '0'); return f + '–' + String(to).padStart(2, '0') + '/' + String(m + 1).padStart(2, '0'); };
  for (const c of cards) {
    const m = 29 > c.close ? 11 : 10; // hôm nay 29/11: thẻ chốt trước ngày 29 đã sang kỳ 12
    assert.ok(cur.includes(c.name) && cur.includes(range(c.close, 2026, m)), 'thiếu khoảng ngày kỳ hiện tại của ' + c.name + ' ' + range(c.close, 2026, m) + '\n' + cur);
  }
  await shot('cr1b-01-ky-menu');
  // Menu gọn: kỳ cũ chỉ 1 dòng, không liệt kê khoảng ngày; menu không bị chồng chữ
  assert.ok(await page.locator('#kyMenu button').count() >= 10, 'menu có nhiều kỳ');
  const k11 = page.locator('#kyMenu button[data-v="2026-11"]');
  assert.equal((await k11.innerText()).trim(), 'Kỳ 11/2026');
  const boxes = await page.locator('#kyMenu button').evaluateAll((bs) => bs.map((b) => { const r = b.getBoundingClientRect(); return [r.top, r.bottom, b.scrollHeight, b.clientHeight]; }));
  boxes.forEach((x, i) => { assert.ok(x[2] <= x[3] + 1, 'dòng ' + i + ' bị ép co (chữ chồng)'); if (i) assert.ok(x[0] >= boxes[i - 1][1] - 1, 'dòng ' + i + ' đè dòng trên'); });
  await page.keyboard.press('Escape');
  log('Chip "Kỳ hiện tại"; menu gọn: kỳ hiện tại có khoảng ngày từng thẻ, kỳ cũ 1 dòng; không chồng chữ');

  /* 2. Nút ẩn số tiền: có ở Tổng quan, Thẻ; ẩn ở Ghi giao dịch */
  await page.click('[data-tab="dash"]'); assert.ok(await page.locator('#hideBtn').isVisible());
  assert.match(await page.locator('.cardbox .sub').first().innerText(), /Kỳ \d{2}\/2026 \(\d{2}\/\d{2}–\d{2}\/\d{2}\)/);
  await page.click('[data-tab="cards"]'); assert.ok(await page.locator('#hideBtn').isVisible());
  await page.click('[data-tab="chat"]'); assert.ok(!(await page.locator('#hideBtn').isVisible()));
  log('Nút ẩn số tiền chỉ hiện ở Tổng quan và Thẻ; Tổng quan ghi khoảng ngày của kỳ');

  /* 3. Hàng ngành hàng giữ vị trí sau khi chọn */
  await page.click('[data-act="mode"][data-v="tx"]');
  const hs = page.locator('.hscroll[aria-label="Ngành hàng"]');
  await hs.evaluate((h) => { h.scrollLeft = 400; });
  await page.locator('[data-act="cat"][data-v="Bệnh viện"]').click();
  assert.ok(await hs.evaluate((h) => h.scrollLeft) > 200, 'hàng ngành bị bật về đầu');
  assert.equal(await page.locator('[data-act="cat"][data-v="Bệnh viện"]').getAttribute('aria-pressed'), 'true');
  for (const id of ['#amt', '#dt', '#mer']) assert.ok(parseFloat(await page.locator(id).evaluate((e) => getComputedStyle(e).fontSize)) >= 16, id + ' < 16px → iPhone tự phóng to');
  log('Chọn ngành xong hàng ngành giữ nguyên vị trí; ô số tiền / ngày / merchant ≥16px nên iPhone không tự phóng to');

  /* 4. Tên thẻ: ngân hàng có ≥2 thẻ thì hiện đủ tên */
  const chips = await page.locator('.cb.cardc .n').allInnerTexts();
  const byBank = {}; (await db())['Thẻ'].slice(1).forEach((r) => { (byBank[r[1]] = byBank[r[1]] || []).push(r[3]); });
  Object.entries(byBank).forEach(([bank, names]) => names.forEach((n) => assert.ok(chips.includes(names.length > 1 ? n : bank), 'chip ' + n)));
  log('Chip thẻ: ngân hàng 1 thẻ hiện tên ngân hàng, ngân hàng ≥2 thẻ hiện đủ tên thẻ (không cắt chữ)');

  /* 5. Bộ lọc Lịch sử */
  await page.click('[data-act="mode"][data-v="hist"]');
  const total = await page.locator('.hrow').count();
  assert.ok(total > 2);
  const firstCard = await page.locator('select[data-hf="card"] option').nth(1).getAttribute('value');
  await page.selectOption('select[data-hf="card"]', firstCard);
  const names = await db().then((s) => Object.fromEntries(s['Thẻ'].slice(1).map((r) => [r[0], r[3]])));
  const metas = await page.locator('.hrow .small.muted').allInnerTexts();
  assert.ok(metas.length > 0 && metas.length < total, 'lọc thẻ không giảm số dòng');
  assert.match(await page.locator('.hfilter + .row').innerText(), /giao dịch · tổng chi/);
  const cat = await page.locator('select[data-hf="cat"] option').nth(1).getAttribute('value');
  await page.selectOption('select[data-hf="cat"]', cat);
  const after = await page.locator('.hrow').count();
  const rows = (await db())['Giao dịch'].slice(1).filter((r) => r[8] !== 'Đã xoá' && r[2] === firstCard && r[4] === cat).length;
  assert.equal(after, Math.min(rows, 80));
  await shot('cr1b-02-loc-lich-su');
  await page.click('[data-act="hf-clear"]');
  assert.equal(await page.locator('.hrow').count(), total);
  log('Lịch sử: lọc theo thẻ, theo ngành, cả hai; hiện số giao dịch + tổng chi; "Bỏ lọc" trả về đủ (' + names[firstCard] + ')');

  /* 6. Phân loại giao dịch từ thông báo */
  await page.click('[data-act="mode"][data-v="tx"]');
  await page.click('[data-act="go-push"]');
  await page.waitForSelector('#imp');
  const prompt = await page.inputValue('#impPrompt');
  assert.match(prompt, /Ngày \(dd\/mm\/yyyy\) \| Ngân hàng \| Tên cửa hàng \| Số tiền/);
  assert.match(prompt, /29\/11\/2026/); assert.match(prompt, /KHÔNG ghi số thẻ hay 4 số cuối/);
  const s0 = await db(); const nTx = s0['Giao dịch'].length;
  // Một cửa hàng đã từng ghi trước đó → nhớ ngành
  const known = s0['Giao dịch'].slice(1).find((r) => r[5] && r[8] !== 'Đã xoá');
  const knownBank = s0['Thẻ'].slice(1).find((r) => r[0] === known[2])[1];
  const paste = [
    '```',
    '29/11/2026 | ' + knownBank + ' | ' + known[5] + ' | 77000',
    '29/11/2026 | Ngân hàng lạ | Circle K | 45000',
    '28/11/2026 | ' + knownBank + ' | Quán không tên ABC | 120000',
    '28/11/2026 | ' + knownBank + ' | Hoàn đơn Shopee | -50000',
    '28/11/2026 | X | 4111 1111 1111 1111 | 10000',
    '```'
  ].join('\n');
  await page.fill('#imp', paste);
  await page.click('[data-act="imp-parse"]');
  await page.waitForSelector('.pushrow');
  const pr = page.locator('.pushrow');
  assert.equal(await pr.count(), 4);
  assert.equal(await page.locator('.improw.bad').count(), 1, 'dòng có số thẻ bị chặn');
  assert.equal(await pr.nth(0).locator('select[data-pr$=".cat"]').inputValue(), known[4], 'nhớ ngành theo cửa hàng');
  assert.match(await pr.nth(0).innerText(), /lần trước/);
  assert.equal(await pr.nth(1).locator('select[data-pr$=".cat"]').inputValue(), 'CHTL', 'đoán Circle K = CHTL');
  assert.equal(await pr.nth(1).locator('select[data-pr$=".card"]').inputValue(), '', 'ngân hàng lạ → chưa chọn thẻ');
  assert.equal(await pr.nth(2).locator('select[data-pr$=".cat"]').inputValue(), '', 'không đoán được ngành');
  assert.match(await page.locator('.scroll').innerText(), /2 dòng chưa chọn thẻ hoặc ngành/);
  assert.match(await page.locator('[data-act="imp-save"]').innerText(), /Ghi 2 giao dịch/);
  await shot('cr1b-03-phan-loai');
  const firstId = await page.locator('select[data-pr="1.card"] option').nth(1).getAttribute('value');
  await page.selectOption('select[data-pr="1.card"]', firstId);
  await page.selectOption('select[data-pr="2.cat"]', 'Ăn uống');
  if (!(await page.locator('select[data-pr="2.card"]').inputValue())) await page.selectOption('select[data-pr="2.card"]', firstId);
  assert.match(await page.locator('[data-act="imp-save"]').innerText(), /Ghi 4 giao dịch/);
  await page.click('[data-act="imp-save"]');
  await page.waitForSelector('text=Ghi vào hết rồi nè bạn ơi!');
  const s1 = await db();
  assert.equal(s1['Giao dịch'].length, nTx + 4);
  const added = s1['Giao dịch'].slice(-4);
  assert.ok(added.some((r) => r[5] === 'Circle K' && r[4] === 'CHTL' && r[6] === 45000));
  assert.ok(added.some((r) => r[6] === -50000), 'hoàn đơn ghi số âm');
  assert.ok(added.every((r) => !/\d{4}\s?\d{4}/.test(r.join('|'))), 'không lưu số thẻ');
  log('Phân loại từ thông báo: prompt có ngày hôm nay, nhớ ngành theo cửa hàng cũ, đoán Circle K = CHTL, bắt chọn thẻ/ngành còn thiếu, chặn số thẻ, ghi đúng vào Sheet');

  /* 7. Tiếng Anh cho màn phân loại */
  const en = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'en-US' });
  const ep = await en.newPage(); ep.on('pageerror', (e) => errors.push(e.message));
  await ep.goto(BASE); await ep.waitForSelector('nav.tabs:visible');
  await ep.click('[data-tab="chat"]'); await ep.click('[data-act="go-push"]');
  assert.match(await ep.locator('.scroll').innerText(), /Sort transactions from notifications[\s\S]*Paste what the AI returns/);
  assert.match(await ep.inputValue('#impPrompt'), /Date \(dd\/mm\/yyyy\) \| Bank \| Merchant \| Amount/);
  await en.close();
  log('Màn phân loại có đủ tiếng Anh');

  {
  /* 7b. Sửa giao dịch đã nhập + lọc theo ngày (hôm nay giả lập = 29/11/2026) */
  await page.goto(BASE); await page.waitForSelector('nav.tabs:visible');
  await page.click('[data-tab="chat"]'); await page.click('[data-act="mode"][data-v="hist"]');
  const live = () => db().then((x) => x['Giao dịch'].slice(1).filter((r) => r[8] !== 'Đã xoá'));
  const inR = (rows, f, t) => rows.filter((r) => r[1] >= f && r[1] <= t).length;
  const cnt = () => page.locator('.hrow').count();
  for (const [k, f, t] of [['today', '2026-11-29', '2026-11-29'], ['yday', '2026-11-28', '2026-11-28'], ['7d', '2026-11-23', '2026-11-29'], ['month', '2026-11-01', '2026-11-30'], ['lastmonth', '2026-10-01', '2026-10-31']]) {
    await page.selectOption('select[data-hf="date"]', k);
    const want = Math.min(80, inR(await live(), f, t));
    assert.equal(want ? await cnt() : 0, want, 'lọc ' + k);
  }
  await page.selectOption('select[data-hf="date"]', 'range');
  await page.fill('input[data-hfd="from"]', '2026-11-20'); await page.locator('input[data-hfd="from"]').dispatchEvent('change');
  await page.fill('input[data-hfd="to"]', '2026-11-25'); await page.locator('input[data-hfd="to"]').dispatchEvent('change');
  assert.equal(await cnt(), Math.min(80, inR(await live(), '2026-11-20', '2026-11-25')), 'lọc khoảng ngày');
  await shot('cr1b-05-loc-ngay');
  await page.click('[data-act="hf-clear"]');
  // Sửa giao dịch đầu tiên
  const editId = await page.locator('[data-act="h-edit"]').first().getAttribute('data-id');
  const origRow = (await db())['Giao dịch'].find((r) => r[0] === editId);
  await page.locator('[data-act="h-edit"]').first().click();
  await page.waitForSelector('.hedit');
  await page.fill('.hedit input[data-he="merchant"]', '4111 1111 1111 1111');
  await page.click('[data-act="h-edit-save"]');
  assert.match(await page.locator('.hedit .err').innerText(), /số thẻ/, 'chặn số thẻ khi sửa');
  await page.fill('.hedit input[data-he="merchant"]', 'Én Pizza');
  await page.fill('.hedit input[data-he="amount"]', '1104394');
  await page.selectOption('.hedit select[data-he="cat"]', 'Ăn uống');
  await page.fill('.hedit input[data-he="date"]', '2026-11-28'); await page.locator('.hedit input[data-he="date"]').dispatchEvent('change');
  await shot('cr1b-06-sua-giao-dich');
  await page.click('[data-act="h-edit-save"]');
  await page.waitForSelector('text=Đã sửa giao dịch');
  const waitRow = (amt) => page.waitForFunction(([id, a]) => { const r = Object.values(window.HAMMY_MOCK.db.files)[0].sheets['Giao dịch'].find((x) => x[0] === id); return r && r[6] === a; }, [editId, amt]);
  await waitRow(1104394);
  let erow = (await db())['Giao dịch'].find((r) => r[0] === editId);
  assert.deepEqual([erow[1], erow[4], erow[5], erow[6]], ['2026-11-28', 'Ăn uống', 'Én Pizza', 1104394]);
  assert.equal(erow[9], origRow[9], 'giữ thời điểm tạo'); assert.equal(erow[2], origRow[2], 'giữ thẻ');
  // Đổi thẻ + đánh dấu hoàn đơn
  const ed = page.locator('[data-act="h-edit"][data-id="' + editId + '"]'); await ed.click(); await page.waitForSelector('.hedit');
  const other = await page.locator('.hedit select[data-he="cardId"] option').evaluateAll((os, cur) => os.map((o) => o.value).find((v) => v !== cur), origRow[2]);
  await page.selectOption('.hedit select[data-he="cardId"]', other);
  await page.check('.hedit input[data-he-refund]');
  await page.click('[data-act="h-edit-save"]'); await waitRow(-1104394);
  erow = (await db())['Giao dịch'].find((r) => r[0] === editId);
  const cardNames = Object.fromEntries((await db())['Thẻ'].slice(1).map((r) => [r[0], r[3]]));
  assert.deepEqual([erow[2], erow[3], erow[6]], [other, cardNames[other], -1104394], 'đổi thẻ cập nhật cả Mã thẻ + Tên thẻ; hoàn đơn ghi số âm');
  // Huỷ không đổi gì
  await ed.click(); await page.fill('.hedit input[data-he="amount"]', '5'); await page.click('.hedit [data-act="h-cancel"]');
  assert.equal((await db())['Giao dịch'].find((r) => r[0] === editId)[6], -1104394);
  log('Lịch sử: lọc theo ngày (hôm nay / hôm qua / 7 ngày / tháng này / tháng trước / khoảng ngày); Sửa giao dịch ghi đúng dòng (ngày, số tiền, thẻ, ngành, cửa hàng, hoàn đơn), chặn số thẻ, Huỷ không đổi gì');

  }
  /* 8. Nút Quay lại góc trái trên + vuốt/nút Back */
  await page.goto(BASE); await page.waitForSelector('nav.tabs:visible');
  for (const tab of ['dash', 'chat', 'cards']) { await page.click('[data-tab="' + tab + '"]'); assert.ok(!(await page.locator('#backBtn').isVisible()), 'tab chính không có Quay lại'); }
  await page.click('[data-act="card-edit"].editbtn'); await page.waitForSelector('.setupcard');
  assert.ok(await page.locator('#backBtn').isVisible());
  assert.equal(await page.locator('#title').innerText(), 'Sửa thẻ');
  const bb = await page.locator('#backBtn').boundingBox(), lg = await page.locator('#logo').boundingBox();
  assert.ok(bb.x < 40 && lg.x > 200, 'Quay lại bên trái, logo + tên màn bên phải');
  await page.click('#backBtn'); await page.waitForSelector('nav.tabs:visible');
  assert.equal(await page.locator('.sheet').count(), 0, 'không sửa gì thì quay lại luôn');
  // Có thay đổi → hỏi
  await page.click('[data-act="card-edit"].editbtn'); await page.waitForSelector('.setupcard');
  const before = (await db())['Thẻ'][1][6];
  await page.fill('#f-0-dueDay', '9');
  await page.click('#backBtn');
  await page.waitForSelector('.sheet'); assert.match(await page.locator('.sheet').innerText(), /Bỏ thay đổi chưa lưu\?/);
  await shot('cr1b-04-hoi-bo-thay-doi');
  await page.click('.sheet [data-act="back-stay"]');
  assert.equal(await page.inputValue('#f-0-dueDay'), '9', 'Ở lại giữ nguyên chỗ đang sửa');
  await page.click('#backBtn'); await page.click('.sheet [data-act="back-discard"]');
  await page.waitForSelector('nav.tabs:visible');
  assert.equal((await db())['Thẻ'][1][6], before, 'Bỏ thay đổi thì Sheet không đổi');
  // Vuốt mép trái / nút Back của trình duyệt
  await page.click('[data-tab="chat"]'); await page.click('[data-act="mode"][data-v="tx"]'); await page.click('[data-act="go-push"]'); await page.waitForSelector('#imp');
  assert.equal(await page.locator('#title').innerText(), 'Phân loại giao dịch');
  await page.goBack(); await page.waitForSelector('nav.tabs:visible');
  await page.click('[data-act="go-push"]'); await page.waitForSelector('#imp'); await page.fill('#imp', '01/12/2026 | VPBank | Grab | 14000');
  await page.goBack(); await page.waitForSelector('.sheet');
  await page.click('.sheet [data-act="back-discard"]'); await page.waitForSelector('nav.tabs:visible');
  await page.click('[data-act="go-import"]').catch(async () => { await page.click('[data-act="mode"][data-v="hist"]'); await page.click('[data-act="go-import"]'); });
  await page.waitForSelector('#imp'); await page.click('#backBtn'); await page.waitForSelector('nav.tabs:visible');
  // Lần đầu tạo sổ: bước 1 không có Quay lại, bước 2 quay về bước 1
  const np = await ctx.newPage(); await np.goto('http://localhost:8123/?mock=1'); await np.waitForSelector('#f-0-bank');
  assert.ok(!(await np.locator('#backBtn').isVisible()));
  await np.fill('#f-0-bank', 'Woori'); await np.fill('#f-0-type', 'Hype Point'); await np.fill('#f-0-closeDay', '1'); await np.fill('#f-0-dueDay', '25');
  await np.click('[data-act="su-next"]'); await np.waitForSelector('text=Chi tiết hoàn tiền');
  assert.ok(await np.locator('#backBtn').isVisible());
  await np.click('#backBtn'); await np.waitForSelector('#f-0-bank');
  assert.equal(await np.inputValue('#f-0-bank'), 'Woori', 'quay về bước 1 giữ thông tin');
  assert.ok(!(await np.locator('#backBtn').isVisible()));
  await np.close();
  log('Quay lại: chỉ ở màn phụ, nút trái + logo/tên màn bên phải; hỏi khi có thay đổi chưa lưu; vuốt/nút Back cũng quay lại; lần đầu tạo sổ bước 2 → bước 1');

  assert.deepEqual(errors, []);
  log('Không lỗi JavaScript, không vi phạm CSP');
  await browser.close();
  console.log('\nTất cả ' + step + ' bước góp ý đều qua.');
})().catch((e) => { console.error('✗', e.message || e); process.exit(1); });
