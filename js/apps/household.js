/* ==========================================================================
   household.js — 家庭账本 / 能耗 / 保险 / 家电资产 / 车辆保养 / 房屋维修
                  服药打卡 / 家庭药箱 / 孩子成长 / 宠物照护 / 绿植养护 / 家庭环境
   依赖：mock.js（SEED）、store.js（Pages/Store/API）、ui.js（UI）
   ========================================================================== */
(function () {
  "use strict";

  var esc = UI.esc;

  function pad2(n) { return String(n).padStart(2, "0"); }

  function isoOf(d) {
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }

  function addMonthsISO(dateStr, n) {
    var d = UI.parseDate(dateStr);
    if (!d) return "";
    var day = d.getDate();
    d.setDate(1);
    d.setMonth(d.getMonth() + (Number(n) || 0));
    var last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(day, last));
    return isoOf(d);
  }

  function sumBy(rows, key) {
    return rows.reduce(function (n, r) { return n + (Number(r[key]) || 0); }, 0);
  }

  function signedMoney(n) {
    return n < 0 ? "-" + UI.money(-n) : UI.money(n);
  }

  function monthText(m) {
    var p = String(m || "").split("-");
    return p.length === 2 ? p[0] + " 年 " + Number(p[1]) + " 月" : String(m || "");
  }

  /* 首次渲染显示骨架屏，避免页面闪烁；超时后确认仍停留在本页再绘制 */
  function boot(root, id, headHTML, paint) {
    var token = id + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    root.innerHTML = '<div data-boot="' + token + '">' + (headHTML || "") +
      '<div class="stack">' +
        '<div class="skeleton" style="height:74px"></div>' +
        '<div class="skeleton" style="height:148px"></div>' +
        '<div class="skeleton" style="height:148px"></div>' +
      "</div></div>";
    setTimeout(function () {
      if (root.querySelector('[data-boot="' + token + '"]')) paint();
    }, 150);
  }

  function meterHTML(pct) {
    var v = Math.max(0, Math.min(100, Number(pct) || 0));
    return '<div class="meter" style="margin-top:8px"><span style="width:' + v + '%"></span></div>';
  }

  /* ---------------------------- 家庭账本 ---------------------------- */
  Pages.register({
    id: "ledger",
    name: "家庭账本",
    group: "账目",
    icon: "wallet",
    desc: "按月记录收入支出，用分类占比看清钱花在哪里",
    keywords: "账本 记账 收支 收入 支出 分类 月度 结余 消费",
    render: function (root) {
      var CATS = ["餐饮", "居家", "教育", "交通", "医疗", "娱乐", "工资", "理财", "其他"];
      var ACCOUNTS = ["微信", "支付宝", "招商银行", "医保卡", "现金"];
      var curMonth = Store.today().slice(0, 7);
      var state = { month: curMonth, type: "" };

      function headHTML() {
        return UI.pageHead({
          eyebrow: "账目 · 01",
          icon: "wallet",
          title: "家庭账本",
          desc: "按月归集家庭收支，分类占比看清钱花在哪儿；收入记正、支出记负，余额自动结算。",
          actions: '<div class="row" style="gap:6px">' +
            '<button class="icon-btn" data-month="-1" aria-label="上一个月">' + UI.icon("chevron-left", 16) + "</button>" +
            '<input class="input" id="ledMonth" type="month" value="' + esc(state.month) + '" style="width:148px" aria-label="选择月份">' +
            '<button class="icon-btn" data-month="1" aria-label="下一个月"' + (state.month >= curMonth ? " disabled" : "") + ">" + UI.icon("chevron-right", 16) + "</button>" +
            '<a class="btn" href="#/budget">' + UI.icon("trend", 15) + "预算</a>" +
            UI.btn({ label: "记一笔", icon: "plus", primary: true, id: "ledAdd" }) +
            "</div>"
        });
      }

      function openEditor(row) {
        UI.openForm({
          title: row ? "编辑收支" : "记一笔",
          sub: "日期、类型、分类与金额为必填项",
          values: row || { date: Store.today(), type: "支出", cat: "餐饮", account: "微信" },
          fields: [
            { key: "date", label: "日期", type: "date", required: true },
            { key: "type", label: "类型", type: "select", required: true, options: ["收入", "支出"] },
            { key: "cat", label: "分类", type: "select", required: true, options: CATS },
            { key: "account", label: "账户", type: "select", required: true, options: ACCOUNTS },
            { key: "amount", label: "金额（元）", type: "number", required: true, min: 0, step: "0.01" },
            { key: "note", label: "备注", type: "text", full: true, placeholder: "如 周末家庭聚餐" }
          ],
          validate: function (d) {
            if (!(Number(d.amount) > 0)) return "金额需大于 0";
            return "";
          },
          onSubmit: function (d) {
            var payload = Object.assign({}, row || {}, d, { amount: Number(d.amount) });
            return API.save("ledger", payload).then(function () { paint(); });
          }
        });
      }

      function removeRow(row) {
        UI.confirm({
          title: "删除这笔记录",
          text: "将删除 " + row.date + " 的「" + row.cat + "」记录，金额 " + UI.money(row.amount) + "，删除后不可恢复。",
          confirmText: "删除"
        }).then(function (ok) {
          if (!ok) return;
          API.remove("ledger", row.id).then(function () {
            UI.toast("已删除这笔记录", "ok");
            paint();
          });
        });
      }

      function paint() {
        var rows = Store.all("ledger").filter(function (r) {
          return String(r.date || "").slice(0, 7) === state.month;
        });
        var incomeRows = rows.filter(function (r) { return r.type === "收入"; });
        var expenseRows = rows.filter(function (r) { return r.type === "支出"; });
        var income = sumBy(incomeRows, "amount");
        var expense = sumBy(expenseRows, "amount");
        var balance = income - expense;

        var stats = UI.statsHTML([
          { label: "本月收入", value: UI.money(income), note: incomeRows.length + " 笔进账", tone: "accent" },
          { label: "本月支出", value: UI.money(expense), note: expenseRows.length + " 笔支出" },
          { label: "本月结余", value: signedMoney(balance), note: balance >= 0 ? "收大于支" : "支大于收", tone: balance >= 0 ? "" : "danger", noteTone: balance >= 0 ? "" : "danger" },
          { label: "记账笔数", value: rows.length, note: monthText(state.month) }
        ]);

        var catTotals = {};
        expenseRows.forEach(function (r) {
          var k = r.cat || "其他";
          catTotals[k] = (catTotals[k] || 0) + (Number(r.amount) || 0);
        });
        var entries = Object.keys(catTotals).map(function (k) {
          return { cat: k, amount: catTotals[k] };
        }).sort(function (a, b) { return b.amount - a.amount; });

        var donutHTML;
        if (!entries.length) {
          donutHTML = '<div class="card">' +
            '<div class="card-head"><div><div class="card-title">支出分类占比</div>' +
            '<div class="card-sub">' + esc(monthText(state.month)) + "</div></div></div>" +
            UI.emptyHTML("这个月还没有支出", "记一笔支出后，这里会按分类显示占比。") +
            "</div>";
        } else {
          var total = sumBy(entries, "amount");
          var acc = 0;
          var stops = [];
          var legend = "";
          entries.forEach(function (e, i) {
            var start = total ? (acc / total) * 100 : 0;
            acc += e.amount;
            var end = total ? (acc / total) * 100 : 0;
            var color = UI.chartColors[i % UI.chartColors.length];
            stops.push(color + " " + start.toFixed(2) + "% " + end.toFixed(2) + "%");
            legend += '<div class="row"><i style="background:' + color + '"></i>' +
              "<span>" + esc(e.cat) + "</span>" +
              '<span class="pct">' + UI.money(e.amount) + " · " + (total ? Math.round((e.amount / total) * 100) : 0) + "%</span></div>";
          });
          donutHTML = '<div class="card">' +
            '<div class="card-head"><div><div class="card-title">支出分类占比</div>' +
            '<div class="card-sub">' + esc(monthText(state.month)) + " · 支出合计 " + UI.money(expense) + "</div></div></div>" +
            '<div class="row" style="gap:26px;align-items:center;flex-wrap:nowrap">' +
              '<div class="donut" style="background:conic-gradient(' + stops.join(", ") + ')"></div>' +
              '<div class="donut-legend">' + legend + "</div>" +
            "</div></div>";
        }

        var visible = rows.filter(function (r) {
          return !state.type || r.type === state.type;
        }).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });

        var listHTML = visible.length
          ? '<div class="card"><div class="list">' + visible.map(function (r) {
              var isIncome = r.type === "收入";
              return '<div class="list-item">' +
                '<div class="item-main">' +
                  '<div class="item-title">' + esc(r.cat || "未分类") +
                    '<span class="tag tag--outline">' + esc(r.type) + "</span></div>" +
                  '<div class="item-sub">' + esc(r.note || "无备注") + "</div>" +
                  '<div class="item-meta"><span>' + esc(r.date) + " · " + UI.weekday(r.date) + "</span>" +
                    "<span>账户 " + esc(r.account || "—") + "</span></div>" +
                "</div>" +
                '<div class="item-aside">' +
                  '<span class="tag tag--' + (isIncome ? "ok" : "danger") + '">' +
                    (isIncome ? "+" : "-") + UI.money(r.amount) + "</span>" +
                  '<div class="item-actions">' +
                    '<button class="icon-btn" data-act="edit" data-id="' + esc(r.id) + '" title="编辑">' + UI.icon("edit", 15) + "</button>" +
                    '<button class="icon-btn" data-act="del" data-id="' + esc(r.id) + '" title="删除">' + UI.icon("trash", 15) + "</button>" +
                  "</div>" +
                "</div>" +
              "</div>";
            }).join("") + "</div></div>"
          : UI.emptyHTML(
              rows.length ? "没有该类型的记录" : "这个月还没有记账",
              rows.length ? "切换到「全部」看看其他收支。" : "点击右上角「记一笔」，把第一笔收支记下来。"
            );

        root.innerHTML = headHTML() + stats + donutHTML +
          '<div class="section"><div class="section-label"><span class="idx">记录</span><span class="txt">收支明细</span></div>' +
            '<div class="toolbar">' +
              '<div class="seg" id="ledType">' +
                '<button data-type="" class="' + (state.type === "" ? "is-active" : "") + '">全部</button>' +
                '<button data-type="收入" class="' + (state.type === "收入" ? "is-active" : "") + '">收入</button>' +
                '<button data-type="支出" class="' + (state.type === "支出" ? "is-active" : "") + '">支出</button>' +
              "</div>" +
              '<div class="spacer"></div>' +
              '<span class="pill">共 ' + visible.length + " 笔 · 收入 " + UI.money(income) + " · 支出 " + UI.money(expense) + "</span>" +
            "</div>" +
            '<div id="ledList">' + listHTML + "</div>" +
          "</div>";

        root.querySelector("#ledMonth").addEventListener("change", function () {
          if (this.value) { state.month = this.value; paint(); }
        });
        root.querySelectorAll("[data-month]").forEach(function (b) {
          b.addEventListener("click", function () {
            var delta = Number(b.getAttribute("data-month")) || 0;
            if (delta > 0 && state.month >= curMonth) return;
            var p = state.month.split("-");
            var d = new Date(Number(p[0]), Number(p[1]) - 1 + delta, 1);
            state.month = isoOf(d).slice(0, 7);
            paint();
          });
        });
        root.querySelectorAll("#ledType [data-type]").forEach(function (b) {
          b.addEventListener("click", function () {
            state.type = b.getAttribute("data-type") || "";
            paint();
          });
        });
        root.querySelector("#ledAdd").addEventListener("click", function () { openEditor(null); });
        var listEl = root.querySelector("#ledList");
        listEl.addEventListener("click", function (e) {
          var btn = e.target.closest("[data-act]");
          if (!btn) return;
          var row = Store.get("ledger", btn.getAttribute("data-id"));
          if (!row) return;
          if (btn.getAttribute("data-act") === "edit") openEditor(row);
          else removeRow(row);
        });
      }

      boot(root, "ledger", headHTML(), paint);
    }
  });

  /* ---------------------------- 能耗记录 ---------------------------- */
  Pages.register({
    id: "energy",
    name: "能耗记录",
    group: "账目",
    icon: "zap",
    desc: "水、电、燃气按月抄表，费用趋势与单价一目了然",
    keywords: "能耗 水电 燃气 抄表 电费 水费 用量",
    render: function (root) {
      var curYear = Number(Store.today().slice(0, 4));
      var curMonth = Store.today().slice(0, 7);
      var state = { year: curYear };

      function headHTML() {
        return UI.pageHead({
          eyebrow: "账目 · 02",
          icon: "zap",
          title: "能耗记录",
          desc: "每月抄一次水、电、燃气读数，费用走势和折合单价都能对比；数据可按年回看。",
          actions: '<div class="row" style="gap:6px">' +
            '<button class="icon-btn" data-year="-1" aria-label="上一年">' + UI.icon("chevron-left", 16) + "</button>" +
            '<span class="pill" style="height:34px;padding:0 14px">' + state.year + " 年</span>" +
            '<button class="icon-btn" data-year="1" aria-label="下一年"' + (state.year >= curYear ? " disabled" : "") + ">" + UI.icon("chevron-right", 16) + "</button>" +
            UI.btn({ label: "录入读数", icon: "plus", primary: true, id: "energyAdd" }) +
            "</div>"
        });
      }

      function openEditor(row) {
        UI.openForm({
          title: row ? "编辑月度读数" : "录入月度读数",
          sub: "用量与费用按账单填写，费用单位均为元",
          values: row || {
            month: state.year === curYear ? curMonth : state.year + "-12",
            water: "", waterFee: "", electric: "", electricFee: "", gas: "", gasFee: ""
          },
          fields: [
            { key: "month", label: "月份", type: "month", required: true, full: true },
            { key: "water", label: "用水量（m³）", type: "number", min: 0, step: "0.1" },
            { key: "waterFee", label: "水费（元）", type: "number", min: 0, step: "0.01" },
            { key: "electric", label: "用电量（kWh）", type: "number", min: 0, step: "1" },
            { key: "electricFee", label: "电费（元）", type: "number", min: 0, step: "0.01" },
            { key: "gas", label: "燃气量（m³）", type: "number", min: 0, step: "0.1" },
            { key: "gasFee", label: "燃气费（元）", type: "number", min: 0, step: "0.01" }
          ],
          validate: function (d) {
            if (!row && Store.all("energy").some(function (x) { return x.month === d.month; })) {
              return "该月份已有记录，请直接编辑现有记录";
            }
            var sum = Number(d.waterFee || 0) + Number(d.electricFee || 0) + Number(d.gasFee || 0);
            if (sum <= 0) return "请至少填写一项费用";
            return "";
          },
          onSubmit: function (d) {
            var payload = Object.assign({}, row || {}, d);
            ["water", "waterFee", "electric", "electricFee", "gas", "gasFee"].forEach(function (k) {
              payload[k] = Number(payload[k] || 0);
            });
            return API.save("energy", payload).then(function () { paint(); });
          }
        });
      }

      function removeRow(row) {
        UI.confirm({
          title: "删除月度读数",
          text: "将删除 " + monthText(row.month) + " 的水电燃气记录，删除后不可恢复。",
          confirmText: "删除"
        }).then(function (ok) {
          if (!ok) return;
          API.remove("energy", row.id).then(function () {
            UI.toast("已删除月度读数", "ok");
            paint();
          });
        });
      }

      function paint() {
        var all = Store.all("energy").slice().sort(function (a, b) {
          return a.month < b.month ? -1 : a.month > b.month ? 1 : 0;
        });
        var yearRows = all.filter(function (r) { return String(r.month || "").slice(0, 4) === String(state.year); });
        var chartRows = yearRows.slice(-6);
        var latest = yearRows[yearRows.length - 1] || null;
        var currentRow = yearRows.filter(function (r) { return r.month === curMonth; })[0] || null;
        var statRow = currentRow || latest;
        var word = currentRow ? "本月" : "最近";

        var totalFee = statRow ? (Number(statRow.waterFee) || 0) + (Number(statRow.electricFee) || 0) + (Number(statRow.gasFee) || 0) : 0;
        var stats = UI.statsHTML([
          { label: word + "水费", value: statRow ? UI.money(statRow.waterFee) : "—", note: statRow ? statRow.water + " m³ · " + monthText(statRow.month) : "暂无读数" },
          { label: word + "电费", value: statRow ? UI.money(statRow.electricFee) : "—", note: statRow ? UI.num(statRow.electric) + " kWh · " + monthText(statRow.month) : "暂无读数" },
          { label: word + "燃气费", value: statRow ? UI.money(statRow.gasFee) : "—", note: statRow ? statRow.gas + " m³ · " + monthText(statRow.month) : "暂无读数" },
          { label: word + "合计", value: statRow ? UI.money(totalFee) : "—", note: statRow ? "水 + 电 + 燃气" : "录入后自动汇总", tone: "accent" }
        ]);

        var maxFee = 1;
        chartRows.forEach(function (r) {
          maxFee = Math.max(maxFee, Number(r.waterFee) || 0, Number(r.electricFee) || 0, Number(r.gasFee) || 0);
        });
        function barH(v) {
          var n = Number(v) || 0;
          return n <= 0 ? 0 : Math.max(3, Math.round((n / maxFee) * 100));
        }
        var chartHTML = chartRows.length
          ? '<div class="card">' +
              '<div class="card-head"><div><div class="card-title">近 6 个月费用</div>' +
              '<div class="card-sub">单位：元 · 每月三根柱依次为水 / 电 / 燃气</div></div>' +
              '<div class="spacer"></div><span class="pill">' + state.year + " 年</span></div>" +
              '<div class="chart-bars">' + chartRows.map(function (r) {
                return '<div class="bar-col">' +
                  '<div class="bar-stack">' +
                    '<div class="bar" style="height:' + barH(r.waterFee) + '%" title="' + esc(monthText(r.month) + " 水费 " + UI.money(r.waterFee)) + '"></div>' +
                    '<div class="bar bar--alt" style="height:' + barH(r.electricFee) + '%" title="' + esc(monthText(r.month) + " 电费 " + UI.money(r.electricFee)) + '"></div>' +
                    '<div class="bar bar--third" style="height:' + barH(r.gasFee) + '%" title="' + esc(monthText(r.month) + " 燃气费 " + UI.money(r.gasFee)) + '"></div>' +
                  "</div>" +
                  '<span class="bar-x">' + Number(String(r.month).slice(5, 7)) + "月</span>" +
                "</div>";
              }).join("") + "</div>" +
              '<div class="row" style="margin-top:10px;justify-content:space-between">' +
                '<div class="legend">' +
                  '<span><i style="background:' + UI.chartColors[0] + '"></i>水费</span>' +
                  '<span><i style="background:' + UI.chartColors[1] + '"></i>电费</span>' +
                  '<span><i style="background:' + UI.chartColors[2] + '"></i>燃气费</span>' +
                "</div>" +
                '<span class="small muted">合计 ' + UI.money(sumBy(chartRows, "waterFee") + sumBy(chartRows, "electricFee") + sumBy(chartRows, "gasFee")) + "</span>" +
              "</div>" +
            "</div>"
          : '<div class="card">' + UI.emptyHTML("这一年还没有读数", "点击「录入读数」，把本月水、电、燃气账单记下来。") + "</div>";

        function catCard(title, unit, vol, fee, iconName) {
          return '<div class="card card--tight">' +
            '<div class="card-head" style="margin-bottom:8px;align-items:center">' +
              '<span class="app-icon">' + UI.icon(iconName, 17) + "</span>" +
              '<div><div class="card-title">' + title + "</div><div class=\"card-sub\">" + (statRow ? monthText(statRow.month) : "暂无") + "</div></div>" +
            "</div>" +
            '<dl class="kv">' +
              "<dt>用量</dt><dd>" + (statRow ? UI.num(vol) + " " + unit : "—") + "</dd>" +
              "<dt>费用</dt><dd>" + (statRow ? UI.money(fee) : "—") + "</dd>" +
              "<dt>折合单价</dt><dd>" + (statRow && Number(vol) > 0 ? UI.money((Number(fee) || 0) / Number(vol)) + " / " + unit : "—") + "</dd>" +
            "</dl></div>";
        }

        var summaryHTML = '<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(240px,1fr))">' +
          catCard("用水", "m³", statRow ? statRow.water : 0, statRow ? statRow.waterFee : 0, "droplet") +
          catCard("用电", "kWh", statRow ? statRow.electric : 0, statRow ? statRow.electricFee : 0, "zap") +
          catCard("燃气", "m³", statRow ? statRow.gas : 0, statRow ? statRow.gasFee : 0, "thermometer") +
          "</div>";

        var tableHTML = yearRows.length
          ? '<div class="card" style="padding:6px 14px;overflow-x:auto"><table class="table">' +
              "<thead><tr><th>月份</th><th>水</th><th>电</th><th>燃气</th><th>费用合计</th><th></th></tr></thead><tbody>" +
              yearRows.slice().reverse().map(function (r) {
                function cell(vol, unit, fee) {
                  return "<td><div>" + UI.num(vol) + ' <span class="small muted">' + unit + "</span></div>" +
                    '<div class="small muted">' + UI.money(fee) + "</div></td>";
                }
                return "<tr>" +
                  "<td>" + esc(monthText(r.month)) + "</td>" +
                  cell(r.water, "m³", r.waterFee) +
                  cell(r.electric, "kWh", r.electricFee) +
                  cell(r.gas, "m³", r.gasFee) +
                  "<td>" + UI.money((Number(r.waterFee) || 0) + (Number(r.electricFee) || 0) + (Number(r.gasFee) || 0)) + "</td>" +
                  '<td style="text-align:right;white-space:nowrap">' +
                    '<button class="icon-btn" data-act="edit" data-id="' + esc(r.id) + '" title="编辑">' + UI.icon("edit", 15) + "</button>" +
                    '<button class="icon-btn" data-act="del" data-id="' + esc(r.id) + '" title="删除">' + UI.icon("trash", 15) + "</button>" +
                  "</td></tr>";
              }).join("") +
              "</tbody></table></div>"
          : UI.emptyHTML("还没有月度读数", "录入第一个月的水电燃气账单，趋势图就会出现在这里。");

        root.innerHTML = headHTML() + stats + chartHTML +
          '<div class="section"><div class="section-label"><span class="idx">汇总</span><span class="txt">本月分类</span></div>' +
            summaryHTML +
          "</div>" +
          '<div class="section"><div class="section-label"><span class="idx">明细</span><span class="txt">每月读数与费用</span></div>' +
            tableHTML +
          "</div>";

        root.querySelectorAll("[data-year]").forEach(function (b) {
          b.addEventListener("click", function () {
            var delta = Number(b.getAttribute("data-year")) || 0;
            if (delta > 0 && state.year >= curYear) return;
            state.year += delta;
            paint();
          });
        });
        root.querySelector("#energyAdd").addEventListener("click", function () { openEditor(null); });
        var tableCard = root.querySelector(".section:last-child .card");
        if (tableCard) {
          tableCard.addEventListener("click", function (e) {
            var btn = e.target.closest("[data-act]");
            if (!btn) return;
            var row = Store.get("energy", btn.getAttribute("data-id"));
            if (!row) return;
            if (btn.getAttribute("data-act") === "edit") openEditor(row);
            else removeRow(row);
          });
        }
      }

      boot(root, "energy", headHTML(), paint);
    }
  });

  /* ---------------------------- 保险保单 ---------------------------- */
  Pages.register({
    id: "insurance",
    name: "保险保单",
    group: "账目",
    icon: "shield",
    desc: "车险 / 医疗险 / 房屋险 / 意外险的保障期与续保提醒",
    keywords: "保险 保单 车险 医疗险 房屋险 意外险 续保 保费",
    render: function (root) {
      UI.crud(root, {
        eyebrow: "账目 · 03",
        icon: "shield",
        title: "保险保单",
        desc: "所有保单集中登记，到期前按设定天数提醒；倒计时 ≤ 提醒天数为橙色，已过期为红色。",
        addLabel: "新增保单",
        createTitle: "登记保单",
        editTitle: "编辑保单",
        collection: "insurance",
        search: { fields: ["name", "company", "policyNo", "type", "note"], placeholder: "搜索保单 / 公司 / 保单号" },
        filters: [
          { field: "type", label: "全部类型", options: ["车险", "医疗险", "房屋险", "意外险", "其他"] }
        ],
        stats: function (rows) {
          var soon = rows.filter(function (r) {
            var n = UI.daysFrom(r.end);
            return n !== null && n >= 0 && n <= 30;
          }).length;
          var expired = rows.filter(function (r) {
            var n = UI.daysFrom(r.end);
            return n !== null && n < 0;
          }).length;
          return [
            { label: "保单数量", value: rows.length, note: "在册保单", html: rows.length + "<small>份</small>" },
            { label: "年保费合计", value: UI.money(sumBy(rows, "premium")), note: "所有保单年度保费", tone: "accent" },
            { label: "30 天内到期", value: soon, note: soon ? "记得提前续保" : "暂无临期", tone: "warn", noteTone: "warn" },
            { label: "已过期", value: expired, note: expired ? "尽快处理" : "全部有效", tone: expired ? "danger" : "", noteTone: expired ? "danger" : "" }
          ];
        },
        sort: function (a, b) {
          var na = a.end ? UI.daysFrom(a.end) : 99999;
          var nb = b.end ? UI.daysFrom(b.end) : 99999;
          return na - nb;
        },
        card: function (r) {
          var n = UI.daysFrom(r.end);
          var remind = Number(r.remindDays) || 30;
          var badge = n === null
            ? { text: "长期保障", tone: "muted" }
            : n < 0
              ? { text: "已过期 " + (-n) + " 天", tone: "danger" }
              : n === 0
                ? { text: "今天到期", tone: "danger" }
                : n <= remind
                  ? { text: n + " 天后到期", tone: "warn" }
                  : { text: "保障中", tone: "ok" };
          return {
            title: r.name,
            sub: (r.company || "—") + " · " + (r.policyNo || "无保单号"),
            badges: [{ text: r.type || "其他", tone: "info" }, badge],
            meta: ["保费 " + UI.money(r.premium) + " / 年", "保障自 " + (r.start || "—"), "至 " + (r.end ? UI.fullDate(r.end) : "—")],
            body: (n === null ? "无固定到期日" : (n < 0 ? "保障已结束，请尽快续保。" : "距到期 " + UI.rel(r.end) + "。")) +
              (r.note ? "<br>" + esc(r.note) : ""),
            footer: '<span class="tag tag--outline">提前 ' + remind + " 天提醒</span>"
          };
        },
        detail: function (r) {
          return '<dl class="kv">' +
            "<dt>保单名称</dt><dd>" + esc(r.name) + "</dd>" +
            "<dt>保险公司</dt><dd>" + esc(r.company || "—") + "</dd>" +
            "<dt>保单号</dt><dd class=\"mono\">" + esc(r.policyNo || "—") + "</dd>" +
            "<dt>险种</dt><dd>" + esc(r.type || "—") + "</dd>" +
            "<dt>年保费</dt><dd>" + UI.money(r.premium) + "</dd>" +
            "<dt>保障期</dt><dd>" + esc(r.start || "—") + " 至 " + (r.end ? UI.fullDate(r.end) : "—") + "</dd>" +
            "<dt>到期提醒</dt><dd>" + (r.end ? UI.rel(r.end) : "长期") + "</dd>" +
            "<dt>备注</dt><dd>" + esc(r.note || "—") + "</dd>" +
            "</dl>";
        },
        fields: [
          { key: "name", label: "保单名称", type: "text", required: true, full: true, placeholder: "如 家庭车险（交强 + 商业）" },
          { key: "company", label: "保险公司", type: "text", required: true, placeholder: "如 中国人保" },
          { key: "type", label: "险种", type: "select", required: true, options: ["车险", "医疗险", "房屋险", "意外险", "其他"] },
          { key: "policyNo", label: "保单号", type: "text", placeholder: "如 PICC-2025-88123" },
          { key: "premium", label: "年保费（元）", type: "number", required: true, min: 0, step: "0.01" },
          { key: "start", label: "起保日期", type: "date" },
          { key: "end", label: "到期日期", type: "date", required: true },
          { key: "remindDays", label: "提前提醒（天）", type: "number", min: 0, max: 365, hint: "默认 30 天" },
          { key: "note", label: "备注", type: "textarea", full: true, placeholder: "保障范围、续保比价等" }
        ],
        defaults: function () { return { type: "医疗险", remindDays: 30, premium: "" }; },
        rowName: function (r) { return r.name; },
        emptyTitle: "还没有登记保单",
        emptySub: "先登记车险与家财险，到期前就能看到橙色提醒。"
      });
    }
  });

  /* ---------------------------- 家电资产 ---------------------------- */
  Pages.register({
    id: "assets",
    name: "家电资产",
    group: "账目",
    icon: "package",
    desc: "家电购买、保修与序列号，一台一档",
    keywords: "家电 资产 保修 序列号 冰箱 洗衣机 空调 发票",
    render: function (root) {
      var CATS = ["大家电", "数码", "家具", "厨卫", "其他"];
      var state = { q: "", cat: "" };

      function headHTML() {
        return UI.pageHead({
          eyebrow: "账目 · 04",
          icon: "package",
          title: "家电资产",
          desc: "登记家电的购买日期、价格与保修期；保修正常为绿色，90 天内到期橙色，已过保红色。",
          actions: UI.btn({ label: "新增家电", icon: "plus", primary: true, id: "assetAdd" })
        });
      }

      function info(row) {
        var n = row.expire ? UI.daysFrom(row.expire) : null;
        if (n === null) return { badge: { text: "未登记保修", tone: "muted" }, text: "未登记保修到期日" };
        if (n < 0) return { badge: { text: "已过保 " + (-n) + " 天", tone: "danger" }, text: "保修已到期，维修需自费" };
        if (n <= 90) return { badge: { text: n + " 天后到期", tone: "warn" }, text: "保修即将到期，可提前报修" };
        return { badge: { text: "保修中", tone: "ok" }, text: "保修剩余 " + n + " 天" };
      }

      function openEditor(row) {
        var fields = [
          { key: "name", label: "名称", type: "text", required: true, placeholder: "如 西门子洗碗机" },
          { key: "cat", label: "分类", type: "select", required: true, options: CATS },
          { key: "place", label: "摆放位置", type: "select", required: true, options: ["客厅", "主卧", "次卧", "儿童房", "厨房", "阳台", "餐厅", "书房", "卫生间"] },
          { key: "buyDate", label: "购买日期", type: "date", required: true },
          { key: "price", label: "购买价格（元）", type: "number", required: true, min: 0, step: "0.01" },
          { key: "warrantyMonths", label: "保修月数", type: "number", min: 0, hint: "填写后自动推算到期日" },
          { key: "expire", label: "保修到期", type: "date", hint: "可按发票手动调整" },
          { key: "serial", label: "序列号", type: "text", placeholder: "机身铭牌上的 SN" },
          { key: "note", label: "备注", type: "textarea", full: true, placeholder: "容量、安装信息、维修记录等" }
        ];
        var values = Object.assign({ cat: "大家电", place: "客厅", buyDate: Store.today() }, row || {});

        UI.modal({
          title: row ? "编辑家电" : "新增家电",
          sub: "保修信息用于到期提醒；填保修月数会自动推算到期日",
          body: '<form id="assetForm" novalidate>' + UI.formHTML(fields, values) + "</form>",
          actions: [
            { label: "取消" },
            {
              label: "保存", tone: "primary",
              onClick: function (wrap) {
                var form = wrap.querySelector("#assetForm");
                var data = UI.readForm(form, fields);
                var missing = fields.filter(function (f) {
                  return f.required && (data[f.key] === "" || data[f.key] == null);
                });
                if (missing.length) {
                  UI.toast("请填写：" + missing.map(function (f) { return f.label; }).join("、"), "warn");
                  var first = wrap.querySelector('[data-key="' + missing[0].key + '"]');
                  if (first) first.focus();
                  return false;
                }
                if (data.price !== "") data.price = Number(data.price);
                if (data.warrantyMonths !== "") data.warrantyMonths = Number(data.warrantyMonths);
                var payload = Object.assign({}, row || {}, data);
                return API.save("assets", payload).then(function () {
                  UI.toast(row ? "家电信息已更新" : "已新增家电", "ok");
                  paint();
                  return true;
                });
              }
            }
          ],
          onMount: function (wrap) {
            var buy = wrap.querySelector('[data-key="buyDate"]');
            var months = wrap.querySelector('[data-key="warrantyMonths"]');
            var exp = wrap.querySelector('[data-key="expire"]');
            function sync() {
              if (buy && months && exp && buy.value && months.value !== "") {
                exp.value = addMonthsISO(buy.value, months.value);
              }
            }
            if (months) months.addEventListener("input", sync);
            if (buy) buy.addEventListener("change", sync);
          }
        });
      }

      function removeRow(row) {
        UI.confirm({
          title: "删除家电",
          text: "将删除「" + row.name + "」的资产档案，删除后不可恢复。",
          confirmText: "删除"
        }).then(function (ok) {
          if (!ok) return;
          API.remove("assets", row.id).then(function () {
            UI.toast("已删除家电", "ok");
            paint();
          });
        });
      }

      function filtered() {
        var q = state.q.trim().toLowerCase();
        return Store.all("assets").filter(function (r) {
          if (state.cat && r.cat !== state.cat) return false;
          if (q) {
            var hay = [r.name, r.place, r.serial, r.note, r.cat].join(" ").toLowerCase();
            if (hay.indexOf(q) === -1) return false;
          }
          return true;
        }).sort(function (a, b) {
          var na = a.expire ? UI.daysFrom(a.expire) : 99999;
          var nb = b.expire ? UI.daysFrom(b.expire) : 99999;
          return na - nb;
        });
      }

      function cardHTML(r) {
        var wi = info(r);
        return '<div class="card card--hover">' +
          '<div class="row" style="align-items:flex-start">' +
            '<div style="flex:1;min-width:0">' +
              '<div class="item-title">' + esc(r.name) + "</div>" +
              '<div class="item-sub">' + esc(r.cat || "—") + " · " + esc(r.place || "未登记位置") + "</div>" +
            "</div>" +
            '<div class="row" style="gap:4px;flex:none">' + UI.badges([wi.badge]) + "</div>" +
          "</div>" +
          '<div class="item-meta"><span>购入 ' + esc(r.buyDate || "—") + "</span>" +
            "<span>价格 " + UI.money(r.price) + "</span>" +
            "<span>保修 " + (r.warrantyMonths ? r.warrantyMonths + " 个月" : "未登记") + "</span></div>" +
          '<div class="item-sub" style="margin-top:8px;line-height:1.65">' +
            (r.serial ? '序列号 <span class="mono">' + esc(r.serial) + "</span><br>" : "") +
            esc(wi.text) + (r.expire ? " · " + UI.fullDate(r.expire) : "") +
            (r.note ? "<br>" + esc(r.note) : "") +
          "</div>" +
          '<div class="row" style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border);gap:2px">' +
            '<span class="tag tag--outline">' + esc(r.cat || "其他") + "</span>" +
            '<div class="spacer"></div>' +
            '<button class="icon-btn" data-act="edit" data-id="' + esc(r.id) + '" title="编辑">' + UI.icon("edit", 15) + "</button>" +
            '<button class="icon-btn" data-act="del" data-id="' + esc(r.id) + '" title="删除">' + UI.icon("trash", 15) + "</button>" +
          "</div>" +
        "</div>";
      }

      function paint() {
        var all = Store.all("assets");
        var expiring = all.filter(function (r) {
          var n = r.expire ? UI.daysFrom(r.expire) : null;
          return n !== null && n >= 0 && n <= 90;
        }).length;
        var expired = all.filter(function (r) {
          var n = r.expire ? UI.daysFrom(r.expire) : null;
          return n !== null && n < 0;
        }).length;

        root.innerHTML = headHTML() + UI.statsHTML([
          { label: "资产数量", value: all.length, note: "台 / 件" },
          { label: "总价值", value: UI.money(sumBy(all, "price")), note: "按购入价计", tone: "accent" },
          { label: "90 天内到期", value: expiring, note: expiring ? "可提前报修" : "暂无", tone: "warn", noteTone: "warn" },
          { label: "已过保", value: expired, note: expired ? "维修需自费" : "全部在保", tone: expired ? "danger" : "", noteTone: expired ? "danger" : "" }
        ]) +
          '<div class="toolbar">' +
            '<div class="searchbar">' + UI.icon("search", 14) +
              '<input class="input" id="assetSearch" type="search" placeholder="搜索名称 / 位置 / 序列号" value="' + esc(state.q) + '">' +
            "</div>" +
            '<select class="select" id="assetCat">' +
              '<option value="">全部分类</option>' +
              CATS.map(function (c) {
                return '<option value="' + esc(c) + '"' + (state.cat === c ? " selected" : "") + ">" + esc(c) + "</option>";
              }).join("") +
            "</select>" +
            '<div class="spacer"></div>' +
            '<span class="pill" id="assetCount"></span>' +
          "</div>" +
          '<div id="assetList"></div>';

        var listEl = root.querySelector("#assetList");
        function refreshList() {
          var rows = filtered();
          listEl.innerHTML = rows.length
            ? '<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr))">' + rows.map(cardHTML).join("") + "</div>"
            : UI.emptyHTML(
                all.length ? "没有符合条件的家电" : "还没有登记家电",
                all.length ? "换个分类或清空搜索再看看。" : "点击右上角「新增家电」，从最贵的那台开始记。"
              );
          root.querySelector("#assetCount").textContent = "共 " + rows.length + " 台";
        }

        root.querySelector("#assetSearch").addEventListener("input", function () {
          state.q = this.value;
          refreshList();
        });
        root.querySelector("#assetCat").addEventListener("change", function () {
          state.cat = this.value;
          refreshList();
        });
        listEl.addEventListener("click", function (e) {
          var btn = e.target.closest("[data-act]");
          if (!btn) return;
          var row = Store.get("assets", btn.getAttribute("data-id"));
          if (!row) return;
          if (btn.getAttribute("data-act") === "edit") openEditor(row);
          else removeRow(row);
        });
        root.querySelector("#assetAdd").addEventListener("click", function () { openEditor(null); });
        refreshList();
      }

      boot(root, "assets", headHTML(), paint);
    }
  });

  /* ---------------------------- 车辆保养 ---------------------------- */
  Pages.register({
    id: "carlog",
    name: "车辆保养",
    group: "账目",
    icon: "car",
    desc: "两辆车的保养里程、项目、费用与下次保养提醒",
    keywords: "车辆 汽车 保养 里程 机油 车险 维修 加油",
    render: function (root) {
      var initCars = Store.all("cars");
      var state = { carId: initCars[0] ? initCars[0].id : "" };

      function headHTML() {
        var cars = Store.all("cars");
        var car = cars.filter(function (c) { return c.id === state.carId; })[0];
        var seg = cars.length
          ? '<div class="seg" id="carSeg">' + cars.map(function (c) {
              return '<button data-car="' + esc(c.id) + '" class="' + (c.id === state.carId ? "is-active" : "") + '">' + esc(c.name) + "</button>";
            }).join("") + "</div>"
          : "";
        return UI.pageHead({
          eyebrow: "账目 · 05",
          icon: "car",
          title: "车辆保养",
          desc: "按车辆归档保养记录，累计花费与下次保养里程 / 日期一目了然；临近或逾期会自动高亮。",
          actions: UI.btn({ label: "新增车辆", icon: "plus", id: "carAdd" }) +
            UI.btn({ label: "新增保养", icon: "wrench", primary: true, id: "recAdd" })
        }) + (seg
          ? '<div class="toolbar" style="margin-top:-10px">' + seg +
            '<div class="spacer"></div>' +
            (car ? '<span class="pill">' + esc(car.plate) + " · " + esc(car.model) + "</span>" : "") +
            "</div>"
          : "");
      }

      function vehicleForm() {
        UI.openForm({
          title: "新增车辆",
          sub: "车辆用于绑定保养记录与费用统计",
          submitText: "添加车辆",
          fields: [
            { key: "name", label: "昵称", type: "text", required: true, placeholder: "如 小灰" },
            { key: "plate", label: "车牌号", type: "text", required: true, placeholder: "如 浙A·5D7K2" },
            { key: "model", label: "车型", type: "text", full: true, placeholder: "如 大众途观 L 2021" }
          ],
          values: {},
          onSubmit: function (d) {
            return API.save("cars", d).then(function (saved) {
              state.carId = saved.id;
              paint();
            });
          }
        });
      }

      function recordForm(row) {
        var cars = Store.all("cars");
        if (!cars.length) { UI.toast("请先添加一辆车", "warn"); return; }
        UI.openForm({
          title: row ? "编辑保养记录" : "新增保养记录",
          sub: "绑定车辆：" + (cars.filter(function (c) { return c.id === state.carId; })[0] || {}).name,
          values: row || { date: Store.today(), mileage: "", items: "", cost: "", nextMileage: "" },
          fields: [
            { key: "date", label: "保养日期", type: "date", required: true },
            { key: "mileage", label: "当前里程（km）", type: "number", required: true, min: 0 },
            { key: "items", label: "保养项目", type: "text", required: true, full: true, placeholder: "如 更换机油机滤、空调滤芯" },
            { key: "cost", label: "费用（元）", type: "number", min: 0, step: "0.01" },
            { key: "nextMileage", label: "下次保养里程（km）", type: "number", min: 0 },
            { key: "nextDate", label: "下次保养日期", type: "date" },
            { key: "note", label: "备注", type: "textarea", full: true, placeholder: "门店、配件品牌等" }
          ],
          onSubmit: function (d) {
            var payload = Object.assign({}, row || {}, d, { carId: row ? row.carId : state.carId });
            payload.mileage = Number(payload.mileage || 0);
            payload.cost = Number(payload.cost || 0);
            if (payload.nextMileage !== "") payload.nextMileage = Number(payload.nextMileage);
            return API.save("carRecords", payload).then(function () { paint(); });
          }
        });
      }

      function removeRecord(row) {
        UI.confirm({
          title: "删除保养记录",
          text: "将删除 " + row.date + " 的「" + row.items + "」记录，费用 " + UI.money(row.cost) + "。",
          confirmText: "删除"
        }).then(function (ok) {
          if (!ok) return;
          API.remove("carRecords", row.id).then(function () {
            UI.toast("已删除保养记录", "ok");
            paint();
          });
        });
      }

      function paint() {
        var cars = Store.all("cars");
        if (!cars.length) {
          root.innerHTML = headHTML() + UI.emptyHTML("还没有登记车辆", "先添加一辆车（昵称、车牌、车型），再记录保养与里程。");
          root.querySelector("#carAdd").addEventListener("click", vehicleForm);
          root.querySelector("#recAdd").addEventListener("click", function () {
            UI.toast("请先添加一辆车", "warn");
          });
          return;
        }
        if (!cars.some(function (c) { return c.id === state.carId; })) state.carId = cars[0].id;
        var car = cars.filter(function (c) { return c.id === state.carId; })[0];
        var records = Store.all("carRecords").filter(function (r) {
          return r.carId === state.carId;
        }).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });

        var upcoming = records.filter(function (r) { return r.nextDate; }).map(function (r) {
          return { r: r, n: UI.daysFrom(r.nextDate) };
        }).sort(function (a, b) { return a.n - b.n; });
        var future = upcoming.filter(function (x) { return x.n >= 0; });
        var next = future[0] || upcoming[0] || null;
        var nextTone = next ? (next.n < 0 ? "danger" : next.n <= 30 ? "warn" : "") : "";
        var nextNote = next ? UI.rel(next.r.nextDate) : "暂无下次保养日期";

        var stats = UI.statsHTML([
          { label: "车辆数量", value: cars.length, note: "台", html: cars.length + "<small>台</small>" },
          { label: "本车保养", value: records.length, note: car.name + " 的历史记录" },
          { label: "累计花费", value: UI.money(sumBy(records, "cost")), note: "本车保养合计", tone: "accent" },
          {
            label: "下次保养", value: next ? UI.md(next.r.nextDate) : "—",
            note: nextNote, tone: nextTone, noteTone: nextTone === "warn" || nextTone === "danger" ? nextTone : ""
          }
        ]);

        var cards = records.length
          ? '<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr))">' + records.map(function (r) {
              var n = r.nextDate ? UI.daysFrom(r.nextDate) : null;
              var badge = n === null
                ? { text: "未排下次", tone: "muted" }
                : n < 0
                  ? { text: "下次已逾期 " + (-n) + " 天", tone: "danger" }
                  : n <= 30
                    ? { text: n + " 天后下次保养", tone: "warn" }
                    : { text: "下次 " + UI.md(r.nextDate), tone: "ok" };
              return '<div class="card card--hover">' +
                '<div class="row" style="align-items:flex-start">' +
                  '<div style="flex:1;min-width:0">' +
                    '<div class="item-title">' + esc(r.items) + "</div>" +
                    '<div class="item-sub">' + esc(r.date) + " · " + UI.weekday(r.date) + " · " + UI.num(r.mileage) + " km</div>" +
                  "</div>" +
                  '<div class="row" style="gap:4px;flex:none">' + UI.badges([badge]) + "</div>" +
                "</div>" +
                '<div class="item-meta"><span>费用 ' + UI.money(r.cost) + "</span>" +
                  (r.nextMileage ? "<span>下次 " + UI.num(r.nextMileage) + " km</span>" : "") +
                  (r.nextDate ? "<span>下次 " + UI.fullDate(r.nextDate) + "</span>" : "") + "</div>" +
                (r.note ? '<div class="item-sub" style="margin-top:8px;line-height:1.65">' + esc(r.note) + "</div>" : "") +
                '<div class="row" style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border);gap:2px">' +
                  '<span class="tag tag--outline">' + esc(car.plate) + "</span>" +
                  '<div class="spacer"></div>' +
                  '<button class="icon-btn" data-act="edit" data-id="' + esc(r.id) + '" title="编辑">' + UI.icon("edit", 15) + "</button>" +
                  '<button class="icon-btn" data-act="del" data-id="' + esc(r.id) + '" title="删除">' + UI.icon("trash", 15) + "</button>" +
                "</div>" +
              "</div>";
            }).join("") + "</div>"
          : UI.emptyHTML("这辆车还没有保养记录", "点击右上角「新增保养」，记下第一次机油与里程。");

        root.innerHTML = headHTML() + stats + cards;

        root.querySelectorAll("#carSeg [data-car]").forEach(function (b) {
          b.addEventListener("click", function () {
            state.carId = b.getAttribute("data-car");
            paint();
          });
        });
        root.querySelector("#carAdd").addEventListener("click", vehicleForm);
        root.querySelector("#recAdd").addEventListener("click", function () { recordForm(null); });
        root.querySelectorAll("[data-act]").forEach(function (b) {
          b.addEventListener("click", function () {
            var row = Store.get("carRecords", b.getAttribute("data-id"));
            if (!row) return;
            if (b.getAttribute("data-act") === "edit") recordForm(row);
            else removeRecord(row);
          });
        });
      }

      boot(root, "carlog", headHTML(), paint);
    }
  });

  /* ---------------------------- 房屋维修 ---------------------------- */
  Pages.register({
    id: "repair",
    name: "房屋维修",
    group: "账目",
    icon: "wrench",
    desc: "家里哪里坏了、修了多少钱、何时复检",
    keywords: "维修 报修 水电 漏水 墙面 门锁 复检 师傅",
    render: function (root) {
      UI.crud(root, {
        eyebrow: "账目 · 06",
        icon: "wrench",
        title: "房屋维修",
        desc: "按状态跟进报修进度，费用自动累计；复检日期在 90 天内为橙色，逾期未复检为红色。",
        addLabel: "新增报修",
        createTitle: "登记报修",
        editTitle: "编辑报修",
        collection: "repairs",
        search: { fields: ["place", "cat", "note"], placeholder: "搜索位置 / 问题描述" },
        filters: [
          { field: "status", label: "全部状态", options: ["待处理", "进行中", "已完成"] }
        ],
        stats: function (rows) {
          var pending = rows.filter(function (r) { return r.status === "待处理"; }).length;
          var doing = rows.filter(function (r) { return r.status === "进行中"; }).length;
          var soon = rows.filter(function (r) {
            var n = r.nextCheck ? UI.daysFrom(r.nextCheck) : null;
            return n !== null && n >= 0 && n <= 30;
          }).length;
          return [
            { label: "待处理", value: pending, note: "还没安排师傅", tone: "warn", noteTone: "warn" },
            { label: "进行中", value: doing, note: "维修进行中", tone: "accent" },
            { label: "累计花费", value: UI.money(sumBy(rows, "cost")), note: "所有维修合计" },
            { label: "30 天内复检", value: soon, note: soon ? "记得复查" : "暂无", tone: soon ? "danger" : "", noteTone: soon ? "danger" : "" }
          ];
        },
        sort: function (a, b) {
          var order = { "待处理": 0, "进行中": 1, "已完成": 2 };
          var d = (order[a.status] || 9) - (order[b.status] || 9);
          if (d) return d;
          var na = a.nextCheck ? UI.daysFrom(a.nextCheck) : 99999;
          var nb = b.nextCheck ? UI.daysFrom(b.nextCheck) : 99999;
          if (na !== nb) return na - nb;
          return a.date < b.date ? 1 : -1;
        },
        card: function (r) {
          var tone = r.status === "已完成" ? "ok" : r.status === "进行中" ? "accent" : "warn";
          var n = r.nextCheck ? UI.daysFrom(r.nextCheck) : null;
          var badges = [{ text: r.status, tone: tone }];
          if (n !== null) {
            badges.push({
              text: n < 0 ? "复检逾期 " + (-n) + " 天" : n === 0 ? "今天复检" : n + " 天后复检",
              tone: n < 0 ? "danger" : n <= 90 ? "warn" : "muted"
            });
          }
          return {
            title: r.place,
            sub: r.cat + " · " + r.date + " · " + UI.money(r.cost),
            badges: badges,
            meta: ["维修 " + (r.cat || "—"), "费用 " + UI.money(r.cost), r.nextCheck ? "复检 " + UI.fullDate(r.nextCheck) : "未安排复检"],
            body: (r.note ? esc(r.note) + "<br>" : "") +
              (n === null ? "暂无复检安排" : "下次复检 " + UI.fullDate(r.nextCheck) + "（" + UI.rel(r.nextCheck) + "）"),
            footer: '<span class="tag tag--outline">' + esc(r.cat || "其他") + "</span>"
          };
        },
        detail: function (r) {
          return '<dl class="kv">' +
            "<dt>位置</dt><dd>" + esc(r.place) + "</dd>" +
            "<dt>分类</dt><dd>" + esc(r.cat || "—") + "</dd>" +
            "<dt>报修日期</dt><dd>" + esc(r.date) + "</dd>" +
            "<dt>状态</dt><dd>" + esc(r.status) + "</dd>" +
            "<dt>费用</dt><dd>" + UI.money(r.cost) + "</dd>" +
            "<dt>下次复检</dt><dd>" + (r.nextCheck ? UI.fullDate(r.nextCheck) + "（" + UI.rel(r.nextCheck) + "）" : "未安排") + "</dd>" +
            "<dt>备注</dt><dd>" + esc(r.note || "—") + "</dd>" +
            "</dl>";
        },
        fields: [
          { key: "place", label: "位置", type: "text", required: true, placeholder: "如 卫生间 / 厨房水槽" },
          { key: "cat", label: "分类", type: "select", required: true, options: ["管道", "电器", "墙面", "门锁", "水电", "防水", "其他"] },
          { key: "date", label: "报修日期", type: "date", required: true },
          { key: "cost", label: "费用（元）", type: "number", min: 0, step: "0.01" },
          { key: "status", label: "状态", type: "select", required: true, options: ["待处理", "进行中", "已完成"] },
          { key: "nextCheck", label: "下次复检", type: "date", hint: "可留空" },
          { key: "note", label: "问题与处理", type: "textarea", full: true, placeholder: "如 下水管接口渗水，已换软管" }
        ],
        defaults: function () { return { status: "待处理", date: Store.today(), cost: 0, cat: "管道", nextCheck: "" }; },
        rowName: function (r) { return r.place + " · " + r.cat; },
        emptyTitle: "还没有维修记录",
        emptySub: "家里有水路、电路、墙面问题，先记一条，修完再补费用与复检日期。"
      });
    }
  });

  /* ---------------------------- 服药打卡 ---------------------------- */
  Pages.register({
    id: "meds",
    name: "服药打卡",
    group: "健康",
    icon: "pill",
    desc: "今日用药按计划打卡，漏服与完成率一目了然",
    keywords: "吃药 服药 打卡 用药 计划 剂量 漏服 提醒 每天",
    render: function (root) {
      var STATUS = ["已服", "漏服", "待服"];
      var MEMBERS = ["王先生", "王太太", "小满", "王小川", "奶奶"];

      function headHTML() {
        return UI.pageHead({
          eyebrow: "健康 · 01",
          icon: "pill",
          title: "服药打卡",
          desc: "按用药计划逐次打卡：已服、漏服、待服一眼可见；同一天同一时间的打卡会覆盖，不会重复。",
          actions: UI.btn({ label: "新增计划", icon: "plus", primary: true, id: "medPlanAdd" })
        });
      }

      function statusOf(logs, planId, time) {
        var hit = logs.filter(function (l) { return l.planId === planId && l.time === time; })[0];
        return hit ? hit.status : "待服";
      }

      function setDose(planId, time, status) {
        var today = Store.today();
        var existing = Store.all("medLogs").filter(function (l) {
          return l.planId === planId && l.date === today && l.time === time;
        })[0];
        if (existing) {
          Store.save("medLogs", Object.assign({}, existing, { status: status }));
        } else {
          Store.save("medLogs", { id: Store.uid("ml"), planId: planId, date: today, time: time, status: status });
        }
        var plan = Store.get("medPlans", planId);
        UI.toast((plan ? plan.member + " · " + plan.name + " " : "") + time + " 已标记为「" + status + "」", status === "漏服" ? "warn" : "ok");
        paint();
      }

      function planForm(row) {
        UI.openForm({
          title: row ? "编辑用药计划" : "新增用药计划",
          sub: "服药时间用逗号分隔，如 08:00,20:00",
          values: row
            ? Object.assign({}, row, { times: (row.times || []).join(", ") })
            : { member: "王先生", times: "08:00", start: Store.today(), end: "" },
          fields: [
            { key: "member", label: "成员", type: "select", required: true, options: MEMBERS },
            { key: "name", label: "药品名称", type: "text", required: true, placeholder: "如 苯磺酸氨氯地平片" },
            { key: "dosage", label: "单次剂量", type: "text", required: true, placeholder: "如 1 片 / 5ml" },
            { key: "times", label: "服药时间", type: "text", required: true, full: true, placeholder: "08:00, 20:00" },
            { key: "start", label: "开始日期", type: "date", required: true },
            { key: "end", label: "结束日期", type: "date", hint: "长期服用可留空" },
            { key: "note", label: "备注", type: "textarea", full: true, placeholder: "饭前 / 饭后、注意事项" }
          ],
          validate: function (d) {
            var times = String(d.times || "").split(/[，,]/).map(function (s) { return s.trim(); }).filter(Boolean);
            if (!times.length) return "请填写至少一个服药时间";
            if (times.some(function (t) { return !/^([01]\d|2[0-3]):[0-5]\d$/.test(t); })) return "时间格式应为 08:00、20:00";
            if (d.end && d.start && d.end < d.start) return "结束日期不能早于开始日期";
            return "";
          },
          onSubmit: function (d) {
            var times = String(d.times || "").split(/[，,]/).map(function (s) { return s.trim(); }).filter(Boolean);
            times.sort();
            var payload = Object.assign({}, row || {}, d, { times: times });
            return API.save("medPlans", payload).then(function () { paint(); });
          }
        });
      }

      function removePlan(plan) {
        var count = Store.all("medLogs").filter(function (l) { return l.planId === plan.id; }).length;
        UI.confirm({
          title: "删除用药计划",
          text: "将删除「" + plan.member + " · " + plan.name + "」计划，并一并删除 " + count + " 条打卡记录。",
          confirmText: "删除计划"
        }).then(function (ok) {
          if (!ok) return;
          API.remove("medPlans", plan.id).then(function () {
            Store.removeBy("medLogs", "planId", plan.id);
            UI.toast("计划与打卡记录已删除", "ok");
            paint();
          });
        });
      }

      function paint() {
        var today = Store.today();
        var plans = Store.all("medPlans");
        var todayLogs = Store.all("medLogs").filter(function (l) { return l.date === today; });
        var active = plans.filter(function (p) {
          return (!p.start || p.start <= today) && (!p.end || p.end >= today);
        });

        var total = 0;
        var done = 0;
        var missed = 0;
        active.forEach(function (p) {
          (p.times || []).forEach(function (t) {
            total++;
            var st = statusOf(todayLogs, p.id, t);
            if (st === "已服") done++;
            else if (st === "漏服") missed++;
          });
        });
        var pct = total ? Math.round((done / total) * 100) : 0;

        var stats = UI.statsHTML([
          { label: "今日应服", value: total, note: active.length + " 个用药计划", html: total + "<small>次</small>" },
          { label: "已服", value: done, note: "已完成打卡", tone: "accent" },
          { label: "漏服", value: missed, note: missed ? "请及时补服或咨询医生" : "暂无漏服", tone: missed ? "danger" : "", noteTone: missed ? "danger" : "" },
          {
            label: "完成率", value: pct + "%",
            note: done + " / " + total + " 次",
            tone: pct >= 100 ? "accent" : pct >= 60 ? "" : "warn",
            html: pct + "%" + meterHTML(pct)
          }
        ]);

        var checkinHTML = active.length
          ? '<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(320px,1fr))">' + active.map(function (p) {
              var times = p.times || [];
              var pDone = times.filter(function (t) { return statusOf(todayLogs, p.id, t) === "已服"; }).length;
              return '<div class="card">' +
                '<div class="card-head" style="align-items:center;margin-bottom:6px">' +
                  '<span class="app-icon">' + UI.icon("pill", 17) + "</span>" +
                  '<div style="flex:1;min-width:0">' +
                    '<div class="card-title">' + esc(p.name) + "</div>" +
                    '<div class="card-sub">' + esc(p.member) + " · " + esc(p.dosage || "—") +
                      (p.note ? " · " + esc(p.note) : "") + "</div>" +
                  "</div>" +
                  '<span class="tag tag--' + (pDone === times.length ? "ok" : "muted") + '">已服 ' + pDone + "/" + times.length + "</span>" +
                "</div>" +
                '<div class="list">' + times.map(function (t) {
                  var st = statusOf(todayLogs, p.id, t);
                  return '<div class="list-item" style="padding:9px 0">' +
                    '<div class="item-main">' +
                      '<div class="item-title">' + esc(t) + " " +
                        '<span class="tag tag--' + (st === "已服" ? "ok" : st === "漏服" ? "danger" : "muted") + '">' + st + "</span></div>" +
                      '<div class="item-sub">' + esc(p.dosage || "—") + "</div>" +
                    "</div>" +
                    '<div class="item-aside"><div class="seg">' + STATUS.map(function (s) {
                      return '<button data-dose-status="' + s + '" data-plan="' + esc(p.id) + '" data-time="' + esc(t) + '" class="' + (st === s ? "is-active" : "") + '">' + s + "</button>";
                    }).join("") + "</div></div>" +
                  "</div>";
                }).join("") + "</div>" +
              "</div>";
            }).join("") + "</div>"
          : UI.emptyHTML("今天没有需要服药的计划", "在下方「用药计划」里新增一条，或检查计划的起止日期。");

        var plansHTML = plans.length
          ? '<div class="card"><div class="list">' + plans.map(function (p) {
              return '<div class="list-item">' +
                '<div class="item-main">' +
                  '<div class="item-title">' + esc(p.name) +
                    '<span class="tag tag--outline">' + (p.times || []).length + " 次/日</span></div>" +
                  '<div class="item-sub">' + esc(p.member) + " · " + esc(p.dosage || "—") + " · " +
                    (p.times || []).join(" / ") + " · " +
                    (p.start || "未设开始") + " ~ " + (p.end || "长期") +
                    (p.note ? " · " + esc(p.note) : "") + "</div>" +
                "</div>" +
                '<div class="item-actions">' +
                  '<button class="icon-btn" data-act="edit" data-id="' + esc(p.id) + '" title="编辑">' + UI.icon("edit", 15) + "</button>" +
                  '<button class="icon-btn" data-act="del" data-id="' + esc(p.id) + '" title="删除">' + UI.icon("trash", 15) + "</button>" +
                "</div>" +
              "</div>";
            }).join("") + "</div></div>"
          : UI.emptyHTML("还没有用药计划", "点击右上角「新增计划」，把长期服用的药先排好时间。");

        root.innerHTML = headHTML() + stats +
          '<div class="section"><div class="section-label"><span class="idx">打卡</span><span class="txt">今日打卡</span>' +
            '<span class="more">' + esc(UI.fullDate(today)) + " · " + UI.weekday(today) + "</span></div>" +
            '<div id="medCheckin">' + checkinHTML + "</div>" +
          "</div>" +
          '<div class="section"><div class="section-label"><span class="idx">计划</span><span class="txt">用药计划</span>' +
            '<span class="more">共 ' + plans.length + " 条</span></div>" +
            '<div id="medPlans">' + plansHTML + "</div>" +
          "</div>";

        root.querySelector("#medCheckin").addEventListener("click", function (e) {
          var btn = e.target.closest("[data-dose-status]");
          if (!btn) return;
          setDose(btn.getAttribute("data-plan"), btn.getAttribute("data-time"), btn.getAttribute("data-dose-status"));
        });

        root.querySelector("#medPlans").addEventListener("click", function (e) {
          var btn = e.target.closest("[data-act]");
          if (!btn) return;
          var plan = Store.get("medPlans", btn.getAttribute("data-id"));
          if (!plan) return;
          if (btn.getAttribute("data-act") === "edit") planForm(plan);
          else removePlan(plan);
        });

        root.querySelector("#medPlanAdd").addEventListener("click", function () { planForm(null); });
      }

      boot(root, "meds", headHTML(), paint);
    }
  });

  /* ---------------------------- 家庭药箱 ---------------------------- */
  /* mock.js 未提供 medkit 种子时，首次进入补一份演示药品，避免页面空白 */
  function ensureMedkitSeed() {
    if (window.Sync && Sync.isRemote("medkit")) return;
    if (Store.all("medkit").length) return;
    var flag = "myhome.medkit.seed.v1";
    try { if (localStorage.getItem(flag)) return; } catch (e) { /* 隐私模式下继续补种 */ }
    var d = function (n) { return UI.addDays(Store.today(), n); };
    var rows = [
      { name: "布洛芬混悬液", cat: "退烧", spec: "100ml / 瓶", qty: 1, unit: "瓶", place: "客厅药箱上层", usage: "发热 ≥38.5℃ 时 5ml，间隔 6 小时", expire: d(160), note: "小满用，开瓶后 30 天内用完" },
      { name: "对乙酰氨基酚片", cat: "退烧", spec: "0.5g × 10 片", qty: 2, unit: "板", place: "客厅药箱上层", usage: "一次 1 片，间隔 4-6 小时", expire: d(400), note: "" },
      { name: "感冒灵颗粒", cat: "感冒", spec: "10g × 9 袋", qty: 1, unit: "盒", place: "客厅药箱下层", usage: "一次 1 袋，一日 3 次", expire: d(45), note: "临期，优先使用" },
      { name: "蒙脱石散", cat: "肠胃", spec: "3g × 10 袋", qty: 1, unit: "盒", place: "客厅药箱下层", usage: "腹泻时一次 1 袋，兑 50ml 温水", expire: d(95), note: "" },
      { name: "碘伏消毒液", cat: "外伤", spec: "100ml / 瓶", qty: 1, unit: "瓶", place: "玄关急救包", usage: "棉签蘸取，涂抹伤口周围", expire: d(210), note: "" },
      { name: "创可贴", cat: "外伤", spec: "100 片 / 盒", qty: 1, unit: "盒", place: "玄关急救包", usage: "清洁伤口后贴敷，每日更换", expire: d(720), note: "儿童款与成人款各半" },
      { name: "复方丹参滴丸", cat: "慢性病", spec: "27mg × 180 丸", qty: 1, unit: "瓶", place: "主卧床头柜", usage: "一次 10 丸，一日 3 次", expire: d(500), note: "奶奶常备" }
    ];
    rows.forEach(function (r) {
      r.id = Store.uid("mk");
      Store.save("medkit", r);
    });
    try { localStorage.setItem(flag, "1"); } catch (e) { /* 忽略 */ }
  }

  Pages.register({
    id: "medkit",
    name: "家庭药箱",
    group: "健康",
    icon: "briefcase",
    desc: "常备药的规格、数量、存放位置与效期",
    keywords: "药箱 药品 常备药 效期 过期 感冒 退烧 外伤 保健",
    render: function (root) {
      ensureMedkitSeed();
      UI.crud(root, {
        eyebrow: "健康 · 02",
        icon: "briefcase",
        title: "家庭药箱",
        desc: "按分类管理常备药，效期 ≤ 90 天为橙色、已过期为红色；儿童用药单独标注。",
        addLabel: "新增药品",
        createTitle: "登记药品",
        editTitle: "编辑药品",
        collection: "medkit",
        search: { fields: ["name", "cat", "spec", "place", "usage", "note"], placeholder: "搜索药名 / 用途 / 位置" },
        filters: [
          { field: "cat", label: "全部分类", options: ["感冒", "退烧", "外伤", "慢性病", "保健", "肠胃", "其他"] }
        ],
        stats: function (rows) {
          var soon = rows.filter(function (r) {
            var n = r.expire ? UI.daysFrom(r.expire) : null;
            return n !== null && n >= 0 && n <= 90;
          }).length;
          var expired = rows.filter(function (r) {
            var n = r.expire ? UI.daysFrom(r.expire) : null;
            return n !== null && n < 0;
          }).length;
          return [
            { label: "药品数量", value: rows.length, note: "种常备药", html: rows.length + "<small>种</small>" },
            { label: "90 天内临期", value: soon, note: soon ? "优先使用" : "暂无临期", tone: "warn", noteTone: "warn" },
            { label: "已过期", value: expired, note: expired ? "请及时清理" : "全部有效", tone: expired ? "danger" : "", noteTone: expired ? "danger" : "" },
            { label: "分类", value: new Set(rows.map(function (r) { return r.cat; })).size, note: "个分类" }
          ];
        },
        sort: function (a, b) {
          var na = a.expire ? UI.daysFrom(a.expire) : 99999;
          var nb = b.expire ? UI.daysFrom(b.expire) : 99999;
          return na - nb;
        },
        card: function (r) {
          var n = r.expire ? UI.daysFrom(r.expire) : null;
          var badge = n === null
            ? { text: "未登记效期", tone: "muted" }
            : n < 0
              ? { text: "已过期 " + (-n) + " 天", tone: "danger" }
              : n <= 90
                ? { text: n + " 天后到期", tone: "warn" }
                : { text: "效期正常", tone: "ok" };
          return {
            title: r.name,
            sub: (r.cat || "其他") + " · " + (r.spec || "规格未登记"),
            badges: [{ text: r.cat || "其他", tone: "info" }, badge],
            meta: ["数量 " + (r.qty == null ? "—" : r.qty) + " " + (r.unit || ""), "存放 " + (r.place || "—"), r.expire ? "效期 " + UI.fullDate(r.expire) : "效期未登记"],
            body: (r.usage ? "用法：" + esc(r.usage) : "用法未登记") +
              (r.note ? "<br>" + esc(r.note) : ""),
            footer: '<span class="tag tag--outline">' + esc(r.place || "未定位置") + "</span>"
          };
        },
        detail: function (r) {
          return '<dl class="kv">' +
            "<dt>药品名称</dt><dd>" + esc(r.name) + "</dd>" +
            "<dt>分类</dt><dd>" + esc(r.cat || "—") + "</dd>" +
            "<dt>规格</dt><dd>" + esc(r.spec || "—") + "</dd>" +
            "<dt>数量</dt><dd>" + esc((r.qty == null ? "—" : r.qty) + " " + (r.unit || "")) + "</dd>" +
            "<dt>存放位置</dt><dd>" + esc(r.place || "—") + "</dd>" +
            "<dt>用法用量</dt><dd>" + esc(r.usage || "—") + "</dd>" +
            "<dt>有效期至</dt><dd>" + (r.expire ? UI.fullDate(r.expire) + "（" + UI.rel(r.expire) + "）" : "—") + "</dd>" +
            "<dt>备注</dt><dd>" + esc(r.note || "—") + "</dd>" +
            "</dl>";
        },
        fields: [
          { key: "name", label: "药品名称", type: "text", required: true, placeholder: "如 布洛芬混悬液" },
          { key: "cat", label: "分类", type: "select", required: true, options: ["感冒", "退烧", "外伤", "慢性病", "保健", "肠胃", "其他"] },
          { key: "spec", label: "规格", type: "text", placeholder: "如 100ml / 瓶" },
          { key: "qty", label: "数量", type: "number", min: 0, step: "1" },
          { key: "unit", label: "单位", type: "text", placeholder: "盒 / 瓶 / 板 / 片" },
          { key: "place", label: "存放位置", type: "text", required: true, placeholder: "如 客厅药箱上层" },
          { key: "expire", label: "有效期至", type: "date" },
          { key: "usage", label: "用法用量", type: "text", full: true, placeholder: "如 发热 ≥38.5℃ 时 5ml，间隔 6 小时" },
          { key: "note", label: "备注", type: "textarea", full: true, placeholder: "适用人、开瓶日期、注意事项" }
        ],
        defaults: function () { return { cat: "感冒", qty: 1, unit: "盒", expire: "" }; },
        rowName: function (r) { return r.name; },
        emptyTitle: "药箱还是空的",
        emptySub: "先登记家里最常用的感冒药、退烧药与外用药。"
      });
    }
  });

  /* ---------------------------- 孩子成长 ---------------------------- */
  Pages.register({
    id: "growth",
    name: "孩子成长",
    group: "健康",
    icon: "trend",
    desc: "身高、体重、疫苗与里程碑，按孩子分开记录",
    keywords: "孩子 成长 身高 体重 疫苗 里程碑 发育 记录",
    render: function (root) {
      var initChildren = Store.all("children");
      var state = { childId: initChildren[0] ? initChildren[0].id : "" };
      var TONE = { "身高": "info", "体重": "accent", "疫苗": "ok", "里程碑": "warn" };

      function ageText(birth) {
        var b = UI.parseDate(birth);
        if (!b) return "生日未登记";
        var now = new Date();
        var months = (now.getFullYear() - b.getFullYear()) * 12 + (now.getMonth() - b.getMonth());
        if (now.getDate() < b.getDate()) months--;
        if (months < 0) return "还未出生";
        var y = Math.floor(months / 12);
        var m = months % 12;
        return y + " 岁" + (m ? " " + m + " 个月" : "");
      }

      function headHTML() {
        return UI.pageHead({
          eyebrow: "健康 · 03",
          icon: "trend",
          title: "孩子成长",
          desc: "按孩子记录身高、体重、疫苗与里程碑；时光轴按日期倒序，不同记录类型用不同颜色标记。",
          actions: UI.btn({ label: "编辑档案", icon: "edit", id: "childEdit" }) +
            UI.btn({ label: "记录成长", icon: "plus", primary: true, id: "growthAdd" })
        });
      }

      function recordForm() {
        var children = Store.all("children");
        if (!children.length) { UI.toast("还没有孩子档案", "warn"); return; }
        UI.openForm({
          title: "记录成长",
          sub: "身高 / 体重填数值，疫苗与里程碑填标题即可",
          values: { childId: state.childId, date: Store.today(), type: "身高", unit: "cm" },
          fields: [
            {
              key: "childId", label: "孩子", type: "select", required: true,
              options: children.map(function (c) { return { value: c.id, label: c.name }; })
            },
            { key: "date", label: "日期", type: "date", required: true },
            { key: "type", label: "类型", type: "select", required: true, options: ["身高", "体重", "疫苗", "里程碑"] },
            { key: "title", label: "标题", type: "text", full: true, placeholder: "如 接种流感疫苗 / 第一次独立完成手抄报" },
            { key: "value", label: "数值", type: "number", step: "0.1", placeholder: "身高 / 体重可填" },
            { key: "unit", label: "单位", type: "text", placeholder: "cm / kg" },
            { key: "note", label: "备注", type: "textarea", full: true }
          ],
          validate: function (d) {
            if ((d.type === "身高" || d.type === "体重") && !(Number(d.value) > 0)) return "请填写有效的" + d.type + "数值";
            if (!d.title && !d.value) return "请填写记录标题或数值";
            return "";
          },
          onSubmit: function (d) {
            var payload = Object.assign({}, d);
            if (payload.value !== "") payload.value = String(payload.value);
            if (!payload.title) payload.title = payload.type + " " + payload.value + (payload.unit || "");
            return API.save("growthRecords", payload).then(function () { paint(); });
          }
        });
      }

      function childForm(child) {
        if (!child) { UI.toast("还没有孩子档案", "warn"); return; }
        UI.openForm({
          title: "编辑孩子档案",
          sub: "生日用于计算年龄，请按实际填写",
          values: child,
          fields: [
            { key: "name", label: "姓名", type: "text", required: true },
            { key: "birth", label: "生日", type: "date", required: true },
            { key: "gender", label: "性别", type: "select", options: ["女", "男"] },
            { key: "note", label: "备注", type: "textarea", full: true, placeholder: "年级、兴趣、过敏史等" }
          ],
          onSubmit: function (d) {
            return API.save("children", Object.assign({}, child, d)).then(function () { paint(); });
          }
        });
      }

      function removeRecord(row) {
        UI.confirm({
          title: "删除成长记录",
          text: "将删除 " + row.date + " 的「" + row.title + "」。",
          confirmText: "删除"
        }).then(function (ok) {
          if (!ok) return;
          API.remove("growthRecords", row.id).then(function () {
            UI.toast("已删除成长记录", "ok");
            paint();
          });
        });
      }

      function paint() {
        var children = Store.all("children");
        if (!children.length) {
          root.innerHTML = headHTML() + UI.emptyHTML("还没有孩子档案", "先补充孩子的姓名与生日，再回来记录身高、体重和疫苗。");
          root.querySelector("#childEdit").addEventListener("click", function () { childForm(null); });
          root.querySelector("#growthAdd").addEventListener("click", recordForm);
          return;
        }
        if (!children.some(function (c) { return c.id === state.childId; })) state.childId = children[0].id;
        var child = children.filter(function (c) { return c.id === state.childId; })[0];
        var rows = Store.all("growthRecords").filter(function (r) {
          return r.childId === state.childId;
        }).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });

        var heights = rows.filter(function (r) { return r.type === "身高" && String(r.value || "") !== ""; });
        var weights = rows.filter(function (r) { return r.type === "体重" && String(r.value || "") !== ""; });
        var latestHeight = heights[0] || null;
        var latestWeight = weights[0] || null;
        var vaccines = rows.filter(function (r) { return r.type === "疫苗"; }).length;

        var stats = UI.statsHTML([
          { label: "成长记录", value: rows.length, note: child.name + " · " + ageText(child.birth) },
          { label: "最近身高", value: latestHeight ? latestHeight.value + " cm" : "—", note: latestHeight ? UI.md(latestHeight.date) + " 测量" : "还没有身高记录", tone: "accent" },
          { label: "最近体重", value: latestWeight ? latestWeight.value + " kg" : "—", note: latestWeight ? UI.md(latestWeight.date) + " 测量" : "还没有体重记录" },
          { label: "疫苗记录", value: vaccines, note: "已接种 / 登记", tone: "warn" }
        ]);

        var seg = '<div class="seg" id="childSeg">' + children.map(function (c) {
          return '<button data-child="' + esc(c.id) + '" class="' + (c.id === state.childId ? "is-active" : "") + '">' +
            esc(c.name) + " · " + ageText(c.birth) + "</button>";
        }).join("") + "</div>";

        var timeline = rows.length
          ? '<div class="card"><div class="timeline">' + rows.map(function (r) {
              var isMilestone = r.type === "疫苗" || r.type === "里程碑";
              return '<div class="tl-item' + (isMilestone ? " is-accent" : "") + '">' +
                '<div class="row" style="justify-content:space-between;align-items:flex-start;gap:8px">' +
                  '<div style="flex:1;min-width:0">' +
                    '<div class="tl-date">' + esc(UI.fullDate(r.date)) + " · " + UI.weekday(r.date) + "</div>" +
                    '<div class="tl-title">' + esc(r.title) + " " +
                      '<span class="tag tag--' + (TONE[r.type] || "muted") + '">' + esc(r.type) + "</span></div>" +
                    (r.note ? '<div class="tl-sub">' + esc(r.note) + "</div>" : "") +
                  "</div>" +
                  '<button class="icon-btn" data-del="' + esc(r.id) + '" title="删除记录">' + UI.icon("trash", 15) + "</button>" +
                "</div>" +
              "</div>";
            }).join("") + "</div></div>"
          : UI.emptyHTML("还没有成长记录", "点击右上角「记录成长」，从最近一次身高体重开始。");

        root.innerHTML = headHTML() + stats +
          '<div class="toolbar">' + seg +
            '<div class="spacer"></div>' +
            '<span class="pill">生日 ' + esc(child.birth || "—") + " · " + esc(child.gender || "未填") + " · " + esc(ageText(child.birth)) + "</span>" +
          "</div>" +
          '<div class="section"><div class="section-label"><span class="idx">时光轴</span><span class="txt">' + esc(child.name) + " 的成长</span>" +
            '<span class="more">' + esc(child.note || "按日期倒序") + "</span></div>" + timeline + "</div>";

        root.querySelectorAll("#childSeg [data-child]").forEach(function (b) {
          b.addEventListener("click", function () {
            state.childId = b.getAttribute("data-child");
            paint();
          });
        });
        root.querySelector("#childEdit").addEventListener("click", function () { childForm(child); });
        root.querySelector("#growthAdd").addEventListener("click", recordForm);
        root.querySelectorAll("[data-del]").forEach(function (b) {
          b.addEventListener("click", function () {
            var row = Store.get("growthRecords", b.getAttribute("data-del"));
            if (row) removeRecord(row);
          });
        });
      }

      boot(root, "growth", headHTML(), paint);
    }
  });

  /* ---------------------------- 宠物照护 ---------------------------- */
  Pages.register({
    id: "pets",
    name: "宠物照护",
    group: "健康",
    icon: "paw",
    desc: "宠物的档案、体重、芯片号与喂食驱虫疫苗记录",
    keywords: "宠物 狗 猫 柯基 疫苗 驱虫 洗澡 体检 喂食",
    render: function (root) {
      var initPets = Store.all("pets");
      var state = { petId: initPets[0] ? initPets[0].id : "" };

      function ageText(birth) {
        var b = UI.parseDate(birth);
        if (!b) return "生日未登记";
        var now = new Date();
        var months = (now.getFullYear() - b.getFullYear()) * 12 + (now.getMonth() - b.getMonth());
        if (now.getDate() < b.getDate()) months--;
        if (months < 0) return "还未出生";
        var y = Math.floor(months / 12);
        return y + " 岁" + (months % 12 ? " " + (months % 12) + " 个月" : "");
      }

      function headHTML() {
        return UI.pageHead({
          eyebrow: "健康 · 04",
          icon: "paw",
          title: "宠物照护",
          desc: "每只宠物一份档案：品种、生日、体重、芯片号与常用医院；照护记录按日期倒序排列。",
          actions: UI.btn({ label: "新增宠物", icon: "plus", id: "petAdd" }) +
            UI.btn({ label: "新增照护", icon: "check", primary: true, id: "petRecAdd" })
        });
      }

      function petForm(row) {
        UI.openForm({
          title: row ? "编辑宠物档案" : "新增宠物",
          sub: "体重单位为 kg，芯片号可留空",
          values: row || { species: "狗", gender: "公", birth: "" },
          fields: [
            { key: "name", label: "名字", type: "text", required: true },
            { key: "species", label: "种类", type: "select", required: true, options: ["狗", "猫", "其他"] },
            { key: "breed", label: "品种", type: "text", placeholder: "如 柯基 / 英国短毛猫" },
            { key: "birth", label: "生日", type: "date" },
            { key: "gender", label: "性别", type: "select", options: ["公", "母"] },
            { key: "weight", label: "体重（kg）", type: "number", min: 0, step: "0.1" },
            { key: "chip", label: "芯片号", type: "text", full: true, placeholder: "如 900215000123456" },
            { key: "clinic", label: "常用医院", type: "text", placeholder: "如 爱宠动物医院" },
            { key: "note", label: "备注", type: "textarea", full: true, placeholder: "饮食、性格、过敏等" }
          ],
          onSubmit: function (d) {
            if (d.weight !== "") d.weight = Number(d.weight);
            return API.save("pets", Object.assign({}, row || {}, d)).then(function (saved) {
              if (!row) state.petId = saved.id;
              paint();
            });
          }
        });
      }

      function recordForm() {
        var pets = Store.all("pets");
        if (!pets.length) { UI.toast("请先新增一只宠物", "warn"); return; }
        var pet = pets.filter(function (p) { return p.id === state.petId; })[0];
        if (!pet) { UI.toast("请先选择一只宠物", "warn"); return; }
        UI.openForm({
          title: "新增照护记录",
          sub: "记录：" + pet.name,
          values: { type: "喂食", date: Store.today() },
          fields: [
            { key: "type", label: "类型", type: "select", required: true, options: ["喂食", "驱虫", "疫苗", "体检", "洗澡", "其他"] },
            { key: "date", label: "日期", type: "date", required: true },
            { key: "note", label: "内容", type: "textarea", required: true, full: true, placeholder: "如 体外驱虫，福来恩" }
          ],
          onSubmit: function (d) {
            return API.save("petRecords", Object.assign({ petId: state.petId }, d)).then(function () { paint(); });
          }
        });
      }

      function removePet(pet) {
        var count = Store.all("petRecords").filter(function (r) { return r.petId === pet.id; }).length;
        UI.confirm({
          title: "删除宠物",
          text: "将删除「" + pet.name + "」及其 " + count + " 条照护记录，删除后不可恢复。",
          confirmText: "删除"
        }).then(function (ok) {
          if (!ok) return;
          API.remove("pets", pet.id).then(function () {
            Store.removeBy("petRecords", "petId", pet.id);
            if (state.petId === pet.id) state.petId = "";
            UI.toast("宠物与照护记录已删除", "ok");
            paint();
          });
        });
      }

      function removeRecord(row) {
        UI.confirm({
          title: "删除照护记录",
          text: "将删除 " + row.date + " 的「" + row.type + "」记录。",
          confirmText: "删除"
        }).then(function (ok) {
          if (!ok) return;
          API.remove("petRecords", row.id).then(function () {
            UI.toast("已删除照护记录", "ok");
            paint();
          });
        });
      }

      function paint() {
        var pets = Store.all("pets");
        if (!pets.length) {
          root.innerHTML = headHTML() + UI.emptyHTML("还没有宠物档案", "点击右上角「新增宠物」，把毛孩子的资料先建起来。");
          root.querySelector("#petAdd").addEventListener("click", function () { petForm(null); });
          root.querySelector("#petRecAdd").addEventListener("click", recordForm);
          return;
        }
        if (!pets.some(function (p) { return p.id === state.petId; })) state.petId = pets[0].id;
        var pet = pets.filter(function (p) { return p.id === state.petId; })[0];
        var records = Store.all("petRecords").filter(function (r) {
          return r.petId === state.petId;
        }).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
        var latest = records[0] || null;
        var vaccines = records.filter(function (r) { return r.type === "疫苗"; }).length;

        var stats = UI.statsHTML([
          { label: "宠物数量", value: pets.length, note: "只", html: pets.length + "<small>只</small>" },
          { label: "本宠记录", value: records.length, note: pet.name + " 的照护记录" },
          { label: "最近照护", value: latest ? latest.type : "—", note: latest ? UI.fullDate(latest.date) + " · " + UI.rel(latest.date) : "还没有记录", tone: "accent" },
          { label: "疫苗记录", value: vaccines, note: "已登记", tone: "warn" }
        ]);

        var cards = '<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(280px,1fr))" id="petGrid">' + pets.map(function (p) {
          var selected = p.id === state.petId;
          return '<div class="card card--hover' + (selected ? " card--paper" : "") + '" data-pet="' + esc(p.id) + '">' +
            '<div class="row" style="align-items:flex-start">' +
              '<div style="flex:1;min-width:0">' +
                '<div class="item-title">' + esc(p.name) + "</div>" +
                '<div class="item-sub">' + esc(p.breed || p.species || "—") + " · " + esc(p.gender || "未填") + " · " + esc(ageText(p.birth)) + "</div>" +
              "</div>" +
              '<div class="row" style="gap:4px;flex:none">' +
                UI.badges([{ text: p.species || "宠物", tone: "info" }].concat(selected ? [{ text: "正在查看", tone: "accent" }] : [])) +
              "</div>" +
            "</div>" +
            '<div class="item-meta"><span>生日 ' + esc(p.birth || "—") + "</span>" +
              "<span>体重 " + (p.weight == null ? "—" : p.weight) + " kg</span>" +
              "<span>医院 " + esc(p.clinic || "—") + "</span></div>" +
            (p.chip ? '<div class="item-sub" style="margin-top:8px">芯片号 <span class="mono">' + esc(p.chip) + "</span></div>" : "") +
            (p.note ? '<div class="item-sub">' + esc(p.note) + "</div>" : "") +
            '<div class="row" style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border);gap:2px">' +
              '<span class="tag tag--outline">' + esc(p.species || "宠物") + "</span>" +
              '<div class="spacer"></div>' +
              '<button class="icon-btn" data-act="edit" data-id="' + esc(p.id) + '" title="编辑">' + UI.icon("edit", 15) + "</button>" +
              '<button class="icon-btn" data-act="del" data-id="' + esc(p.id) + '" title="删除">' + UI.icon("trash", 15) + "</button>" +
            "</div>" +
          "</div>";
        }).join("") + "</div>";

        var timeline = records.length
          ? '<div class="card"><div class="timeline">' + records.map(function (r) {
              var accent = r.type === "疫苗" || r.type === "体检";
              return '<div class="tl-item' + (accent ? " is-accent" : "") + '">' +
                '<div class="row" style="justify-content:space-between;align-items:flex-start;gap:8px">' +
                  '<div style="flex:1;min-width:0">' +
                    '<div class="tl-date">' + esc(UI.fullDate(r.date)) + " · " + UI.rel(r.date) + "</div>" +
                    '<div class="tl-title">' + esc(r.type) + " " +
                      '<span class="tag tag--' + (r.type === "疫苗" ? "ok" : r.type === "驱虫" ? "warn" : "info") + '">' + esc(pet.name) + "</span></div>" +
                    '<div class="tl-sub">' + esc(r.note || "无备注") + "</div>" +
                  "</div>" +
                  '<button class="icon-btn" data-del="' + esc(r.id) + '" title="删除记录">' + UI.icon("trash", 15) + "</button>" +
                "</div>" +
              "</div>";
            }).join("") + "</div></div>"
          : UI.emptyHTML("还没有照护记录", "点击右上角「新增照护」，记录喂食、驱虫或疫苗。");

        root.innerHTML = headHTML() + stats + cards +
          '<div class="section"><div class="section-label"><span class="idx">照护</span><span class="txt">' + esc(pet.name) + " 的记录</span>" +
            '<span class="more">共 ' + records.length + " 条</span></div>" + timeline + "</div>";

        root.querySelector("#petGrid").addEventListener("click", function (e) {
          var act = e.target.closest("[data-act]");
          if (act) {
            var row = Store.get("pets", act.getAttribute("data-id"));
            if (!row) return;
            if (act.getAttribute("data-act") === "edit") petForm(row);
            else removePet(row);
            return;
          }
          var card = e.target.closest("[data-pet]");
          if (card) {
            state.petId = card.getAttribute("data-pet");
            paint();
          }
        });
        root.querySelector("#petAdd").addEventListener("click", function () { petForm(null); });
        root.querySelector("#petRecAdd").addEventListener("click", recordForm);
        root.querySelectorAll("[data-del]").forEach(function (b) {
          b.addEventListener("click", function () {
            var row = Store.get("petRecords", b.getAttribute("data-del"));
            if (row) removeRecord(row);
          });
        });
      }

      boot(root, "pets", headHTML(), paint);
    }
  });

  /* ---------------------------- 绿植养护 ---------------------------- */
  Pages.register({
    id: "plants",
    name: "绿植养护",
    group: "健康",
    icon: "leaf",
    desc: "浇水施肥周期提醒，一键记录养护",
    keywords: "绿植 植物 浇水 施肥 养护 盆栽 绿萝 龟背竹",
    render: function (root) {
      function dueDays(last, cycle) {
        if (!last || !Number(cycle)) return null;
        return UI.daysFrom(UI.addDays(last, Number(cycle)));
      }

      function headHTML() {
        return UI.pageHead({
          eyebrow: "健康 · 05",
          icon: "leaf",
          title: "绿植养护",
          desc: "按「上次浇水 / 施肥 + 周期」自动判断是否到期；快捷按钮会更新日期并写入养护记录。",
          actions: UI.btn({ label: "新增绿植", icon: "plus", primary: true, id: "plantAdd" })
        });
      }

      function plantForm(row) {
        UI.openForm({
          title: row ? "编辑绿植" : "新增绿植",
          sub: "浇水与施肥周期单位为天",
          values: row || { waterCycle: 7, fertCycle: 30, lastWater: Store.today(), lastFert: Store.today() },
          fields: [
            { key: "name", label: "名称", type: "text", required: true, placeholder: "如 绿萝" },
            { key: "variety", label: "品种 / 科属", type: "text", placeholder: "如 天南星科" },
            { key: "place", label: "摆放位置", type: "text", required: true, placeholder: "如 客厅电视柜" },
            { key: "startDate", label: "入手日期", type: "date" },
            { key: "waterCycle", label: "浇水周期（天）", type: "number", required: true, min: 1 },
            { key: "fertCycle", label: "施肥周期（天）", type: "number", required: true, min: 1 },
            { key: "lastWater", label: "上次浇水", type: "date", required: true },
            { key: "lastFert", label: "上次施肥", type: "date" },
            { key: "note", label: "备注", type: "textarea", full: true, placeholder: "光照、黄叶、换盆等" }
          ],
          validate: function (d) {
            if (!(Number(d.waterCycle) > 0)) return "浇水周期需大于 0 天";
            if (!(Number(d.fertCycle) > 0)) return "施肥周期需大于 0 天";
            return "";
          },
          onSubmit: function (d) {
            d.waterCycle = Number(d.waterCycle);
            d.fertCycle = Number(d.fertCycle);
            return API.save("plants", Object.assign({}, row || {}, d)).then(function () { paint(); });
          }
        });
      }

      function quickCare(plant, type) {
        var today = Store.today();
        if (type === "浇水") Store.save("plants", Object.assign({}, plant, { lastWater: today }));
        else Store.save("plants", Object.assign({}, plant, { lastFert: today }));
        Store.save("plantLogs", { id: Store.uid("plg"), plantId: plant.id, date: today, type: type, note: "快捷记录" });
        UI.toast(plant.name + (type === "浇水" ? " 已浇水" : " 已施肥"), "ok");
        paint();
      }

      function openLogs(plant) {
        var logs = Store.all("plantLogs").filter(function (r) {
          return r.plantId === plant.id;
        }).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
        var body = logs.length
          ? '<div class="timeline">' + logs.map(function (r) {
              var accent = r.type === "施肥" || r.type === "换盆";
              return '<div class="tl-item' + (accent ? " is-accent" : "") + '">' +
                '<div class="tl-date">' + esc(UI.fullDate(r.date)) + " · " + UI.rel(r.date) + "</div>" +
                '<div class="tl-title">' + esc(r.type) + "</div>" +
                '<div class="tl-sub">' + esc(r.note || "无备注") + "</div>" +
              "</div>";
            }).join("") + "</div>"
          : UI.emptyHTML("还没有养护记录", "用卡片上的「浇水」「施肥」按钮快捷记录。");
        UI.modal({
          title: plant.name + " · 养护记录",
          sub: (plant.variety || "未登记品种") + " · " + (plant.place || "未登记位置"),
          size: "lg",
          body: body,
          actions: [{ label: "关闭" }]
        });
      }

      function removePlant(plant) {
        UI.confirm({
          title: "删除绿植",
          text: "将删除「" + plant.name + "」及其养护记录，删除后不可恢复。",
          confirmText: "删除"
        }).then(function (ok) {
          if (!ok) return;
          API.remove("plants", plant.id).then(function () {
            Store.removeBy("plantLogs", "plantId", plant.id);
            UI.toast("绿植与养护记录已删除", "ok");
            paint();
          });
        });
      }

      function paint() {
        var plants = Store.all("plants");
        var currentMonth = Store.today().slice(0, 7);
        var monthLogs = Store.all("plantLogs").filter(function (r) {
          return String(r.date || "").slice(0, 7) === currentMonth;
        }).length;

        var waterDue = plants.filter(function (p) {
          var n = dueDays(p.lastWater, p.waterCycle);
          return n !== null && n <= 0;
        }).length;
        var fertDue = plants.filter(function (p) {
          var n = dueDays(p.lastFert, p.fertCycle);
          return n !== null && n <= 0;
        }).length;

        var stats = UI.statsHTML([
          { label: "绿植数量", value: plants.length, note: "盆", html: plants.length + "<small>盆</small>" },
          { label: "待浇水", value: waterDue, note: waterDue ? "按周期已到期" : "都浇过了", tone: "warn", noteTone: waterDue ? "warn" : "" },
          { label: "待施肥", value: fertDue, note: fertDue ? "按周期已到期" : "暂不需要", tone: "warn", noteTone: fertDue ? "warn" : "" },
          { label: "本月养护", value: monthLogs, note: "条浇水 / 施肥记录", tone: "accent" }
        ]);

        var sorted = plants.slice().sort(function (a, b) {
          var da = dueDays(a.lastWater, a.waterCycle);
          var fa = dueDays(a.lastFert, a.fertCycle);
          var db = dueDays(b.lastWater, b.waterCycle);
          var fb = dueDays(b.lastFert, b.fertCycle);
          var ma = Math.min(da === null ? 9999 : da, fa === null ? 9999 : fa);
          var mb = Math.min(db === null ? 9999 : db, fb === null ? 9999 : fb);
          return ma - mb;
        });

        var cards = sorted.length
          ? '<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr))" id="plantGrid">' + sorted.map(function (p) {
              var wd = dueDays(p.lastWater, p.waterCycle);
              var fd = dueDays(p.lastFert, p.fertCycle);
              var badges = [];
              if (wd !== null && wd <= 0) badges.push({ text: wd < 0 ? "该浇水 · 逾期 " + (-wd) + " 天" : "该浇水", tone: wd < 0 ? "danger" : "warn" });
              if (fd !== null && fd <= 0) badges.push({ text: fd < 0 ? "该施肥 · 逾期 " + (-fd) + " 天" : "该施肥", tone: fd < 0 ? "danger" : "warn" });
              if (!badges.length) badges.push({ text: "养护正常", tone: "ok" });
              return '<div class="card card--hover" data-plant="' + esc(p.id) + '">' +
                '<div class="row" style="align-items:flex-start">' +
                  '<div style="flex:1;min-width:0">' +
                    '<div class="item-title">' + esc(p.name) + "</div>" +
                    '<div class="item-sub">' + esc(p.variety || "未登记品种") + " · " + esc(p.place || "未登记位置") + "</div>" +
                  "</div>" +
                  '<div class="row" style="gap:4px;flex:none">' + UI.badges(badges) + "</div>" +
                "</div>" +
                '<div class="item-meta"><span>浇水周期 ' + (p.waterCycle || "—") + " 天</span>" +
                  "<span>施肥周期 " + (p.fertCycle || "—") + " 天</span>" +
                  "<span>入手 " + esc(p.startDate || "—") + "</span></div>" +
                '<div class="item-sub" style="margin-top:8px;line-height:1.65">' +
                  "上次浇水 " + esc(p.lastWater || "—") + "（" + esc(p.lastWater ? UI.rel(p.lastWater) : "未记录") + "）<br>" +
                  "上次施肥 " + esc(p.lastFert || "—") + "（" + esc(p.lastFert ? UI.rel(p.lastFert) : "未记录") + "）" +
                  (p.note ? "<br>" + esc(p.note) : "") +
                "</div>" +
                '<div class="row" style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border);gap:4px">' +
                  '<button class="btn btn-sm" data-act="water" data-id="' + esc(p.id) + '">' + UI.icon("droplet", 13) + "浇水</button>" +
                  '<button class="btn btn-sm" data-act="fert" data-id="' + esc(p.id) + '">' + UI.icon("sparkle", 13) + "施肥</button>" +
                  '<div class="spacer"></div>' +
                  '<button class="icon-btn" data-act="edit" data-id="' + esc(p.id) + '" title="编辑">' + UI.icon("edit", 15) + "</button>" +
                  '<button class="icon-btn" data-act="del" data-id="' + esc(p.id) + '" title="删除">' + UI.icon("trash", 15) + "</button>" +
                "</div>" +
              "</div>";
            }).join("") + "</div>"
          : UI.emptyHTML("还没有登记绿植", "点击右上角「新增绿植」，把家里的绿萝、龟背竹先记下来。");

        root.innerHTML = headHTML() + stats + cards;

        var grid = root.querySelector("#plantGrid");
        if (grid) {
          grid.addEventListener("click", function (e) {
            var act = e.target.closest("[data-act]");
            if (act) {
              var row = Store.get("plants", act.getAttribute("data-id"));
              if (!row) return;
              var kind = act.getAttribute("data-act");
              if (kind === "water" || kind === "fert") quickCare(row, kind === "water" ? "浇水" : "施肥");
              else if (kind === "edit") plantForm(row);
              else removePlant(row);
              return;
            }
            var card = e.target.closest("[data-plant]");
            if (card) {
              var plant = Store.get("plants", card.getAttribute("data-plant"));
              if (plant) openLogs(plant);
            }
          });
        }
        root.querySelector("#plantAdd").addEventListener("click", function () { plantForm(null); });
      }

      boot(root, "plants", headHTML(), paint);
    }
  });

  /* ---------------------------- 家庭环境 ---------------------------- */
  Pages.register({
    id: "homeenv",
    name: "家庭环境",
    group: "健康",
    icon: "thermometer",
    desc: "各房间温度、湿度、PM2.5 与 CO₂ 读数",
    keywords: "环境 温度 湿度 PM2.5 CO2 空气 房间 监测",
    render: function (root) {
      var ROOMS = ["客厅", "主卧", "次卧", "儿童房", "厨房", "书房", "阳台", "卫生间"];
      var state = { room: "" };

      function headHTML() {
        return UI.pageHead({
          eyebrow: "健康 · 06",
          icon: "thermometer",
          title: "家庭环境",
          desc: "按房间查看最新温湿度与空气质量；CO₂ 超过 800ppm 或 PM2.5 超过 35 会标黄提醒通风。",
          actions: UI.btn({ label: "新增读数", icon: "plus", primary: true, id: "envAdd" })
        });
      }

      function scoreBadge(row) {
        if ((Number(row.co2) || 0) > 800 || (Number(row.pm25) || 0) > 35) return { text: "建议通风", tone: "warn" };
        return { text: "空气良好", tone: "ok" };
      }

      function addForm() {
        UI.openForm({
          title: "新增环境读数",
          sub: "填写房间与四项读数，保存后自动更新该房间的卡片",
          values: { room: "客厅", date: Store.today(), temp: "", humidity: "", pm25: "", co2: "" },
          fields: [
            { key: "room", label: "房间", type: "select", required: true, options: ROOMS },
            { key: "date", label: "测量日期", type: "date", required: true },
            { key: "temp", label: "温度（℃）", type: "number", required: true, step: "0.1" },
            { key: "humidity", label: "湿度（%）", type: "number", required: true, min: 0, max: 100 },
            { key: "pm25", label: "PM2.5（μg/m³）", type: "number", min: 0 },
            { key: "co2", label: "CO₂（ppm）", type: "number", min: 0 }
          ],
          validate: function (d) {
            if (!(Number(d.temp) >= -10 && Number(d.temp) <= 50)) return "温度请填写 -10 ~ 50 之间的数值";
            if (!(Number(d.humidity) >= 0 && Number(d.humidity) <= 100)) return "湿度请填写 0 ~ 100 之间的数值";
            return "";
          },
          onSubmit: function (d) {
            var payload = Object.assign({}, d);
            ["temp", "humidity", "pm25", "co2"].forEach(function (k) {
              payload[k] = payload[k] === "" ? 0 : Number(payload[k]);
            });
            return API.save("homeenv", payload).then(function () { paint(); });
          }
        });
      }

      function paint() {
        var all = Store.all("homeenv").slice().sort(function (a, b) {
          return a.date < b.date ? -1 : a.date > b.date ? 1 : 0;
        });
        var latestMap = {};
        all.forEach(function (r) { latestMap[r.room] = r; });
        var latestRows = Object.keys(latestMap).map(function (k) { return latestMap[k]; });
        var rooms = ROOMS.filter(function (r) { return latestMap[r]; })
          .concat(Object.keys(latestMap).filter(function (k) { return ROOMS.indexOf(k) === -1; }));

        function avg(key) {
          if (!latestRows.length) return "—";
          return (sumBy(latestRows, key) / latestRows.length).toFixed(1);
        }

        var stats = UI.statsHTML([
          { label: "环境记录", value: all.length, note: "条历史读数", html: all.length + "<small>条</small>" },
          { label: "监测房间", value: rooms.length, note: "个房间有数据" },
          { label: "平均温度", value: latestRows.length ? avg("temp") + " ℃" : "—", note: "按各房间最新读数", tone: "accent" },
          { label: "平均湿度", value: latestRows.length ? avg("humidity") + " %" : "—", note: "按各房间最新读数" }
        ]);

        var seg = '<div class="seg" id="envSeg">' +
          '<button data-room="" class="' + (state.room === "" ? "is-active" : "") + '">全部房间</button>' +
          rooms.map(function (r) {
            return '<button data-room="' + esc(r) + '" class="' + (state.room === r ? "is-active" : "") + '">' + esc(r) + "</button>";
          }).join("") + "</div>";

        var showRooms = state.room ? rooms.filter(function (r) { return r === state.room; }) : rooms;
        var cards = showRooms.length
          ? '<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(280px,1fr))">' + showRooms.map(function (room) {
              var r = latestMap[room];
              return '<div class="card card--hover room-card">' +
                '<div class="card-head" style="margin-bottom:0">' +
                  '<div><div class="card-title">' + esc(room) + "</div>" +
                  '<div class="card-sub">' + esc(UI.fullDate(r.date)) + " · " + UI.weekday(r.date) + "</div></div>" +
                  '<div class="spacer"></div>' +
                  UI.badges([scoreBadge(r)]) +
                "</div>" +
                '<div class="room-values">' +
                  '<div class="room-val"><b>' + UI.num(r.temp) + "</b><span>温度 ℃</span></div>" +
                  '<div class="room-val"><b>' + UI.num(r.humidity) + "</b><span>湿度 %</span></div>" +
                  '<div class="room-val"><b>' + UI.num(r.pm25) + "</b><span>PM2.5 μg/m³</span></div>" +
                  '<div class="room-val"><b>' + UI.num(r.co2) + "</b><span>CO₂ ppm</span></div>" +
                "</div>" +
              "</div>";
            }).join("") + "</div>"
          : UI.emptyHTML("还没有环境读数", "点击「新增读数」，记录客厅的第一次温湿度。");

        var rows = all.filter(function (r) { return !state.room || r.room === state.room; })
          .slice().reverse().slice(0, 10);

        var table = rows.length
          ? '<div class="card" style="padding:6px 14px;overflow-x:auto"><table class="table">' +
              "<thead><tr><th>日期</th><th>房间</th><th>温度</th><th>湿度</th><th>PM2.5</th><th>CO₂</th></tr></thead><tbody>" +
              rows.map(function (r) {
                return "<tr>" +
                  "<td>" + esc(UI.md(r.date)) + ' <span class="small muted">' + UI.weekday(r.date) + "</span></td>" +
                  "<td>" + esc(r.room) + "</td>" +
                  "<td>" + UI.num(r.temp) + " ℃</td>" +
                  "<td>" + UI.num(r.humidity) + " %</td>" +
                  "<td>" + (Number(r.pm25) > 35
                    ? '<span class="tag tag--warn">' + UI.num(r.pm25) + "</span>"
                    : UI.num(r.pm25)) + " μg/m³</td>" +
                  "<td>" + (Number(r.co2) > 800
                    ? '<span class="tag tag--warn">' + UI.num(r.co2) + "</span>"
                    : UI.num(r.co2)) + " ppm</td>" +
                "</tr>";
              }).join("") + "</tbody></table></div>"
          : UI.emptyHTML("还没有历史记录", "新增读数后，最近 10 条会显示在这里。");

        root.innerHTML = headHTML() + stats +
          '<div class="toolbar">' + seg +
            '<div class="spacer"></div>' +
            '<span class="pill">' + (state.room ? esc(state.room) : rooms.length + " 个房间") + " · 最近 " + rows.length + " 条</span>" +
          "</div>" +
          '<div class="section"><div class="section-label"><span class="idx">现状</span><span class="txt">房间最新读数</span></div>' + cards + "</div>" +
          '<div class="section"><div class="section-label"><span class="idx">明细</span><span class="txt">最近记录</span>' +
            '<span class="more">CO₂ &gt; 800 或 PM2.5 &gt; 35 标黄</span></div>' + table + "</div>";

        root.querySelectorAll("#envSeg [data-room]").forEach(function (b) {
          b.addEventListener("click", function () {
            state.room = b.getAttribute("data-room");
            paint();
          });
        });
        root.querySelector("#envAdd").addEventListener("click", addForm);
      }

      boot(root, "homeenv", headHTML(), paint);
    }
  });
})();
