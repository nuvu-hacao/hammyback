/* Giao diện sáng/tối của HammyBack. Chạy trong <head> trước khi vẽ trang để không chớp nền sáng.
   Lựa chọn của người dùng (auto | light | dark) chỉ lưu trên máy này: localStorage "hb.theme". */
(function () {
  var KEY = 'hb.theme', mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function pref() { try { var v = localStorage.getItem(KEY); return v === 'light' || v === 'dark' ? v : 'auto'; } catch (e) { return 'auto'; } }
  function isDark() { var p = pref(); return p === 'dark' || (p === 'auto' && !!(mq && mq.matches)); }
  function apply() {
    var d = isDark(), root = document.documentElement;
    root.setAttribute('data-theme', d ? 'dark' : 'light');
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', d ? '#1E1510' : '#FFF6D6');
  }
  window.HBTheme = {
    get: pref, isDark: isDark, apply: apply,
    set: function (v) { try { if (v === 'light' || v === 'dark') localStorage.setItem(KEY, v); else localStorage.removeItem(KEY); } catch (e) { /* trình duyệt chặn lưu: vẫn đổi cho phiên này */ } apply(); }
  };
  apply();
  if (mq) { if (mq.addEventListener) mq.addEventListener('change', apply); else if (mq.addListener) mq.addListener(apply); }
})();
