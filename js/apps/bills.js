/* ==========================================================================
   bills.js — 缴费与账单
   水电气、物业、通讯、信用卡等固定账单；到期提醒，缴费后可记入家庭账本
   ========================================================================== */
(function () {
  var K = "bills";
  var CATS = ["物业", "水电燃气", "通讯", "金融", "保险", "教育", "其他"];
  var CYCLES = ["每月", "每季", "每年"];

  function all() { return Store.all(K); }
  function monthsOf(cycle) { return cycle === "每季" ? 3 : cycle === "每年" ? 12 : 1; }
  function advance(dateStr, cycle) {
    var d = UI.parseDate(dateStr) || new Date();
    var n = monthsOf(cycle);
    var y = d.getFullYear();
    var m = d.getMonth() + n;
    var day = d.getDate();
    var last = new Date(y, m + 1, 0).getDate();
    var x = new Date(y, m, Math.min(day, last));
    return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0");
  }
  function cycleLabel(cycle) { return cycle === "每季" ? "/ 季" : cycle === "每年" ? "/ 年" : "/ 月"; }
  function ledgerCat(bill) {
    if (bill.cat === "教育") return "教育";
    if (bill.cat === "保险" || String(bill.name).indexOf("车") > -1) return "交通";
    return "居家";
  }
  function statusOf(bill) {
    var n = UI.daysFrom(bill.nextDate);
    if (n === null) return { text: "未设日期", tone: "muted" };
    if (n < 0) return { text: "已逾期 " + (-n) + " 天", tone: "danger" };
    if (n === 0) return { text: "今天到期", tone: "warn" };
    if (n <= 7) return { text: n + " 天后到期", tone: "warn" };
    return { text: n + " 天后", tone: "muted" };
  }

  function openEditor(row, after) {
    UI.openForm({
      title: row ? "编辑账单" : "新增账单",
      sub: "周期账单到期会出现在这里，缴费后自动顺延",
      fields: [
        { key: "name", label: "账单名称", required: true, placeholder: "如 物业费" },
        { key: "cat", label: "分类", type: "select", options: CATS },
        { key: "amount", label: "金额", type: "number", min: 0, step: 0.01 },
        { key: "cycle", label: "缴费周期", type: "select", options: CYCLES },
        { key: "nextDate", label: "下次到期", type: "date" },
        { key: "account", label: "扣款账户", placeholder: "支付宝 / 招商银行" },
        { key: "autoPay", label: "自动扣款", type: "checkbox", checkLabel: "已设置自动扣款", full: true },
        { key: "note", label: "备注", type: "textarea", rows: 2, full: true }
      ],
      values: row || {
        name: "", cat: CATS[1], amount: 0, cycle: "每月",
        nextDate: UI.addDays(UI.today(), 7), account: "支付宝", autoPay: true, note: ""
      },
      submitText: row ? "保存修改" : "新增账单",
      validate: function (d) {
        if (!(Number(d.amount) >= 0)) return "金额需要是有效数字";
        if (!d.nextDate) return "请选择下次到期日";
        return "";
      },
      onSubmit: function (d) {
        var payload = Object.assign({}, row || {}, {
          name: d.name,
          cat: d.cat,
          amount: Number(d.amount) || 0,
          cycle: d.cycle,
          nextDate: d.nextDate,
          account: d.account || "",
          autoPay: !!d.autoPay,
          note: d.note || ""
        });
        if (!row) {
          payload.lastPaid = "";
          payload.lastAmount = "";
        }
        Store.save(K, payload);
        if (after) after();
        return true;
      }
    });
  }

  function openPay(row, after) {
    UI.openForm({
      title: "登记缴费",
      sub: row.name + " · " + UI.money(row.amount) + " " + cycleLabel(row.cycle),
      fields: [
        { key: "date", label: "缴费日期", type: "date" },
        { key: "amount", label: "实际金额", type: "number", min: 0, step: 0.01 },
        { key: "ledger", label: "记账", type: "checkbox", checkLabel: "同时记入家庭账本", full: true },
        { key: "note", label: "备注", type: "text", full: true, placeholder: "可选" }
      ],
      values: { date: UI.today(), amount: row.amount, ledger: true, note: "" },
      submitText: "确认缴费",
      successText: "已记录缴费",
      validate: function (d) {
        if (!d.date) return "请选择缴费日期";
        if (!(Number(d.amount) >= 0)) return "金额需要是有效数字";
        return "";
      },
      onSubmit: function (d) {
        var paid = d.date;
        var next = row.nextDate || paid;
        do {
          next = advance(next, row.cycle);
        } while (next <= paid);

        var amount = Number(d.amount) || 0;
        Store.save(K, Object.assign({}, row, {
          nextDate: next,
          lastPaid: paid,
          lastAmount: amount
        }));

        if (d.ledger) {
          Store.save("ledger", {
            date: paid,
            type: "支出",
            cat: ledgerCat(row),
            account: row.account || "家庭账户",
            amount: amount,
            note: "缴费 · " + row.name + (d.note ? " · " + d.note : "")
          });
        }
        if (after) after();
        return true;
      }
    });
  }

  Pages.register({
    id: "bills",
    name: "缴费与账单",
    group: "账目",
    icon: "card",
    desc: "固定账单与到期提醒",
    keywords: "缴费 账单 物业 水费 电费 燃气 宽带 信用卡 自动扣款",
    render: function (root) {
      var state = { q: "", cat: "", soon: false };

      function filtered() {
        var q = state.q.trim().toLowerCase();
        return all().filter(function (b) {
          if (state.cat && b.cat !== state.cat) return false;
          if (state.soon) {
            var n = UI.daysFrom(b.nextDate);
            if (n === null || n < 0 || n > 7) return false;
          }
          if (!q) return true;
          return [b.name, b.cat, b.account, b.note].join(" ").toLowerCase().indexOf(q) > -1;
        }).sort(function (a, b) {
          var na = UI.daysFrom(a.nextDate);
          var nb = UI.daysFrom(b.nextDate);
          if (na === null) na = 9999;
          if (nb === null) nb = 9999;
          return na - nb;
        });
      }

      function paint() {
        var rows = all();
        var month = UI.today().slice(0, 7);
        var monthTotal = rows.filter(function (b) {
          return String(b.nextDate || "").slice(0, 7) === month;
        }).reduce(function (s, b) { return s + (Number(b.amount) || 0); }, 0);
        var soon = rows.filter(function (b) {
          var n = UI.daysFrom(b.nextDate);
          return n !== null && n >= 0 && n <= 7;
        });
        var auto = rows.filter(function (b) { return b.autoPay; }).length;
        var avg = rows.reduce(function (s, b) { return s + (Number(b.amount) || 0) / monthsOf(b.cycle); }, 0);
        var list = filtered();

        root.innerHTML = UI.pageHead({
          eyebrow: "MyHome · 账目",
          icon: "card",
          title: "缴费与账单",
          desc: "固定支出集中管理，到期前提醒；缴费顺延并可直接记入账本。",
          actions: UI.btn({ label: "新增账单", icon: "plus", primary: true, id: "billAdd" })
        }) +
          UI.statsHTML([
            { label: "本月待缴", value: UI.money(monthTotal), note: "按到期日统计" },
            { label: "7 天内到期", value: soon.length, note: soon.length ? "记得确认余额" : "暂无", tone: soon.length ? "warn" : "", noteTone: soon.length ? "warn" : "" },
            { label: "自动扣款", value: auto, note: "已开通" },
            { label: "月均固定支出", value: UI.money(avg), note: "按周期折算" }
          ]) +
          '<div class="toolbar">' +
            '<div class="searchbar">' + UI.icon("search", 14) +
              '<input class="input" id="billSearch" type="search" placeholder="搜账单 / 账户" value="' + UI.esc(state.q) + '">' +
            "</div>" +
            '<select class="select" id="billCat">' +
              '<option value="">全部分类</option>' +
              CATS.map(function (c) {
                return '<option value="' + UI.esc(c) + '"' + (state.cat === c ? " selected" : "") + ">" + UI.esc(c) + "</option>";
              }).join("") +
            "</select>" +
            '<label class="check"><input type="checkbox" id="billSoon"' + (state.soon ? " checked" : "") + '><span>仅 7 天内</span></label>' +
            '<div class="spacer"></div><span class="pill">' + list.length + " 个账单</span>" +
          "</div>" +
          (list.length ? '<div class="grid grid--2">' + list.map(cardHTML).join("") + "</div>"
            : UI.emptyHTML("没有符合条件的账单", "新增一个固定账单，或调整筛选条件。"));

        bind();
      }

      function cardHTML(b) {
        var st = statusOf(b);
        return '<div class="card">' +
          '<div class="card-head"><div>' +
            '<div class="card-title">' + UI.esc(b.name) + "</div>" +
            '<div class="card-sub">' + UI.esc(b.cat) + " · " + UI.esc(b.cycle) + (b.account ? " · " + UI.esc(b.account) : "") + "</div>" +
          "</div><div class=\"spacer\"></div>" +
            '<span class="tag tag--' + st.tone + '">' + UI.esc(st.text) + "</span>" +
          "</div>" +
          '<div class="row" style="align-items:baseline;gap:6px;margin:10px 0 2px">' +
            '<span style="font-family:var(--font-display);font-size:28px;line-height:1;color:var(--ink)">' + UI.money(b.amount) + "</span>" +
            '<span class="small muted">' + cycleLabel(b.cycle) + "</span>" +
            (b.autoPay ? '<span class="tag tag--ok" style="margin-left:auto">自动扣款</span>' : "") +
          "</div>" +
          '<dl class="kv" style="grid-template-columns:76px minmax(0,1fr);gap:6px 10px;margin-top:10px">' +
            "<dt>下次到期</dt><dd>" + (b.nextDate ? UI.fullDate(b.nextDate) + "（" + UI.rel(b.nextDate) + "）" : "未设置") + "</dd>" +
            "<dt>上次缴费</dt><dd>" + (b.lastPaid ? UI.md(b.lastPaid) + (b.lastAmount != null && b.lastAmount !== "" ? " · " + UI.money(b.lastAmount) : "") : "暂无记录") + "</dd>" +
          "</dl>" +
          (b.note ? '<div class="small muted" style="margin-top:8px;line-height:1.6">' + UI.esc(b.note) + "</div>" : "") +
          '<div class="row" style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border)">' +
            '<button class="btn btn-sm btn-primary" data-pay="' + UI.esc(b.id) + '">' + UI.icon("check", 13) + "缴费</button>" +
            '<div class="spacer"></div>' +
            '<button class="icon-btn" data-edit="' + UI.esc(b.id) + '" title="编辑">' + UI.icon("edit", 14) + "</button>" +
            '<button class="icon-btn" data-del="' + UI.esc(b.id) + '" title="删除">' + UI.icon("trash", 14) + "</button>" +
          "</div>" +
        "</div>";
      }

      function bind() {
        root.querySelector("#billAdd").addEventListener("click", function () { openEditor(null, paint); });
        var search = root.querySelector("#billSearch");
        search.addEventListener("input", function () {
          state.q = search.value;
          paint();
          var s2 = root.querySelector("#billSearch");
          if (s2) { s2.focus(); s2.setSelectionRange(state.q.length, state.q.length); }
        });
        root.querySelector("#billCat").addEventListener("change", function (e) {
          state.cat = e.target.value;
          paint();
        });
        root.querySelector("#billSoon").addEventListener("change", function (e) {
          state.soon = e.target.checked;
          paint();
        });
        root.querySelectorAll("[data-pay]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var row = Store.get(K, btn.getAttribute("data-pay"));
            if (row) openPay(row, paint);
          });
        });
        root.querySelectorAll("[data-edit]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var row = Store.get(K, btn.getAttribute("data-edit"));
            if (row) openEditor(row, paint);
          });
        });
        root.querySelectorAll("[data-del]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var row = Store.get(K, btn.getAttribute("data-del"));
            if (!row) return;
            UI.confirm({
              title: "删除账单",
              text: "将删除「" + row.name + "」，之后的周期提醒也会一并移除。",
              confirmText: "删除"
            }).then(function (ok) {
              if (!ok) return;
              Store.remove(K, row.id);
              UI.toast("已删除", "ok");
              paint();
            });
          });
        });
      }

      paint();
    }
  });
})();
