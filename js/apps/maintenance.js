/* ==========================================================================
   maintenance.js — 维保计划
   空调清洗、滤芯、汽车保养等周期项目；到期提醒，完成后自动顺延
   ========================================================================== */
(function () {
  var K = "upkeep";
  var CATS = ["家电", "汽车", "房屋", "其他"];
  var CYCLES = ["每月", "每季", "每半年", "每年"];

  function all() { return Store.all(K); }
  function monthsOf(cycle) { return cycle === "每季" ? 3 : cycle === "每半年" ? 6 : cycle === "每年" ? 12 : 1; }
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
  function statusOf(row) {
    var n = UI.daysFrom(row.nextDate);
    if (n === null) return { text: "未排日期", tone: "muted" };
    if (n < 0) return { text: "逾期 " + (-n) + " 天", tone: "danger" };
    if (n === 0) return { text: "今天该做", tone: "warn" };
    if (n <= 30) return { text: n + " 天后", tone: "warn" };
    return { text: n + " 天后", tone: "muted" };
  }

  function openEditor(row, after) {
    UI.openForm({
      title: row ? "编辑维保项目" : "新增维保项目",
      sub: "到期前可以生成任务；完成后按周期自动顺延",
      fields: [
        { key: "name", label: "项目名称", required: true, placeholder: "如 空调清洗" },
        { key: "cat", label: "分类", type: "select", options: CATS },
        { key: "target", label: "对象", placeholder: "客厅 + 主卧 / 浙A·5D7K2" },
        { key: "cycle", label: "周期", type: "select", options: CYCLES },
        { key: "nextDate", label: "下次该做", type: "date" },
        { key: "cost", label: "预计费用", type: "number", min: 0, step: 10 },
        { key: "vendor", label: "服务方", placeholder: "售后 / 自己 / 家政" },
        { key: "note", label: "备注", type: "textarea", rows: 2, full: true }
      ],
      values: row || {
        name: "", cat: "家电", target: "", cycle: "每半年",
        nextDate: UI.today(), cost: 0, vendor: "", note: ""
      },
      submitText: row ? "保存修改" : "新增项目",
      validate: function (d) {
        if (!d.nextDate) return "请选择下次该做的日期";
        return "";
      },
      onSubmit: function (d) {
        Store.save(K, Object.assign({}, row || {}, {
          name: d.name, cat: d.cat, target: d.target || "",
          cycle: d.cycle, nextDate: d.nextDate, cost: Number(d.cost) || 0,
          vendor: d.vendor || "", note: d.note || ""
        }));
        if (after) after();
        return true;
      }
    });
  }

  Pages.register({
    id: "maintenance",
    name: "维保计划",
    group: "账目",
    icon: "wrench",
    desc: "周期性保养与检查",
    keywords: "维保 保养 清洗 滤芯 空调 汽车 燃气 检查",
    render: function (root) {
      function paint() {
        var rows = all().slice().sort(function (a, b) {
          var na = UI.daysFrom(a.nextDate);
          var nb = UI.daysFrom(b.nextDate);
          if (na === null) na = 9999;
          if (nb === null) nb = 9999;
          return na - nb;
        });
        var month = UI.today().slice(0, 7);
        var thisMonth = rows.filter(function (r) { return String(r.nextDate || "").slice(0, 7) === month; }).length;
        var soon = rows.filter(function (r) {
          var n = UI.daysFrom(r.nextDate);
          return n !== null && n >= 0 && n <= 30;
        }).length;
        var overdue = rows.filter(function (r) {
          var n = UI.daysFrom(r.nextDate);
          return n !== null && n < 0;
        }).length;
        var yearly = rows.reduce(function (s, r) {
          return s + (Number(r.cost) || 0) * 12 / monthsOf(r.cycle);
        }, 0);

        root.innerHTML = UI.pageHead({
          eyebrow: "MyHome · 账目",
          icon: "wrench",
          title: "维保计划",
          desc: "预防性保养单独管理：到期前提醒，完成后按周期自动顺延。",
          actions: UI.btn({ label: "新增项目", icon: "plus", primary: true, id: "upAdd" })
        }) +
          UI.statsHTML([
            { label: "本月该做", value: thisMonth, note: "按计划日期" },
            { label: "30 天内", value: soon, note: soon ? "提前安排" : "暂无", tone: soon ? "warn" : "", noteTone: soon ? "warn" : "" },
            { label: "已逾期", value: overdue, note: overdue ? "尽快处理" : "无", tone: overdue ? "danger" : "", noteTone: overdue ? "danger" : "" },
            { label: "年化费用", value: UI.money(yearly), note: "按周期折算" }
          ]) +
          (rows.length ? '<div class="grid grid--2">' + rows.map(cardHTML).join("") + "</div>"
            : UI.emptyHTML("还没有维保项目", "把空调清洗、净水滤芯、汽车保养加进来。"));

        bind();
      }

      function cardHTML(row) {
        var st = statusOf(row);
        return '<div class="card">' +
          '<div class="card-head"><div><div class="card-title">' + UI.esc(row.name) + "</div>" +
          '<div class="card-sub">' + UI.esc(row.cycle) + " · " + UI.esc(row.target || "未填对象") + "</div></div>" +
          '<div class="spacer"></div><span class="tag tag--' + st.tone + '">' + UI.esc(st.text) + "</span></div>" +
          '<div class="row" style="margin-top:10px;gap:6px;flex-wrap:wrap">' +
            '<span class="tag tag--outline">' + UI.esc(row.cat) + "</span>" +
            (Number(row.cost) ? '<span class="pill">' + UI.money(row.cost) + "</span>" : '<span class="pill">免费</span>') +
            (row.vendor ? '<span class="small muted">' + UI.esc(row.vendor) + "</span>" : "") +
          "</div>" +
          '<dl class="kv" style="grid-template-columns:76px minmax(0,1fr);gap:6px 10px;margin-top:10px">' +
            "<dt>下次该做</dt><dd>" + (row.nextDate ? UI.fullDate(row.nextDate) + "（" + UI.rel(row.nextDate) + "）" : "未设置") + "</dd>" +
            "<dt>上次完成</dt><dd>" + (row.lastDone ? UI.md(row.lastDone) : "暂无记录") + "</dd>" +
          "</dl>" +
          (row.note ? '<div class="small muted" style="margin-top:6px;line-height:1.6">' + UI.esc(row.note) + "</div>" : "") +
          '<div class="row" style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border)">' +
            '<button class="btn btn-sm btn-primary" data-done="' + UI.esc(row.id) + '">' + UI.icon("check", 13) + "完成一次</button>" +
            '<div class="spacer"></div>' +
            '<button class="icon-btn" data-edit="' + UI.esc(row.id) + '" title="编辑">' + UI.icon("edit", 14) + "</button>" +
            '<button class="icon-btn" data-del="' + UI.esc(row.id) + '" title="删除">' + UI.icon("trash", 14) + "</button>" +
          "</div>" +
        "</div>";
      }

      function bind() {
        root.querySelector("#upAdd").addEventListener("click", function () { openEditor(null, paint); });
        root.querySelectorAll("[data-done]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var row = Store.get(K, btn.getAttribute("data-done"));
            if (!row) return;
            row.lastDone = UI.today();
            row.nextDate = advance(UI.today(), row.cycle);
            Store.save(K, row);
            UI.toast("已完成「" + row.name + "」，下次 " + UI.md(row.nextDate), "ok");
            paint();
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
              title: "删除维保项目",
              text: "将删除「" + row.name + "」及其计划。",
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
