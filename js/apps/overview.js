/* ==========================================================================
   overview.js — 门户「应用中心」与「家庭主页」
   ========================================================================== */
(function () {
  var GROUPS = ["概览", "日常", "账目", "健康", "知识", "工具"];

  function isoDate(d) {
    var p = function (n) { return String(n).padStart(2, "0"); };
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }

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

  /* 汇总各应用里的“需要注意的事”，供主页展示 */
  function collectReminders() {
    var out = [];
    var push = function (title, sub, date, page, dangerAt) {
      if (!date) return;
      var n = UI.daysFrom(date);
      if (n === null || n > (dangerAt == null ? 90 : dangerAt)) return;
      out.push({ title: title, sub: sub, days: n, date: date, page: page });
    };

    Store.all("stock").forEach(function (r) {
      if (r.expire) push("冰箱 · " + r.name + " 临期", "库存 " + r.qty + r.unit, r.expire, "pantry", 5);
    });
    Store.all("medkit").forEach(function (r) {
      if (r.expire) push("药箱 · " + r.name + " 临期", r.spec || "", r.expire, "medkit", 90);
    });
    Store.all("assets").forEach(function (r) {
      if (r.expire) push("家电 · " + r.name + " 保修相关", "购于 " + r.buyDate, r.expire, "assets", 120);
    });
    Store.all("insurance").forEach(function (r) {
      if (r.end) push("保单 · " + r.name, "保费 " + UI.money(r.premium), r.end, "insurance", r.remindDays || 30);
    });
    Store.all("certs").forEach(function (r) {
      if (r.expire) push("证件 · " + r.name + " 到期", r.holder, r.expire, "certs", 180);
    });
    Store.all("subs").forEach(function (r) {
      if (r.next) push("订阅 · " + r.name, UI.money(r.amount) + " / " + r.cycle, r.next, "subs", r.remindDays || 7);
    });
    Store.all("plants").forEach(function (r) {
      if (r.lastWater && r.waterCycle) {
        var due = UI.addDays(r.lastWater, r.waterCycle);
        var n = UI.daysFrom(due);
        if (n <= 0) {
          out.push({ title: "绿植 · " + r.name + " 该浇水了", sub: r.place, days: n, date: due, page: "plants" });
        }
      }
    });
    Store.all("carRecords").forEach(function (r) {
      if (r.nextDate) push("保养 · 下次保养", r.items, r.nextDate, "carlog", 45);
    });
    Store.all("repairs").forEach(function (r) {
      if (r.nextCheck) push("维修 · " + r.place + " 复检", r.cat, r.nextCheck, "repair", 45);
    });
    Store.all("bills").forEach(function (b) {
      if (b.nextDate) push("缴费 · " + b.name, UI.money(b.amount) + " · " + b.cycle, b.nextDate, "bills", 7);
    });
    Store.all("lendings").forEach(function (r) {
      if (r.status === "借出" && r.dueDate) {
        push("借出 · " + r.name + " 未归还", "借给 " + r.borrower, r.dueDate, "lending", 7);
      }
    });
    Store.all("upkeep").forEach(function (r) {
      if (r.nextDate) push("维保 · " + r.name, r.target, r.nextDate, "maintenance", 30);
    });

    out.sort(function (a, b) { return a.days - b.days; });
    return out;
  }

  function reminderRow(r) {
    var tone = r.days < 0 ? "danger" : r.days <= 7 ? "warn" : "ok";
    var label = r.days < 0 ? "已过 " + (-r.days) + " 天" : r.days === 0 ? "今天" : "还有 " + r.days + " 天";
    return '<a class="list-item" href="#/' + r.page + '" style="text-decoration:none">' +
      '<span class="dot dot--' + (tone === "danger" ? "danger" : tone === "warn" ? "warn" : "ok") + '" style="margin-top:6px"></span>' +
      '<div class="item-main"><div class="item-title">' + UI.esc(r.title) + "</div>" +
      '<div class="item-sub">' + UI.esc(r.sub || "") + "</div></div>" +
      '<div class="item-aside"><span class="tag tag--' + tone + '">' + label + "</span></div></a>";
  }

  /* ============================ 门户 ============================ */
  Pages.register({
    id: "portal",
    name: "应用中心",
    group: "概览",
    icon: "grid",
    desc: "全部家庭应用的入口",
    keywords: "应用 门户 首页 hub apps",
    render: function (root) {
      var enabled = Pages.all().filter(function (p) { return Store.isEnabled(p.id); });
      var appCount = enabled.filter(function (p) { return p.id !== "portal"; }).length;
      var pending = Store.all("tasks").filter(function (t) { return t.status !== "已完成"; }).length;
      var reminders = collectReminders();
      var hidden = Pages.all().filter(function (p) { return !Store.isEnabled(p.id); }).length;
      var now = new Date();
      var days = ["日", "一", "二", "三", "四", "五", "六"];

      root.innerHTML =
        '<section class="hero">' +
          '<div class="hero-inner">' +
            '<div class="hero-eyebrow">MyHome · 家庭应用中心</div>' +
            '<h1 class="hero-title">家，是可以慢慢打理的地方</h1>' +
            '<p class="hero-sub">三十件小事，一个入口。今天是 ' + (now.getMonth() + 1) + " 月 " + now.getDate() +
              " 日，星期" + days[now.getDay()] + "——先把该记的记下来，剩下的交给时间。</p>" +
            '<div class="hero-meta">' +
              '<div class="hero-meta-item"><span class="hero-meta-label">已开启应用</span><span class="hero-meta-value">' + appCount + '<small>个</small></span></div>' +
              '<div class="hero-meta-item"><span class="hero-meta-label">待办事项</span><span class="hero-meta-value">' + pending + '<small>项</small></span></div>' +
              '<div class="hero-meta-item"><span class="hero-meta-label">近期提醒</span><span class="hero-meta-value">' + reminders.filter(function (r) { return r.days <= 7; }).length + '<small>条</small></span></div>' +
              '<div class="hero-meta-item"><span class="hero-meta-label">已隐藏</span><span class="hero-meta-value">' + hidden + '<small>个应用</small></span></div>' +
            "</div>" +
            '<div class="hero-actions"><a class="btn" href="#/home">' + UI.icon("home", 15) + "家庭主页</a>" +
              '<button class="btn" id="portalManage">' + UI.icon("filter", 15) + "管理应用</button></div>" +
          "</div>" +
        "</section>" +

        '<div class="toolbar" style="margin-bottom:14px">' +
          '<div class="seg" id="portalSeg">' +
            '<button class="is-active" data-g="全部">全部</button>' +
            GROUPS.filter(function (g) { return g !== "概览"; }).map(function (g) {
              return '<button data-g="' + g + '">' + g + "</button>";
            }).join("") +
          "</div>" +
          '<div class="spacer"></div>' +
          '<div class="searchbar">' + UI.icon("search", 14) +
            '<input class="input" id="portalSearch" type="search" placeholder="搜索应用">' +
          "</div>" +
        "</div>" +
        '<div id="portalBody"></div>' +
        '<p class="small muted" style="margin-top:22px;display:flex;align-items:center;gap:8px">' +
          UI.icon("info", 14) +
          "<span>" + (hidden ? "另有 " + hidden + " 个应用已关闭，可在右上角「管理应用」中开启。" : "所有应用均已开启。关闭应用不会影响已存数据。") + "</span>" +
        "</p>";

      var state = { group: "全部", q: "" };
      var body = root.querySelector("#portalBody");

      function paint() {
        var list = (window.orderedPages ? window.orderedPages() : Pages.all()).filter(function (p) {
          if (p.id === "portal" || !Store.isEnabled(p.id)) return false;
          if (state.group !== "全部" && p.group !== state.group) return false;
          if (state.q) {
            var hay = (p.name + " " + (p.desc || "") + " " + (p.keywords || "")).toLowerCase();
            if (hay.indexOf(state.q.toLowerCase()) === -1) return false;
          }
          return true;
        });

        if (!list.length) {
          body.innerHTML = UI.emptyHTML("没有找到应用", "换个关键词，或在「管理应用」里开启更多应用。");
          return;
        }

        var groups = GROUPS.filter(function (g) { return g !== "概览"; });
        body.innerHTML = groups.map(function (g) {
          var items = list.filter(function (p) { return p.group === g; });
          if (!items.length) return "";
          return '<section class="section">' +
            '<div class="section-label"><span class="idx">' + String(groups.indexOf(g) + 1).padStart(2, "0") + "</span>" +
            '<span class="txt">' + g + "</span><span class=\"more\">" + items.length + " 个应用</span></div>" +
            '<div class="app-grid">' + items.map(function (p) {
              return '<a class="app-card" href="#/' + p.id + '">' +
                '<span class="app-icon">' + UI.icon(p.icon, 18) + "</span>" +
                '<span class="app-name">' + UI.esc(p.name) + "</span>" +
                '<span class="app-desc">' + UI.esc(p.desc || "") + "</span>" +
              "</a>";
            }).join("") + "</div></section>";
        }).join("");
      }

      root.querySelectorAll("#portalSeg button").forEach(function (b) {
        b.addEventListener("click", function () {
          root.querySelectorAll("#portalSeg button").forEach(function (x) { x.classList.remove("is-active"); });
          b.classList.add("is-active");
          state.group = b.dataset.g;
          paint();
        });
      });
      var sInput = root.querySelector("#portalSearch");
      sInput.addEventListener("input", function () { state.q = sInput.value; paint(); });

      var manageBtn = root.querySelector("#portalManage");
      if (manageBtn) manageBtn.addEventListener("click", function () {
        document.getElementById("manageBtn").click();
      });

      paint();
    }
  });

  /* 家庭主页右上角：室外天气（Open-Meteo 实时，失败自动回退演示数据） */
  function paintHomeWeather(wx) {
    var el = document.getElementById("homeWeather");
    if (!el || !wx) return;
    el.className = "hero-weather is-" + (Weather.tone ? Weather.tone(wx.icon) : "cloud");
    var meta = wx.low + "° ~ " + wx.high + "° · " + wx.city + (wx.wind ? " · " + wx.wind : "");
    el.innerHTML =
      '<span class="hero-weather-icon">' + UI.icon(wx.icon || "cloud", 26) + "</span>" +
      '<span class="hero-weather-body">' +
        '<span class="hero-weather-now"><b>' + UI.esc(wx.temp) + "°</b><span>" + UI.esc(wx.condition) + "</span>" +
          '<i class="hero-weather-src">' + (wx.isLive ? "实时" : "演示") + "</i></span>" +
        '<span class="hero-weather-meta">' + UI.esc(meta) + "</span>" +
        (wx.tip ? '<span class="hero-weather-tip">' + UI.esc(wx.tip) + "</span>" : "") +
      "</span>";
  }

  /* ============================ 家庭主页 ============================ */
  Pages.register({
    id: "home",
    name: "家庭主页",
    group: "概览",
    icon: "home",
    desc: "今天的家，一眼看全",
    keywords: "主页 今日 概览 dashboard",
    render: function (root) {
      var now = new Date();
      var hour = now.getHours();
      var greet = hour < 6 ? "夜深了" : hour < 11 ? "早上好" : hour < 14 ? "中午好" : hour < 18 ? "下午好" : "晚上好";
      var memberOn = window.Member && !Member.isAll();
      var memberName = memberOn ? Member.current() : "全家";
      var tasks = Store.all("tasks").filter(function (t) {
        return t.status !== "已完成" && (!window.Member || Member.match(t.assignee));
      });
      var doneToday = Store.all("tasks").filter(function (t) {
        return t.status === "已完成" && (!window.Member || Member.match(t.assignee));
      }).length;
      var allTasks = Store.all("tasks").filter(function (t) {
        return !window.Member || Member.match(t.assignee);
      }).length;
      var myChores = memberOn ? Store.all("chores").filter(function (c) {
        var ms = c.members || [];
        var who = ms.length ? ms[(Number(c.turnIndex) || 0) % ms.length] : "";
        return who === memberName && UI.daysFrom(c.nextDate) <= 0;
      }).length : 0;
      var reminders = collectReminders();
      var photos = Store.all("photos").slice(0, 4);
      var pinned = Store.all("board").filter(function (b) { return b.pinned; }).slice(0, 2);
      var ledger = Store.all("ledger");
      var monthKey = UI.today().slice(0, 7);
      var monthRows = ledger.filter(function (r) { return String(r.date).slice(0, 7) === monthKey; });
      var income = monthRows.filter(function (r) { return r.type === "收入"; }).reduce(function (s, r) { return s + Number(r.amount); }, 0);
      var expense = monthRows.filter(function (r) { return r.type === "支出"; }).reduce(function (s, r) { return s + Number(r.amount); }, 0);
      var env = Store.all("homeenv").filter(function (r) { return r.room === "客厅"; })[0] || Store.all("homeenv")[0] || {};
      var pendingParcels = Store.all("parcels").filter(function (p) { return p.status === "待取"; }).length;
      var billsSoon = Store.all("bills").filter(function (b) {
        var n = UI.daysFrom(b.nextDate);
        return n !== null && n <= 7;
      }).length;
      var lendsDue = Store.all("lendings").filter(function (r) {
        return r.status === "借出" && UI.daysFrom(r.dueDate) <= 7;
      }).length;
      var upkeepSoon = Store.all("upkeep").filter(function (r) {
        var n = UI.daysFrom(r.nextDate);
        return n !== null && n <= 30;
      }).length;

      /* 今日菜单 */
      var menu = Store.all("menu");
      var weekStart = menu[0] ? menu[0].weekStart : UI.today();
      var dow = (now.getDay() + 6) % 7;
      var todayMenu = menu.filter(function (m) { return m.weekStart === weekStart && m.day === dow; });
      var meals = ["早", "午", "晚", "加餐"];
      var recipes = Store.all("recipes");
      function recipeName(id) {
        var r = recipes.filter(function (x) { return x.id === id; })[0];
        return r ? r.name : "";
      }
      var menuRows = meals.map(function (meal) {
        var row = todayMenu.filter(function (m) { return m.meal === meal; })[0];
        var title = row ? (row.recipeId ? recipeName(row.recipeId) : row.text) : "";
        return '<div class="list-item" style="padding:9px 2px">' +
          '<span class="tag tag--outline" style="width:38px;justify-content:center">' + meal + "</span>" +
          '<div class="item-main"><div class="item-title" style="font-weight:' + (title ? 600 : 400) + ';color:' + (title ? "var(--ink)" : "var(--sub)") + '">' +
          (title ? UI.esc(title) : "还没安排") + "</div></div></div>";
      }).join("");

      /* 今日待办 */
      var taskRows = tasks.slice(0, 4).map(function (t) {
        var n = UI.daysFrom(t.due);
        var tone = n != null && n < 0 ? "danger" : t.priority === "高" ? "warn" : "muted";
        return '<div class="list-item" style="padding:9px 2px">' +
          '<button class="icon-btn" data-task="' + t.id + '" title="标记完成" style="width:22px;height:22px;border-radius:50%;margin-top:2px;border-color:var(--border-strong)">' + UI.icon("check", 11) + "</button>" +
          '<div class="item-main"><div class="item-title">' + UI.esc(t.title) + "</div>" +
          '<div class="item-meta"><span>' + UI.esc(t.assignee) + '</span><span class="tag tag--' + tone + '">' + UI.esc(t.priority) + '优先</span><span>' + (t.due ? UI.rel(t.due) : "") + "</span></div></div></div>";
      }).join("");

      /* 服药 */
      var plans = Store.all("medPlans");
      var logs = Store.all("medLogs").filter(function (l) { return l.date === UI.today(); });
      var taken = logs.filter(function (l) { return l.status === "已服"; }).length;
      var total = logs.length || 1;

      /* 倒计时 */
      var countdowns = Store.all("events").map(function (ev) {
        return { ev: ev, next: nextOccurrence(ev) };
      }).sort(function (a, b) { return UI.daysFrom(a.next) - UI.daysFrom(b.next); }).slice(0, 3).map(function (x) {
        var n = UI.daysFrom(x.next);
        var label = n === 0 ? "就是今天" : n > 0 ? "还有 " + n + " 天" : "已过 " + (-n) + " 天";
        return '<div class="count-card">' +
          '<div class="count-num ' + (n === 0 ? "is-today" : "") + '">' + (n === 0 ? "今天" : Math.abs(n)) + "</div>" +
          '<div class="count-info"><div class="count-title">' + UI.esc(x.ev.title) + "</div>" +
          '<div class="count-sub">' + UI.md(x.next) + " · " + UI.esc(x.ev.type) + " · " + label + "</div></div></div>";
      }).join("");

      root.innerHTML =
        '<section class="hero">' +
          '<div class="hero-inner">' +
            '<div class="hero-eyebrow">' + UI.fullDate(UI.today()) + " · " + UI.weekday(UI.today()) + "</div>" +
            '<h1 class="hero-title">' + greet + "，" + (memberOn ? UI.esc(memberName) : "王家") + "</h1>" +
            '<p class="hero-sub">' + (memberOn ? "当前是 " + UI.esc(memberName) + " 的视角" : "全家共享视角") +
              "。今天有 " + tasks.length + " 项待办、" +
              (memberOn ? myChores + " 项家务轮到你、" : "") + todayMenu.length + " 餐已安排、" +
              reminders.filter(function (r) { return r.days <= 7; }).length + " 条提醒需要留意。室内 " +
              (env.temp || "-") + "℃ · 湿度 " + (env.humidity || "-") + "%。</p>" +
            '<div class="hero-meta">' +
              '<div class="hero-meta-item"><span class="hero-meta-label">待办</span><span class="hero-meta-value">' + tasks.length + '<small>项</small></span></div>' +
              '<div class="hero-meta-item"><span class="hero-meta-label">今日服药</span><span class="hero-meta-value">' + taken + "<small>/ " + logs.length + " 次</small></span></div>" +
              '<div class="hero-meta-item"><span class="hero-meta-label">待取件</span><span class="hero-meta-value">' + pendingParcels + "<small>件</small></span></div>" +
              '<div class="hero-meta-item"><span class="hero-meta-label">本月支出</span><span class="hero-meta-value">' + UI.money(expense) + "</span></div>" +
              '<div class="hero-meta-item"><span class="hero-meta-label">本月结余</span><span class="hero-meta-value">' + UI.money(income - expense) + "</span></div>" +
            "</div>" +
            '<div class="hero-side">' +
              '<div class="hero-weather" id="homeWeather"></div>' +
              '<div class="hero-actions"><a class="btn" href="#/portal">' + UI.icon("grid", 15) + "应用中心</a>" +
                '<a class="btn" href="#/tasks">' + UI.icon("kanban", 15) + "任务看板</a></div>" +
            "</div>" +
          "</div>" +
        "</section>" +

        '<div class="section-label" style="margin-top:0"><span class="txt">家庭运营 · 跨应用</span></div>' +
        '<div class="stat-row" style="margin-bottom:16px">' +
        '<a class="stat" href="#/bills" style="text-decoration:none;display:flex;flex-direction:column">' +
          '<div class="stat-label">待缴账单</div><div class="stat-value">' + billsSoon + '</div>' +
          '<div class="stat-note' + (billsSoon ? " is-warn" : "") + '">7 天内</div></a>' +
        '<a class="stat" href="#/lending" style="text-decoration:none;display:flex;flex-direction:column">' +
          '<div class="stat-label">借出待还</div><div class="stat-value">' + lendsDue + '</div>' +
          '<div class="stat-note' + (lendsDue ? " is-warn" : "") + '">含逾期</div></a>' +
        '<a class="stat" href="#/maintenance" style="text-decoration:none;display:flex;flex-direction:column">' +
          '<div class="stat-label">近期维保</div><div class="stat-value">' + upkeepSoon + '</div>' +
          '<div class="stat-note' + (upkeepSoon ? " is-warn" : "") + '">30 天内</div></a>' +
        '<a class="stat" href="#/parcels" style="text-decoration:none;display:flex;flex-direction:column">' +
          '<div class="stat-label">待取件</div><div class="stat-value">' + pendingParcels + '</div>' +
          '<div class="stat-note' + (pendingParcels ? " is-warn" : "") + '">快递</div></a>' +
        "</div>" +

        '<div class="grid grid--aside">' +
          '<div>' +
            '<section class="section" style="margin-top:0">' +
              '<div class="section-label"><span class="idx">01</span><span class="txt">今天</span>' +
                '<a class="more" href="#/menu">每周菜单 ' + UI.icon("arrow-right", 12) + "</a></div>" +
              '<div class="grid grid--2">' +
                '<div class="card"><div class="card-head"><div><div class="card-title">今日三餐</div>' +
                  '<div class="card-sub">' + UI.md(UI.today()) + " " + UI.weekday(UI.today()) + "</div></div></div>" +
                  menuRows + "</div>" +
                '<div class="card"><div class="card-head"><div><div class="card-title">待办中 · 最要紧的几件</div>' +
                  '<div class="card-sub">已完成 ' + doneToday + " / " + allTasks + " 项</div></div>" +
                  '<div class="spacer"></div><a class="pill" href="#/tasks">全部</a></div>' +
                  (taskRows || UI.emptyHTML("今天没有待办", "去任务看板添加一件小事。")) + "</div>" +
              "</div>" +
            "</section>" +

            '<section class="section">' +
              '<div class="section-label"><span class="idx">02</span><span class="txt">需要留意</span>' +
                '<a class="more" href="#/calendar">纪念日 ' + UI.icon("arrow-right", 12) + "</a></div>" +
              '<div class="card" style="padding:6px 18px">' +
                (reminders.length ? reminders.slice(0, 6).map(reminderRow).join("") : UI.emptyHTML("暂时没有临期事项", "临期药品、保修、保单会自动出现在这里。")) +
              "</div>" +
            "</section>" +

            '<section class="section">' +
              '<div class="section-label"><span class="idx">03</span><span class="txt">家里的近况</span>' +
                '<a class="more" href="#/album">家庭相册 ' + UI.icon("arrow-right", 12) + "</a></div>" +
              '<div class="gallery home-photos">' +
                photos.map(function (ph) {
                  return '<a class="photo" href="#/album"><img src="' + UI.esc(ph.src) + '" alt="' + UI.esc(ph.title) + '" loading="lazy">' +
                    '<span class="photo-cap">' + UI.esc(ph.title) + "</span></a>";
                }).join("") +
              "</div>" +
            "</section>" +
          "</div>" +

          '<aside>' +
            '<section class="section" style="margin-top:0">' +
              '<div class="section-label"><span class="idx">04</span><span class="txt">倒计时</span></div>' +
              '<div class="card">' + (countdowns || UI.emptyHTML("还没有纪念日", "去纪念日应用添加一个日子。")) + "</div>" +
            "</section>" +

            '<section class="section">' +
              '<div class="section-label"><span class="idx">05</span><span class="txt">公告板</span>' +
                '<a class="more" href="#/board">' + UI.icon("arrow-right", 12) + "</a></div>" +
              '<div class="card">' +
                (pinned.length ? pinned.map(function (b) {
                  return '<div style="padding:10px 0;border-bottom:1px solid var(--border)">' +
                    '<div class="row" style="gap:6px"><span class="tag tag--accent">' + UI.icon("pin", 11) + UI.esc(b.tag) + "</span></div>" +
                    '<div style="font-size:13px;color:var(--ink);font-weight:600;margin-top:6px">' + UI.esc(b.title) + "</div>" +
                    '<div class="small muted" style="margin-top:3px;line-height:1.6">' + UI.esc(b.content.slice(0, 46)) + "…</div></div>";
                }).join("") : UI.emptyHTML("公告板是空的", "")) +
                (pinned.length ? "" : "") +
              "</div>" +
            "</section>" +

            '<section class="section">' +
              '<div class="section-label"><span class="idx">06</span><span class="txt">本月账目</span>' +
                '<a class="more" href="#/ledger">' + UI.icon("arrow-right", 12) + "</a></div>" +
              '<div class="card">' +
                '<div class="kv" style="grid-template-columns:78px minmax(0,1fr);gap:10px 10px">' +
                  '<dt>收入</dt><dd class="mono" style="color:var(--success)">' + UI.money(income) + "</dd>" +
                  '<dt>支出</dt><dd class="mono" style="color:var(--danger)">' + UI.money(expense) + "</dd>" +
                  '<dt>结余</dt><dd class="mono strong">' + UI.money(income - expense) + "</dd>" +
                "</div>" +
                '<div class="meter" style="margin-top:12px"><span style="width:' + Math.min(100, Math.round(expense / (income || 1) * 100)) + '%"></span></div>' +
                '<div class="small muted" style="margin-top:6px">支出占收入 ' + Math.round(expense / (income || 1) * 100) + "%</div>" +
              "</div>" +
            "</section>" +

            '<section class="section">' +
              '<div class="section-label"><span class="idx">07</span><span class="txt">今日服药</span>' +
                '<a class="more" href="#/meds">' + UI.icon("arrow-right", 12) + "</a></div>" +
              '<div class="card">' +
                '<div class="between" style="margin-bottom:8px"><span class="small muted">已服 ' + taken + " / 共 " + logs.length + " 次</span>" +
                  '<span class="tag ' + (taken === logs.length ? "tag--ok" : "tag--warn") + '">' + (taken === logs.length ? "全部完成" : "还有未服") + "</span></div>" +
                '<div class="meter"><span style="width:' + Math.round(taken / total * 100) + '%"></span></div>' +
                '<div class="stack" style="margin-top:12px;gap:8px">' +
                  logs.slice(0, 3).map(function (l) {
                    var plan = plans.filter(function (p) { return p.id === l.planId; })[0] || {};
                    return '<div class="between"><span class="small">' + UI.esc(plan.member || "") + " · " + UI.esc(plan.name || "") + "</span>" +
                      '<span class="tag ' + (l.status === "已服" ? "tag--ok" : l.status === "漏服" ? "tag--danger" : "tag--muted") + '">' + l.time + " " + l.status + "</span></div>";
                  }).join("") +
                "</div>" +
              "</div>" +
            "</section>" +
          "</aside>" +
        "</div>";

      if (window.Weather) {
        paintHomeWeather(Weather.cached());
        Weather.refresh().then(paintHomeWeather);
      }

      root.querySelectorAll("[data-task]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var row = Store.get("tasks", btn.dataset.task);
          if (!row) return;
          row.status = "已完成";
          Store.save("tasks", row);
          UI.toast("已完成：" + row.title, "ok");
          Pages.get("home").render(root);
        });
      });
    }
  });
})();
