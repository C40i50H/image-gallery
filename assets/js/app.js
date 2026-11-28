/* ===========================================================
   方案 A · 交互逻辑（零依赖）
   下拉框选图 / 左右箭头 / 键盘 / 滑动 / 缩略图条
   URL 用 ?i=2 记录当前张，可分享
   =========================================================== */
(function () {
  'use strict';

  var state = { list: [], index: 0, pending: 0 };
  var el = {};

  function $(id) { return document.getElementById(id); }

  function formatBytes(n) {
    if (!n) return '';
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(n < 10240 ? 1 : 0) + ' KB';
    return (n / 1048576).toFixed(1) + ' MB';
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  document.addEventListener('DOMContentLoaded', init);

  function init() {
    ['picker', 'photo', 'spinner', 'prev', 'next', 'strip',
     'photoTitle', 'photoMeta', 'counter'].forEach(function (id) { el[id] = $(id); });

    loadManifest().then(function (data) {
      state.list = (data.images || []).slice();
      if (!state.list.length) { el.photoTitle.textContent = '图库为空'; return; }

      buildPicker();
      buildStrip();

      var start = readStartIndex();
      show(start, true);
      bind();
    }).catch(function (err) {
      el.photoTitle.textContent = '清单加载失败：' + err.message;
      console.error(err);
    });
  }

  function loadManifest() {
    if (window.GALLERY && window.GALLERY.images) return Promise.resolve(window.GALLERY);
    return fetch('data/images.json', { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }

  function readStartIndex() {
    var q = new URLSearchParams(location.search);
    var raw = q.get('i') || q.get('img');
    if (!raw) return 0;
    var n = parseInt(raw, 10);
    if (!isNaN(n) && n >= 1 && n <= state.list.length) return n - 1;
    var k = state.list.findIndex(function (it) { return it.slug === raw || it.id === raw; });
    return k >= 0 ? k : 0;
  }

  /* ---------------- 构建控件 ---------------- */
  function buildPicker() {
    el.picker.innerHTML = state.list.map(function (img, i) {
      var label = (i + 1) + '. ' + (img.title || '未命名');
      return '<option value="' + i + '">' + escapeHtml(label) + '</option>';
    }).join('');
  }

  function buildStrip() {
    el.strip.innerHTML = state.list.map(function (img, i) {
      var title = escapeHtml(img.title || ('图片 ' + (i + 1)));
      return '' +
        '<button class="thumb" type="button" data-index="' + i + '" aria-current="false" ' +
                'aria-label="第 ' + (i + 1) + ' 张：' + title + '">' +
          '<img src="' + escapeHtml(img.thumb || img.src) + '" alt="" loading="lazy" decoding="async">' +
          '<span class="no">' + (i + 1) + '</span>' +
        '</button>';
    }).join('');
  }

  /* ---------------- 展示 ---------------- */
  function show(index, immediate) {
    if (index < 0 || index >= state.list.length) return;
    state.index = index;
    var img = state.list[index];

    el.picker.value = String(index);
    el.counter.textContent = (index + 1) + ' / ' + state.list.length;
    el.photoTitle.textContent = img.title || '未命名';
    el.photoMeta.textContent = [
      (img.width || '?') + ' × ' + (img.height || '?'),
      formatBytes(img.bytes),
      img.group || ''
    ].filter(Boolean).join(' · ');

    el.prev.disabled = false;
    el.next.disabled = false;

    // 缩略图高亮
    Array.prototype.forEach.call(el.strip.children, function (node, i) {
      node.setAttribute('aria-current', i === index ? 'true' : 'false');
    });
    var active = el.strip.children[index];
    if (active && active.scrollIntoView) {
      active.scrollIntoView({ block: 'nearest', inline: 'center', behavior: immediate ? 'auto' : 'smooth' });
    }

    syncUrl(img, index + 1);
    loadImage(img, immediate);

    // 预取相邻
    [-1, 1].forEach(function (d) {
      var n = state.list[index + d];
      if (n) { var p = new Image(); p.src = n.src; }
    });
  }

  function loadImage(img, immediate) {
    var token = ++state.pending;
    el.spinner.classList.add('on');
    el.photo.classList.remove('ready');

    var pre = new Image();
    pre.onload = function () {
      if (token !== state.pending) return;
      el.photo.src = img.src;
      el.photo.alt = img.title || '';
      el.spinner.classList.remove('on');
      // 下一帧再加 class，保证过渡生效
      requestAnimationFrame(function () { el.photo.classList.add('ready'); });
    };
    pre.onerror = function () {
      if (token !== state.pending) return;
      el.spinner.classList.remove('on');
      el.photoTitle.textContent = '这张图加载失败';
    };
    pre.src = img.src;

    if (immediate && pre.complete && pre.naturalWidth) pre.onload();
  }

  function step(delta) {
    var n = state.list.length;
    if (!n) return;
    show((state.index + delta + n) % n, false);
  }

  function syncUrl(img, humanNo) {
    var q = new URLSearchParams(location.search);
    q.set('i', String(humanNo));
    q.delete('img');
    history.replaceState(null, '', location.pathname + '?' + q.toString());
    document.title = (img.title || '图片') + ' · 图片浏览';
  }

  /* ---------------- 事件 ---------------- */
  function bind() {
    el.picker.addEventListener('change', function () {
      show(parseInt(el.picker.value, 10) || 0, false);
    });

    el.prev.addEventListener('click', function () { step(-1); });
    el.next.addEventListener('click', function () { step(1); });

    el.strip.addEventListener('click', function (e) {
      var btn = e.target.closest('.thumb');
      if (btn) show(parseInt(btn.dataset.index, 10) || 0, false);
    });

    document.addEventListener('keydown', function (e) {
      if (e.target.tagName === 'SELECT') return;   // 下拉框里用方向键选值时不要抢
      if (e.key === 'ArrowLeft') { step(-1); e.preventDefault(); }
      else if (e.key === 'ArrowRight') { step(1); e.preventDefault(); }
      else if (e.key === 'Home') { show(0, false); e.preventDefault(); }
      else if (e.key === 'End') { show(state.list.length - 1, false); e.preventDefault(); }
    });

    // 手机左右滑动
    var start = null;
    var frame = document.querySelector('.frame');
    frame.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) return;
      start = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }, { passive: true });
    frame.addEventListener('touchend', function (e) {
      if (!start) return;
      var t = e.changedTouches[0];
      var dx = t.clientX - start.x, dy = t.clientY - start.y;
      start = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) step(dx < 0 ? 1 : -1);
    }, { passive: true });
  }
})();
