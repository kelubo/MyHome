/* ==========================================================================
   parcels.js — 快递与访客
   待取快递、取件码、访客记录；待取数量会出现在门口平板
   ========================================================================== */
(function () {
  var P = "parcels";
  var V = "visitors";

  function allParcels() { return Store.all(P); }
  function allVisitors() { return Store.all(V); }

  function openParcel(row, after) {
    UI.openForm({
      title: row ? "编辑快递" : "登记快递",
      fields: [
        { key: "name", label: "物品名称", required: true, placeholder: "如 3D 打印耗材" },
        { key: "carrier", label: "快递公司", placeholder: "顺丰 / 中通 / 京东" },
        { key: "code", label: "取件码", placeholder: "如 SF1234 5678" },
        { key: "pickup", label: "取件点", placeholder: "丰巢 / 菜鸟驿站 / 门口" },
        { key: "arrived", label: "到达日期", type: "date" },
        { key: "note", label: "备注", type: "textarea", rows: 2, full: true }
      ],
      values: row || {
        name: "", carrier: "顺丰", code: "", pickup: "丰巢", arrived: UI.today(), note: ""
      },
      submitText: row ? "保存修改" : "登记快递",
      onSubmit: function (d) {
        var payload = Object.assign({}, row || {}, {
          name: d.name, carrier: d.carrier || "", code: d.code || "",
          pickup: d.pickup || "", arrived: d.arrived || UI.today(), note: d.note || ""
        });
        if (!row) {
          payload.status = "待取";
          payload.pickedAt = "";
        }
        Store.save(P, payload);
        if (after) after();
        return true;
      }
    });
  }

  function openVisitor(row, after) {
    UI.openForm({
      title: row ? "编辑访客记录" : "登记访客",
      fields: [
        { key: "name", label: "访客姓名", required: true, placeholder: "如 刘师傅" },
        { key: "relation", label: "关系", placeholder: "邻居 / 同事 / 物业" },
        { key: "date", label: "来访日期", type: "date" },
        { key: "time", label: "来访时间", placeholder: "14:30" },
        { key: "purpose", label: "事由", placeholder: "如 还工具 / 送快递" },
        { key: "note", label: "备注", type: "textarea", rows: 2, full: true }
      ],
      values: row || { name: "", relation: "", date: UI.today(), time: "", purpose: "", note: "" },
      submitText: row ? "保存修改" : "登记访客",
      onSubmit: function (d) {
        Store.save(V, Object.assign({}, row || {}, {
          name: d.name, relation: d.relation || "", date: d.date || UI.today(),
          time: d.time || "", purpose: d.purpose || "", note: d.note || ""
        }));
        if (after) after();
        return true;
      }
    });
  }

  Pages.register({
    id: "parcels",
    name: "快递与访客",
    group: "日常",
    icon: "inbox",
    desc: "待取快递与访客记录",
    keywords: "快递 包裹 取件码 访客 门铃 驿站 丰巢",
    render: function (root) {
      var state = { tab: "parcel" };

      function paint() {
        var parcels = allParcels();
        var visitors = allVisitors();
        var pending = parcels.filter(function (p) { return p.status === "待取"; }).length;
        var todayParcels = parcels.filter(function (p) { return p.arrived === UI.today(); }).length;
        var todayVisitors = visitors.filter(function (v) { return v.date === UI.today(); }).length;
        var picked = parcels.filter(function (p) { return p.status === "已取"; }).length;

        root.innerHTML = UI.pageHead({
          eyebrow: "MyHome · 日常",
          icon: "inbox",
          title: "快递与访客",
          desc: "待取件和访客记录集中在这里，门口平板会显示待取件数量。",
          actions: UI.btn({
            label: state.tab === "parcel" ? "登记快递" : "登记访客",
            icon: "plus", primary: true, id: "parcelAdd"
          })
        }) +
          UI.statsHTML([
            { label: "待取件", value: pending, note: pending ? "记得取" : "都取完了", tone: pending ? "warn" : "", noteTone: pending ? "warn" : "" },
            { label: "今日到达", value: todayParcels, note: UI.md(UI.today()) },
            { label: "今日访客", value: todayVisitors, note: todayVisitors ? "有人来访" : "暂无" },
            { label: "已取累计", value: picked, note: "历史记录" }
          ]) +
          '<div class="toolbar"><div class="seg" id="parcelSeg">' +
            '<button data-tab="parcel"' + (state.tab === "parcel" ? ' class="is-active"' : "") + ">快递</button>" +
            '<button data-tab="visitor"' + (state.tab === "visitor" ? ' class="is-active"' : "") + ">访客</button>" +
          "</div><div class=\"spacer\"></div><span class=\"pill\">" +
            (state.tab === "parcel" ? parcels.length + " 条快递" : visitors.length + " 位访客") + "</span></div>" +
          '<div id="parcelBody">' + (state.tab === "parcel" ? parcelBody(parcels) : visitorBody(visitors)) + "</div>";

        bind();
      }

      function parcelBody(parcels) {
        if (!parcels.length) return UI.emptyHTML("还没有快递记录", "到件后登记一下，取件码就不会丢。");
        var rows = parcels.slice().sort(function (a, b) {
          if (a.status !== b.status) return a.status === "待取" ? -1 : 1;
          return String(b.arrived || "").localeCompare(String(a.arrived || ""));
        });
        return '<div class="grid grid--2">' + rows.map(function (p) {
          var pending = p.status === "待取";
          return '<div class="card">' +
            '<div class="card-head"><div><div class="card-title">' + UI.esc(p.name) + "</div>" +
            '<div class="card-sub">' + UI.esc(p.carrier || "快递") + " · " + UI.md(p.arrived) + " 到达</div></div>" +
            '<div class="spacer"></div><span class="tag tag--' + (pending ? "warn" : "ok") + '">' + UI.esc(p.status) + "</span></div>" +
            (p.code ? '<div class="row" style="margin-top:10px"><span class="mono" style="font-size:16px;letter-spacing:.04em;color:var(--ink)">' +
              UI.esc(p.code) + "</span></div>" : "") +
            '<dl class="kv" style="grid-template-columns:64px minmax(0,1fr);gap:6px 10px;margin-top:10px">' +
              "<dt>取件点</dt><dd>" + UI.esc(p.pickup || "—") + "</dd>" +
              (p.pickedAt ? "<dt>取件日期</dt><dd>" + UI.md(p.pickedAt) + "</dd>" : "") +
            "</dl>" +
            (p.note ? '<div class="small muted" style="margin-top:6px;line-height:1.6">' + UI.esc(p.note) + "</div>" : "") +
            '<div class="row" style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border)">' +
              (pending ? '<button class="btn btn-sm btn-primary" data-pick="' + UI.esc(p.id) + '">' + UI.icon("check", 13) + "标记已取</button>" : "") +
              '<div class="spacer"></div>' +
              '<button class="icon-btn" data-edit="' + UI.esc(p.id) + '" title="编辑">' + UI.icon("edit", 14) + "</button>" +
              '<button class="icon-btn" data-del="' + UI.esc(p.id) + '" title="删除">' + UI.icon("trash", 14) + "</button>" +
            "</div>" +
          "</div>";
        }).join("") + "</div>";
      }

      function visitorBody(visitors) {
        if (!visitors.length) return UI.emptyHTML("还没有访客记录", "来访时记一笔，门口留言也能写进来。");
        var rows = visitors.slice().sort(function (a, b) {
          return String(b.date || "").localeCompare(String(a.date || ""));
        });
        return '<div class="card"><div class="list">' + rows.map(function (v) {
          return '<div class="list-item">' +
            '<div class="item-main"><div class="item-title">' + UI.esc(v.name) +
              (v.relation ? ' <span class="tag tag--outline">' + UI.esc(v.relation) + "</span>" : "") + "</div>" +
              '<div class="item-meta"><span>' + UI.md(v.date) + (v.time ? " " + UI.esc(v.time) : "") + "</span>" +
              (v.purpose ? "<span>" + UI.esc(v.purpose) + "</span>" : "") +
              (v.note ? "<span>" + UI.esc(v.note) + "</span>" : "") + "</div></div>" +
            '<div class="item-actions">' +
              '<button class="icon-btn" data-edit="' + UI.esc(v.id) + '" title="编辑">' + UI.icon("edit", 14) + "</button>" +
              '<button class="icon-btn" data-del="' + UI.esc(v.id) + '" title="删除">' + UI.icon("trash", 14) + "</button>" +
            "</div>" +
          "</div>";
        }).join("") + "</div></div>";
      }

      function bind() {
        root.querySelector("#parcelAdd").addEventListener("click", function () {
          if (state.tab === "parcel") openParcel(null, paint);
          else openVisitor(null, paint);
        });
        root.querySelectorAll("[data-tab]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            state.tab = btn.getAttribute("data-tab");
            paint();
          });
        });
        root.querySelectorAll("[data-pick]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var row = Store.get(P, btn.getAttribute("data-pick"));
            if (!row) return;
            row.status = "已取";
            row.pickedAt = UI.today();
            Store.save(P, row);
            UI.toast("已取「" + row.name + "」", "ok");
            paint();
          });
        });
        root.querySelectorAll("[data-edit]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            if (state.tab === "parcel") {
              var p = Store.get(P, btn.getAttribute("data-edit"));
              if (p) openParcel(p, paint);
            } else {
              var v = Store.get(V, btn.getAttribute("data-edit"));
              if (v) openVisitor(v, paint);
            }
          });
        });
        root.querySelectorAll("[data-del]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var key = state.tab === "parcel" ? P : V;
            var row = Store.get(key, btn.getAttribute("data-del"));
            if (!row) return;
            UI.confirm({
              title: "删除记录",
              text: "将删除「" + row.name + "」这条记录。",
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
