/* ==========================================================================
   devices.js — 设备与网络档案
   路由器、NAS、智能家居等设备的位置、IP/MAC、固件、账号与保修
   ========================================================================== */
(function () {
  var K = "devices";
  var TYPES = ["路由器", "NAS", "智能家居", "电脑", "办公", "其他"];
  var ROOMS = ["客厅", "书房", "主卧", "次卧", "厨房", "玄关", "阳台", "其他"];

  function all() { return Store.all(K); }
  function warrantyOf(d) {
    if (!d.warrantyEnd) return { text: "未登记保修", tone: "muted" };
    var n = UI.daysFrom(d.warrantyEnd);
    if (n === null) return { text: "未登记保修", tone: "muted" };
    if (n < 0) return { text: "已过保 " + (-n) + " 天", tone: "danger" };
    if (n <= 90) return { text: "保修剩 " + n + " 天", tone: "warn" };
    return { text: "保修中", tone: "ok" };
  }
  function copyText(text) {
    if (!text) { UI.toast("没有可复制的内容", "warn"); return; }
    function done() { UI.toast("已复制 " + text, "ok"); }
    function fail() {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        if (document.execCommand("copy")) done();
        else UI.toast("复制失败，请手动选择", "warn");
      } catch (e) {
        UI.toast("复制失败，请手动选择", "warn");
      }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fail);
    } else {
      fail();
    }
  }

  function openEditor(row, after) {
    UI.openForm({
      title: row ? "编辑设备" : "新增设备",
      sub: "登记后可在排障时快速找到 IP、管理账号和保修信息",
      size: "lg",
      fields: [
        { key: "name", label: "设备名称", required: true, placeholder: "如 主路由器" },
        { key: "type", label: "类型", type: "select", options: TYPES },
        { key: "brand", label: "品牌", placeholder: "华硕 / 群晖 / 小米" },
        { key: "model", label: "型号", placeholder: "RT-AX88U" },
        { key: "room", label: "所在房间", type: "select", options: ROOMS },
        { key: "ip", label: "IP 地址", placeholder: "192.168.1.1" },
        { key: "mac", label: "MAC 地址", placeholder: "A4:5E:60:..." },
        { key: "firmware", label: "固件 / 系统版本", placeholder: "DSM 7.2 / 3.0.0.4" },
        { key: "account", label: "管理账号", placeholder: "admin（密码在密码箱）" },
        { key: "purchase", label: "购买日期", type: "date" },
        { key: "warrantyEnd", label: "保修到期", type: "date" },
        { key: "note", label: "备注", type: "textarea", rows: 2, full: true, placeholder: "用途、端口、注意事项" }
      ],
      values: row || {
        name: "", type: "智能家居", brand: "", model: "", room: "客厅",
        ip: "", mac: "", firmware: "", account: "",
        purchase: UI.today(), warrantyEnd: "", note: ""
      },
      submitText: row ? "保存修改" : "新增设备",
      onSubmit: function (d) {
        Store.save(K, Object.assign({}, row || {}, {
          name: d.name, type: d.type, brand: d.brand || "", model: d.model || "",
          room: d.room || "", ip: d.ip || "", mac: d.mac || "",
          firmware: d.firmware || "", account: d.account || "",
          purchase: d.purchase || "", warrantyEnd: d.warrantyEnd || "",
          note: d.note || ""
        }));
        if (after) after();
        return true;
      }
    });
  }

  Pages.register({
    id: "devices",
    name: "设备与网络",
    group: "工具",
    icon: "wifi",
    desc: "家庭设备档案",
    keywords: "设备 网络 路由器 NAS 智能家居 IP MAC 固件 保修",
    render: function (root) {
      var state = { q: "", type: "" };

      function filtered() {
        var q = state.q.trim().toLowerCase();
        return all().filter(function (d) {
          if (state.type && d.type !== state.type) return false;
          if (!q) return true;
          return [d.name, d.type, d.brand, d.model, d.room, d.ip, d.mac, d.note]
            .join(" ").toLowerCase().indexOf(q) > -1;
        }).sort(function (a, b) {
          return String(a.name || "").localeCompare(String(b.name || ""), "zh");
        });
      }

      function paint() {
        var rows = all();
        var smart = rows.filter(function (d) { return d.type === "智能家居"; }).length;
        var expiring = rows.filter(function (d) {
          var n = UI.daysFrom(d.warrantyEnd);
          return n !== null && n >= 0 && n <= 90;
        }).length;
        var brands = {};
        rows.forEach(function (d) { if (d.brand) brands[d.brand] = 1; });
        var list = filtered();

        root.innerHTML = UI.pageHead({
          eyebrow: "MyHome · 工具",
          icon: "wifi",
          title: "设备与网络",
          desc: "路由器、NAS 与智能设备的 IP、MAC、固件、账号和保修档案。",
          actions: UI.btn({ label: "新增设备", icon: "plus", primary: true, id: "devAdd" })
        }) +
          UI.statsHTML([
            { label: "设备", value: rows.length, note: "已登记" },
            { label: "智能家居", value: smart, note: "可联网设备" },
            { label: "保修 90 天内", value: expiring, note: expiring ? "留意续保" : "暂无", tone: expiring ? "warn" : "", noteTone: expiring ? "warn" : "" },
            { label: "品牌", value: Object.keys(brands).length, note: "涉及厂商" }
          ]) +
          '<div class="toolbar">' +
            '<div class="searchbar">' + UI.icon("search", 14) +
              '<input class="input" id="devSearch" type="search" placeholder="搜名称 / IP / MAC / 房间" value="' + UI.esc(state.q) + '">' +
            "</div>" +
            '<select class="select" id="devType">' +
              '<option value="">全部类型</option>' +
              TYPES.map(function (t) {
                return '<option value="' + UI.esc(t) + '"' + (state.type === t ? " selected" : "") + ">" + UI.esc(t) + "</option>";
              }).join("") +
            "</select>" +
            '<div class="spacer"></div><span class="pill">' + list.length + " 台</span>" +
          "</div>" +
          (list.length ? '<div class="grid grid--2">' + list.map(cardHTML).join("") + "</div>"
            : UI.emptyHTML("还没有设备档案", "把路由器、NAS 和智能家居登记进来。"));

        bind();
      }

      function cardHTML(d) {
        var wt = warrantyOf(d);
        return '<div class="card">' +
          '<div class="card-head"><div>' +
            '<div class="card-title">' + UI.esc(d.name) + "</div>" +
            '<div class="card-sub">' + UI.esc([d.brand, d.model].filter(Boolean).join(" ")) +
              (d.room ? " · " + UI.esc(d.room) : "") + "</div>" +
          "</div><div class=\"spacer\"></div>" +
            '<span class="tag tag--outline">' + UI.esc(d.type) + "</span>" +
            '<span class="tag tag--' + wt.tone + '">' + UI.esc(wt.text) + "</span>" +
          "</div>" +
          '<div class="row" style="margin-top:10px;gap:6px;flex-wrap:wrap">' +
            '<span class="tag tag--muted mono">' + UI.esc(d.ip || "未登记 IP") + "</span>" +
            (d.ip ? '<button class="icon-btn" data-copy="' + UI.esc(d.ip) + '" title="复制 IP" style="width:26px;height:26px">' + UI.icon("copy", 13) + "</button>" : "") +
          "</div>" +
          '<dl class="kv" style="grid-template-columns:68px minmax(0,1fr);gap:6px 10px;margin-top:10px">' +
            "<dt>MAC</dt><dd class=\"mono\">" + UI.esc(d.mac || "—") + "</dd>" +
            "<dt>固件</dt><dd>" + UI.esc(d.firmware || "—") + "</dd>" +
            "<dt>管理账号</dt><dd>" + UI.esc(d.account || "—") + "</dd>" +
            "<dt>购买日期</dt><dd>" + (d.purchase ? UI.md(d.purchase) : "—") + "</dd>" +
            "<dt>保修到期</dt><dd>" + (d.warrantyEnd ? UI.md(d.warrantyEnd) + "（" + UI.rel(d.warrantyEnd) + "）" : "—") + "</dd>" +
          "</dl>" +
          (d.note ? '<div class="small muted" style="margin-top:8px;line-height:1.6">' + UI.esc(d.note) + "</div>" : "") +
          '<div class="row" style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border)">' +
            '<button class="btn btn-sm" data-edit="' + UI.esc(d.id) + '">' + UI.icon("edit", 13) + "编辑</button>" +
            '<div class="spacer"></div>' +
            '<button class="icon-btn" data-del="' + UI.esc(d.id) + '" title="删除">' + UI.icon("trash", 14) + "</button>" +
          "</div>" +
        "</div>";
      }

      function bind() {
        root.querySelector("#devAdd").addEventListener("click", function () { openEditor(null, paint); });
        var search = root.querySelector("#devSearch");
        search.addEventListener("input", function () {
          state.q = search.value;
          paint();
          var s2 = root.querySelector("#devSearch");
          if (s2) { s2.focus(); s2.setSelectionRange(state.q.length, state.q.length); }
        });
        root.querySelector("#devType").addEventListener("change", function (e) {
          state.type = e.target.value;
          paint();
        });
        root.querySelectorAll("[data-copy]").forEach(function (btn) {
          btn.addEventListener("click", function () { copyText(btn.getAttribute("data-copy")); });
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
              title: "删除设备",
              text: "将删除「" + row.name + "」的设备档案。",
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
