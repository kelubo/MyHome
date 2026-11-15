/* ==========================================================================
   chores.js — 家务值日
   周期家务 + 成员轮值 + 完成打卡 + 积分榜
   ========================================================================== */
(function () {
  var K = "chores";
  var LOG = "choreLogs";
  var CYCLES = ["每天", "每周", "每两周", "每月"];

  function all() { return Store.all(K); }
  function cycleDays(cycle) {
    return cycle === "每天" ? 1 : cycle === "每周" ? 7 : cycle === "每两周" ? 14 : 30;
  }
  function currentMember(row) {
    var members = row.members || [];
    if (!members.length) return "我";
    return members[(Number(row.turnIndex) || 0) % members.length];
  }
  function dueInfo(row) {
    var n = UI.daysFrom(row.nextDate);
    if (n === null) return { text: "未排日期", tone: "muted" };
    if (n < 0) return { text: "逾期 " + (-n) + " 天", tone: "danger" };
    if (n === 0) return { text: "今天该做", tone: "warn" };
    return { text: n + " 天后", tone: "muted" };
  }
  function pointsOf(member) {
    return Store.all(LOG).filter(function (l) { return l.member === member; })
      .reduce(function (s, l) { return s + (Number(l.points) || 0); }, 0);
  }
  function leaderboard() {
    var names = {};
    all().forEach(function (r) { (r.members || []).forEach(function (m) { names[m] = 1; }); });
    Store.all(LOG).forEach(function (l) { if (l.member) names[l.member] = 1; });
    return Object.keys(names).map(function (m) {
      return { member: m, points: pointsOf(m) };
    }).sort(function (a, b) { return b.points - a.points; });
  }

  function openEditor(row, after) {
    UI.openForm({
      title: row ? "编辑家务" : "新增家务",
      sub: "成员之间会按顺序轮值；完成后自动轮到下一位",
      fields: [
        { key: "name", label: "家务名称", required: true, placeholder: "如 倒垃圾" },
        { key: "cycle", label: "周期", type: "select", options: CYCLES },
        { key: "points", label: "完成积分", type: "number", min: 1, step: 1 },
        { key: "members", label: "参与人", type: "text", full: true, placeholder: "用顿号分隔，如 王先生、王太太、小满" },
        { key: "nextDate", label: "下次该做", type: "date" },
        { key: "note", label: "备注", type: "textarea", rows: 2, full: true }
      ],
      values: row ? Object.assign({}, row, { members: (row.members || []).join("、") }) : {
        name: "", cycle: "每周", points: 3,
        members: "王先生、王太太", nextDate: UI.today(), note: ""
      },
      submitText: row ? "保存修改" : "新增家务",
      validate: function (d) {
        if (!d.nextDate) return "请选择下次该做的日期";
        return "";
      },
      onSubmit: function (d) {
        var members = String(d.members || "").split(/[、,，\s]+/).filter(Boolean);
        var payload = Object.assign({}, row || {}, {
          name: d.name,
          cycle: d.cycle,
          points: Number(d.points) || 1,
          members: members,
          nextDate: d.nextDate,
          note: d.note || ""
        });
        if (!row) {
          payload.turnIndex = 0;
          payload.lastDone = "";
        }
        Store.save(K, payload);
        if (after) after();
        return true;
      }
    });
  }

  Pages.register({
    id: "chores",
    name: "家务值日",
    group: "日常",
    icon: "check-circle",
    desc: "轮值、打卡与积分",
    keywords: "家务 值日 轮值 扫地 拖地 倒垃圾 积分",
    render: function (root) {
      function paint() {
        var rows = all();
        var logs = Store.all(LOG);
        var dueToday = rows.filter(function (r) {
          var n = UI.daysFrom(r.nextDate);
          return n !== null && n <= 0;
        }).length;
        var weekLogs = logs.filter(function (l) {
          var n = UI.daysFrom(l.date);
          return n !== null && n >= -6 && n <= 0;
        });
        var board = leaderboard();
        var memberOn = window.Member && !Member.isAll();
        var sorted = rows.slice().sort(function (a, b) {
          var na = UI.daysFrom(a.nextDate);
          var nb = UI.daysFrom(b.nextDate);
          if (na === null) na = 9999;
          if (nb === null) nb = 9999;
          return na - nb;
        }).filter(function (r) {
          return !memberOn || currentMember(r) === Member.current();
        });
        var recent = logs.slice().sort(function (a, b) {
          return String(b.date || "").localeCompare(String(a.date || ""));
        }).slice(0, 8);

        root.innerHTML = UI.pageHead({
          eyebrow: "MyHome · 日常",
          icon: "check-circle",
          title: "家务值日",
          desc: "把长期家务和一次性待办分开：按周期轮值，做完打卡，自动轮到下一位。",
          actions: UI.btn({ label: "新增家务", icon: "plus", primary: true, id: "choreAdd" })
        }) +
          UI.statsHTML([
            { label: "今日该做", value: dueToday, note: dueToday ? "包含逾期" : "今天没有", tone: dueToday ? "warn" : "", noteTone: dueToday ? "warn" : "" },
            { label: "本周完成", value: weekLogs.length, note: "最近 7 天" },
            { label: "本周积分", value: weekLogs.reduce(function (s, l) { return s + (Number(l.points) || 0); }, 0), note: "家庭总积分" },
            { label: "家务项", value: rows.length, note: "周期任务" }
          ]) +
          (memberOn ? '<div class="note" style="margin-bottom:16px">' + UI.icon("info", 15) +
            "<span>当前只看轮到「" + UI.esc(Member.current()) + "」的家务；在顶栏切换视角可查看全家。</span></div>" : "") +
          (board.length ? '<div class="card" style="margin-bottom:16px">' +
            '<div class="card-head"><div><div class="card-title">积分榜</div>' +
            '<div class="card-sub">完成一次就记一次分，自动累计</div></div></div>' +
            '<div class="row" style="flex-wrap:wrap;gap:8px">' + board.map(function (b, i) {
              return '<span class="pill" style="display:inline-flex;align-items:center;gap:6px">' +
                '<span class="avatar" style="width:20px;height:20px;font-size:10px">' + UI.esc(b.member.slice(0, 1)) + "</span>" +
                UI.esc(b.member) + " · " + b.points + " 分" +
                (i === 0 ? '<span class="tag tag--accent">领先</span>' : "") +
              "</span>";
            }).join("") + "</div>" +
          "</div>" : "") +
          (sorted.length ? '<div class="grid grid--2">' + sorted.map(cardHTML).join("") + "</div>"
            : UI.emptyHTML(memberOn ? "暂时没有轮到你的家务" : "还没有家务项",
              memberOn ? "切回全家视角可以看到所有家务与积分榜。" : "把倒垃圾、拖地这类长期家务加进来。")) +
          '<div class="card" style="margin-top:16px">' +
            '<div class="card-head"><div><div class="card-title">最近完成</div>' +
            '<div class="card-sub">打卡记录会保留，用于积分统计</div></div></div>' +
            (recent.length ? '<div class="list">' + recent.map(function (l) {
              var chore = Store.get(K, l.choreId) || {};
              return '<div class="list-item">' +
                '<div class="item-main"><div class="item-title">' + UI.esc(l.member) + " · " + UI.esc(chore.name || "已删除的家务") + "</div>" +
                '<div class="item-meta"><span>' + UI.md(l.date) + "</span><span>+" + (Number(l.points) || 0) + " 分</span></div></div>" +
              "</div>";
            }).join("") + "</div>" : '<div class="wh-empty">还没有完成记录。</div>') +
          "</div>";

        bind();
      }

      function cardHTML(row) {
        var due = dueInfo(row);
        var member = currentMember(row);
        var doneToday = row.lastDone === UI.today();
        return '<div class="card">' +
          '<div class="card-head"><div>' +
            '<div class="card-title">' + UI.esc(row.name) + "</div>" +
            '<div class="card-sub">' + UI.esc(row.cycle) + " · 完成 +" + (Number(row.points) || 0) + " 分</div>" +
          "</div><div class=\"spacer\"></div>" +
            '<span class="tag tag--' + due.tone + '">' + UI.esc(due.text) + "</span>" +
          "</div>" +
          '<div class="row" style="margin-top:10px;gap:8px">' +
            '<span class="avatar" style="width:26px;height:26px;font-size:11px">' + UI.esc(member.slice(0, 1)) + "</span>" +
            "<span>轮到 <b>" + UI.esc(member) + "</b></span>" +
            '<span class="spacer" style="flex:1"></span>' +
            (doneToday ? '<span class="tag tag--ok">今天已完成</span>' : "") +
          "</div>" +
          '<dl class="kv" style="grid-template-columns:76px minmax(0,1fr);gap:6px 10px;margin-top:10px">' +
            "<dt>下次该做</dt><dd>" + (row.nextDate ? UI.md(row.nextDate) + "（" + UI.rel(row.nextDate) + "）" : "未设置") + "</dd>" +
            "<dt>上次完成</dt><dd>" + (row.lastDone ? UI.md(row.lastDone) : "暂无记录") + "</dd>" +
            (row.note ? "<dt>备注</dt><dd>" + UI.esc(row.note) + "</dd>" : "") +
          "</dl>" +
          '<div class="row" style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border)">' +
            '<button class="btn btn-sm btn-primary" data-done="' + UI.esc(row.id) + '"' + (doneToday ? " disabled" : "") + ">" +
              UI.icon("check", 13) + "完成一次</button>" +
            '<div class="spacer"></div>' +
            '<button class="icon-btn" data-edit="' + UI.esc(row.id) + '" title="编辑">' + UI.icon("edit", 14) + "</button>" +
            '<button class="icon-btn" data-del="' + UI.esc(row.id) + '" title="删除">' + UI.icon("trash", 14) + "</button>" +
          "</div>" +
        "</div>";
      }

      function bind() {
        root.querySelector("#choreAdd").addEventListener("click", function () { openEditor(null, paint); });
        root.querySelectorAll("[data-done]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var row = Store.get(K, btn.getAttribute("data-done"));
            if (!row) return;
            var member = currentMember(row);
            var pts = Number(row.points) || 1;
            Store.save(LOG, { choreId: row.id, date: UI.today(), member: member, points: pts });
            row.lastDone = UI.today();
            row.nextDate = UI.addDays(UI.today(), cycleDays(row.cycle));
            var members = row.members || [];
            row.turnIndex = members.length ? ((Number(row.turnIndex) || 0) + 1) % members.length : 0;
            Store.save(K, row);
            UI.toast(member + " 完成「" + row.name + "」 +" + pts + " 分", "ok");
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
              title: "删除家务",
              text: "将删除「" + row.name + "」以及它的完成记录。",
              confirmText: "删除"
            }).then(function (ok) {
              if (!ok) return;
              Store.remove(K, row.id);
              Store.removeBy(LOG, "choreId", row.id);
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
