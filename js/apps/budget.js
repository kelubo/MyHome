/* ==========================================================================
   budget.js — 预算与储蓄目标
   分类月度预算对照账本支出；储蓄目标跟踪进度与每月所需
   ========================================================================== */
(function () {
  var K = "budgets";
  var G = "goals";
  var CATS = ["餐饮", "居家", "教育", "交通", "医疗", "娱乐", "购物", "其他"];

  function monthKey() { return UI.today().slice(0, 7); }
  function monthLedger() {
    var m = monthKey();
    return Store.all("ledger").filter(function (r) {
      return r.type === "支出" && String(r.date || "").slice(0, 7) === m;
    });
  }
  function spendOf(cat) {
    return monthLedger().filter(function (r) { return r.cat === cat; })
      .reduce(function (s, r) { return s + (Number(r.amount) || 0); }, 0);
  }
  function goalProgress(g) {
    var t = Number(g.target) || 0;
    return t ? Math.min(100, Math.round((Number(g.saved) || 0) / t * 100)) : 0;
  }
  function monthlyNeeded(g) {
    var remain = Math.max(0, (Number(g.target) || 0) - (Number(g.saved) || 0));
    if (!g.dueDate) return Number(g.monthlyPlan) || 0;
    var days = UI.daysFrom(g.dueDate);
    if (days === null) return Number(g.monthlyPlan) || 0;
    if (days <= 0) return remain;
    return Math.ceil(remain / Math.max(1, Math.ceil(days / 30)));
  }

  function openBudget(row, after) {
    UI.openForm({
      title: row ? "编辑预算" : "新增分类预算",
      fields: [
        { key: "cat", label: "分类", type: "select", options: CATS },
        { key: "limit", label: "月度上限", type: "number", min: 0, step: 1 },
        { key: "note", label: "备注", type: "text", full: true }
      ],
      values: row || { cat: CATS[0], limit: 1000, note: "" },
      submitText: row ? "保存修改" : "新增预算",
      validate: function (d) {
        if (!(Number(d.limit) > 0)) return "月度上限需要大于 0";
        return "";
      },
      onSubmit: function (d) {
        Store.save(K, Object.assign({}, row || {}, {
          cat: d.cat, limit: Number(d.limit) || 0, note: d.note || ""
        }));
        if (after) after();
        return true;
      }
    });
  }

  function openGoal(row, after) {
    UI.openForm({
      title: row ? "编辑储蓄目标" : "新增储蓄目标",
      fields: [
        { key: "name", label: "目标名称", required: true, placeholder: "如 换车首付" },
        { key: "target", label: "目标金额", type: "number", min: 1, step: 100 },
        { key: "saved", label: "已储蓄", type: "number", min: 0, step: 100 },
        { key: "dueDate", label: "目标日期", type: "date" },
        { key: "monthlyPlan", label: "计划每月存", type: "number", min: 0, step: 100 },
        { key: "note", label: "备注", type: "textarea", rows: 2, full: true }
      ],
      values: row || {
        name: "", target: 10000, saved: 0, dueDate: "", monthlyPlan: 500, note: ""
      },
      submitText: row ? "保存修改" : "新增目标",
      validate: function (d) {
        if (!(Number(d.target) > 0)) return "目标金额需要大于 0";
        if (Number(d.saved) > Number(d.target)) return "已储蓄不能超过目标金额";
        return "";
      },
      onSubmit: function (d) {
        Store.save(G, Object.assign({}, row || {}, {
          name: d.name,
          target: Number(d.target) || 0,
          saved: Number(d.saved) || 0,
          dueDate: d.dueDate || "",
          monthlyPlan: Number(d.monthlyPlan) || 0,
          note: d.note || ""
        }));
        if (after) after();
        return true;
      }
    });
  }

  function openDeposit(goal, after) {
    UI.openForm({
      title: "存入储蓄",
      sub: goal.name + " · 已存 " + UI.money(goal.saved) + " / " + UI.money(goal.target),
      fields: [
        { key: "amount", label: "本次存入", type: "number", min: 1, step: 100 },
        { key: "note", label: "备注", type: "text", full: true, placeholder: "如 本月工资结余" }
      ],
      values: { amount: Number(goal.monthlyPlan) || 500, note: "" },
      submitText: "确认存入",
      validate: function (d) {
        if (!(Number(d.amount) > 0)) return "存入金额需要大于 0";
        return "";
      },
      onSubmit: function (d) {
        var next = Math.min(Number(goal.target) || 0, (Number(goal.saved) || 0) + (Number(d.amount) || 0));
        Store.save(G, Object.assign({}, goal, { saved: next }));
        if (after) after();
        return true;
      }
    });
  }

  Pages.register({
    id: "budget",
    name: "预算与储蓄",
    group: "账目",
    icon: "trend",
    desc: "月度预算与储蓄目标",
    keywords: "预算 储蓄 目标 存款 超支 换车 旅行基金",
    render: function (root) {
      var state = { tab: "budget" };

      function paint() {
        var budgets = Store.all(K);
        var goals = Store.all(G);
        var spent = monthLedger().reduce(function (s, r) { return s + (Number(r.amount) || 0); }, 0);
        var totalLimit = budgets.reduce(function (s, b) { return s + (Number(b.limit) || 0); }, 0);
        var over = budgets.filter(function (b) { return spendOf(b.cat) > Number(b.limit); }).length;
        var goalSaved = goals.reduce(function (s, g) { return s + (Number(g.saved) || 0); }, 0);
        var goalTarget = goals.reduce(function (s, g) { return s + (Number(g.target) || 0); }, 0);
        var needMonthly = goals.reduce(function (s, g) { return s + monthlyNeeded(g); }, 0);

        var stats = state.tab === "budget"
          ? [
              { label: "预算总额", value: UI.money(totalLimit), note: "本月分类上限" },
              { label: "本月支出", value: UI.money(spent), note: monthKey() },
              { label: "剩余", value: UI.money(totalLimit - spent), note: totalLimit - spent < 0 ? "已超出预算" : "可用余额", tone: totalLimit - spent < 0 ? "danger" : "", noteTone: totalLimit - spent < 0 ? "danger" : "" },
              { label: "超支分类", value: over, note: over ? "需要控制" : "暂时正常", tone: over ? "warn" : "", noteTone: over ? "warn" : "" }
            ]
          : [
              { label: "储蓄目标", value: goals.length, note: "进行中" },
              { label: "已储蓄", value: UI.money(goalSaved), note: "全部目标" },
              { label: "目标总额", value: UI.money(goalTarget), note: goalTarget ? Math.round(goalSaved / goalTarget * 100) + "% 完成" : "—" },
              { label: "每月需存", value: UI.money(needMonthly), note: "按目标日期估算" }
            ];

        root.innerHTML = UI.pageHead({
          eyebrow: "MyHome · 账目",
          icon: "trend",
          title: "预算与储蓄",
          desc: "用账本的真实支出对照月度预算，同时跟踪换车、旅行等储蓄目标。",
          actions: UI.btn({
            label: state.tab === "budget" ? "新增预算" : "新增目标",
            icon: "plus", primary: true, id: "budgetAdd"
          }) + " " + '<a class="btn" href="#/ledger">去账本</a>'
        }) +
          UI.statsHTML(stats) +
          '<div class="toolbar"><div class="seg" id="budgetSeg">' +
            '<button data-tab="budget"' + (state.tab === "budget" ? ' class="is-active"' : "") + ">月度预算</button>" +
            '<button data-tab="goal"' + (state.tab === "goal" ? ' class="is-active"' : "") + ">储蓄目标</button>" +
          "</div><div class=\"spacer\"></div><span class=\"pill\">" +
            (state.tab === "budget" ? budgets.length + " 个分类" : goals.length + " 个目标") + "</span></div>" +
          '<div id="budgetBody">' + (state.tab === "budget" ? budgetBody(budgets) : goalBody(goals)) + "</div>";

        bind();
      }

      function budgetBody(budgets) {
        if (!budgets.length) return UI.emptyHTML("还没有月度预算", "先给餐饮、居家等分类设一个月度上限。");
        var unbudgeted = {};
        monthLedger().forEach(function (r) {
          if (!budgets.some(function (b) { return b.cat === r.cat; })) {
            unbudgeted[r.cat] = (unbudgeted[r.cat] || 0) + (Number(r.amount) || 0);
          }
        });
        var html = '<div class="grid grid--2">' + budgets.map(function (b) {
          var used = spendOf(b.cat);
          var limit = Number(b.limit) || 0;
          var pct = limit ? Math.round(used / limit * 100) : 0;
          var over = used > limit;
          var remain = limit - used;
          return '<div class="card">' +
            '<div class="card-head"><div><div class="card-title">' + UI.esc(b.cat) + "</div>" +
            '<div class="card-sub">' + (b.note ? UI.esc(b.note) : "本月分类预算") + "</div></div>" +
            '<div class="spacer"></div><span class="tag tag--' + (over ? "danger" : pct >= 80 ? "warn" : "ok") + '">' +
              (over ? "超支 " + UI.money(used - limit) : pct + "%") + "</span></div>" +
            '<div class="row" style="align-items:baseline;gap:6px;margin-top:10px">' +
              '<span style="font-family:var(--font-display);font-size:26px;line-height:1;color:var(--ink)">' + UI.money(used) + "</span>" +
              '<span class="small muted">/ ' + UI.money(limit) + "</span>" +
            "</div>" +
            '<div class="meter" style="margin-top:12px"><span style="width:' + Math.min(100, pct) + "%;" +
              (over ? "background:var(--danger)" : "") + '"></span></div>' +
            '<div class="row" style="margin-top:8px"><span class="small muted">' +
              (remain >= 0 ? "剩余 " + UI.money(remain) : "已超 " + UI.money(-remain)) + "</span>" +
              '<div class="spacer"></div><button class="icon-btn" data-edit="' + UI.esc(b.id) + '" title="编辑">' + UI.icon("edit", 14) + "</button>" +
              '<button class="icon-btn" data-del="' + UI.esc(b.id) + '" title="删除">' + UI.icon("trash", 14) + "</button></div>" +
          "</div>";
        }).join("") + "</div>";

        var extra = Object.keys(unbudgeted);
        if (extra.length) {
          html += '<div class="card" style="margin-top:16px"><div class="card-head"><div>' +
            '<div class="card-title">未设预算的分类</div><div class="card-sub">本月已有支出，但还没有预算上限</div></div></div>' +
            '<div class="row" style="flex-wrap:wrap;gap:8px">' + extra.map(function (cat) {
              return '<span class="pill">' + UI.esc(cat) + " · " + UI.money(unbudgeted[cat]) + "</span>";
            }).join("") + "</div></div>";
        }
        return html;
      }

      function goalBody(goals) {
        if (!goals.length) return UI.emptyHTML("还没有储蓄目标", "建一个旅行基金或换车目标，看看每月需要存多少。");
        return '<div class="grid grid--2">' + goals.map(function (g) {
          var pct = goalProgress(g);
          var remain = Math.max(0, (Number(g.target) || 0) - (Number(g.saved) || 0));
          var need = monthlyNeeded(g);
          var due = g.dueDate ? UI.rel(g.dueDate) : "未设日期";
          return '<div class="card">' +
            '<div class="card-head"><div><div class="card-title">' + UI.esc(g.name) + "</div>" +
            '<div class="card-sub">' + (g.dueDate ? UI.md(g.dueDate) + " · " + due : "长期目标") + "</div></div>" +
            '<div class="spacer"></div><span class="tag tag--' + (pct >= 100 ? "ok" : pct >= 50 ? "accent" : "muted") + '">' + pct + "%</span></div>" +
            '<div class="row" style="align-items:baseline;gap:6px;margin-top:10px">' +
              '<span style="font-family:var(--font-display);font-size:26px;line-height:1;color:var(--ink)">' + UI.money(g.saved) + "</span>" +
              '<span class="small muted">/ ' + UI.money(g.target) + "</span>" +
            "</div>" +
            '<div class="meter" style="margin-top:12px"><span style="width:' + pct + '%"></span></div>' +
            '<dl class="kv" style="grid-template-columns:76px minmax(0,1fr);gap:6px 10px;margin-top:10px">' +
              "<dt>还差</dt><dd>" + UI.money(remain) + "</dd>" +
              "<dt>每月需存</dt><dd>" + UI.money(need) + "</dd>" +
            "</dl>" +
            (g.note ? '<div class="small muted" style="margin-top:6px;line-height:1.6">' + UI.esc(g.note) + "</div>" : "") +
            '<div class="row" style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border)">' +
              '<button class="btn btn-sm btn-primary" data-deposit="' + UI.esc(g.id) + '">' + UI.icon("plus", 13) + "存入</button>" +
              '<div class="spacer"></div>' +
              '<button class="icon-btn" data-edit="' + UI.esc(g.id) + '" title="编辑">' + UI.icon("edit", 14) + "</button>" +
              '<button class="icon-btn" data-del="' + UI.esc(g.id) + '" title="删除">' + UI.icon("trash", 14) + "</button>" +
            "</div>" +
          "</div>";
        }).join("") + "</div>";
      }

      function bind() {
        root.querySelector("#budgetAdd").addEventListener("click", function () {
          if (state.tab === "budget") openBudget(null, paint);
          else openGoal(null, paint);
        });
        root.querySelectorAll("[data-tab]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            state.tab = btn.getAttribute("data-tab");
            paint();
          });
        });
        root.querySelectorAll("[data-edit]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            if (state.tab === "budget") {
              var b = Store.get(K, btn.getAttribute("data-edit"));
              if (b) openBudget(b, paint);
            } else {
              var g = Store.get(G, btn.getAttribute("data-edit"));
              if (g) openGoal(g, paint);
            }
          });
        });
        root.querySelectorAll("[data-del]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var key = state.tab === "budget" ? K : G;
            var row = Store.get(key, btn.getAttribute("data-del"));
            if (!row) return;
            UI.confirm({
              title: state.tab === "budget" ? "删除预算" : "删除目标",
              text: "将删除「" + (row.cat || row.name) + "」。",
              confirmText: "删除"
            }).then(function (ok) {
              if (!ok) return;
              Store.remove(key, row.id);
              UI.toast("已删除", "ok");
              paint();
            });
          });
        });
        root.querySelectorAll("[data-deposit]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var g = Store.get(G, btn.getAttribute("data-deposit"));
            if (g) openDeposit(g, paint);
          });
        });
      }

      paint();
    }
  });
})();
