/* ==========================================================================
   door.js — 门口平板（玄关屏）
   只读聚合 + 少量快捷操作：查看待办 / 勾选出门清单 / 门口留言 / 夜间调光
   数据与主应用共用 mock.js + store.js（localStorage）
   ========================================================================== */
(function () {
  var CK_KEY = "myhome.door.checklist.v1";
  var DIM_KEY = "myhome.door.dim.v1";
  var CHECK_ITEMS = [
    { key: "keys", label: "钥匙" },
    { key: "phone", label: "手机" },
    { key: "card", label: "门禁卡" },
    { key: "trash", label: "垃圾带下楼" },
    { key: "umbrella", label: "雨伞" }
  ];

  function $(id) { return document.getElementById(id); }
  function pad(n) { return String(n).padStart(2, "0"); }
  function isoDate(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function today() { return isoDate(new Date()); }
  function clockText(d) { return pad(d.getHours()) + ":" + pad(d.getMinutes()); }

  /* ---------- 出门清单（按天重置） ---------- */
  function loadCheck() {
    try {
      var raw = localStorage.getItem(CK_KEY);
      var o = raw ? JSON.parse(raw) : null;
      if (o && o.date === today() && Array.isArray(o.done)) return o;
    } catch (e) { /* 隐私模式下忽略 */ }
    return { date: today(), done: [] };
  }
  function saveCheck(o) {
    try { localStorage.setItem(CK_KEY, JSON.stringify(o)); } catch (e) { /* 忽略 */ }
  }

  /* ---------- 倒计时 / 提醒 ---------- */
  function nextOccurrence(ev) {
    var base = UI.parseDate(ev.date);
    if (!base) return ev.date;
    var now = new Date();
    var t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (ev.cycle === "每年") {
      var c = new Date(t0.getFullYear(), base.getMonth(), base.getDate());
      if (c < t0) c = new Date(t0.getFullYear() + 1, base.getMonth(), base.getDate());
      return isoDate(c);
    }
    if (ev.cycle === "每月") {
      var c2 = new Date(t0.getFullYear(), t0.getMonth(), base.getDate());
      if (c2 < t0) c2 = new Date(t0.getFullYear(), t0.getMonth() + 1, base.getDate());
      return isoDate(c2);
    }
    return ev.date;
  }

  function collectReminders() {
    var out = [];
    function push(title, sub, date, limit) {
      if (!date) return;
      var n = UI.daysFrom(date);
      if (n === null || n > limit) return;
      out.push({ title: title, sub: sub, days: n, date: date });
    }
    Store.all("stock").forEach(function (r) {
      push("冰箱 · " + r.name + " 临期", "库存 " + r.qty + (r.unit || ""), r.expire, 5);
    });
    Store.all("medkit").forEach(function (r) {
      push("药箱 · " + r.name + " 临期", r.spec || "", r.expire, 90);
    });
    Store.all("certs").forEach(function (r) {
      push("证件 · " + r.name, r.holder, r.expire, 180);
    });
    Store.all("insurance").forEach(function (r) {
      push("保单 · " + r.name, "保费 " + UI.money(r.premium), r.end, Number(r.remindDays) || 30);
    });
    Store.all("subs").forEach(function (r) {
      push("订阅 · " + r.name, UI.money(r.amount) + " / " + r.cycle, r.next, Number(r.remindDays) || 7);
    });
    Store.all("assets").forEach(function (r) {
      push("家电 · " + r.name + " 保修", r.place || "", r.expire, 90);
    });
    Store.all("plants").forEach(function (r) {
      if (!r.lastWater || !r.waterCycle) return;
      var due = UI.addDays(r.lastWater, r.waterCycle);
      var n = UI.daysFrom(due);
      if (n <= 0) out.push({ title: "绿植 · " + r.name + " 该浇水了", sub: r.place || "", days: n, date: due });
    });
    Store.all("carRecords").forEach(function (r) {
      push("保养 · 下次保养", r.items || "", r.nextDate, 45);
    });
    Store.all("repairs").forEach(function (r) {
      push("维修 · " + r.place + " 复检", r.cat || "", r.nextCheck, 45);
    });
    Store.all("bills").forEach(function (b) {
      push("缴费 · " + b.name, UI.money(b.amount) + " · " + b.cycle, b.nextDate, 7);
    });
    Store.all("lendings").forEach(function (r) {
      if (r.status === "借出") push("借出 · " + r.name + " 未归还", "借给 " + r.borrower, r.dueDate, 7);
    });
    Store.all("upkeep").forEach(function (r) {
      push("维保 · " + r.name, r.target || "", r.nextDate, 30);
    });
    out.sort(function (a, b) { return a.days - b.days; });
    return out;
  }

  function eventToday(ev) {
    var next = nextOccurrence(ev);
    return next === today() ? ev : null;
  }

  /* ---------- 顶栏 ---------- */
  function paintWeather(wx) {
    var el = $("weather");
    if (!el || !wx) return;
    el.className = "d-weather is-" + (Weather.tone ? Weather.tone(wx.icon) : "cloud");
    var meta = wx.low + "° ~ " + wx.high + "° · " + wx.city + (wx.wind ? " · " + wx.wind : "");
    el.innerHTML =
      '<span class="d-weather-icon">' + UI.icon(wx.icon || "cloud", 30) + "</span>" +
      '<span class="d-weather-body">' +
        '<span class="d-weather-now"><b>' + UI.esc(wx.temp) + "°</b><span>" + UI.esc(wx.condition) + "</span>" +
          '<i class="d-weather-src">' + (wx.isLive ? "实时" : "演示") + "</i></span>" +
        '<span class="d-weather-meta">' + UI.esc(meta) + "</span>" +
        (wx.tip ? '<span class="d-weather-tip">' + UI.esc(wx.tip) + "</span>" : "") +
      "</span>";
  }

  function renderClock() {
    var d = new Date();
    $("clock").textContent = clockText(d);
    $("dateText").textContent = (d.getMonth() + 1) + " 月 " + d.getDate() + " 日";
    $("weekdayText").textContent = "周" + "日一二三四五六"[d.getDay()];
  }

  function greeting(h) {
    if (h < 5) return "夜深了";
    if (h < 9) return "早上好";
    if (h < 12) return "上午好";
    if (h < 14) return "中午好";
    if (h < 18) return "下午好";
    if (h < 23) return "晚上好";
    return "夜深了";
  }

  function renderHeader() {
    var now = new Date();
    $("greet").textContent = greeting(now.getHours()) + "，王家";

    var pending = Store.all("tasks").filter(function (t) { return t.status !== "已完成"; }).length;
    var check = loadCheck();
    var reminders = collectReminders();
    var choresDue = Store.all("chores").filter(function (c) {
      var n = UI.daysFrom(c.nextDate);
      return n !== null && n <= 0;
    }).length;
    $("summary").textContent = "今天 " + pending + " 项待办 · " + choresDue + " 项家务 · " +
      reminders.filter(function (r) { return r.days <= 7; }).length + " 条近期提醒 · 出门清单 " +
      check.done.length + "/" + CHECK_ITEMS.length;

    paintWeather(Weather.cached());

    var env = Store.all("homeenv").filter(function (r) { return r.room === "客厅"; })
      .sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); })[0];
    var envEl = $("env");
    if (env) {
      var air = env.pm25 <= 35 ? "优" : env.pm25 <= 75 ? "良" : "偏高";
      envEl.innerHTML =
        '<div class="d-metric">' +
          '<span class="d-metric-icon">' + UI.icon("thermometer", 18) + "</span>" +
          '<span class="d-metric-text"><b>' + UI.esc(env.temp) + "</b><i>℃</i><small>客厅温度</small></span>" +
        "</div>" +
        '<div class="d-metric d-metric--hum">' +
          '<span class="d-metric-icon">' + UI.icon("droplet", 18) + "</span>" +
          '<span class="d-metric-text"><b>' + UI.esc(env.humidity) + "</b><i>%</i><small>相对湿度</small></span>" +
        "</div>" +
        '<div class="d-metric d-metric--air">' +
          '<span class="d-metric-icon">' + UI.icon("wind", 18) + "</span>" +
          '<span class="d-metric-text"><b>' + UI.esc(env.pm25) + "</b><i>μg</i><small>PM2.5 · " + air + "</small></span>" +
        "</div>";
    } else {
      envEl.innerHTML = '<div class="d-metric"><span class="d-metric-text"><small>客厅暂无环境读数</small></span></div>';
    }
  }

  /* ---------- 01 今天要做 ---------- */
  function renderToday() {
    var tasks = Store.all("tasks")
      .filter(function (t) { return t.status !== "已完成"; })
      .sort(function (a, b) {
        var na = a.due ? UI.daysFrom(a.due) : 9999;
        var nb = b.due ? UI.daysFrom(b.due) : 9999;
        if (na !== nb) return na - nb;
        var w = { "高": 0, "中": 1, "低": 2 };
        return (w[a.priority] == null ? 9 : w[a.priority]) - (w[b.priority] == null ? 9 : w[b.priority]);
      })
      .slice(0, 4);

    var html = "";
    if (tasks.length) {
      html += '<div class="d-list">' + tasks.map(function (t) {
        var n = t.due ? UI.daysFrom(t.due) : null;
        var tone = n !== null && n < 0 ? "danger" : t.priority === "高" ? "warn" : "";
        var dueText = n === null ? "未排日期" : n === 0 ? "今天" : n > 0 ? "还有 " + n + " 天" : "已过 " + (-n) + " 天";
        return '<div class="d-item">' +
          '<button class="d-check" type="button" data-task="' + UI.esc(t.id) + '" aria-label="标记完成">' +
            UI.icon("check", 13) + "</button>" +
          '<div class="d-item-main">' +
            '<div class="d-item-title">' + UI.esc(t.title) + "</div>" +
            '<div class="d-item-sub">' + UI.esc(t.assignee || "") + " · " + dueText + "</div>" +
          "</div>" +
          '<div class="d-item-aside">' +
            (t.priority === "高" ? '<span class="d-tag d-tag--warn">高优先</span>' : "") +
            (tone === "danger" ? '<span class="d-tag d-tag--danger">逾期</span>' : "") +
          "</div>" +
        "</div>";
      }).join("") + "</div>";
    } else {
      html += '<div class="d-empty">今天没有待办，安心出门。</div>';
    }

    var todays = Store.all("events").map(eventToday).filter(Boolean);
    html += '<div class="d-subhead">今天</div>';
    if (todays.length) {
      html += '<div class="d-chips">' + todays.map(function (ev) {
        return '<span class="d-chip"><b>' + UI.esc(ev.type) + "</b>" + UI.esc(ev.title) + "</span>";
      }).join("") + "</div>";
    } else {
      html += '<div class="d-empty" style="padding:2px">没有特别的纪念日或安排。</div>';
    }

    var notice = Store.all("board").filter(function (b) { return b.pinned; })[0] || Store.all("board")[0];
    if (notice) {
      html += '<div class="d-notice"><b>' + UI.esc(notice.title) + "</b>" +
        UI.esc(String(notice.content || "").slice(0, 62)) + (String(notice.content || "").length > 62 ? "…" : "") +
        "</div>";
    }

    $("todayBox").innerHTML = html;
  }

  /* ---------- 02 出门清单 ---------- */
  function renderChecklist() {
    var check = loadCheck();
    var done = check.done;
    var pct = Math.round(done.length / CHECK_ITEMS.length * 100);

    var html = '<div class="d-list-head"><b>' + done.length + "</b>/" + CHECK_ITEMS.length + " 已带齐" +
      '<span style="margin-left:auto">' + pct + "%</span></div>" +
      '<div class="d-progress"><span style="width:' + pct + '%"></span></div>' +
      '<div class="d-list" style="margin-top:6px">' +
      CHECK_ITEMS.map(function (item) {
        var on = done.indexOf(item.key) > -1;
        return '<div class="d-item">' +
          '<button class="d-check ' + (on ? "on" : "") + '" type="button" data-item="' + item.key + '" aria-pressed="' + (on ? "true" : "false") + '">' +
            UI.icon("check", 13) + "</button>" +
          '<div class="d-item-main"><div class="d-item-title" style="' + (on ? "color:rgba(244,237,221,.45);text-decoration:line-through" : "") + '">' +
            UI.esc(item.label) + "</div></div>" +
        "</div>";
      }).join("") + "</div>" +
      (done.length === CHECK_ITEMS.length ? '<div class="d-ready">都带齐了，可以出门。</div>' : "");

    var logs = Store.all("doorLogs").filter(function (l) { return String(l.at || "").slice(0, 10) === today(); });
    var last = logs[logs.length - 1];
    $("leaveInfo").textContent = last
      ? "上次出门 " + String(last.at).slice(11, 16) + (logs.length > 1 ? " · 今天第 " + logs.length + " 次" : "")
      : "今天还没有记录出门；带齐后按「我出门了」。";

    $("checklist").innerHTML = html;
  }

  /* ---------- 03 需要留意 ---------- */
  function renderReminders() {
    var rows = collectReminders().slice(0, 4);
    var html = "";
    if (rows.length) {
      html += '<div class="d-list">' + rows.map(function (r) {
        var tone = r.days < 0 ? "danger" : r.days <= 7 ? "warn" : "ok";
        var label = r.days < 0 ? "已过 " + (-r.days) + " 天" : r.days === 0 ? "今天" : r.days + " 天";
        return '<div class="d-item">' +
          '<div class="d-item-main">' +
            '<div class="d-item-title">' + UI.esc(r.title) + "</div>" +
            '<div class="d-item-sub">' + UI.esc(r.sub || "") + " · " + UI.md(r.date) + "</div>" +
          "</div>" +
          '<div class="d-item-aside"><span class="d-tag d-tag--' + tone + '">' + label + "</span></div>" +
        "</div>";
      }).join("") + "</div>";
    } else {
      html += '<div class="d-empty">近期没有临期事项。</div>';
    }

    var downs = Store.all("events")
      .map(function (ev) { return { ev: ev, next: nextOccurrence(ev) }; })
      .sort(function (a, b) { return UI.daysFrom(a.next) - UI.daysFrom(b.next); })
      .slice(0, 2);
    if (downs.length) {
      html += '<div class="d-subhead">即将到来</div>' + downs.map(function (x) {
        var n = UI.daysFrom(x.next);
        return '<div class="d-cd">' +
          "<b>" + (n === 0 ? "今天" : n) + "</b>" +
          '<div class="d-cd-main"><div class="d-cd-title">' + UI.esc(x.ev.title) + "</div>" +
            '<span>' + UI.md(x.next) + " · " + UI.esc(x.ev.type) + (n > 0 ? " · 还有 " + n + " 天" : "") + "</span></div>" +
        "</div>";
      }).join("");
    }

    $("reminders").innerHTML = html;

    var plans = Store.all("medPlans");
    var logs = Store.all("medLogs").filter(function (l) { return l.date === today(); });
    var taken = logs.filter(function (l) { return l.status === "已服"; }).length;
    var shopping = Store.all("shopping").filter(function (s) { return !s.done; }).length;
    var pets = Store.all("pets").length;
    var parcels = Store.all("parcels").filter(function (p) { return p.status === "待取"; }).length;
    var dueBills = Store.all("bills").filter(function (b) {
      var n = UI.daysFrom(b.nextDate);
      return n !== null && n <= 7;
    }).length;
    var overdueLend = Store.all("lendings").filter(function (r) {
      return r.status === "借出" && UI.daysFrom(r.dueDate) < 0;
    }).length;

    $("chips").innerHTML =
      '<span class="d-chip">今日服药 <b>' + taken + "/" + logs.length + "</b></span>" +
      '<span class="d-chip">待买 <b>' + shopping + "</b> 项</span>" +
      (parcels ? '<span class="d-chip">待取件 <b>' + parcels + "</b></span>" : "") +
      (dueBills ? '<span class="d-chip">待缴 <b>' + dueBills + "</b></span>" : "") +
      (overdueLend ? '<span class="d-chip">借出逾期 <b>' + overdueLend + "</b></span>" : "") +
      (pets ? '<span class="d-chip">宠物 <b>' + pets + "</b> 只</span>" : "");
  }

  function renderAll() {
    renderHeader();
    renderToday();
    renderChecklist();
    renderReminders();
    $("sync").textContent = clockText(new Date());
  }

  /* ---------- 交互 ---------- */
  $("todayBox").addEventListener("click", function (e) {
    var btn = e.target.closest("[data-task]");
    if (!btn) return;
    var row = Store.get("tasks", btn.getAttribute("data-task"));
    if (!row) return;
    row.status = "已完成";
    Store.save("tasks", row);
    UI.toast("已完成：" + row.title, "ok");
    renderAll();
  });

  $("checklist").addEventListener("click", function (e) {
    var btn = e.target.closest("[data-item]");
    if (!btn) return;
    var key = btn.getAttribute("data-item");
    var check = loadCheck();
    var idx = check.done.indexOf(key);
    if (idx > -1) check.done.splice(idx, 1);
    else check.done.push(key);
    saveCheck(check);
    renderChecklist();
    renderHeader();
  });

  $("btnLeave").addEventListener("click", function () {
    var now = new Date();
    Store.save("doorLogs", { at: today() + "T" + clockText(now) });
    UI.toast("已记录出门 " + clockText(now) + "，路上小心", "ok");
    renderChecklist();
  });

  $("btnNote").addEventListener("click", function () {
    UI.openForm({
      title: "门口留言",
      sub: "会写入家庭公告板，大家都能看到",
      fields: [
        { key: "author", label: "留言人", type: "select", options: ["爸爸", "妈妈", "其他"] },
        { key: "content", label: "内容", type: "textarea", required: true, rows: 4, full: true, placeholder: "如：钥匙在鞋柜上，快递已取" }
      ],
      values: { author: "爸爸", content: "" },
      submitText: "贴到公告板",
      onSubmit: function (data) {
        Store.save("board", {
          id: Store.uid("b"),
          title: "门口留言 · " + data.author,
          content: data.content,
          author: data.author,
          tag: "留言",
          pinned: false,
          createdAt: today()
        });
        renderAll();
        return true;
      }
    });
  });

  /* 夜间调光 */
  function applyDim(on) {
    document.body.classList.toggle("dim", on);
    $("btnDim").classList.toggle("is-on", on);
    $("btnDim").setAttribute("aria-pressed", on ? "true" : "false");
    $("dimLabel").textContent = on ? "唤醒" : "夜间";
    try { localStorage.setItem(DIM_KEY, on ? "1" : "0"); } catch (e) { /* 忽略 */ }
  }
  var dimOn = false;
  try { dimOn = localStorage.getItem(DIM_KEY) === "1"; } catch (e) { /* 忽略 */ }
  applyDim(dimOn);
  $("btnDim").addEventListener("click", function () {
    applyDim(!document.body.classList.contains("dim"));
  });

  /* 全屏 */
  function toggleFull() {
    if (document.fullscreenElement) {
      if (document.exitFullscreen) document.exitFullscreen();
      return;
    }
    if (document.documentElement.requestFullscreen) {
      var req = document.documentElement.requestFullscreen();
      if (req && typeof req.then === "function") {
        req.then(null, function () { UI.toast("当前浏览器未允许全屏", "warn"); });
      }
    } else {
      UI.toast("当前浏览器不支持全屏", "warn");
    }
  }
  $("btnFull").addEventListener("click", toggleFull);
  document.addEventListener("fullscreenchange", function () {
    $("fullLabel").textContent = document.fullscreenElement ? "退出全屏" : "全屏";
  });

  /* ---------- 启动与刷新 ---------- */
  renderClock();
  renderAll();

  /* 实时天气：首屏用缓存/演示数据，随后异步刷新；每 15 分钟再取一次 */
  Weather.refresh().then(paintWeather);
  setInterval(function () { Weather.refresh().then(paintWeather); }, 15 * 60 * 1000);

  var lastMinute = new Date().getMinutes();
  setInterval(function () {
    renderClock();
    var m = new Date().getMinutes();
    if (m !== lastMinute) {
      lastMinute = m;
      renderHeader();
    }
  }, 1000);

  setInterval(function () {
    if (window.Sync && Sync.mode() === "remote") Sync.hydrate().then(renderAll);
    else renderAll();
  }, 60000);
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) {
      if (window.Sync && Sync.mode() === "remote") Sync.hydrate().then(function () {
        renderAll();
        Weather.refresh().then(paintWeather);
      });
      else {
        renderAll();
        Weather.refresh().then(paintWeather);
      }
    }
  });
  window.addEventListener("storage", function (e) {
    if (!e.key || e.key.indexOf("myhome.") === 0) renderAll();
  });
})();
