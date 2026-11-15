/* ==========================================================================
   ui.js — 共享组件与工具
   图标（内联 Lucide 风格 SVG）、弹窗、Toast、表单、CRUD 页面骨架
   页面不得自造颜色/字号，只能复用这里的样式类与工具函数。
   ========================================================================== */
(function () {
  var ICONS = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    home: '<path d="M3 10.6 12 3l9 7.6"/><path d="M5.4 9.4V21h13.2V9.4"/><path d="M9.6 21v-6.2h4.8V21"/>',
    kanban: '<rect x="3" y="4" width="5" height="9" rx="1.2"/><rect x="9.5" y="4" width="5" height="13" rx="1.2"/><rect x="16" y="4" width="5" height="6" rx="1.2"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>',
    'calendar-days': '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 17.5h.01M12 17.5h.01"/>',
    utensils: '<path d="M7 3v7a2.5 2.5 0 0 0 5 0V3"/><path d="M9.5 10v11"/><path d="M17 3c-1.7 1.2-2.5 3-2.5 5.2 0 1.7 1 2.8 2.5 2.8s2.5-1.1 2.5-2.8C19.5 6 18.7 4.2 17 3Z"/><path d="M17 11v10"/>',
    cart: '<circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M3 4h2l2.4 11.2A2 2 0 0 0 9.4 17H19"/><path d="M6 7h14l-1.6 7H7.2"/>',
    pin: '<path d="M12 17v5"/><path d="M9 3h6l-1 6 3 3v2H7v-2l3-3-1-6Z"/>',
    card: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 10h19"/><path d="M6 15h4"/>',
    wallet: '<path d="M20 7H5a2 2 0 0 1 0-4h13v4"/><path d="M3 5v14a2 2 0 0 0 2 2h15V7"/><path d="M16.5 13H20"/>',
    zap: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/>',
    shield: '<path d="M12 3 5 6v6c0 4.5 3 7.6 7 9 4-1.4 7-4.5 7-9V6l-7-3Z"/>',
    package: '<path d="m12 3 9 5v8l-9 5-9-5V8l9-5Z"/><path d="m3.3 8.2 8.7 4.9 8.7-4.9"/><path d="M12 13v8"/>',
    car: '<path d="M5 17h14"/><path d="M6.5 17v-3.4l2-5h7l2 5V17"/><circle cx="8" cy="18.6" r="1.6"/><circle cx="16" cy="18.6" r="1.6"/><path d="M6 13.6h12"/>',
    wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76Z"/>',
    heart: '<path d="M20.8 5.6a5 5 0 0 0-7.1 0L12 7.3l-1.7-1.7a5 5 0 0 0-7.1 7.1L12 21l8.8-8.3a5 5 0 0 0 0-7.1Z"/><path d="M3.5 12h3.8L9 9.4l2.1 5.4 2-3.3h3.4"/>',
    pill: '<path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/><path d="M3 12h18"/><path d="M10 12v2h4v-2"/>',
    trend: '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    leaf: '<path d="M11 20A7 7 0 0 1 4 13c0-6 5-9 16-9 0 11-3 16-9 16Z"/><path d="M4 21c1-6 4-9 9-11"/>',
    paw: '<circle cx="7" cy="9" r="1.8"/><circle cx="12" cy="6.6" r="1.8"/><circle cx="17" cy="9" r="1.8"/><path d="M12 21c-3.2 0-5.5-1.8-5.5-4.4 0-2.4 2.5-4.1 5.5-4.1s5.5 1.7 5.5 4.1C17.5 19.2 15.2 21 12 21Z"/>',
    thermometer: '<path d="M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0Z"/><path d="M12 17v-4.5"/>',
    wind: '<path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2"/><path d="M9.6 4.6A2 2 0 1 1 11 8H2"/><path d="M12.6 19.4A2 2 0 1 0 14 16H2"/>',
    cloud: '<path d="M17.5 19H7a4 4 0 0 1-.5-8A6 6 0 0 1 18 12.5a3.75 3.75 0 0 1-.5 6.5Z"/>',
    'cloud-sun': '<circle cx="8" cy="8" r="3"/><path d="M8 2.6v1.4M3.8 4.3l1 1M11.5 8h1.4M4.3 12.2l1-1"/><path d="M17.8 20.5H10.4a3.2 3.2 0 0 1 .2-6.4 4.8 4.8 0 0 1 9 1.3 2.7 2.7 0 0 1-1.8 5.1Z"/>',
    'cloud-rain': '<path d="M17.5 15.5H7a4 4 0 0 1-.5-8A6 6 0 0 1 18 9a3.75 3.75 0 0 1-.5 6.5Z"/><path d="m8 18-1 2.5M12 18l-1 2.5M16 18l-1 2.5"/>',
    'cloud-snow': '<path d="M17.5 15.5H7a4 4 0 0 1-.5-8A6 6 0 0 1 18 9a3.75 3.75 0 0 1-.5 6.5Z"/><path d="M8 19h.01M12 19h.01M16 19h.01M10 21.5h.01M14 21.5h.01"/>',
    'cloud-lightning': '<path d="M17.5 15H7a4 4 0 0 1-.5-8A6 6 0 0 1 18 8.6 3.75 3.75 0 0 1 17.5 15Z"/><path d="m12.5 16.5-2.7 3.7h3.2L11.5 23"/>',
    haze: '<circle cx="12" cy="6.5" r="2.4"/><path d="M3 12h18M5 16h14M7 20h10"/>',
    wifi: '<path d="M2.5 8.5a14 14 0 0 1 19 0"/><path d="M5.5 12a9.5 9.5 0 0 1 13 0"/><path d="M8.5 15.5a5 5 0 0 1 7 0"/><circle cx="12" cy="19" r="1"/>',
    'book-open': '<path d="M12 6c-1.8-1.5-4-2-7-2v14c3 0 5.2.5 7 2 1.8-1.5 4-2 7-2V4c-3 0-5.2.5-7 2Z"/><path d="M12 6v14"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m21 16-5-5-7 7"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 3H20v18H6.5A2.5 2.5 0 0 1 4 18.5v-13A2.5 2.5 0 0 1 6.5 3Z"/>',
    film: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>',
    plane: '<path d="M21 3 3 10.5l7 2.5L12.5 21 21 3Z"/><path d="M10 13l11-10"/>',
    users: '<path d="M16 20v-1.5c0-2-1.8-3.5-4-3.5H8c-2.2 0-4 1.5-4 3.5V20"/><circle cx="10" cy="8" r="3.2"/><path d="M17 5.2a3.2 3.2 0 0 1 0 6.1"/><path d="M20 20v-1.5c0-1.7-1.2-3-2.8-3.4"/>',
    music: '<path d="M9 18V6l10-2v12"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="16" r="2"/>',
    lock: '<rect x="4" y="10" width="16" height="10" rx="2"/><path d="M8 10V8a4 4 0 0 1 8 0v2"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="m6 6 12 12M18 6 6 18"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4 11.5-11.5Z"/>',
    trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M6 6l1 14h10l1-14"/><path d="M10 11v5M14 11v5"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
    'eye-off': '<path d="m4 4 16 16"/><path d="M10.6 6.2A9.4 9.4 0 0 1 12 6c6 0 9.5 6 9.5 6a15 15 0 0 1-2.4 3.1"/><path d="M6.2 7.7C3.9 9.4 2.5 12 2.5 12s3.5 6 9.5 6c1.6 0 3-.4 4.2-1.1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    check: '<path d="m4 12.5 5 5L20 6.5"/>',
    'check-circle': '<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.7 2.7L16 9.5"/>',
    alert: '<path d="M12 4 2.8 20h18.4L12 4Z"/><path d="M12 9v5M12 17.2v.1"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.1"/>',
    'chevron-left': '<path d="m15 5-7 7 7 7"/>',
    'chevron-right': '<path d="m9 5 7 7-7 7"/>',
    'chevron-down': '<path d="m6 9 6 6 6-6"/>',
    'arrow-right': '<path d="M4 12h16M14 6l6 6-6 6"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3Z"/>',
    play: '<path d="M7 4.5v15l13-7.5-13-7.5Z"/>',
    pause: '<path d="M8 4v16M16 4v16"/>',
    volume: '<path d="M11 5 6.5 9H3v6h3.5L11 19V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
    radio: '<circle cx="12" cy="12" r="2"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 16.2a6 6 0 0 0 0-8.4"/><path d="M4.9 4.9a10 10 0 0 0 0 14.2M19.1 19.1a10 10 0 0 0 0-14.2"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3h16v-3"/>',
    download: '<path d="M12 4v12M7 11l5 5 5-5"/><path d="M4 19h16"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-13.9-4.2L4 9"/><path d="M4 4v5h5"/><path d="M4 13a8 8 0 0 0 13.9 4.2L20 15"/><path d="M20 20v-5h-5"/>',
    filter: '<path d="M3 5h18l-7 8v6l-4 2v-8L3 5Z"/>',
    tag: '<path d="M20 12.5 12.5 20a2 2 0 0 1-2.8 0L3 13.3V4h9.3l7.7 5.7a2 2 0 0 1 0 2.8Z"/><circle cx="8" cy="8" r="1.4"/>',
    bell: '<path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6Z"/><path d="M10 19a2 2 0 0 0 4 0"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    'map-pin': '<path d="M12 21s7-5.7 7-11a7 7 0 1 0-14 0c0 5.3 7 11 7 11Z"/><circle cx="12" cy="10" r="2.5"/>',
    droplet: '<path d="M12 3s6 6.2 6 10.5A6 6 0 0 1 6 13.5C6 9.2 12 3 12 3Z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M2 12h2M20 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/>',
    external: '<path d="M14 4h6v6"/><path d="M20 4 10 14"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l2 2M14 9l2 2"/>',
    baby: '<circle cx="12" cy="7.5" r="3.5"/><path d="M6 21c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/>',
    file: '<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8l-5-5Z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h6"/>',
    sparkle: '<path d="m12 3 1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3Z"/>',
    inbox: '<path d="M3 13h5l2 3h4l2-3h5"/><path d="M5 5h14l2 8v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4l2-8Z"/>',
    phone: '<path d="M6.5 3h3L11 7l-2 1.5a12 12 0 0 0 6.5 6.5L17 13l4 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.5 5.2 2 2 0 0 1 6.5 3Z"/>'
  };

  function icon(name, size) {
    var path = ICONS[name] || ICONS.info;
    var s = size || 18;
    return '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="none" stroke="currentColor" ' +
      'stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + '</svg>';
  }

  function esc(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function pad(n) { return String(n).padStart(2, "0"); }

  function parseDate(s) {
    if (!s) return null;
    var p = String(s).split("-");
    if (p.length < 2) return null;
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2] || 1));
  }

  function todayMidnight() {
    var t = new Date();
    return new Date(t.getFullYear(), t.getMonth(), t.getDate());
  }

  function daysFrom(s) {
    var d = parseDate(s);
    if (!d) return null;
    return Math.round((d - todayMidnight()) / 86400000);
  }

  function addDays(s, n) {
    var d = parseDate(s) || todayMidnight();
    d.setDate(d.getDate() + n);
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  function todayStr() {
    var t = todayMidnight();
    return t.getFullYear() + "-" + pad(t.getMonth() + 1) + "-" + pad(t.getDate());
  }

  function rel(s) {
    var n = daysFrom(s);
    if (n === null) return "";
    if (n === 0) return "就是今天";
    if (n === 1) return "明天";
    if (n === -1) return "昨天";
    return n > 0 ? "还有 " + n + " 天" : "已过 " + (-n) + " 天";
  }

  function fullDate(s) {
    var d = parseDate(s);
    if (!d) return s || "";
    return d.getFullYear() + "年" + (d.getMonth() + 1) + "月" + d.getDate() + "日";
  }

  function md(s) {
    var d = parseDate(s);
    return d ? (d.getMonth() + 1) + "/" + d.getDate() : (s || "");
  }

  function weekday(s) {
    var d = parseDate(s);
    if (!d) return "";
    return "周" + "日一二三四五六"[d.getDay()];
  }

  function money(n) {
    var v = Number(n) || 0;
    var fixed = Math.abs(v % 1) > 0.001 ? v.toFixed(2) : String(Math.round(v));
    var parts = fixed.split(".");
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return "¥" + parts.join(".");
  }

  function num(n) { return (Number(n) || 0).toLocaleString("zh-CN"); }

  function stars(n) {
    var out = '<span class="stars">';
    for (var i = 1; i <= 5; i++) {
      out += '<svg viewBox="0 0 24 24" width="13" height="13" class="' + (i <= n ? "on" : "") +
        '" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round">' +
        ICONS.star.replace("<path", '<path') + "</svg>";
    }
    return out + "</span>";
  }

  function toast(message, tone) {
    var root = document.getElementById("toastRoot");
    if (!root) return;
    var node = document.createElement("div");
    node.className = "toast toast--" + (tone || "ok");
    var ic = tone === "danger" ? "alert" : tone === "warn" ? "alert" : "check-circle";
    node.innerHTML = icon(ic, 15) + "<span>" + esc(message) + "</span>";
    root.appendChild(node);
    setTimeout(function () {
      node.style.transition = "opacity .2s, transform .2s";
      node.style.opacity = "0";
      node.style.transform = "translateY(6px)";
      setTimeout(function () { node.remove(); }, 220);
    }, 2400);
  }

  /* ---------------- 弹窗 ---------------- */
  var openModalEl = null;
  var openModalClose = null;

  function closeModal() {
    if (openModalEl && openModalEl.parentNode) openModalEl.parentNode.removeChild(openModalEl);
    openModalEl = null;
    openModalClose = null;
    document.removeEventListener("keydown", onEsc);
  }

  function onEsc(e) { if (e.key === "Escape") closeModal(); }

  function modal(opts) {
    closeModal();
    var root = document.getElementById("modalRoot");
    var wrap = document.createElement("div");
    wrap.className = "modal-backdrop";
    var actionsHTML = "";
    (opts.actions || []).forEach(function (a, i) {
      var cls = "btn " + (a.tone === "primary" ? "btn-primary" : a.tone === "danger" ? "btn-danger" : "");
      actionsHTML += '<button class="' + cls + '" data-mact="' + i + '">' +
        (a.icon ? icon(a.icon, 15) : "") + esc(a.label) + "</button>";
    });
    wrap.innerHTML =
      '<div class="modal ' + (opts.size === "sm" ? "modal--sm" : opts.size === "lg" ? "modal--lg" : "") + '" role="dialog" aria-modal="true">' +
        '<div class="modal-head">' +
          '<div><div class="modal-title">' + esc(opts.title || "") + "</div>" +
          (opts.sub ? '<div class="modal-sub">' + esc(opts.sub) + "</div>" : "") + "</div>" +
          '<div class="spacer"></div>' +
          '<button class="icon-btn" data-mclose aria-label="关闭">' + icon("x", 16) + "</button>" +
        "</div>" +
        '<div class="modal-body">' + (opts.body || "") + "</div>" +
        (actionsHTML ? '<div class="modal-foot">' + actionsHTML + "</div>" : "") +
      "</div>";

    root.appendChild(wrap);
    openModalEl = wrap;
    document.addEventListener("keydown", onEsc);

    wrap.addEventListener("click", function (e) {
      if (e.target === wrap) closeModal();
    });
    wrap.querySelector("[data-mclose]").addEventListener("click", closeModal);

    wrap.querySelectorAll("[data-mact]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var act = opts.actions[Number(btn.dataset.mact)];
        if (!act || !act.onClick) { closeModal(); return; }
        var res = act.onClick(wrap);
        if (res === false) return;
        if (res && typeof res.then === "function") {
          btn.disabled = true;
          res.then(function (r) {
            if (r === false) { btn.disabled = false; return; }
            closeModal();
          }).catch(function () {
            btn.disabled = false;
            toast("操作失败，请稍后重试", "danger");
          });
          return;
        }
        closeModal();
      });
    });

    if (opts.onMount) opts.onMount(wrap);
    return { el: wrap, close: closeModal };
  }

  function confirm(opts) {
    return new Promise(function (resolve) {
      var done = false;
      modal({
        title: opts.title || "确认操作",
        sub: opts.sub || "",
        size: "sm",
        body: '<p style="font-size:13px;color:var(--sub);line-height:1.7">' +
          esc(opts.text || "该操作不可撤销，确定继续吗？") + "</p>",
        actions: [
          { label: "取消", onClick: function () { resolve(false); done = true; } },
          {
            label: opts.confirmText || "确定删除", tone: "danger",
            onClick: function () { resolve(true); done = true; }
          }
        ]
      });
      /* 点击遮罩 / Esc 关闭时视为取消 */
      var timer = setInterval(function () {
        if (!document.getElementById("modalRoot").children.length) {
          clearInterval(timer);
          if (!done) resolve(false);
        }
      }, 300);
    });
  }

  /* ---------------- 表单 ---------------- */
  function optionHTML(opts, value) {
    return (opts || []).map(function (o) {
      var v = typeof o === "object" ? o.value : o;
      var l = typeof o === "object" ? o.label : o;
      return '<option value="' + esc(v) + '"' + (String(v) === String(value == null ? "" : value) ? " selected" : "") + ">" + esc(l) + "</option>";
    }).join("");
  }

  function fieldHTML(f, value) {
    var id = "f_" + f.key;
    var v = value == null ? "" : value;
    var label = '<label class="field-label" for="' + id + '">' + esc(f.label) +
      (f.required ? '<span class="req">*</span>' : "") + "</label>";
    var control = "";
    if (f.type === "textarea") {
      control = '<textarea class="textarea" id="' + id + '" data-key="' + esc(f.key) + '" rows="' + (f.rows || 3) +
        '" placeholder="' + esc(f.placeholder || "") + '">' + esc(v) + "</textarea>";
    } else if (f.type === "select") {
      control = '<select class="select" id="' + id + '" data-key="' + esc(f.key) + '">' +
        (f.allowEmpty ? '<option value="">' + esc(f.emptyLabel || "请选择") + "</option>" : "") +
        optionHTML(f.options, v) + "</select>";
    } else if (f.type === "checkbox") {
      control = '<label class="check"><input type="checkbox" id="' + id + '" data-key="' + esc(f.key) + '"' +
        (v ? " checked" : "") + "><span>" + esc(f.checkLabel || f.label) + "</span></label>";
    } else if (f.type === "stars") {
      var arr = [0, 1, 2, 3, 4, 5];
      control = '<select class="select" id="' + id + '" data-key="' + esc(f.key) + '">' +
        arr.map(function (n) {
          return '<option value="' + n + '"' + (String(n) === String(v || 0) ? " selected" : "") + ">" +
            (n === 0 ? "未评分" : n + " 星") + "</option>";
        }).join("") + "</select>";
    } else {
      control = '<input class="input" id="' + id + '" data-key="' + esc(f.key) + '" type="' + (f.type || "text") +
        '" value="' + esc(v) + '" placeholder="' + esc(f.placeholder || "") + '"' +
        (f.step ? ' step="' + f.step + '"' : "") + (f.min != null ? ' min="' + f.min + '"' : "") +
        (f.max != null ? ' max="' + f.max + '"' : "") + ">";
    }
    return '<div class="field ' + (f.full ? "full" : "") + '">' + label + control +
      (f.hint ? '<span class="field-hint">' + esc(f.hint) + "</span>" : "") + "</div>";
  }

  function formHTML(fields, values) {
    values = values || {};
    return '<div class="form-grid">' + fields.map(function (f) {
      if (f.type === "checkbox") {
        return '<div class="field ' + (f.full ? "full" : "") + '">' +
          '<label class="check"><input type="checkbox" data-key="' + esc(f.key) + '"' +
          (values[f.key] ? " checked" : "") + "><span>" + esc(f.checkLabel || f.label) + "</span></label>" +
          (f.hint ? '<span class="field-hint">' + esc(f.hint) + "</span>" : "") + "</div>";
      }
      return fieldHTML(f, values[f.key]);
    }).join("") + "</div>";
  }

  function readForm(formEl, fields) {
    var out = {};
    fields.forEach(function (f) {
      var el = formEl.querySelector('[data-key="' + f.key + '"]');
      if (!el) return;
      if (f.type === "checkbox") out[f.key] = el.checked;
      else if (f.type === "number" || f.type === "stars") out[f.key] = el.value === "" ? "" : Number(el.value);
      else out[f.key] = el.value.trim ? el.value.trim() : el.value;
    });
    return out;
  }

  function openForm(opts) {
    var fields = opts.fields || [];
    var values = opts.values || {};
    var m = modal({
      title: opts.title || "编辑",
      sub: opts.sub || "",
      size: opts.size || "",
      body: '<form id="uiForm" novalidate>' + formHTML(fields, values) + "</form>",
      actions: [
        { label: "取消" },
        {
          label: opts.submitText || "保存", tone: "primary",
          onClick: function (wrap) {
            var form = wrap.querySelector("#uiForm");
            var data = readForm(form, fields);
            var missing = fields.filter(function (f) {
              return f.required && (data[f.key] === "" || data[f.key] == null);
            });
            if (missing.length) {
              toast("请填写：" + missing.map(function (f) { return f.label; }).join("、"), "warn");
              var first = form.querySelector('[data-key="' + missing[0].key + '"]');
              if (first) first.focus();
              return false;
            }
            if (opts.validate) {
              var err = opts.validate(data);
              if (err) { toast(err, "warn"); return false; }
            }
            var result = opts.onSubmit(data);
            if (result && typeof result.then === "function") {
              return result.then(function (r) {
                if (r === false) return false;
                toast(opts.successText || "已保存", "ok");
                return true;
              });
            }
            toast(opts.successText || "已保存", "ok");
            return true;
          }
        }
      ]
    });
    var firstInput = m.el.querySelector("input,select,textarea");
    if (firstInput) setTimeout(function () { firstInput.focus(); }, 60);
  }

  /* ---------------- 页面骨架 ---------------- */
  function pageHead(opts) {
    return '<div class="page-head">' +
      '<div class="page-head-main">' +
        '<span class="eyebrow">' + esc(opts.eyebrow || "MyHome") + "</span>" +
        '<h1 class="page-title">' + (opts.icon ? '<span class="page-ico">' + icon(opts.icon, 26) + "</span>" : "") +
          esc(opts.title || "") + "</h1>" +
        (opts.desc ? '<p class="page-desc">' + esc(opts.desc) + "</p>" : "") +
      "</div>" +
      (opts.actions ? '<div class="page-actions">' + opts.actions + "</div>" : "") +
    "</div>";
  }

  function btn(opts) {
    return '<button class="btn ' + (opts.primary ? "btn-primary" : opts.danger ? "btn-danger" : "") +
      (opts.small ? " btn-sm" : "") + '"' + (opts.id ? ' id="' + opts.id + '"' : "") +
      (opts.attrs ? " " + opts.attrs : "") + ">" +
      (opts.icon ? icon(opts.icon, 15) : "") + esc(opts.label) + "</button>";
  }

  function emptyHTML(title, sub) {
    return '<div class="empty">' + icon("inbox", 26) +
      '<div class="empty-title">' + esc(title || "这里还没有内容") + "</div>" +
      (sub ? '<div class="empty-sub">' + esc(sub) + "</div>" : "") + "</div>";
  }

  function statsHTML(stats) {
    if (!stats || !stats.length) return "";
    return '<div class="stat-row">' + stats.map(function (s) {
      return '<div class="stat ' + (s.tone ? "tone-" + s.tone : "") + '">' +
        '<div class="stat-label">' + esc(s.label) + "</div>" +
        '<div class="stat-value">' + (s.html || esc(s.value)) + "</div>" +
        (s.note ? '<div class="stat-note ' + (s.noteTone ? "is-" + s.noteTone : "") + '">' + esc(s.note) + "</div>" : "") +
      "</div>";
    }).join("") + "</div>";
  }

  function badges(list) {
    return (list || []).map(function (b) {
      if (!b) return "";
      if (typeof b === "string") return '<span class="tag">' + esc(b) + "</span>";
      return '<span class="tag tag--' + (b.tone || "muted") + '">' + esc(b.text) + "</span>";
    }).join("");
  }

  /* ---------------- 通用 CRUD 页面 ---------------- */
  function crud(host, cfg) {
    var state = { q: "", filters: {} };
    var all = [];

    host.innerHTML = pageHead({
      eyebrow: cfg.eyebrow || "MyHome",
      icon: cfg.icon,
      title: cfg.title,
      desc: cfg.desc,
      actions: btn({ label: cfg.addLabel || "新增", icon: "plus", primary: true, id: "crudAdd" }) + (cfg.actionsHTML || "")
    }) + '<div class="crud-body"><div class="stack">' +
      '<div class="skeleton" style="height:84px"></div>' +
      '<div class="skeleton" style="height:120px"></div>' +
      '<div class="skeleton" style="height:120px"></div>' +
      "</div></div>";

    var body = host.querySelector(".crud-body");

    function formValues(row) {
      var base = typeof cfg.defaults === "function" ? cfg.defaults() : (cfg.defaults || {});
      return Object.assign({}, base, row || {});
    }

    function openEditor(row) {
      var fields = typeof cfg.fields === "function" ? cfg.fields(row) : cfg.fields;
      openForm({
        title: row ? (cfg.editTitle || "编辑") : (cfg.createTitle || (cfg.addLabel || "新增")),
        sub: cfg.formSub || "",
        size: cfg.formSize || "",
        fields: fields,
        values: formValues(row),
        validate: cfg.validate,
        onSubmit: function (data) {
          var payload = Object.assign({}, row || {}, data);
          if (!row) {
            var extra = typeof cfg.onCreateData === "function" ? cfg.onCreateData() : {};
            payload = Object.assign(payload, extra);
          }
          return API.save(cfg.collection, payload).then(function () {
            reload();
          });
        }
      });
    }

    function removeRow(row) {
      var name = cfg.rowName ? cfg.rowName(row) : (row.name || row.title || "这条记录");
      confirm({
        title: "确认删除",
        text: "将删除「" + name + "」，删除后不可恢复。",
        confirmText: "删除"
      }).then(function (ok) {
        if (!ok) return;
        API.remove(cfg.collection, row.id).then(function () {
          toast("已删除", "ok");
          reload();
        });
      });
    }

    function detail(row) {
      if (!cfg.detail) return;
      modal({
        title: cfg.rowName ? cfg.rowName(row) : (row.name || row.title || "详情"),
        sub: cfg.detailSub || "",
        size: "lg",
        body: cfg.detail(row),
        actions: [{ label: "关闭" }]
      });
    }

    function cardHTML(row) {
      var c = cfg.card ? cfg.card(row) : { title: row.name || row.title || "未命名" };
      var badgesHTML = badges(c.badges);
      var meta = (c.meta || []).map(function (m) {
        return "<span>" + esc(m) + "</span>";
      }).join("");
      return '<div class="card card--hover">' +
        '<div class="row" style="align-items:flex-start">' +
          '<div style="flex:1;min-width:0">' +
            '<div class="item-title">' + esc(c.title || "未命名") + "</div>" +
            (c.sub ? '<div class="item-sub">' + esc(c.sub) + "</div>" : "") +
          "</div>" +
          (badgesHTML ? '<div class="row" style="gap:4px;flex:none">' + badgesHTML + "</div>" : "") +
        "</div>" +
        (meta ? '<div class="item-meta">' + meta + "</div>" : "") +
        (c.body ? '<div style="margin-top:10px;font-size:12px;color:var(--sub);line-height:1.65">' + c.body + "</div>" : "") +
        '<div class="row" style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border);gap:2px">' +
          (c.footer || "") +
          '<div class="spacer"></div>' +
          (cfg.detail ? '<button class="icon-btn" data-act="detail" data-id="' + esc(row.id) + '" title="查看">' + icon("eye", 15) + "</button>" : "") +
          '<button class="icon-btn" data-act="edit" data-id="' + esc(row.id) + '" title="编辑">' + icon("edit", 15) + "</button>" +
          '<button class="icon-btn" data-act="del" data-id="' + esc(row.id) + '" title="删除">' + icon("trash", 15) + "</button>" +
        "</div>" +
      "</div>";
    }

    function tableHTML(rows) {
      var cols = cfg.table.columns;
      return '<div class="card" style="padding:6px 14px"><table class="table"><thead><tr>' +
        cols.map(function (c) { return "<th>" + esc(c.label) + "</th>"; }).join("") +
        "<th></th></tr></thead><tbody>" +
        rows.map(function (row) {
          return "<tr>" + cols.map(function (c) {
            var v = c.render ? c.render(row) : esc(row[c.key] == null ? "" : row[c.key]);
            return "<td>" + v + "</td>";
          }).join("") +
            '<td style="text-align:right;white-space:nowrap">' +
              '<button class="icon-btn" data-act="edit" data-id="' + esc(row.id) + '" title="编辑">' + icon("edit", 15) + "</button>" +
              '<button class="icon-btn" data-act="del" data-id="' + esc(row.id) + '" title="删除">' + icon("trash", 15) + "</button>" +
            "</td></tr>";
        }).join("") + "</tbody></table></div>";
    }

    function filtered() {
      var q = state.q.toLowerCase();
      var rows = all.filter(function (row) {
        if (q && cfg.search) {
          var hay = cfg.search.fields.map(function (f) { return row[f] == null ? "" : String(row[f]); }).join(" ").toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        for (var key in state.filters) {
          var v = state.filters[key];
          if (v && String(row[key] == null ? "" : row[key]) !== v) return false;
        }
        return true;
      });
      if (cfg.sort) rows.sort(cfg.sort);
      return rows;
    }

    function listHTML(rows) {
      if (!rows.length) return emptyHTML(cfg.emptyTitle || "暂无内容", cfg.emptySub || "点击右上角按钮添加第一条记录。");
      if (cfg.view === "table") return tableHTML(rows);
      return '<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr))">' +
        rows.map(cardHTML).join("") + "</div>";
    }

    function toolbarHTML() {
      return '<div class="toolbar">' +
        (cfg.search ? '<div class="searchbar">' + icon("search", 14) +
          '<input class="input" id="crudSearch" type="search" placeholder="' + esc(cfg.search.placeholder || "搜索") + '" value="' + esc(state.q) + '">' +
        "</div>" : "") +
        (cfg.filters || []).map(function (f) {
          return '<select class="select" data-filter="' + esc(f.field) + '">' +
            '<option value="">' + esc(f.label) + "</option>" +
            (f.options || []).map(function (o) {
              var v = typeof o === "object" ? o.value : o;
              var l = typeof o === "object" ? o.label : o;
              return '<option value="' + esc(v) + '"' + (state.filters[f.field] === String(v) ? " selected" : "") + ">" + esc(l) + "</option>";
            }).join("") + "</select>";
        }).join("") +
        '<div class="spacer"></div>' +
        '<span class="pill" id="crudCount"></span>' +
      "</div>";
    }

    function paint() {
      var rows = filtered();
      body.innerHTML = statsHTML(typeof cfg.stats === "function" ? cfg.stats(all) : cfg.stats) +
        toolbarHTML() +
        '<div id="crudList">' + listHTML(rows) + "</div>";
      body.querySelector("#crudCount").textContent = "共 " + rows.length + " 条";

      var search = body.querySelector("#crudSearch");
      if (search) {
        search.addEventListener("input", function () {
          state.q = search.value;
          var list = body.querySelector("#crudList");
          var nowRows = filtered();
          list.innerHTML = listHTML(nowRows);
          body.querySelector("#crudCount").textContent = "共 " + nowRows.length + " 条";
        });
      }
      body.querySelectorAll("[data-filter]").forEach(function (sel) {
        sel.addEventListener("change", function () {
          state.filters[sel.dataset.filter] = sel.value;
          paint();
        });
      });

      body.querySelectorAll("[data-act]").forEach(function (b) {
        b.addEventListener("click", function () {
          var row = all.filter(function (r) { return r.id === b.dataset.id; })[0];
          if (!row) return;
          if (b.dataset.act === "edit") openEditor(row);
          else if (b.dataset.act === "del") removeRow(row);
          else detail(row);
        });
      });
    }

    function reload() {
      API.list(cfg.collection).then(function (rows) {
        all = rows;
        paint();
      });
    }

    host.querySelector("#crudAdd").addEventListener("click", function () { openEditor(null); });
    reload();
    return { reload: reload };
  }

  window.UI = {
    icon: icon,
    esc: esc,
    parseDate: parseDate,
    daysFrom: daysFrom,
    addDays: addDays,
    today: todayStr,
    rel: rel,
    fullDate: fullDate,
    md: md,
    weekday: weekday,
    money: money,
    num: num,
    stars: stars,
    toast: toast,
    modal: modal,
    closeModal: closeModal,
    confirm: confirm,
    formHTML: formHTML,
    readForm: readForm,
    openForm: openForm,
    pageHead: pageHead,
    btn: btn,
    emptyHTML: emptyHTML,
    statsHTML: statsHTML,
    badges: badges,
    crud: crud,
    chartColors: ["#1f5c4a", "#bd5f3b", "#8aa79b", "#c9a35a", "#6d8fa5", "#a86a55", "#8b7aa8"]
  };
})();
