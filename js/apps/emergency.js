/* ==========================================================================
   emergency.js — 应急与安全
   紧急电话、总阀位置、处置步骤；可打印一张应急卡贴在玄关
   ========================================================================== */
(function () {
  var C = "emergencyContacts";
  var S = "shutoffs";
  var G = "safetyGuides";

  function telHref(phone) {
    return "tel:" + String(phone || "").replace(/[^\d+]/g, "");
  }

  function openContact(row, after) {
    UI.openForm({
      title: row ? "编辑紧急电话" : "新增紧急电话",
      fields: [
        { key: "name", label: "名称", required: true, placeholder: "如 物业服务中心" },
        { key: "relation", label: "类型", placeholder: "医疗 / 消防 / 小区 / 维修" },
        { key: "phone", label: "电话", required: true, placeholder: "如 0571-8612 3456" },
        { key: "note", label: "备注", type: "text", full: true, placeholder: "什么时候打、要说什么" }
      ],
      values: row || { name: "", relation: "", phone: "", note: "" },
      submitText: row ? "保存修改" : "新增电话",
      onSubmit: function (d) {
        Store.save(C, Object.assign({}, row || {}, {
          name: d.name, relation: d.relation || "", phone: d.phone, note: d.note || ""
        }));
        if (after) after();
        return true;
      }
    });
  }

  function openShutoff(row, after) {
    UI.openForm({
      title: row ? "编辑总阀位置" : "新增总阀位置",
      fields: [
        { key: "name", label: "名称", required: true, placeholder: "如 总水阀" },
        { key: "location", label: "位置", required: true, placeholder: "如 厨房水槽下方" },
        { key: "note", label: "关闭方法 / 备注", type: "textarea", rows: 2, full: true, placeholder: "如 顺时针关闭" }
      ],
      values: row || { name: "", location: "", note: "" },
      submitText: row ? "保存修改" : "新增位置",
      onSubmit: function (d) {
        Store.save(S, Object.assign({}, row || {}, {
          name: d.name, location: d.location, note: d.note || ""
        }));
        if (after) after();
        return true;
      }
    });
  }

  function printCard() {
    var contacts = Store.all(C);
    var shutoffs = Store.all(S);
    var win = window.open("", "_blank");
    if (!win) { UI.toast("请允许弹出窗口后再打印", "warn"); return; }
    var esc = UI.esc;
    var contactHTML = contacts.map(function (c) {
      return '<div class="row"><b>' + esc(c.name) + "</b><span>" + esc(c.phone) + "</span></div>";
    }).join("");
    var shutHTML = shutoffs.map(function (s) {
      return '<div class="row"><b>' + esc(s.name) + "</b><span>" + esc(s.location) + "</span></div>";
    }).join("");
    win.document.open();
    win.document.write('<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><title>家庭应急卡</title><style>' +
      "@page{margin:14mm}body{font-family:'Microsoft YaHei',sans-serif;color:#111;margin:0}" +
      "h1{font-size:20pt;margin:0 0 4mm}h2{font-size:12pt;margin:7mm 0 3mm;border-bottom:1px solid #999;padding-bottom:2mm}" +
      ".row{display:flex;justify-content:space-between;gap:8mm;font-size:10.5pt;padding:2.5mm 0;border-bottom:1px dotted #ccc}" +
      ".row span{font-weight:600;white-space:nowrap}.tip{margin-top:8mm;font-size:9pt;color:#555;line-height:1.6}" +
      "</style></head><body><h1>家庭应急卡 · 王家</h1>" +
      "<h2>紧急电话</h2>" + contactHTML +
      "<h2>总阀位置</h2>" + shutHTML +
      '<div class="tip">遇到燃气泄漏：先关阀、开窗、不要开关电器，到室外拨打抢修电话。<br>遇到火灾：拨打 119，低姿沿楼梯撤离，不要乘电梯。</div>' +
      "</body></html>");
    win.document.close();
    setTimeout(function () { win.focus(); win.print(); }, 350);
  }

  Pages.register({
    id: "emergency",
    name: "应急与安全",
    group: "知识",
    icon: "shield",
    desc: "紧急电话与总阀位置",
    keywords: "应急 急救 火警 燃气 漏水 总阀 电闸 安全 报警",
    render: function (root) {
      var state = { tab: "contact" };

      function paint() {
        var contacts = Store.all(C);
        var shutoffs = Store.all(S);
        var guides = Store.all(G);

        root.innerHTML = UI.pageHead({
          eyebrow: "MyHome · 知识",
          icon: "shield",
          title: "应急与安全",
          desc: "紧急电话、总阀位置和处置步骤集中放在一处，关键时刻不用翻资料。",
          actions: state.tab === "contact"
            ? UI.btn({ label: "新增电话", icon: "plus", primary: true, id: "emAdd" })
            : state.tab === "shutoff"
              ? UI.btn({ label: "新增位置", icon: "plus", primary: true, id: "emAdd" })
              : UI.btn({ label: "打印应急卡", icon: "file", id: "emPrint" })
        }) +
          UI.statsHTML([
            { label: "紧急电话", value: contacts.length, note: "含 110 / 119 / 120" },
            { label: "总阀位置", value: shutoffs.length, note: "水电燃气" },
            { label: "处置预案", value: guides.length, note: "常见突发情况" }
          ]) +
          '<div class="toolbar"><div class="seg" id="emSeg">' +
            '<button data-tab="contact"' + (state.tab === "contact" ? ' class="is-active"' : "") + ">紧急电话</button>" +
            '<button data-tab="shutoff"' + (state.tab === "shutoff" ? ' class="is-active"' : "") + ">总阀位置</button>" +
            '<button data-tab="guide"' + (state.tab === "guide" ? ' class="is-active"' : "") + ">处置步骤</button>" +
          "</div><div class=\"spacer\"></div><span class=\"pill\">" +
            (state.tab === "contact" ? contacts.length + " 个" : state.tab === "shutoff" ? shutoffs.length + " 处" : guides.length + " 条") +
          "</span></div>" +
          '<div id="emBody">' + bodyHTML(contacts, shutoffs, guides) + "</div>";

        bind();
      }

      function bodyHTML(contacts, shutoffs, guides) {
        if (state.tab === "contact") {
          if (!contacts.length) return UI.emptyHTML("还没有紧急电话", "把物业、燃气、电力和常用医院记下来。");
          return '<div class="grid grid--2">' + contacts.map(function (c) {
            return '<div class="card">' +
              '<div class="card-head"><div><div class="card-title">' + UI.esc(c.name) + "</div>" +
              '<div class="card-sub">' + UI.esc(c.relation || "紧急联系") + "</div></div></div>" +
              '<a href="' + UI.esc(telHref(c.phone)) + '" style="display:inline-block;margin-top:10px;font-family:var(--font-display);font-size:24px;color:var(--primary);text-decoration:none">' +
                UI.esc(c.phone) + "</a>" +
              (c.note ? '<div class="small muted" style="margin-top:6px;line-height:1.6">' + UI.esc(c.note) + "</div>" : "") +
              '<div class="row" style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border)">' +
                '<div class="spacer"></div>' +
                '<button class="icon-btn" data-edit="' + UI.esc(c.id) + '" title="编辑">' + UI.icon("edit", 14) + "</button>" +
                '<button class="icon-btn" data-del="' + UI.esc(c.id) + '" title="删除">' + UI.icon("trash", 14) + "</button>" +
              "</div>" +
            "</div>";
          }).join("") + "</div>";
        }

        if (state.tab === "shutoff") {
          if (!shutoffs.length) return UI.emptyHTML("还没有登记总阀", "记下电闸、水阀和燃气阀的位置，紧急时能省很多时间。");
          return '<div class="grid grid--2">' + shutoffs.map(function (s) {
            return '<div class="card">' +
              '<div class="card-head"><div><div class="card-title">' + UI.esc(s.name) + "</div>" +
              '<div class="card-sub">' + UI.esc(s.location) + "</div></div></div>" +
              (s.note ? '<div class="small muted" style="margin-top:8px;line-height:1.7">' + UI.esc(s.note) + "</div>" : "") +
              '<div class="row" style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border)">' +
                '<div class="spacer"></div>' +
                '<button class="icon-btn" data-edit="' + UI.esc(s.id) + '" title="编辑">' + UI.icon("edit", 14) + "</button>" +
                '<button class="icon-btn" data-del="' + UI.esc(s.id) + '" title="删除">' + UI.icon("trash", 14) + "</button>" +
              "</div>" +
            "</div>";
          }).join("") + "</div>";
        }

        if (!guides.length) return UI.emptyHTML("还没有处置步骤", "可以先从燃气泄漏、漏水、火灾开始。");
        return '<div class="grid grid--2">' + guides.map(function (g) {
          return '<div class="card">' +
            '<div class="card-title">' + UI.esc(g.title) + "</div>" +
            '<ol style="margin:10px 0 0;padding-left:20px;font-size:13px;line-height:1.85;color:var(--sub)">' +
              (g.steps || []).map(function (s) { return "<li>" + UI.esc(s) + "</li>"; }).join("") +
            "</ol>" +
          "</div>";
        }).join("") + "</div>" +
          '<div class="small muted" style="margin-top:12px">提示：处置步骤只作为家庭预案，紧急情况仍以 110 / 119 / 120 和专业人员的指导为准。</div>';
      }

      function bind() {
        var add = root.querySelector("#emAdd");
        if (add) add.addEventListener("click", function () {
          if (state.tab === "contact") openContact(null, paint);
          else if (state.tab === "shutoff") openShutoff(null, paint);
        });
        var print = root.querySelector("#emPrint");
        if (print) print.addEventListener("click", printCard);
        root.querySelectorAll("[data-tab]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            state.tab = btn.getAttribute("data-tab");
            paint();
          });
        });
        root.querySelectorAll("[data-edit]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            if (state.tab === "contact") {
              var c = Store.get(C, btn.getAttribute("data-edit"));
              if (c) openContact(c, paint);
            } else if (state.tab === "shutoff") {
              var s = Store.get(S, btn.getAttribute("data-edit"));
              if (s) openShutoff(s, paint);
            }
          });
        });
        root.querySelectorAll("[data-del]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var key = state.tab === "contact" ? C : S;
            var row = Store.get(key, btn.getAttribute("data-del"));
            if (!row) return;
            UI.confirm({
              title: "删除记录",
              text: "将删除「" + row.name + "」。",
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
