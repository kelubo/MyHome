/* ==========================================================================
   study.js — 孩子学习
   课程表、作业清单、阅读记录
   ========================================================================== */
(function () {
  var C = "courses";
  var H = "homework";
  var R = "readings";
  var DAYS = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
  var DAY_INDEX = [1, 2, 3, 4, 5, 6, 0];

  function openCourse(row, after) {
    var values = row ? Object.assign({}, row, { day: DAYS[DAY_INDEX.indexOf(Number(row.day))] || "周六" })
      : { name: "", day: "周六", start: "10:00", end: "11:30", place: "", teacher: "", note: "" };
    UI.openForm({
      title: row ? "编辑课程" : "新增课程",
      fields: [
        { key: "name", label: "课程名称", required: true, placeholder: "如 美术" },
        { key: "day", label: "星期", type: "select", options: DAYS },
        { key: "start", label: "开始时间", placeholder: "10:00" },
        { key: "end", label: "结束时间", placeholder: "11:30" },
        { key: "place", label: "地点", placeholder: "少年宫 / 线上" },
        { key: "teacher", label: "老师", placeholder: "" },
        { key: "note", label: "备注", type: "text", full: true, placeholder: "需要带的东西" }
      ],
      values: values,
      submitText: row ? "保存修改" : "新增课程",
      onSubmit: function (d) {
        Store.save(C, Object.assign({}, row || {}, {
          name: d.name, day: DAY_INDEX[Math.max(0, DAYS.indexOf(d.day))],
          start: d.start || "", end: d.end || "",
          place: d.place || "", teacher: d.teacher || "", note: d.note || ""
        }));
        if (after) after();
        return true;
      }
    });
  }

  function openHomework(row, after) {
    UI.openForm({
      title: row ? "编辑作业" : "新增作业",
      fields: [
        { key: "subject", label: "科目", required: true, placeholder: "语文 / 数学 / 英语" },
        { key: "title", label: "作业内容", required: true, placeholder: "如 朗读课文并写生字" },
        { key: "due", label: "截止日期", type: "date" },
        { key: "status", label: "状态", type: "select", options: ["待完成", "已完成"] },
        { key: "note", label: "备注", type: "textarea", rows: 2, full: true }
      ],
      values: row || { subject: "", title: "", due: UI.today(), status: "待完成", note: "" },
      submitText: row ? "保存修改" : "新增作业",
      onSubmit: function (d) {
        Store.save(H, Object.assign({}, row || {}, {
          subject: d.subject, title: d.title, due: d.due || UI.today(),
          status: d.status || "待完成", note: d.note || ""
        }));
        if (after) after();
        return true;
      }
    });
  }

  function openReading(row, after) {
    UI.openForm({
      title: row ? "编辑阅读记录" : "新增阅读记录",
      fields: [
        { key: "title", label: "书名", required: true, placeholder: "如 龙猫" },
        { key: "author", label: "作者", placeholder: "" },
        { key: "date", label: "读完日期", type: "date" },
        { key: "pages", label: "页数", type: "number", min: 0, step: 1 },
        { key: "note", label: "备注", type: "textarea", rows: 2, full: true }
      ],
      values: row || { title: "", author: "", date: UI.today(), pages: 0, note: "" },
      submitText: row ? "保存修改" : "新增记录",
      onSubmit: function (d) {
        Store.save(R, Object.assign({}, row || {}, {
          title: d.title, author: d.author || "", date: d.date || UI.today(),
          pages: d.pages === "" ? 0 : Number(d.pages), note: d.note || ""
        }));
        if (after) after();
        return true;
      }
    });
  }

  Pages.register({
    id: "study",
    name: "孩子学习",
    group: "知识",
    icon: "book-open",
    desc: "课程表、作业与阅读",
    keywords: "孩子 学习 课程表 作业 阅读 兴趣班 小满",
    render: function (root) {
      var state = { tab: "course" };

      function paint() {
        var courses = Store.all(C);
        var homework = Store.all(H);
        var readings = Store.all(R);
        var month = UI.today().slice(0, 7);
        var todayHomework = homework.filter(function (h) { return h.status !== "已完成" && h.due === UI.today(); }).length;
        var pending = homework.filter(function (h) { return h.status !== "已完成"; }).length;
        var monthReadings = readings.filter(function (r) { return String(r.date || "").slice(0, 7) === month; }).length;

        root.innerHTML = UI.pageHead({
          eyebrow: "MyHome · 知识",
          icon: "book-open",
          title: "孩子学习",
          desc: "本周课程、作业进度和阅读记录；和成长档案分开，专注学习安排。",
          actions: UI.btn({
            label: state.tab === "course" ? "新增课程" : state.tab === "homework" ? "新增作业" : "新增阅读",
            icon: "plus", primary: true, id: "studyAdd"
          })
        }) +
          UI.statsHTML([
            { label: "今日作业", value: todayHomework, note: todayHomework ? "还没完成" : "今天清空", tone: todayHomework ? "warn" : "", noteTone: todayHomework ? "warn" : "" },
            { label: "待完成作业", value: pending, note: "全部科目" },
            { label: "本周课程", value: courses.length, note: "节" },
            { label: "本月阅读", value: monthReadings, note: "本" }
          ]) +
          '<div class="toolbar"><div class="seg" id="studySeg">' +
            '<button data-tab="course"' + (state.tab === "course" ? ' class="is-active"' : "") + ">课程表</button>" +
            '<button data-tab="homework"' + (state.tab === "homework" ? ' class="is-active"' : "") + ">作业</button>" +
            '<button data-tab="reading"' + (state.tab === "reading" ? ' class="is-active"' : "") + ">阅读</button>" +
          "</div><div class=\"spacer\"></div><span class=\"pill\">" +
            (state.tab === "course" ? courses.length + " 节课" : state.tab === "homework" ? pending + " 项待完成" : readings.length + " 条记录") +
          "</span></div>" +
          '<div id="studyBody">' + bodyHTML(courses, homework, readings) + "</div>";

        bind();
      }

      function bodyHTML(courses, homework, readings) {
        if (state.tab === "course") {
          if (!courses.length) return UI.emptyHTML("还没有课程", "把兴趣班和固定课程加进来，形成一周课程表。");
          return '<div class="grid grid--3">' + DAYS.map(function (label, i) {
            var dayIndex = DAY_INDEX[i];
            var rows = courses.filter(function (c) { return Number(c.day) === dayIndex; })
              .sort(function (a, b) { return String(a.start).localeCompare(String(b.start)); });
            return '<div class="card">' +
              '<div class="card-head"><div><div class="card-title">' + label + "</div>" +
              '<div class="card-sub">' + (rows.length ? rows.length + " 节" : "没有安排") + "</div></div></div>" +
              (rows.length ? '<div class="list">' + rows.map(function (c) {
                return '<div class="list-item" style="padding:8px 0">' +
                  '<div class="item-main"><div class="item-title">' + UI.esc(c.name) + "</div>" +
                  '<div class="item-meta"><span>' + UI.esc(c.start) + "–" + UI.esc(c.end) + "</span>" +
                  (c.place ? "<span>" + UI.esc(c.place) + "</span>" : "") + "</div></div>" +
                  '<div class="item-actions">' +
                    '<button class="icon-btn" data-edit="' + UI.esc(c.id) + '" title="编辑">' + UI.icon("edit", 13) + "</button>" +
                    '<button class="icon-btn" data-del="' + UI.esc(c.id) + '" title="删除">' + UI.icon("trash", 13) + "</button>" +
                  "</div>" +
                "</div>";
              }).join("") + "</div>" : '<div class="small muted">这一天没有课。</div>') +
            "</div>";
          }).join("") + "</div>";
        }

        if (state.tab === "homework") {
          if (!homework.length) return UI.emptyHTML("还没有作业", "把今天的作业记下来，做完打勾。");
          var rows = homework.slice().sort(function (a, b) {
            if (a.status !== b.status) return a.status === "已完成" ? 1 : -1;
            return String(a.due || "").localeCompare(String(b.due || ""));
          });
          return '<div class="card"><div class="list">' + rows.map(function (h) {
            var done = h.status === "已完成";
            var late = !done && UI.daysFrom(h.due) < 0;
            return '<div class="list-item">' +
              '<button class="icon-btn' + (done ? " is-on" : "") + '" data-done="' + UI.esc(h.id) + '" title="' +
                (done ? "标记未完成" : "标记完成") + '" style="width:22px;height:22px;border-radius:50%;margin-top:2px">' +
                (done ? UI.icon("check", 13) : "") + "</button>" +
              '<div class="item-main"><div class="item-title">' + (done ? "<del>" + UI.esc(h.title) + "</del>" : UI.esc(h.title)) + "</div>" +
              '<div class="item-meta"><span class="tag tag--outline">' + UI.esc(h.subject) + "</span>" +
              '<span>' + (h.due ? UI.md(h.due) + " · " + UI.rel(h.due) : "未设日期") + "</span>" +
              (late ? '<span class="tag tag--danger">逾期</span>' : "") +
              (h.note ? "<span>" + UI.esc(h.note) + "</span>" : "") + "</div></div>" +
              '<div class="item-actions">' +
                '<button class="icon-btn" data-edit="' + UI.esc(h.id) + '" title="编辑">' + UI.icon("edit", 14) + "</button>" +
                '<button class="icon-btn" data-del="' + UI.esc(h.id) + '" title="删除">' + UI.icon("trash", 14) + "</button>" +
              "</div>" +
            "</div>";
          }).join("") + "</div></div>";
        }

        if (!readings.length) return UI.emptyHTML("还没有阅读记录", "读完一本书就记一笔，慢慢积累。");
        return '<div class="grid grid--2">' + readings.slice().sort(function (a, b) {
          return String(b.date || "").localeCompare(String(a.date || ""));
        }).map(function (r) {
          return '<div class="card">' +
            '<div class="card-head"><div><div class="card-title">' + UI.esc(r.title) + "</div>" +
            '<div class="card-sub">' + UI.esc(r.author || "未写作者") + "</div></div>" +
            '<div class="spacer"></div><span class="tag tag--outline">' + UI.md(r.date) + "</span></div>" +
            '<div class="row" style="margin-top:8px"><span class="small muted">' + (Number(r.pages) || 0) + " 页</span></div>" +
            (r.note ? '<div class="small muted" style="margin-top:6px;line-height:1.6">' + UI.esc(r.note) + "</div>" : "") +
            '<div class="row" style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border)">' +
              '<div class="spacer"></div>' +
              '<button class="icon-btn" data-edit="' + UI.esc(r.id) + '" title="编辑">' + UI.icon("edit", 14) + "</button>" +
              '<button class="icon-btn" data-del="' + UI.esc(r.id) + '" title="删除">' + UI.icon("trash", 14) + "</button>" +
            "</div>" +
          "</div>";
        }).join("") + "</div>";
      }

      function bind() {
        root.querySelector("#studyAdd").addEventListener("click", function () {
          if (state.tab === "course") openCourse(null, paint);
          else if (state.tab === "homework") openHomework(null, paint);
          else openReading(null, paint);
        });
        root.querySelectorAll("[data-tab]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            state.tab = btn.getAttribute("data-tab");
            paint();
          });
        });
        root.querySelectorAll("[data-done]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var row = Store.get(H, btn.getAttribute("data-done"));
            if (!row) return;
            row.status = row.status === "已完成" ? "待完成" : "已完成";
            Store.save(H, row);
            UI.toast(row.status === "已完成" ? "已完成「" + row.title + "」" : "已放回待完成", "ok");
            paint();
          });
        });
        root.querySelectorAll("[data-edit]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var id = btn.getAttribute("data-edit");
            if (state.tab === "course") {
              var c = Store.get(C, id);
              if (c) openCourse(c, paint);
            } else if (state.tab === "homework") {
              var h = Store.get(H, id);
              if (h) openHomework(h, paint);
            } else {
              var r = Store.get(R, id);
              if (r) openReading(r, paint);
            }
          });
        });
        root.querySelectorAll("[data-del]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var key = state.tab === "course" ? C : state.tab === "homework" ? H : R;
            var row = Store.get(key, btn.getAttribute("data-del"));
            if (!row) return;
            UI.confirm({
              title: "删除记录",
              text: "将删除「" + (row.name || row.title) + "」。",
              confirmText: "删除"
            }).then(function (ok) {
              if (!ok) return;
              Store.remove(key, row.id);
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
