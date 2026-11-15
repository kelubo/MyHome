/* ==========================================================================
   life.js — 日常：任务看板 / 纪念日 / 每周菜单 / 购物库存 / 菜谱大全 /
             公告板 / 订阅续费 / 文档归档 / 图书管理
   仅使用 UI.* 与 styles.css 已有类，数据读写统一走 API / Store。
   ========================================================================== */
(function () {
  "use strict";

  var MEALS = ["早", "午", "晚", "加餐"];
  var SHOP_CATS = ["蔬果", "肉蛋", "乳品", "主食", "日用", "其他"];
  var SHOP_CAT_HINT = {
    "番茄": "蔬果", "黄瓜": "蔬果", "西兰花": "蔬果", "雪梨": "蔬果", "小葱": "蔬果",
    "葱姜": "蔬果", "蒜": "蔬果", "姜": "蔬果", "银耳": "干货",
    "鸡蛋": "肉蛋", "鸡翅中": "肉蛋", "鲈鱼": "肉蛋", "鸡胸肉": "肉蛋", "冻虾": "肉蛋",
    "牛奶": "乳品", "酸奶": "乳品",
    "小米": "主食", "面粉": "主食", "红糖": "主食", "冰糖": "主食", "酵母": "主食"
  };

  function pad2(n) { return String(n).padStart(2, "0"); }

  function isoDate(d) {
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }

  function startOfWeek(date) {
    var d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    var off = (d.getDay() + 6) % 7; // 周一为 0
    d.setDate(d.getDate() - off);
    return d;
  }

  function skeletonHTML(heights) {
    return '<div class="stack">' + heights.map(function (h) {
      return '<div class="skeleton" style="height:' + h + 'px"></div>';
    }).join("") + "</div>";
  }

  function initialOf(name) {
    var s = String(name == null ? "" : name).trim();
    return s ? s.charAt(0) : "我";
  }

  function toneClass(tone) { return tone ? " tag--" + tone : ""; }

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

  function guessShopCat(name) {
    return SHOP_CAT_HINT[name] || "其他";
  }

  /* ======================================================================
     01 · 任务看板
     ====================================================================== */
  Pages.register({
    id: "tasks",
    name: "任务看板",
    group: "日常",
    icon: "kanban",
    desc: "家务分工与待办进度，一眼看清谁该做什么",
    keywords: "任务 待办 看板 分工 家务 todo",
    render: function (root) {
      var STATUSES = ["待办", "进行中", "已完成"];
      var STATUS_DOT = { "待办": "warn", "进行中": "accent", "已完成": "ok" };
      var rows = [];

      function head() {
        return UI.pageHead({
          eyebrow: "日常 · 01",
          icon: "kanban",
          title: "任务看板",
          desc: "家里的琐事分三列管理；点卡片改细节，底部的下拉可以直接换状态。",
          actions: '<div class="row" style="gap:6px">' +
            UI.btn({ label: "生成待办", icon: "sparkle", id: "taskAuto" }) +
            UI.btn({ label: "新增任务", icon: "plus", primary: true, id: "taskAdd" }) + "</div>"
        });
      }

      function dueInfo(t) {
        if (!t.due) return { text: "未设截止", tone: "" };
        var n = UI.daysFrom(t.due);
        if (t.status === "已完成") return { text: UI.md(t.due) + " 截止", tone: "ok" };
        if (n === 0) return { text: "今天到期", tone: "accent" };
        if (n > 0) return { text: "还有 " + n + " 天", tone: n <= 2 ? "warn" : "" };
        return { text: "已过 " + (-n) + " 天", tone: "danger" };
      }

      function cardHTML(t) {
        var due = dueInfo(t);
        var pTone = t.priority === "高" ? "warn" : t.priority === "低" ? "info" : "";
        return '<div class="kcard" data-task="' + UI.esc(t.id) + '">' +
          '<div class="kcard-title">' + UI.esc(t.title) + "</div>" +
          '<div class="kcard-meta">' +
            '<span class="tag' + toneClass(pTone) + '">' + UI.esc(t.priority || "中") + " 优先</span>" +
            '<span class="tag' + toneClass(due.tone) + '">' + UI.esc(due.text) + "</span>" +
            (t.autoKey ? '<span class="tag tag--outline">自动</span>' : "") +
          "</div>" +
          '<div class="kcard-foot">' +
            '<span class="avatar">' + UI.esc(initialOf(t.assignee)) + "</span>" +
            '<span class="small muted">' + UI.esc(t.assignee || "我") + "</span>" +
            '<select data-status-select data-id="' + UI.esc(t.id) + '" aria-label="切换状态">' +
              STATUSES.map(function (s) {
                return '<option value="' + s + '"' + (s === t.status ? " selected" : "") + ">" + s + "</option>";
              }).join("") +
            "</select>" +
            '<span class="item-actions"><button class="icon-btn" data-task-del="' + UI.esc(t.id) + '" title="删除任务">' + UI.icon("trash", 14) + "</button></span>" +
          "</div>" +
        "</div>";
      }

      function paint() {
        var today = Store.today();
        var todo = rows.filter(function (t) { return t.status === "待办"; }).length;
        var doing = rows.filter(function (t) { return t.status === "进行中"; }).length;
        var done = rows.filter(function (t) { return t.status === "已完成"; }).length;
        var dueToday = rows.filter(function (t) { return t.due === today && t.status !== "已完成"; }).length;

        root.innerHTML = head() + UI.statsHTML([
          { label: "待办", value: todo, note: "还没开始" },
          { label: "进行中", value: doing, note: "正在推进", tone: "accent" },
          { label: "已完成", value: done, note: "共 " + rows.length + " 项" },
          { label: "今日到期", value: dueToday, note: dueToday ? "今天要收尾" : "今天没有硬 deadline", tone: dueToday ? "warn" : "", noteTone: dueToday ? "warn" : "" }
        ]) +
          '<div class="kanban">' + STATUSES.map(function (status) {
            var items = rows.filter(function (t) { return t.status === status; }).slice().sort(function (a, b) {
              var na = a.due ? UI.daysFrom(a.due) : 9999;
              var nb = b.due ? UI.daysFrom(b.due) : 9999;
              return na - nb;
            });
            var empty = '<div class="empty" style="padding:24px 10px;margin-top:4px">' +
              '<div class="empty-title">暂无' + status + "</div>" +
              '<div class="empty-sub">' + (status === "已完成" ? "完成一件小事后会自动出现在这里。" : "从右上角新增一件要办的事。") + "</div></div>";
            return '<div class="kanban-col">' +
              '<div class="kanban-head">' +
                '<span class="dot dot--' + STATUS_DOT[status] + '"></span>' +
                '<span class="k-title">' + status + "</span>" +
                '<span class="k-count">' + items.length + "</span>" +
              "</div>" +
              (items.length ? items.map(cardHTML).join("") : empty) +
            "</div>";
          }).join("") + "</div>";

        bind();
      }

      function find(id) {
        return rows.filter(function (r) { return r.id === id; })[0];
      }

      function openEditor(row) {
        UI.openForm({
          title: row ? "编辑任务" : "新增任务",
          sub: "负责人、优先级和截止日都可以随时调整",
          fields: [
            { key: "title", label: "任务", type: "text", required: true, full: true, placeholder: "如 预约空调上门清洗" },
            { key: "assignee", label: "负责人", type: "select", required: true, options: ["王先生", "王太太", "小满", "奶奶", "我"] },
            { key: "priority", label: "优先级", type: "select", options: ["高", "中", "低"] },
            { key: "status", label: "状态", type: "select", options: STATUSES },
            { key: "due", label: "截止日期", type: "date" },
            { key: "note", label: "备注", type: "textarea", full: true, placeholder: "需要准备什么、联系谁" }
          ],
          values: row || { status: "待办", priority: "中", assignee: "我", due: Store.today(), note: "" },
          successText: "任务已保存",
          onSubmit: function (data) {
            var payload = Object.assign({}, row || {}, data);
            if (!payload.id) payload.id = Store.uid("t");
            return API.save("tasks", payload).then(function () { reload(); });
          }
        });
      }

      /* 从账单、维保、仓库低库存、逾期借出里整理待办；autoKey 保证不重复生成 */
      function autoCandidates() {
        var out = [];
        Store.all("bills").forEach(function (b) {
          var n = UI.daysFrom(b.nextDate);
          if (n === null || n > 7) return;
          out.push({
            autoKey: "bill:" + b.id, title: "缴费 · " + b.name, due: b.nextDate,
            priority: n <= 1 ? "高" : "中",
            note: UI.money(b.amount) + " · " + b.cycle + " · 来自缴费账单"
          });
        });
        Store.all("upkeep").forEach(function (r) {
          var n = UI.daysFrom(r.nextDate);
          if (n === null || n > 30) return;
          out.push({
            autoKey: "upkeep:" + r.id, title: "维保 · " + r.name, due: r.nextDate,
            priority: n <= 3 ? "高" : "中",
            note: [r.target, "来自维保计划"].filter(Boolean).join(" · ")
          });
        });
        Store.all("storeItems").forEach(function (s) {
          if (Number(s.qty) > Number(s.minQty)) return;
          out.push({
            autoKey: "stock:" + s.id, title: "补货 · " + s.name, due: Store.today(),
            priority: "低",
            note: "库存 " + s.qty + (s.unit || "") + "，低于下限 " + s.minQty + " · 来自仓库"
          });
        });
        Store.all("lendings").forEach(function (r) {
          var n = UI.daysFrom(r.dueDate);
          if (r.status !== "借出" || n === null || n >= 0) return;
          out.push({
            autoKey: "lend:" + r.id, title: "催还 · " + r.name, due: Store.today(),
            priority: "中",
            note: "借给 " + r.borrower + "，已逾期 " + (-n) + " 天 · 来自借出归还"
          });
        });
        return out;
      }

      function autoGenerate() {
        var existing = {};
        Store.all("tasks").forEach(function (t) { if (t.autoKey) existing[t.autoKey] = 1; });
        var pending = autoCandidates().filter(function (c) { return !existing[c.autoKey]; });
        if (!pending.length) {
          UI.toast("没有需要生成的待办", "ok");
          return;
        }
        UI.confirm({
          title: "生成待办",
          text: "从账单、维保、仓库低库存和逾期借出中整理出 " + pending.length +
            " 项待办，已生成过的不会重复。",
          confirmText: "生成 " + pending.length + " 项"
        }).then(function (ok) {
          if (!ok) return;
          pending.forEach(function (c) {
            Store.save("tasks", {
              title: c.title, assignee: "我", priority: c.priority,
              status: "待办", due: c.due, note: c.note, autoKey: c.autoKey
            });
          });
          UI.toast("已生成 " + pending.length + " 项待办", "ok");
          reload();
        });
      }

      function bind() {
        root.querySelector("#taskAdd").addEventListener("click", function () { openEditor(null); });
        var autoBtn = root.querySelector("#taskAuto");
        if (autoBtn) autoBtn.addEventListener("click", autoGenerate);

        root.querySelectorAll("[data-task]").forEach(function (el) {
          el.addEventListener("click", function () {
            var row = find(el.getAttribute("data-task"));
            if (row) openEditor(row);
          });
        });

        root.querySelectorAll("[data-status-select]").forEach(function (sel) {
          sel.addEventListener("click", function (e) { e.stopPropagation(); });
          sel.addEventListener("change", function (e) {
            e.stopPropagation();
            var row = find(sel.getAttribute("data-id"));
            if (!row) return;
            var status = sel.value;
            API.save("tasks", Object.assign({}, row, { status: status })).then(function () {
              UI.toast(status === "已完成" ? "已完成：" + row.title : "已移到「" + status + "」", "ok");
              reload();
            });
          });
        });

        root.querySelectorAll("[data-task-del]").forEach(function (btn) {
          btn.addEventListener("click", function (e) {
            e.stopPropagation();
            var row = find(btn.getAttribute("data-task-del"));
            if (!row) return;
            UI.confirm({
              title: "删除任务",
              text: "将删除「" + row.title + "」，删除后不可恢复。",
              confirmText: "删除"
            }).then(function (ok) {
              if (!ok) return;
              API.remove("tasks", row.id).then(function () {
                UI.toast("已删除任务", "ok");
                reload();
              });
            });
          });
        });
      }

      function reload() {
        API.list("tasks").then(function (list) {
          rows = list;
          paint();
        });
      }

      root.innerHTML = head() + skeletonHTML([84, 280]);
      API.list("tasks").then(function (list) {
        rows = list;
        paint();
      });
    }
  });

  /* ======================================================================
     02 · 纪念日
     ====================================================================== */
  Pages.register({
    id: "calendar",
    name: "纪念日",
    group: "日常",
    icon: "calendar",
    desc: "生日、纪念日与缴费日，提前记着",
    keywords: "日历 纪念日 生日 倒计时 缴费 节日",
    render: function (root) {
      var TYPES = ["生日", "纪念日", "缴费", "节日", "其他"];
      var now = new Date();
      var state = { y: now.getFullYear(), m: now.getMonth(), type: "" };
      var events = [];

      function head() {
        return UI.pageHead({
          eyebrow: "日常 · 02",
          icon: "calendar",
          title: "纪念日",
          desc: "生日、结婚纪念日、物业费和节日都在一张月历上；右侧按天倒数。",
          actions: UI.btn({ label: "新增事件", icon: "plus", primary: true, id: "calAdd" })
        });
      }

      function filtered() {
        return events.filter(function (e) { return !state.type || e.type === state.type; });
      }

      function occurrenceKey(e) {
        var base = UI.parseDate(e.date);
        if (!base) return null;
        var last = new Date(state.y, state.m + 1, 0).getDate();
        if (e.cycle === "每月") {
          return isoDate(new Date(state.y, state.m, Math.min(base.getDate(), last)));
        }
        if (e.cycle === "每年") {
          if (base.getMonth() !== state.m) return null;
          return isoDate(new Date(state.y, state.m, Math.min(base.getDate(), last)));
        }
        return base.getFullYear() === state.y && base.getMonth() === state.m ? e.date : null;
      }

      function eventsOn(date) {
        return filtered().filter(function (e) { return occurrenceKey(e) === date; });
      }

      function find(id) {
        return events.filter(function (e) { return e.id === id; })[0];
      }

      function openEditor(row, date) {
        UI.openForm({
          title: row ? "编辑事件" : "新增事件",
          sub: "设置循环后会自动计算下一次的日期",
          fields: [
            { key: "title", label: "标题", type: "text", required: true, full: true, placeholder: "如 小满生日 / 物业费" },
            { key: "type", label: "类型", type: "select", required: true, options: TYPES },
            { key: "date", label: "日期", type: "date", required: true },
            { key: "cycle", label: "循环", type: "select", options: ["每年", "每月", "不重复"] },
            { key: "note", label: "备注", type: "textarea", full: true, placeholder: "提前订蛋糕、带什么证件" }
          ],
          values: row || { type: "生日", cycle: "每年", date: date || Store.today(), note: "" },
          successText: "事件已保存",
          onSubmit: function (data) {
            var payload = Object.assign({}, row || {}, data);
            if (!payload.id) payload.id = Store.uid("e");
            return API.save("events", payload).then(function () { reload(); });
          }
        });
      }

      function openDetail(e) {
        UI.modal({
          title: e.title,
          sub: e.type + " · " + e.cycle,
          body: '<dl class="kv">' +
            "<dt>原始日期</dt><dd>" + UI.fullDate(e.date) + "</dd>" +
            "<dt>下一次</dt><dd>" + UI.fullDate(nextOccurrence(e)) + "（" + UI.rel(nextOccurrence(e)) + "）</dd>" +
            "<dt>类型</dt><dd>" + UI.esc(e.type) + "</dd>" +
            "<dt>循环</dt><dd>" + UI.esc(e.cycle) + "</dd>" +
            "<dt>备注</dt><dd>" + UI.esc(e.note || "—") + "</dd>" +
            "</dl>",
          actions: [
            { label: "关闭" },
            { label: "编辑", tone: "primary", icon: "edit", onClick: function () { openEditor(e); } },
            {
              label: "删除", tone: "danger", icon: "trash",
              onClick: function () {
                return UI.confirm({
                  title: "删除事件",
                  text: "将删除「" + e.title + "」，删除后不可恢复。",
                  confirmText: "删除"
                }).then(function (ok) {
                  if (!ok) return false;
                  return API.remove("events", e.id).then(function () {
                    UI.toast("已删除事件", "ok");
                    reload();
                  });
                });
              }
            }
          ]
        });
      }

      function openDay(date, list) {
        var m = UI.modal({
          title: UI.fullDate(date),
          sub: UI.weekday(date) + (date === Store.today() ? " · 就是今天" : ""),
          body: list.length
            ? '<div class="stack" style="gap:6px">' + list.map(function (e) {
                return '<div class="list-item" style="padding:10px 2px">' +
                  '<div class="item-main">' +
                    '<div class="item-title">' + UI.esc(e.title) + "</div>" +
                    '<div class="item-sub">' + UI.esc(e.type) + " · " + UI.esc(e.cycle) + "</div>" +
                  "</div>" +
                  '<button class="btn btn-sm" data-day-edit="' + UI.esc(e.id) + '">' + UI.icon("edit", 13) + "编辑</button>" +
                "</div>";
              }).join("") + "</div>"
            : UI.emptyHTML("这一天还没有安排", "可以记一个生日、缴费日或家庭小聚。"),
          actions: [
            { label: "关闭" },
            { label: "在这一天新增", tone: "primary", icon: "plus", onClick: function () { openEditor(null, date); } }
          ]
        });
        m.el.querySelectorAll("[data-day-edit]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var e = find(btn.getAttribute("data-day-edit"));
            if (e) openEditor(e);
          });
        });
      }

      function paint() {
        var list = filtered();
        var today = Store.today();
        var first = new Date(state.y, state.m, 1);
        var offset = (first.getDay() + 6) % 7;
        var daysInMonth = new Date(state.y, state.m + 1, 0).getDate();
        var total = Math.ceil((offset + daysInMonth) / 7) * 7;
        var cells = ["一", "二", "三", "四", "五", "六", "日"].map(function (w) {
          return '<div class="cal-dow">周' + w + "</div>";
        }).join("");

        for (var i = 0; i < total; i++) {
          var dayNum = i - offset + 1;
          if (dayNum < 1 || dayNum > daysInMonth) {
            cells += '<div class="cal-cell is-out"></div>';
            continue;
          }
          var date = isoDate(new Date(state.y, state.m, dayNum));
          var dayEvents = eventsOn(date);
          cells += '<div class="cal-cell' + (date === today ? " is-today" : "") + '" data-date="' + date + '">' +
            '<span class="cal-day">' + dayNum + "</span>" +
            dayEvents.slice(0, 2).map(function (e) {
              var accent = e.type === "生日" || e.type === "纪念日";
              return '<span class="cal-ev' + (accent ? " cal-ev--accent" : "") + '" data-ev="' + UI.esc(e.id) + '" style="cursor:pointer">' + UI.esc(e.title) + "</span>";
            }).join("") +
            (dayEvents.length > 2 ? '<span class="cal-ev">还有 ' + (dayEvents.length - 2) + " 个</span>" : "") +
          "</div>";
        }

        var upcoming = list.map(function (e) {
          return { e: e, next: nextOccurrence(e) };
        }).filter(function (x) {
          return UI.daysFrom(x.next) >= 0;
        }).sort(function (a, b) {
          return UI.daysFrom(a.next) - UI.daysFrom(b.next);
        }).slice(0, 8);

        root.innerHTML = head() +
          '<div class="toolbar">' +
            '<div class="seg" id="calSeg">' +
              '<button class="' + (state.type === "" ? "is-active" : "") + '" data-type="">全部</button>' +
              TYPES.map(function (t) {
                return '<button class="' + (state.type === t ? "is-active" : "") + '" data-type="' + t + '">' + t + "</button>";
              }).join("") +
            "</div>" +
            '<div class="spacer"></div>' +
            '<span class="pill">' + list.length + " 个日子</span>" +
          "</div>" +
          '<div class="cal-wrap">' +
            '<div class="card">' +
              '<div class="cal-head">' +
                '<button class="icon-btn" id="calPrev" title="上个月">' + UI.icon("chevron-left", 16) + "</button>" +
                '<div class="cal-month">' + state.y + " 年 " + (state.m + 1) + " 月</div>" +
                '<div class="spacer"></div>' +
                '<button class="btn btn-sm" id="calToday">回到今天</button>' +
                '<button class="icon-btn" id="calNext" title="下个月">' + UI.icon("chevron-right", 16) + "</button>" +
              "</div>" +
              '<div class="cal-grid">' + cells + "</div>" +
            "</div>" +
            '<div class="card">' +
              '<div class="card-head"><div>' +
                '<div class="card-title">最近倒计时</div>' +
                '<div class="card-sub">按今天往后最近的 8 个日子</div>' +
              "</div></div>" +
              (upcoming.length ? upcoming.map(function (x) {
                var n = UI.daysFrom(x.next);
                var label = n === 0 ? "就是今天" : n > 0 ? "还有 " + n + " 天" : "已过 " + (-n) + " 天";
                return '<div class="count-card" data-count-ev="' + UI.esc(x.e.id) + '" style="cursor:pointer">' +
                  '<div class="count-num' + (n === 0 ? " is-today" : "") + '">' + (n === 0 ? "今天" : Math.abs(n)) + "</div>" +
                  '<div class="count-info">' +
                    '<div class="count-title">' + UI.esc(x.e.title) + "</div>" +
                    '<div class="count-sub">' + UI.md(x.next) + " · " + UI.esc(x.e.type) + " · " + label + "</div>" +
                  "</div></div>";
              }).join("") : UI.emptyHTML("还没有纪念日", "点右上角新增一个值得记住的日子。")) +
            "</div>" +
          "</div>";

        bind();
      }

      function bind() {
        root.querySelector("#calAdd").addEventListener("click", function () { openEditor(null, Store.today()); });

        root.querySelectorAll("#calSeg button").forEach(function (btn) {
          btn.addEventListener("click", function () {
            state.type = btn.getAttribute("data-type");
            paint();
          });
        });

        root.querySelector("#calPrev").addEventListener("click", function () {
          var d = new Date(state.y, state.m - 1, 1);
          state.y = d.getFullYear();
          state.m = d.getMonth();
          paint();
        });

        root.querySelector("#calNext").addEventListener("click", function () {
          var d = new Date(state.y, state.m + 1, 1);
          state.y = d.getFullYear();
          state.m = d.getMonth();
          paint();
        });

        root.querySelector("#calToday").addEventListener("click", function () {
          var t = new Date();
          state.y = t.getFullYear();
          state.m = t.getMonth();
          paint();
        });

        root.querySelectorAll("[data-ev]").forEach(function (chip) {
          chip.addEventListener("click", function (e) {
            e.stopPropagation();
            var ev = find(chip.getAttribute("data-ev"));
            if (ev) openDetail(ev);
          });
        });

        root.querySelectorAll("[data-count-ev]").forEach(function (row) {
          row.addEventListener("click", function () {
            var ev = find(row.getAttribute("data-count-ev"));
            if (ev) openDetail(ev);
          });
        });

        root.querySelectorAll("[data-date]").forEach(function (cell) {
          cell.addEventListener("click", function () {
            var date = cell.getAttribute("data-date");
            var dayEvents = eventsOn(date);
            if (dayEvents.length) openDay(date, dayEvents);
            else openEditor(null, date);
          });
        });
      }

      function reload() {
        API.list("events").then(function (list) {
          events = list;
          paint();
        });
      }

      root.innerHTML = head() + skeletonHTML([120, 320]);
      API.list("events").then(function (list) {
        events = list;
        paint();
      });
    }
  });

  /* ======================================================================
     03 · 每周菜单
     ====================================================================== */
  Pages.register({
    id: "menu",
    name: "每周菜单",
    group: "日常",
    icon: "calendar-days",
    desc: "一周三餐提前排，买菜不抓瞎",
    keywords: "菜单 每周 三餐 菜谱 采购 食材",
    render: function (root) {
      var state = { weekStart: isoDate(startOfWeek(new Date())) };
      var menus = [];
      var recipes = [];

      function head() {
        return UI.pageHead({
          eyebrow: "日常 · 03",
          icon: "calendar-days",
          title: "每周菜单",
          desc: "点格子安排早、午、晚与加餐；排好后可以把整周食材合并进购物清单。",
          actions: ""
        });
      }

      function recipeName(id) {
        var r = recipes.filter(function (x) { return x.id === id; })[0];
        return r ? r.name : "";
      }

      function findMenu(day, meal) {
        return menus.filter(function (m) {
          return m.weekStart === state.weekStart && Number(m.day) === Number(day) && m.meal === meal;
        })[0];
      }

      function openCell(day, meal) {
        var row = findMenu(day, meal);
        var date = UI.addDays(state.weekStart, day);
        var m = UI.modal({
          title: UI.weekday(date) + " · " + meal,
          sub: UI.fullDate(date) + " · 安排一餐",
          body: '<div class="form-grid">' +
            '<div class="field full"><label class="field-label" for="menuRecipe">从菜谱选择</label>' +
              '<select class="select" id="menuRecipe">' +
                '<option value="">不选菜谱（自由填写）</option>' +
                recipes.map(function (r) {
                  return '<option value="' + UI.esc(r.id) + '"' + (row && row.recipeId === r.id ? " selected" : "") + ">" +
                    UI.esc(r.name) + " · " + UI.esc(r.cat) + "</option>";
                }).join("") +
              "</select></div>" +
            '<div class="field full"><label class="field-label" for="menuText">或直接写一行</label>' +
              '<input class="input" id="menuText" type="text" value="' + UI.esc(row && !row.recipeId ? row.text : "") + '" placeholder="如 奶奶家吃饭 / 楼下小馆 / 剩菜">' +
            "</div>" +
            '<p class="field-hint full">选择菜谱后优先记菜谱；两边都留空会清空这一格。</p>' +
          "</div>",
          actions: [
            {
              label: "清空这一格", tone: "danger",
              onClick: function () {
                if (!row) { UI.toast("这一格本来就是空的", "warn"); return false; }
                return API.remove("menu", row.id).then(function () {
                  UI.toast("已清空这一格", "ok");
                  reload();
                });
              }
            },
            { label: "取消" },
            {
              label: "保存", tone: "primary", icon: "check",
              onClick: function (wrap) {
                var recipeId = wrap.querySelector("#menuRecipe").value;
                var text = wrap.querySelector("#menuText").value.trim();
                if (!recipeId && !text) {
                  if (!row) { UI.toast("这一格本来就是空的", "warn"); return false; }
                  return API.remove("menu", row.id).then(function () {
                    UI.toast("已清空这一格", "ok");
                    reload();
                  });
                }
                var payload = {
                  id: row ? row.id : Store.uid("m"),
                  weekStart: state.weekStart,
                  day: day,
                  meal: meal,
                  recipeId: recipeId,
                  text: recipeId ? "" : text
                };
                return API.save("menu", payload).then(function () {
                  UI.toast(recipeId ? "已安排菜谱" : "已记下这一餐", "ok");
                  reload();
                });
              }
            }
          ]
        });
        var first = m.el.querySelector("#menuRecipe");
        if (first) setTimeout(function () { first.focus(); }, 60);
      }

      function aggregate() {
        var weekMenu = menus.filter(function (m) { return m.weekStart === state.weekStart && m.recipeId; });
        if (!weekMenu.length) { UI.toast("本周还没有安排菜谱", "warn"); return; }

        var map = {};
        weekMenu.forEach(function (m) {
          var r = recipes.filter(function (x) { return x.id === m.recipeId; })[0];
          if (!r) return;
          (r.ingredients || []).forEach(function (ing) {
            var unit = ing.unit || "份";
            var key = ing.name + "|" + unit;
            if (!map[key]) map[key] = { name: ing.name, unit: unit, qty: 0, cat: guessShopCat(ing.name) };
            map[key].qty += Number(ing.qty) || 0;
          });
        });
        var items = Object.keys(map).map(function (k) { return map[k]; });
        if (!items.length) { UI.toast("本周菜谱里没有食材", "warn"); return; }

        var work = Store.all("shopping").map(function (s) { return Object.assign({}, s); });
        var jobs = [];
        items.forEach(function (it) {
          var same = work.filter(function (s) { return !s.done && s.name === it.name; })[0];
          if (same) {
            same.qty = (Number(same.qty) || 0) + it.qty;
            if (!same.unit) same.unit = it.unit;
            same._dirty = true;
          } else {
            var nw = { id: Store.uid("s"), name: it.name, qty: it.qty, unit: it.unit, cat: it.cat, done: false, _dirty: true };
            work.push(nw);
          }
        });
        work.filter(function (s) { return s._dirty; }).forEach(function (s) {
          var copy = Object.assign({}, s);
          delete copy._dirty;
          jobs.push(API.save("shopping", copy));
        });
        Promise.all(jobs).then(function () {
          UI.toast("已加入 " + items.length + " 项食材", "ok");
        });
      }

      function paint() {
        var today = Store.today();
        var weekMenu = menus.filter(function (m) { return m.weekStart === state.weekStart; });
        var filled = weekMenu.filter(function (m) { return m.recipeId || (m.text && m.text.trim()); });
        var used = {};
        filled.forEach(function (m) { if (m.recipeId) used[m.recipeId] = 1; });
        var weekEnd = UI.addDays(state.weekStart, 6);

        var grid = '<div class="week-dow"></div>';
        for (var d = 0; d < 7; d++) {
          var date = UI.addDays(state.weekStart, d);
          grid += '<div class="week-dow' + (date === today ? " is-today" : "") + '">' +
            UI.weekday(date) + "<br>" + UI.md(date) + "</div>";
        }
        MEALS.forEach(function (meal) {
          grid += '<div class="week-meal">' + meal + "</div>";
          for (var day = 0; day < 7; day++) {
            var row = findMenu(day, meal);
            var title = row ? (row.recipeId ? recipeName(row.recipeId) : row.text) : "";
            grid += '<div class="week-cell' + (title ? " is-filled" : "") + '" data-cell="' + day + '" data-meal="' + meal + '">' +
              (title
                ? '<span class="wc-main">' + UI.esc(title) + "</span>" +
                  '<span class="wc-sub">' + (row.recipeId ? "按菜谱做" : "自由安排") + "</span>"
                : "<span>+ 安排</span>") +
            "</div>";
          }
        });

        root.innerHTML = head() + UI.statsHTML([
          { label: "本周已安排", value: filled.length, note: "共 28 个格子" },
          { label: "用到菜谱", value: Object.keys(used).length, note: "不重复的菜", tone: "accent" },
          { label: "还没排", value: 28 - filled.length, note: "可以留白" },
          { label: "本周", value: UI.md(state.weekStart), note: UI.md(weekEnd) + " 结束" }
        ]) +
          '<div class="toolbar">' +
            '<button class="icon-btn" id="menuPrev" title="上一周">' + UI.icon("chevron-left", 16) + "</button>" +
            '<span class="pill">' + UI.md(state.weekStart) + " - " + UI.md(weekEnd) + "</span>" +
            '<button class="icon-btn" id="menuNext" title="下一周">' + UI.icon("chevron-right", 16) + "</button>" +
            '<button class="btn btn-sm" id="menuToday">回到本周</button>' +
            '<div class="spacer"></div>' +
            '<a class="btn btn-sm" href="#/pantry">' + UI.icon("cart", 14) + "购物清单</a>" +
            '<button class="btn btn-primary" id="menuShop">' + UI.icon("sparkle", 15) + "汇总本周食材</button>" +
          "</div>" +
          '<div class="card card--tight">' +
            '<div class="week-scroll"><div class="week-grid">' + grid + "</div></div>" +
            '<div class="note note--plain" style="margin-top:12px">' + UI.icon("info", 14) +
              "<span>点任意格子安排这一餐；「汇总本周食材」会把菜谱里的食材按名称与单位合并，加入 <a href=\"#/pantry\">购物清单</a>。</span></div>" +
          "</div>";

        bind();
      }

      function bind() {
        root.querySelectorAll("[data-cell]").forEach(function (cell) {
          cell.addEventListener("click", function () {
            openCell(Number(cell.getAttribute("data-cell")), cell.getAttribute("data-meal"));
          });
        });

        root.querySelector("#menuPrev").addEventListener("click", function () {
          state.weekStart = UI.addDays(state.weekStart, -7);
          paint();
        });
        root.querySelector("#menuNext").addEventListener("click", function () {
          state.weekStart = UI.addDays(state.weekStart, 7);
          paint();
        });
        root.querySelector("#menuToday").addEventListener("click", function () {
          state.weekStart = isoDate(startOfWeek(new Date()));
          paint();
        });
        root.querySelector("#menuShop").addEventListener("click", aggregate);
      }

      function reload() {
        Promise.all([API.list("menu"), API.list("recipes")]).then(function (res) {
          menus = res[0];
          recipes = res[1];
          paint();
        });
      }

      root.innerHTML = head() + skeletonHTML([84, 300]);
      Promise.all([API.list("menu"), API.list("recipes")]).then(function (res) {
        menus = res[0];
        recipes = res[1];
        paint();
      });
    }
  });

  /* ======================================================================
     04 · 菜谱大全
     ====================================================================== */
  Pages.register({
    id: "recipes",
    name: "菜谱大全",
    group: "日常",
    icon: "utensils",
    desc: "家常菜谱、食材清单与做法步骤",
    keywords: "菜谱 做饭 食材 步骤 家常菜",
    render: function (root) {
      var CATS = ["全部", "早餐", "午餐", "晚餐", "汤羹", "甜点"];
      var state = { cat: "全部", q: "" };
      var recipes = [];

      function head() {
        return UI.pageHead({
          eyebrow: "日常 · 04",
          icon: "utensils",
          title: "菜谱大全",
          desc: "把家里常做的菜记下来：食材用量、步骤和顺手的小窍门。",
          actions: UI.btn({ label: "新增菜谱", icon: "plus", primary: true, id: "recipeAdd" })
        });
      }

      function find(id) {
        return recipes.filter(function (r) { return r.id === id; })[0];
      }

      function parseIngredients(text) {
        return String(text || "").split(/\n+/).map(function (line) {
          return line.trim();
        }).filter(Boolean).map(function (line) {
          var parts = line.split(/\s+/);
          var name = parts.shift() || "食材";
          var qty = 1;
          var unit = "份";
          if (parts.length && !isNaN(Number(parts[0]))) {
            qty = Number(parts.shift());
          }
          if (parts.length) unit = parts.join("");
          return { name: name, qty: qty, unit: unit };
        });
      }

      function openEditor(row) {
        var values = row
          ? {
              name: row.name,
              cat: row.cat,
              servings: row.servings,
              time: row.time,
              ingredientsText: (row.ingredients || []).map(function (i) {
                return i.name + " " + i.qty + " " + i.unit;
              }).join("\n"),
              stepsText: (row.steps || []).join("\n"),
              tip: row.tip || ""
            }
          : {
              name: "",
              cat: state.cat === "全部" ? "晚餐" : state.cat,
              servings: 2,
              time: 20,
              ingredientsText: "",
              stepsText: "",
              tip: ""
            };

        UI.openForm({
          title: row ? "编辑菜谱" : "新增菜谱",
          sub: "食材每行「名称 数量 单位」，步骤每行一步",
          size: "lg",
          fields: [
            { key: "name", label: "菜名", type: "text", required: true },
            { key: "cat", label: "分类", type: "select", required: true, options: CATS.slice(1) },
            { key: "servings", label: "份数（人）", type: "number", min: 1 },
            { key: "time", label: "耗时（分钟）", type: "number", min: 1 },
            { key: "ingredientsText", label: "食材", type: "textarea", full: true, rows: 4, placeholder: "番茄 2 个\n鸡蛋 3 个" },
            { key: "stepsText", label: "步骤", type: "textarea", full: true, rows: 5, placeholder: "番茄切块。\n热锅倒油，炒鸡蛋。" },
            { key: "tip", label: "小贴士", type: "textarea", full: true }
          ],
          values: values,
          successText: "菜谱已保存",
          onSubmit: function (data) {
            var payload = Object.assign({}, row || {}, {
              id: row ? row.id : Store.uid("r"),
              name: data.name,
              cat: data.cat,
              servings: Number(data.servings) || 1,
              time: Number(data.time) || 0,
              ingredients: parseIngredients(data.ingredientsText),
              steps: String(data.stepsText || "").split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean),
              tip: data.tip
            });
            return API.save("recipes", payload).then(function () { reload(); });
          }
        });
      }

      function openDetail(r) {
        var ing = r.ingredients || [];
        var steps = r.steps || [];
        var body =
          '<div class="grid grid--2">' +
            "<div>" +
              '<div class="section-label"><span class="txt">食材</span><span class="more">' + ing.length + " 种</span></div>" +
              '<div class="card card--flat card--tight">' +
                (ing.length ? ing.map(function (i) {
                  return '<div class="between" style="padding:6px 0"><span>' + UI.esc(i.name) + '</span><span class="mono">' + UI.esc(i.qty) + " " + UI.esc(i.unit) + "</span></div>";
                }).join("") : '<span class="small muted">还没有写食材</span>') +
              "</div>" +
            "</div>" +
            "<div>" +
              '<div class="section-label"><span class="txt">小贴士</span></div>' +
              (r.tip
                ? '<div class="note">' + UI.icon("sparkle", 16) + "<span>" + UI.esc(r.tip) + "</span></div>"
                : '<div class="note note--plain">' + UI.icon("info", 16) + "<span>还没有记录小贴士。</span></div>") +
              '<dl class="kv" style="margin-top:14px">' +
                "<dt>分类</dt><dd>" + UI.esc(r.cat) + "</dd>" +
                "<dt>份数</dt><dd>" + (r.servings || 1) + " 人份</dd>" +
                "<dt>耗时</dt><dd>" + (r.time || 0) + " 分钟</dd>" +
              "</dl>" +
            "</div>" +
          "</div>" +
          '<div class="section-label" style="margin-top:18px"><span class="txt">做法</span><span class="more">共 ' + steps.length + " 步</span></div>" +
          '<div class="prose">' +
            (steps.length ? "<ol>" + steps.map(function (s) { return "<li>" + UI.esc(s) + "</li>"; }).join("") + "</ol>" : '<p class="muted">还没有写做法。</p>') +
          "</div>";

        UI.modal({
          title: r.name,
          sub: r.cat + " · " + (r.servings || 1) + " 人份 · " + (r.time || 0) + " 分钟",
          size: "lg",
          body: body,
          actions: [
            { label: "关闭" },
            { label: "编辑", tone: "primary", icon: "edit", onClick: function () { openEditor(r); } },
            {
              label: "删除", tone: "danger", icon: "trash",
              onClick: function () {
                return UI.confirm({
                  title: "删除菜谱",
                  text: "将删除「" + r.name + "」，删除后不可恢复。",
                  confirmText: "删除"
                }).then(function (ok) {
                  if (!ok) return false;
                  return API.remove("recipes", r.id).then(function () {
                    UI.toast("已删除菜谱", "ok");
                    reload();
                  });
                });
              }
            }
          ]
        });
      }

      function haystack(r) {
        return (r.name + " " + r.cat + " " + (r.tip || "") + " " +
          (r.ingredients || []).map(function (i) { return i.name; }).join(" ")).toLowerCase();
      }

      function listRows() {
        var q = state.q.trim().toLowerCase();
        return recipes.filter(function (r) {
          if (state.cat !== "全部" && r.cat !== state.cat) return false;
          if (q && haystack(r).indexOf(q) === -1) return false;
          return true;
        });
      }

      function cardHTML(r) {
        return '<div class="card card--hover" data-recipe="' + UI.esc(r.id) + '" style="cursor:pointer">' +
          '<div class="row" style="align-items:flex-start">' +
            '<div style="flex:1;min-width:0">' +
              '<div class="item-title">' + UI.esc(r.name) + "</div>" +
              '<div class="item-sub">' + UI.esc(r.cat) + " · " + (r.time || 0) + " 分钟</div>" +
            "</div>" +
            '<span class="tag tag--accent">' + UI.esc(r.cat) + "</span>" +
          "</div>" +
          '<div class="item-meta">' +
            "<span>" + (r.servings || 1) + " 人份</span>" +
            "<span>" + (r.ingredients || []).length + " 种食材</span>" +
            "<span>" + (r.steps || []).length + " 步</span>" +
          "</div>" +
          '<div class="item-sub" style="margin-top:8px">' + UI.esc((r.ingredients || []).map(function (i) { return i.name; }).join("、")) + "</div>" +
          '<hr class="divider" style="margin:12px 0 10px">' +
          '<div class="row"><span class="small muted">点击查看做法</span><div class="spacer"></div>' + UI.icon("arrow-right", 14) + "</div>" +
        "</div>";
      }

      function paintList() {
        var box = root.querySelector("#recipeList");
        if (!box) return;
        var list = listRows();
        box.innerHTML = list.length
          ? '<div class="grid grid--3">' + list.map(cardHTML).join("") + "</div>"
          : UI.emptyHTML("没有找到菜谱", "换个关键词，或点右上角新增一道家常菜。");
        var count = root.querySelector("#recipeCount");
        if (count) count.textContent = list.length + " 道菜";
        bindCards();
      }

      function bindCards() {
        root.querySelectorAll("[data-recipe]").forEach(function (card) {
          card.addEventListener("click", function () {
            var r = find(card.getAttribute("data-recipe"));
            if (r) openDetail(r);
          });
        });
      }

      function paint() {
        root.innerHTML = head() +
          '<div class="toolbar">' +
            '<div class="seg" id="recipeSeg">' +
              CATS.map(function (c) {
                return '<button class="' + (state.cat === c ? "is-active" : "") + '" data-cat="' + c + '">' + c + "</button>";
              }).join("") +
            "</div>" +
            '<div class="spacer"></div>' +
            '<span class="pill" id="recipeCount"></span>' +
            '<div class="searchbar">' + UI.icon("search", 14) +
              '<input class="input" id="recipeSearch" type="search" placeholder="搜索菜名 / 食材 / 简介" value="' + UI.esc(state.q) + '">' +
            "</div>" +
          "</div>" +
          '<div id="recipeList"></div>';

        root.querySelector("#recipeAdd").addEventListener("click", function () { openEditor(null); });
        root.querySelectorAll("#recipeSeg button").forEach(function (btn) {
          btn.addEventListener("click", function () {
            state.cat = btn.getAttribute("data-cat");
            paint();
          });
        });
        var search = root.querySelector("#recipeSearch");
        search.addEventListener("input", function () {
          state.q = search.value;
          paintList();
        });
        paintList();
      }

      function reload() {
        API.list("recipes").then(function (list) {
          recipes = list;
          paint();
        });
      }

      root.innerHTML = head() + skeletonHTML([84, 250]);
      API.list("recipes").then(function (list) {
        recipes = list;
        paint();
      });
    }
  });

  /* ======================================================================
     05 · 购物库存
     ====================================================================== */
  Pages.register({
    id: "pantry",
    name: "购物库存",
    group: "日常",
    icon: "cart",
    desc: "购物清单与冰箱库存，临期先吃",
    keywords: "购物 清单 冰箱 库存 保质期 采购",
    render: function (root) {
      var state = { tab: "shopping" };
      var shopping = [];
      var stock = [];

      function head() {
        return UI.pageHead({
          eyebrow: "日常 · 05",
          icon: "cart",
          title: "购物库存",
          desc: "购物清单按分类打包购买；冰箱库存盯着保质期，先吃临期的。",
          actions: state.tab === "stock"
            ? UI.btn({ label: "新增库存", icon: "plus", primary: true, id: "stockAdd" })
            : ""
        });
      }

      function findShop(id) {
        return shopping.filter(function (s) { return s.id === id; })[0];
      }

      function findStock(id) {
        return stock.filter(function (s) { return s.id === id; })[0];
      }

      function shopRowHTML(s) {
        return '<div class="list-item">' +
          '<button class="icon-btn' + (s.done ? " is-on" : "") + '" data-shop-check="' + UI.esc(s.id) + '" title="' + (s.done ? "标记未买" : "标记已买") + '" style="width:22px;height:22px;border-radius:50%;margin-top:2px">' +
            (s.done ? UI.icon("check", 13) : "") +
          "</button>" +
          '<div class="item-main">' +
            '<div class="item-title">' + (s.done ? "<del>" + UI.esc(s.name) + "</del>" : UI.esc(s.name)) + "</div>" +
            '<div class="item-meta"><span>' + UI.esc(s.qty + " " + s.unit) + "</span></div>" +
          "</div>" +
          '<span class="item-actions"><button class="icon-btn" data-shop-del="' + UI.esc(s.id) + '" title="删除">' + UI.icon("trash", 14) + "</button></span>" +
        "</div>";
      }

      function stockCardHTML(r) {
        var n = r.expire ? UI.daysFrom(r.expire) : null;
        var status = n === null
          ? { text: "未设保质期", tone: "" }
          : n < 0
            ? { text: "已过期 " + (-n) + " 天", tone: "danger" }
            : n <= 7
              ? { text: n + " 天后过期", tone: "warn" }
              : { text: "有效期充足", tone: "ok" };
        return '<div class="card card--hover">' +
          '<div class="card-head">' +
            "<div>" +
              '<div class="card-title">' + UI.esc(r.name) + "</div>" +
              '<div class="card-sub">' + UI.esc(r.cat) + " · 库存 " + UI.esc(r.qty + " " + r.unit) + "</div>" +
            "</div>" +
            '<div class="spacer"></div>' +
            '<span class="tag' + toneClass(status.tone) + '">' + status.text + "</span>" +
          "</div>" +
          '<dl class="kv">' +
            "<dt>保质期至</dt><dd>" + (r.expire ? UI.fullDate(r.expire) + "（" + UI.rel(r.expire) + "）" : "未登记") + "</dd>" +
          "</dl>" +
          '<hr class="divider" style="margin:12px 0 10px">' +
          '<div class="row">' +
            '<button class="btn btn-sm" data-stock-edit="' + UI.esc(r.id) + '">' + UI.icon("edit", 13) + "编辑</button>" +
            '<button class="btn btn-sm btn-danger" data-stock-del="' + UI.esc(r.id) + '">' + UI.icon("trash", 13) + "删除</button>" +
          "</div>" +
        "</div>";
      }

      function quickAddCard() {
        var fields = [
          { key: "name", label: "名称", type: "text", required: true, placeholder: "如 生姜" },
          { key: "qty", label: "数量", type: "number", min: 1 },
          { key: "unit", label: "单位", type: "text", placeholder: "个 / 袋 / 瓶" },
          { key: "cat", label: "分类", type: "select", options: SHOP_CATS }
        ];
        return '<div class="card" style="margin-top:16px">' +
          '<div class="card-head"><div>' +
            '<div class="card-title">快速添加</div>' +
            '<div class="card-sub">想到什么就补一笔，不用翻菜单</div>' +
          "</div></div>" +
          '<form id="quickShop">' + UI.formHTML(fields, { qty: 1, unit: "个", cat: "蔬果" }) + "</form>" +
          '<div class="row" style="margin-top:12px">' +
            '<button class="btn btn-primary" id="quickShopAdd">' + UI.icon("plus", 15) + "加入清单</button>" +
          "</div>" +
        "</div>";
      }

      function shoppingBody() {
        var done = shopping.filter(function (s) { return s.done; }).length;
        var pct = shopping.length ? Math.round(done / shopping.length * 100) : 0;
        var html = head() +
          '<div class="toolbar">' +
            '<div class="seg" id="pantrySeg">' +
              '<button class="is-active" data-tab="shopping">购物清单</button>' +
              '<button data-tab="stock">冰箱库存</button>' +
            "</div>" +
            '<div class="spacer"></div>' +
            '<span class="pill">' + shopping.length + " 项采购</span>" +
          "</div>" +
          '<div class="card" style="margin-bottom:16px">' +
            '<div class="between">' +
              "<div>" +
                '<div class="card-title">本周采购进度</div>' +
                '<div class="card-sub">已买 ' + done + " / 共 " + shopping.length + " 项</div>" +
              "</div>" +
              '<span class="tag' + (shopping.length && done === shopping.length ? " tag--ok" : " tag--warn") + '">' + pct + "%</span>" +
            "</div>" +
            '<div class="meter" style="margin-top:10px"><span style="width:' + pct + '%"></span></div>' +
          "</div>";

        if (!shopping.length) {
          html += UI.emptyHTML("购物清单是空的", "从每周菜单汇总，或在下面快速添加。");
        } else {
          var cats = SHOP_CATS.slice();
          shopping.forEach(function (s) { if (cats.indexOf(s.cat) === -1) cats.push(s.cat); });
          var groups = cats.filter(function (cat) {
            return shopping.some(function (s) { return s.cat === cat; });
          });
          html += '<div class="grid grid--2">' + groups.map(function (cat) {
            var items = shopping.filter(function (s) { return s.cat === cat; });
            var left = items.filter(function (s) { return !s.done; }).length;
            return '<div class="card">' +
              '<div class="card-head"><div>' +
                '<div class="card-title">' + UI.esc(cat) + "</div>" +
                '<div class="card-sub">' + (left ? left + " 项待买" : "都已买齐") + "</div>" +
              "</div><div class=\"spacer\"></div>" +
                '<span class="pill">' + items.length + " 项</span>" +
              "</div>" +
              '<div class="list">' + items.map(shopRowHTML).join("") + "</div>" +
            "</div>";
          }).join("") + "</div>";
        }
        html += quickAddCard();
        root.innerHTML = html;
        bindShopping();
      }

      function stockBody() {
        var soon = stock.filter(function (r) {
          var n = r.expire ? UI.daysFrom(r.expire) : null;
          return n !== null && n >= 0 && n <= 7;
        }).length;
        var expired = stock.filter(function (r) {
          var n = r.expire ? UI.daysFrom(r.expire) : null;
          return n !== null && n < 0;
        }).length;
        var cats = {};
        stock.forEach(function (r) { cats[r.cat] = 1; });

        root.innerHTML = head() +
          '<div class="toolbar">' +
            '<div class="seg" id="pantrySeg">' +
              '<button data-tab="shopping">购物清单</button>' +
              '<button class="is-active" data-tab="stock">冰箱库存</button>' +
            "</div>" +
            '<div class="spacer"></div>' +
            '<span class="pill">' + stock.length + " 类库存</span>" +
          "</div>" +
          UI.statsHTML([
            { label: "在库品类", value: stock.length, note: "登记中的食材" },
            { label: "临期", value: soon, note: soon ? "7 天内要吃" : "暂时没有", tone: soon ? "warn" : "", noteTone: soon ? "warn" : "" },
            { label: "已过期", value: expired, note: expired ? "尽快清理" : "暂无", tone: expired ? "danger" : "", noteTone: expired ? "danger" : "" },
            { label: "分类", value: Object.keys(cats).length, note: "个存放类别" }
          ]) +
          (stock.length
            ? '<div class="grid grid--3">' + stock.map(stockCardHTML).join("") + "</div>"
            : UI.emptyHTML("冰箱还没有登记库存", "把牛奶、鸡蛋和临期食材记下来，过期前会亮提醒。"));

        bindStock();
      }

      function paint() {
        if (state.tab === "stock") stockBody();
        else shoppingBody();
      }

      function bindTabs() {
        root.querySelectorAll("#pantrySeg [data-tab]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            state.tab = btn.getAttribute("data-tab");
            paint();
          });
        });
      }

      function bindShopping() {
        bindTabs();
        root.querySelectorAll("[data-shop-check]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var row = findShop(btn.getAttribute("data-shop-check"));
            if (!row) return;
            var next = !row.done;
            API.save("shopping", Object.assign({}, row, { done: next })).then(function () {
              UI.toast(next ? "已标记「" + row.name + "」已买" : "「" + row.name + "」放回清单", "ok");
              reload();
            });
          });
        });
        root.querySelectorAll("[data-shop-del]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var row = findShop(btn.getAttribute("data-shop-del"));
            if (!row) return;
            API.remove("shopping", row.id).then(function () {
              UI.toast("已从清单移除", "ok");
              reload();
            });
          });
        });
        var addBtn = root.querySelector("#quickShopAdd");
        if (addBtn) {
          addBtn.addEventListener("click", function () {
            var form = root.querySelector("#quickShop");
            var fields = [
              { key: "name", label: "名称", type: "text" },
              { key: "qty", label: "数量", type: "number" },
              { key: "unit", label: "单位", type: "text" },
              { key: "cat", label: "分类", type: "select" }
            ];
            var data = UI.readForm(form, fields);
            if (!data.name) { UI.toast("请先填写名称", "warn"); return; }
            API.save("shopping", {
              id: Store.uid("s"),
              name: data.name,
              qty: Number(data.qty) || 1,
              unit: data.unit || "个",
              cat: data.cat || "其他",
              done: false
            }).then(function () {
              UI.toast("已加入购物清单", "ok");
              reload();
            });
          });
        }
      }

      function openStockEditor(row) {
        UI.openForm({
          title: row ? "编辑库存" : "新增库存",
          sub: "保质期会用于临期与过期提醒",
          fields: [
            { key: "name", label: "名称", type: "text", required: true },
            { key: "qty", label: "数量", type: "number", min: 0 },
            { key: "unit", label: "单位", type: "text" },
            { key: "cat", label: "分类", type: "select", options: ["乳品", "肉蛋", "蔬果", "干货", "冷冻", "调味", "其他"] },
            { key: "expire", label: "保质期至", type: "date", full: true }
          ],
          values: row || { qty: 1, unit: "袋", cat: "乳品", expire: UI.addDays(Store.today(), 7) },
          successText: "库存已保存",
          onSubmit: function (data) {
            var payload = Object.assign({}, row || {}, data);
            if (!payload.id) payload.id = Store.uid("k");
            return API.save("stock", payload).then(function () { reload(); });
          }
        });
      }

      function bindStock() {
        bindTabs();
        var add = root.querySelector("#stockAdd");
        if (add) add.addEventListener("click", function () { openStockEditor(null); });

        root.querySelectorAll("[data-stock-edit]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var row = findStock(btn.getAttribute("data-stock-edit"));
            if (row) openStockEditor(row);
          });
        });

        root.querySelectorAll("[data-stock-del]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var row = findStock(btn.getAttribute("data-stock-del"));
            if (!row) return;
            UI.confirm({
              title: "删除库存",
              text: "将删除「" + row.name + "」的库存记录。",
              confirmText: "删除"
            }).then(function (ok) {
              if (!ok) return;
              API.remove("stock", row.id).then(function () {
                UI.toast("已删除库存", "ok");
                reload();
              });
            });
          });
        });
      }

      function reload() {
        Promise.all([API.list("shopping"), API.list("stock")]).then(function (res) {
          shopping = res[0];
          stock = res[1];
          paint();
        });
      }

      root.innerHTML = head() + skeletonHTML([84, 200]);
      Promise.all([API.list("shopping"), API.list("stock")]).then(function (res) {
        shopping = res[0];
        stock = res[1];
        paint();
      });
    }
  });

  /* ======================================================================
     06 · 公告板
     ====================================================================== */
  Pages.register({
    id: "board",
    name: "公告板",
    group: "日常",
    icon: "pin",
    desc: "置顶家事通知、分工与留言",
    keywords: "公告 通知 分工 留言 置顶 家庭会议",
    render: function (root) {
      var TAGS = ["公告", "通知", "分工", "留言", "提醒"];
      var TONE = { "公告": "accent", "通知": "info", "分工": "ok", "留言": "", "提醒": "warn" };
      var state = { tag: "" };
      var rows = [];

      function head() {
        return UI.pageHead({
          eyebrow: "日常 · 06",
          icon: "pin",
          title: "公告板",
          desc: "家里的事写在墙上：置顶的永远排最前，标签可以快速筛。",
          actions: UI.btn({ label: "写一条公告", icon: "plus", primary: true, id: "boardAdd" })
        });
      }

      function find(id) {
        return rows.filter(function (b) { return b.id === id; })[0];
      }

      function cardHTML(b) {
        return '<div class="card card--hover">' +
          '<div class="row" style="align-items:flex-start">' +
            '<div style="flex:1;min-width:0">' +
              '<div class="item-title">' + UI.esc(b.title) + "</div>" +
              '<div class="item-sub">' + UI.esc(b.author) + " · " + UI.rel(b.createdAt) + "</div>" +
            "</div>" +
            '<div class="row" style="gap:4px;flex:none">' +
              (b.pinned ? '<span class="tag tag--accent">' + UI.icon("pin", 11) + "置顶</span>" : "") +
              '<span class="tag' + toneClass(TONE[b.tag]) + '">' + UI.esc(b.tag) + "</span>" +
            "</div>" +
          "</div>" +
          '<div class="item-sub" style="margin-top:10px">' + UI.esc(b.content) + "</div>" +
          '<hr class="divider" style="margin:12px 0 10px">' +
          '<div class="row">' +
            '<span class="tag tag--outline">' + UI.esc(b.author) + "</span>" +
            '<div class="spacer"></div>' +
            '<button class="btn btn-sm" data-board-pin="' + UI.esc(b.id) + '">' + UI.icon("pin", 13) + (b.pinned ? "取消置顶" : "置顶") + "</button>" +
            '<button class="icon-btn" data-board-del="' + UI.esc(b.id) + '" title="删除公告">' + UI.icon("trash", 15) + "</button>" +
          "</div>" +
        "</div>";
      }

      function paint() {
        var list = rows.filter(function (b) { return !state.tag || b.tag === state.tag; }).slice().sort(function (a, b) {
          if (!!b.pinned !== !!a.pinned) return b.pinned ? 1 : -1;
          return UI.daysFrom(b.createdAt) - UI.daysFrom(a.createdAt);
        });

        root.innerHTML = head() +
          '<div class="toolbar">' +
            '<div class="seg" id="boardSeg">' +
              '<button class="' + (state.tag === "" ? "is-active" : "") + '" data-tag="">全部</button>' +
              TAGS.map(function (t) {
                return '<button class="' + (state.tag === t ? "is-active" : "") + '" data-tag="' + t + '">' + t + "</button>";
              }).join("") +
            "</div>" +
            '<div class="spacer"></div>' +
            '<span class="pill">' + list.length + " 条</span>" +
          "</div>" +
          (list.length
            ? '<div class="grid grid--2">' + list.map(cardHTML).join("") + "</div>"
            : UI.emptyHTML("公告板还是空的", "写一条通知或者分工，家里人一进来就能看到。"));

        bind();
      }

      function openEditor() {
        UI.openForm({
          title: "写一条公告",
          sub: "置顶后会永远排在最前面",
          fields: [
            { key: "title", label: "标题", type: "text", required: true, full: true, placeholder: "如 周末大扫除分工" },
            { key: "content", label: "内容", type: "textarea", required: true, full: true, rows: 4 },
            { key: "tag", label: "标签", type: "select", options: TAGS },
            { key: "author", label: "署名", type: "select", options: ["王先生", "王太太", "小满", "奶奶", "我"] },
            { key: "pinned", label: "置顶", type: "checkbox", checkLabel: "置顶这条公告", full: true }
          ],
          values: { tag: "通知", author: "我", pinned: false },
          successText: "公告已发布",
          onSubmit: function (data) {
            var payload = Object.assign({ id: Store.uid("b"), createdAt: Store.today() }, data);
            return API.save("board", payload).then(function () { reload(); });
          }
        });
      }

      function bind() {
        root.querySelector("#boardAdd").addEventListener("click", openEditor);

        root.querySelectorAll("#boardSeg button").forEach(function (btn) {
          btn.addEventListener("click", function () {
            state.tag = btn.getAttribute("data-tag");
            paint();
          });
        });

        root.querySelectorAll("[data-board-pin]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var row = find(btn.getAttribute("data-board-pin"));
            if (!row) return;
            var next = !row.pinned;
            API.save("board", Object.assign({}, row, { pinned: next })).then(function () {
              UI.toast(next ? "已置顶" : "已取消置顶", "ok");
              reload();
            });
          });
        });

        root.querySelectorAll("[data-board-del]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var row = find(btn.getAttribute("data-board-del"));
            if (!row) return;
            UI.confirm({
              title: "删除公告",
              text: "将删除「" + row.title + "」，删除后不可恢复。",
              confirmText: "删除"
            }).then(function (ok) {
              if (!ok) return;
              API.remove("board", row.id).then(function () {
                UI.toast("已删除公告", "ok");
                reload();
              });
            });
          });
        });
      }

      function reload() {
        API.list("board").then(function (list) {
          rows = list;
          paint();
        });
      }

      root.innerHTML = head() + skeletonHTML([84, 150, 150]);
      API.list("board").then(function (list) {
        rows = list;
        paint();
      });
    }
  });

  /* ======================================================================
     07 · 订阅续费
     ====================================================================== */
  Pages.register({
    id: "subs",
    name: "订阅续费",
    group: "日常",
    icon: "card",
    desc: "会员、宽带、课程与保单的续费日程",
    keywords: "订阅 续费 会员 宽带 保险 摊销",
    render: function (root) {
      var CATS = ["娱乐", "网络", "工具", "教育", "保险", "健康"];

      UI.crud(root, {
        eyebrow: "日常 · 07",
        icon: "card",
        title: "订阅续费",
        desc: "会员、宽带、课程与保单集中登记，按月摊销看清真实开销。",
        addLabel: "新增订阅",
        createTitle: "新增订阅",
        editTitle: "编辑订阅",
        collection: "subs",
        onCreateData: function () { return { id: Store.uid("u") }; },
        search: { fields: ["name", "cat", "note"], placeholder: "搜索订阅名称 / 分类" },
        filters: [{ field: "cat", label: "全部分类", options: CATS }],
        stats: function (rows) {
          var monthly = rows.reduce(function (sum, r) {
            var amount = Number(r.amount) || 0;
            if (r.cycle === "月") return sum + amount;
            if (r.cycle === "季") return sum + amount / 3;
            return sum + amount / 12;
          }, 0);
          var soon = rows.filter(function (r) {
            var n = r.next ? UI.daysFrom(r.next) : null;
            return n !== null && n >= 0 && n <= (Number(r.remindDays) || 7);
          }).length;
          return [
            { label: "每月摊销", value: UI.money(monthly), note: "按周期折算" },
            { label: "每年摊销", value: UI.money(monthly * 12), note: "月度 × 12" },
            { label: "订阅数", value: rows.length, note: "项" },
            { label: "临期", value: soon, note: soon ? "记得续费" : "暂无压力", tone: soon ? "warn" : "", noteTone: soon ? "warn" : "" }
          ];
        },
        sort: function (a, b) {
          var na = a.next ? UI.daysFrom(a.next) : 99999;
          var nb = b.next ? UI.daysFrom(b.next) : 99999;
          return na - nb;
        },
        card: function (r) {
          var n = r.next ? UI.daysFrom(r.next) : null;
          var remind = Number(r.remindDays) || 7;
          var status = n === null
            ? { text: "未设续费日", tone: "" }
            : n < 0
              ? { text: "已过期 " + (-n) + " 天", tone: "danger" }
              : n === 0
                ? { text: "今天续费", tone: "warn" }
                : n <= remind
                  ? { text: n + " 天后续费", tone: "warn" }
                  : { text: "还有 " + n + " 天", tone: "ok" };
          var monthly = r.cycle === "月" ? Number(r.amount) || 0 : r.cycle === "季" ? (Number(r.amount) || 0) / 3 : (Number(r.amount) || 0) / 12;
          return {
            title: r.name,
            sub: UI.money(r.amount) + " / " + r.cycle,
            badges: [status, { text: r.cat, tone: "info" }],
            meta: [
              "下次续费 " + (r.next ? UI.fullDate(r.next) : "—"),
              "提前 " + remind + " 天提醒",
              "折合 " + UI.money(monthly) + " / 月"
            ],
            body: r.note ? UI.esc(r.note) : "",
            footer: '<span class="tag tag--outline">' + UI.esc(r.cat) + "</span>"
          };
        },
        fields: [
          { key: "name", label: "名称", type: "text", required: true, placeholder: "如 视频会员 / 家庭宽带" },
          { key: "amount", label: "金额（元）", type: "number", required: true, min: 0, step: "0.01" },
          { key: "cycle", label: "周期", type: "select", required: true, options: ["月", "季", "年"] },
          { key: "next", label: "下次续费日", type: "date", required: true },
          { key: "remindDays", label: "提前提醒（天）", type: "number", min: 0 },
          { key: "cat", label: "分类", type: "select", required: true, options: CATS },
          { key: "note", label: "备注", type: "textarea", full: true, placeholder: "续费前比价、是否考虑年付" }
        ],
        defaults: function () {
          return { cycle: "月", remindDays: 7, cat: "娱乐", amount: 0, next: UI.addDays(Store.today(), 7) };
        },
        rowName: function (r) { return r.name; },
        emptyTitle: "还没有订阅记录",
        emptySub: "把视频会员、宽带、课程和保险记下来，续费前会提前提醒。"
      });
    }
  });

  /* ======================================================================
     08 · 文档归档
     ====================================================================== */
  Pages.register({
    id: "docs",
    name: "文档归档",
    group: "知识",
    icon: "folder",
    desc: "合同、证件、保修卡与说明书的归档",
    keywords: "文档 合同 证件 保修卡 说明书 附件",
    render: function (root) {
      var CATS = ["全部", "合同", "证件", "保修卡", "说明书", "财务", "其他"];
      var FIELDS = [
        { key: "title", label: "文档名称", type: "text", required: true, full: true, placeholder: "如 房屋租赁合同（2026）" },
        { key: "cat", label: "分类", type: "select", options: CATS.slice(1) },
        { key: "date", label: "签署 / 归档日期", type: "date" },
        { key: "expire", label: "到期日期", type: "date", hint: "长期有效可留空" },
        { key: "note", label: "说明", type: "textarea", full: true, placeholder: "签约方、放在哪一格抽屉" }
      ];
      var state = { cat: "全部", q: "" };
      var rows = [];

      function head() {
        return UI.pageHead({
          eyebrow: "知识 · 02",
          icon: "folder",
          title: "文档归档",
          desc: "重要单据按分类收好；附件只记录文件名与大小，不读取文件内容。",
          actions: UI.btn({ label: "归档新文档", icon: "plus", primary: true, id: "docAdd" })
        });
      }

      function find(id) {
        return rows.filter(function (d) { return d.id === id; })[0];
      }

      function fmtSize(bytes) {
        if (bytes == null) return "—";
        if (bytes < 1024) return bytes + " B";
        if (bytes < 1048576) return Math.round(bytes / 1024) + " KB";
        return (bytes / 1048576).toFixed(1) + " MB";
      }

      function openEditor(row) {
        var files = row && row.files ? row.files.slice() : [];
        var values = Object.assign({ cat: "合同", date: Store.today(), expire: "", note: "" }, row || {});
        var m = UI.modal({
          title: row ? "编辑文档" : "归档新文档",
          sub: "附件为模拟上传，仅记录文件名与大小",
          size: "lg",
          body: '<form id="docForm">' + UI.formHTML(FIELDS, values) + "</form>" +
            '<hr class="divider">' +
            '<div class="between"><span class="field-label">附件</span><span class="pill" id="docCount"></span></div>' +
            '<div class="row" style="margin-top:8px">' +
              '<input class="input" id="docFiles" type="file" multiple style="max-width:360px">' +
              '<span class="field-hint">可选择多个文件</span>' +
            "</div>" +
            '<div class="row" id="docChips" style="gap:6px;margin-top:10px"></div>',
          actions: [
            { label: "取消" },
            {
              label: "保存", tone: "primary", icon: "check",
              onClick: function (wrap) {
                var data = UI.readForm(wrap.querySelector("#docForm"), FIELDS);
                if (!data.title) { UI.toast("请先填写文档名称", "warn"); return false; }
                var payload = Object.assign({}, row || {}, data, { id: row ? row.id : Store.uid("d"), files: files.slice() });
                return API.save("docs", payload).then(function () {
                  UI.toast("文档已保存", "ok");
                  reload();
                });
              }
            }
          ]
        });

        var wrap = m.el;
        var input = wrap.querySelector("#docFiles");
        var box = wrap.querySelector("#docChips");
        var countEl = wrap.querySelector("#docCount");

        function paintFiles() {
          box.innerHTML = files.length
            ? files.map(function (f, i) {
                return '<span class="tag tag--outline">' + UI.icon("file", 11) + UI.esc(f.name) +
                  " · " + UI.esc(f.size) +
                  '<span data-rm-file="' + i + '" style="cursor:pointer" title="移除">' + UI.icon("x", 10) + "</span></span>";
              }).join("")
            : '<span class="small muted">还没有附件</span>';
          countEl.textContent = files.length + " 个";
          box.querySelectorAll("[data-rm-file]").forEach(function (btn) {
            btn.addEventListener("click", function () {
              files.splice(Number(btn.getAttribute("data-rm-file")), 1);
              paintFiles();
            });
          });
        }

        paintFiles();
        input.addEventListener("change", function () {
          Array.prototype.slice.call(input.files).forEach(function (f) {
            var size = fmtSize(f.size);
            var exists = files.some(function (x) { return x.name === f.name && x.size === size; });
            if (!exists) files.push({ name: f.name, size: size });
          });
          input.value = "";
          paintFiles();
        });
      }

      function openDetail(d) {
        var files = d.files || [];
        UI.modal({
          title: d.title,
          sub: d.cat + " · " + files.length + " 个附件",
          size: "lg",
          body: '<dl class="kv">' +
            "<dt>分类</dt><dd>" + UI.esc(d.cat) + "</dd>" +
            "<dt>归档日期</dt><dd>" + (d.date ? UI.fullDate(d.date) : "—") + "</dd>" +
            "<dt>到期日期</dt><dd>" + (d.expire ? UI.fullDate(d.expire) + "（" + UI.rel(d.expire) + "）" : "长期有效") + "</dd>" +
            "<dt>说明</dt><dd>" + UI.esc(d.note || "—") + "</dd>" +
            "</dl>" +
            '<hr class="divider">' +
            '<div class="section-label"><span class="txt">附件</span><span class="more">' + files.length + " 个</span></div>" +
            (files.length
              ? '<div class="stack" style="gap:6px">' + files.map(function (f) {
                  return '<div class="list-item" style="padding:8px 2px">' +
                    '<span class="app-icon">' + UI.icon("file", 16) + "</span>" +
                    '<div class="item-main">' +
                      '<div class="item-title">' + UI.esc(f.name) + "</div>" +
                      '<div class="item-sub">' + UI.esc(f.size) + "</div>" +
                    "</div>" +
                    '<span class="tag tag--outline">只读</span>' +
                  "</div>";
                }).join("") + "</div>"
              : UI.emptyHTML("没有附件", "编辑文档时可以模拟上传文件。")),
          actions: [
            { label: "关闭" },
            { label: "编辑", tone: "primary", icon: "edit", onClick: function () { openEditor(d); } },
            {
              label: "删除", tone: "danger", icon: "trash",
              onClick: function () {
                return UI.confirm({
                  title: "删除文档",
                  text: "将删除「" + d.title + "」及其附件记录，不可恢复。",
                  confirmText: "删除"
                }).then(function (ok) {
                  if (!ok) return false;
                  return API.remove("docs", d.id).then(function () {
                    UI.toast("已删除文档", "ok");
                    reload();
                  });
                });
              }
            }
          ]
        });
      }

      function stats() {
        var fileCount = rows.reduce(function (sum, d) { return sum + (d.files || []).length; }, 0);
        var soon = rows.filter(function (d) {
          var n = d.expire ? UI.daysFrom(d.expire) : null;
          return n !== null && n >= 0 && n <= 30;
        }).length;
        var expired = rows.filter(function (d) {
          var n = d.expire ? UI.daysFrom(d.expire) : null;
          return n !== null && n < 0;
        }).length;
        return [
          { label: "文档数", value: rows.length, note: "份归档" },
          { label: "附件数", value: fileCount, note: "个文件" },
          { label: "30 天内到期", value: soon, note: soon ? "记得续签" : "暂无", tone: soon ? "warn" : "", noteTone: soon ? "warn" : "" },
          { label: "已过期", value: expired, note: expired ? "建议更新" : "暂无", tone: expired ? "danger" : "", noteTone: expired ? "danger" : "" }
        ];
      }

      function listRows() {
        var q = state.q.trim().toLowerCase();
        return rows.filter(function (d) {
          if (state.cat !== "全部" && d.cat !== state.cat) return false;
          if (q) {
            var hay = (d.title + " " + (d.note || "") + " " + (d.files || []).map(function (f) { return f.name; }).join(" ")).toLowerCase();
            if (hay.indexOf(q) === -1) return false;
          }
          return true;
        });
      }

      function cardHTML(d) {
        var n = d.expire ? UI.daysFrom(d.expire) : null;
        var badge = n === null
          ? { text: "长期有效", tone: "" }
          : n < 0
            ? { text: "已过期 " + (-n) + " 天", tone: "danger" }
            : n <= 30
              ? { text: n + " 天后到期", tone: "warn" }
              : { text: "有效", tone: "ok" };
        var files = d.files || [];
        return '<div class="card card--hover" data-doc="' + UI.esc(d.id) + '" style="cursor:pointer">' +
          '<div class="row" style="align-items:flex-start">' +
            '<div style="flex:1;min-width:0">' +
              '<div class="item-title">' + UI.esc(d.title) + "</div>" +
              '<div class="item-sub">' + UI.esc(d.cat) + "</div>" +
            "</div>" +
            '<div class="row" style="gap:4px;flex:none">' +
              '<span class="tag tag--outline">' + UI.esc(d.cat) + "</span>" +
              '<span class="tag' + toneClass(badge.tone) + '">' + badge.text + "</span>" +
            "</div>" +
          "</div>" +
          '<div class="item-meta">' +
            "<span>签署 " + (d.date ? UI.fullDate(d.date) : "—") + "</span>" +
            "<span>到期 " + (d.expire ? UI.fullDate(d.expire) : "长期有效") + "</span>" +
          "</div>" +
          (d.note ? '<div class="item-sub" style="margin-top:9px">' + UI.esc(d.note) + "</div>" : "") +
          (files.length
            ? '<div class="row" style="gap:6px;margin-top:10px">' + files.map(function (f) {
                return '<span class="tag tag--outline">' + UI.icon("file", 11) + UI.esc(f.name) + " · " + UI.esc(f.size) + "</span>";
              }).join("") + "</div>"
            : "") +
          '<div class="row" style="margin-top:10px">' +
            '<span class="small muted">' + files.length + " 个附件</span>" +
            '<div class="spacer"></div>' +
            '<span class="item-actions">' +
              '<button class="icon-btn" data-doc-edit="' + UI.esc(d.id) + '" title="编辑">' + UI.icon("edit", 15) + "</button>" +
              '<button class="icon-btn" data-doc-del="' + UI.esc(d.id) + '" title="删除">' + UI.icon("trash", 15) + "</button>" +
            "</span>" +
          "</div>" +
        "</div>";
      }

      function paintList() {
        var box = root.querySelector("#docList");
        if (!box) return;
        var list = listRows();
        box.innerHTML = list.length
          ? '<div class="grid grid--2">' + list.map(cardHTML).join("") + "</div>"
          : UI.emptyHTML("没有找到文档", "换个关键词，或点右上角归档一份新文档。");
        var count = root.querySelector("#docRowCount");
        if (count) count.textContent = list.length + " 份";
        bindCards();
      }

      function bindCards() {
        root.querySelectorAll("[data-doc]").forEach(function (card) {
          card.addEventListener("click", function () {
            var d = find(card.getAttribute("data-doc"));
            if (d) openDetail(d);
          });
        });
        root.querySelectorAll("[data-doc-edit]").forEach(function (btn) {
          btn.addEventListener("click", function (e) {
            e.stopPropagation();
            var d = find(btn.getAttribute("data-doc-edit"));
            if (d) openEditor(d);
          });
        });
        root.querySelectorAll("[data-doc-del]").forEach(function (btn) {
          btn.addEventListener("click", function (e) {
            e.stopPropagation();
            var d = find(btn.getAttribute("data-doc-del"));
            if (!d) return;
            UI.confirm({
              title: "删除文档",
              text: "将删除「" + d.title + "」及其附件记录，不可恢复。",
              confirmText: "删除"
            }).then(function (ok) {
              if (!ok) return;
              API.remove("docs", d.id).then(function () {
                UI.toast("已删除文档", "ok");
                reload();
              });
            });
          });
        });
      }

      function paint() {
        root.innerHTML = head() + UI.statsHTML(stats()) +
          '<div class="toolbar">' +
            '<div class="seg" id="docSeg">' +
              CATS.map(function (c) {
                return '<button class="' + (state.cat === c ? "is-active" : "") + '" data-cat="' + c + '">' + c + "</button>";
              }).join("") +
            "</div>" +
            '<div class="spacer"></div>' +
            '<span class="pill" id="docRowCount"></span>' +
            '<div class="searchbar">' + UI.icon("search", 14) +
              '<input class="input" id="docSearch" type="search" placeholder="搜索文档名称 / 说明" value="' + UI.esc(state.q) + '">' +
            "</div>" +
          "</div>" +
          '<div id="docList"></div>';

        root.querySelector("#docAdd").addEventListener("click", function () { openEditor(null); });
        root.querySelectorAll("#docSeg button").forEach(function (btn) {
          btn.addEventListener("click", function () {
            state.cat = btn.getAttribute("data-cat");
            paint();
          });
        });
        var search = root.querySelector("#docSearch");
        search.addEventListener("input", function () {
          state.q = search.value;
          paintList();
        });
        paintList();
      }

      function reload() {
        API.list("docs").then(function (list) {
          rows = list;
          paint();
        });
      }

      root.innerHTML = head() + skeletonHTML([84, 140, 140]);
      API.list("docs").then(function (list) {
        rows = list;
        paint();
      });
    }
  });

  /* ======================================================================
     09 · 图书管理
     ====================================================================== */
  Pages.register({
    id: "books",
    name: "图书管理",
    group: "知识",
    icon: "book",
    desc: "家里的书：想读、在读、已读与借出",
    keywords: "图书 书架 阅读 借书 ISBN",
    render: function (root) {
      var CATS = ["历史", "科幻", "亲子", "设计", "生活", "文学", "社科", "工具"];

      UI.crud(root, {
        eyebrow: "知识 · 04",
        icon: "book",
        title: "图书管理",
        desc: "书架上的书按阅读状态与借阅情况归档；借出去的书也能记得要回来。",
        addLabel: "新增图书",
        createTitle: "新增图书",
        editTitle: "编辑图书",
        collection: "books",
        onCreateData: function () { return { id: Store.uid("bk") }; },
        search: { fields: ["title", "author", "isbn", "publisher", "note"], placeholder: "搜索书名 / 作者 / ISBN" },
        filters: [
          { field: "cat", label: "全部分类", options: CATS },
          { field: "status", label: "全部阅读状态", options: ["想读", "在读", "已读"] },
          { field: "borrowed", label: "全部借阅状态", options: ["在库", "借出"] }
        ],
        stats: function (rows) {
          var count = function (s) { return rows.filter(function (r) { return r.status === s; }).length; };
          return [
            { label: "想读", value: count("想读"), note: "待读书单" },
            { label: "在读", value: count("在读"), note: "正在翻", tone: "accent" },
            { label: "已读", value: count("已读"), note: "读完的" },
            { label: "借出", value: rows.filter(function (r) { return r.borrowed === "借出"; }).length, note: "记得要回", tone: "warn" }
          ];
        },
        sort: function (a, b) {
          var order = { "在读": 0, "想读": 1, "已读": 2 };
          if ((order[a.status] || 9) !== (order[b.status] || 9)) return (order[a.status] || 9) - (order[b.status] || 9);
          return (b.year || 0) - (a.year || 0);
        },
        card: function (r) {
          var tone = r.status === "已读" ? "ok" : r.status === "在读" ? "accent" : "";
          return {
            title: r.title,
            sub: r.author + (r.publisher ? " · " + r.publisher : ""),
            badges: [
              { text: r.status, tone: tone },
              { text: r.borrowed, tone: r.borrowed === "借出" ? "warn" : "ok" }
            ],
            meta: [
              r.year ? r.year + " 年" : "",
              r.isbn ? "ISBN " + r.isbn : "",
              r.cat
            ],
            body: (r.rating ? UI.stars(r.rating) + '<span style="margin-left:8px"></span>' : "") +
              (r.note ? UI.esc(r.note) : ""),
            footer: '<span class="tag tag--outline">' + UI.esc(r.cat) + "</span>"
          };
        },
        fields: [
          { key: "title", label: "书名", type: "text", required: true },
          { key: "author", label: "作者", type: "text", required: true },
          { key: "cat", label: "分类", type: "select", required: true, options: CATS },
          { key: "publisher", label: "出版社", type: "text" },
          { key: "pubDate", label: "出版日期", type: "text", placeholder: "如 2014-11" },
          { key: "year", label: "出版年份", type: "number", min: 1900, max: 2100 },
          { key: "isbn", label: "ISBN", type: "text", placeholder: "13 位数字" },
          { key: "status", label: "阅读状态", type: "select", required: true, options: ["想读", "在读", "已读"] },
          { key: "borrowed", label: "借阅状态", type: "select", required: true, options: ["在库", "借出"] },
          { key: "rating", label: "评分", type: "stars" },
          { key: "note", label: "备注", type: "textarea", full: true, placeholder: "借给了谁、什么时候还" }
        ],
        defaults: function () { return { status: "想读", borrowed: "在库", rating: 0, cat: "文学" }; },
        rowName: function (r) { return r.title; },
        emptyTitle: "书架还是空的",
        emptySub: "先把最近在读和想读的几本记下来。"
      });
    }
  });
})();
