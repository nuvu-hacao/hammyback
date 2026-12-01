// Chạy: node tests/presets.test.js — kiểm tra presets.js đúng cấu trúc app cần
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const window = {};
new Function('window', fs.readFileSync(path.join(root, 'presets.js'), 'utf8'))(window);
const P = window.HB_PRESETS;
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const CATS = JSON.parse(app.match(/var CATS = (\[[^\]]+\]);/)[1].replace(/'/g, '"'));
const LIM = { bank: 25, type: 25, note: 200, group: 40, cat: 30 };
const fold = (x) => String(x || '').toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
let n = 0;
const ok = (m) => { n++; console.log('✓ ' + m); };

assert.ok(P && Array.isArray(P.list) && P.list.length >= 50, 'có ít nhất 50 preset');
assert.match(P.updated, /^\d{2}\/\d{4}$/);
ok(P.list.length + ' preset, cập nhật ' + P.updated);

const seen = new Set();
P.list.forEach((p) => {
  const k = fold(p.bank) + '|' + fold(p.type);
  assert.ok(!seen.has(k), 'trùng preset ' + k); seen.add(k);
  assert.ok(p.bank.length <= LIM.bank && p.type.length <= LIM.type, 'tên quá dài: ' + k);
  assert.ok(!/,/.test(p.bank + p.type), 'tên có dấu phẩy: ' + k);
  assert.ok((p.note || '').length <= LIM.note, 'ghi chú quá 200 ký tự: ' + k);
  assert.ok(p.noteEn && p.noteEn.length <= LIM.note && !/[ạảãầấậẩẫằắặẳẵẹẻẽềếệểễịỉĩọỏõồốộổỗờớợởỡụủũừứựửữỳýỵỷỹ]/.test(p.noteEn.replace(/LƯƠNG\+|Sống số|Xanh SM|Sổ thẻ hoàn tiền/g, '')), 'thiếu/ sai ghi chú tiếng Anh: ' + k);
  assert.ok(Array.isArray(p.groupsEn) && p.groupsEn.length === p.groups.length && p.groupsEn.every((x) => x && x.length <= LIM.group), 'tên nhóm tiếng Anh: ' + k);
  assert.ok(p.periodEn, 'thiếu thời gian hiệu lực tiếng Anh: ' + k);
  assert.ok(['PDF', 'WEB'].includes(p.src), 'thiếu nguồn: ' + k);
  assert.match(p.color, /^#[0-9A-F]{6}$/i);
  ['cap', 'minSpend', 'other', 'target'].forEach((f) => assert.ok(typeof p[f] === 'number' && p[f] >= 0, f + ' sai: ' + k));
  assert.ok(p.other < 100);
  (p.tiers || []).forEach((t) => assert.ok(t.length === 2 && t[0] > 0 && t[1] > 0, 'bậc cap tổng sai: ' + k));
  const used = new Set(), names = new Set();
  p.groups.forEach((g) => {
    assert.ok(g[0] && g[0].length <= LIM.group, 'tên nhóm: ' + k);
    assert.ok(!names.has(fold(g[0])), 'trùng tên nhóm: ' + k); names.add(fold(g[0]));
    assert.ok(g[1] > 0 && g[1] <= 50, 'tỷ lệ nhóm: ' + k + ' ' + g[0]);
    assert.ok(g[2] >= 0);
    const cats = g[3].split(/\s*,\s*/);
    assert.ok(cats.length > 0);
    cats.forEach((c) => {
      assert.ok(c.length <= LIM.cat, 'danh mục dài: ' + c);
      assert.ok(c !== 'Khác', 'không dùng "Khác" trong nhóm: ' + k);
      assert.ok(!used.has(c), 'một ngành nằm ở 2 nhóm: ' + k + ' / ' + c); used.add(c);
    });
    (g[4] || []).forEach((t) => assert.ok(t.length === 3 && t[0] > 0 && t[1] > 0, 'bậc nhóm sai: ' + k));
  });
});
ok('Tên, độ dài, tỷ lệ, cap, bậc, ngành đều hợp lệ; không ngành nào nằm 2 nhóm cùng thẻ; có đủ bản tiếng Anh');

const custom = new Set();
P.list.forEach((p) => p.groups.forEach((g) => g[3].split(/\s*,\s*/).forEach((c) => { if (!CATS.includes(c)) custom.add(c); })));
assert.ok(custom.size <= 8, 'quá nhiều ngành tự đặt: ' + [...custom]);
ok('Ngành ngoài danh sách sẵn có chỉ ' + custom.size + ': ' + [...custom].join(', '));

const txt = fs.readFileSync(path.join(root, 'presets.js'), 'utf8');
assert.ok(!/@gmail|docs\.google\.com\/spreadsheets|\b\d{12,19}\b/.test(txt), 'không chứa email, link Sheet, số thẻ');
ok('Không chứa email, link Google Sheet hay dãy số giống số thẻ');

console.log('\nTất cả ' + n + ' nhóm kiểm tra preset đều qua.');
