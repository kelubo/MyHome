/* ==========================================================================
   lending.js — 借出归还
   记录工具 / 元件借给谁、约定何时还；可从仓库物品一键发起
   ========================================================================== */
(function () {
  var K = "lendings";

  function all() { return Store.all(K); }
  function isActive(r) { return r.status === "借出"; }
  function isOverdue(r) {
    if (!isActive(r) || !r.dueDate) return false;
    var n = UI.daysFrom(r.dueDate);
    return n !== null && n < 0;
  }
  function itemPath(it) {
    if (!it) return "";
    var shelf = Store.get("shelves", it.shelfId);
    var wh = shelf ? Store.get("warehouses", shelf.warehouseId) : null;
    var box = it.boxId ? Store.get("storeBoxes", it.boxId) : null;
    var parts = [];
    if (wh) parts.push(wh.name);
    if (shelf) parts.push(shelf.name);
    if (it.col) parts.push("第" + it.col + "列 · 第" + it.layer + "层");
    if (box) parts.push("「" + box.name + "」");
    return parts.join(" / ");
  }
  function sorted() {
    return all().slice().sort(function (a, b) {
      if (isActive(a) !== isActive(b)) return isActive(a) ? -1 : 1;
      if (isActive(a) && isActive(b)) {
        var da = UI.daysFrom(a.dueDate);
        var db = UI.daysFrom(b.dueDate);
        if (da === null) da = 9999;
        if (db === null) db = 9999;
        if (da !== db) return da - db;
      }
      return String(b.outDate || "").localeCompare(String(a.outDate || ""));
    });
  }
  function statusOf(r) {
    if (!isActive(r)) return { text: "已归还", tone: "ok" };
    if (isOverdue(r)) return { text: "逾期 " + (-UI.daysFrom(r.dueDate)) + " 天", tone: "danger" };
    var n = UI.daysFrom(r.dueDate);
    if (n === 0) return { text: "今天归还", tone: "warn" };
    if (n !== null && n <= 7) return { text: n + " 天内归还", tone: "warn" };
    return { text: "借出中", tone: "accent" };
  }

  /* 供仓库页调用：从某件库存物品发起借出 */
  window.Lending = {
    open: function (itemId, after) {
      openLendForm(null, Store.get("storeItems", itemId), after || null);
    }
  };

  function openLendForm(row, presetItem, after) {
    var items = Store.all("storeItems");
    var itemOpts = [{ value: "", label: "不关联仓库物品" }].concat(items.map(function (it) {
      var p = itemPath(it);
      return { value: it.id, label: it.name + (p ? " · " + p : "") };
    }));

    var values = row ? Object.assign({}, row) : {
      itemId: presetItem ? presetItem.id : "",
      name: presetItem ? presetItem.name : "",
      qty: 1,
      unit: presetItem ? (presetItem.unit || "个") : "个",
      borrower: "",
      contact: "",
      outDate: UI.today(),
      dueDate: UI.addDays(UI.today(), 14),
      note: "",
      deduct: true
    };

    var fields = [
      { key: "itemId", label: "关联仓库物品", type: "select", options: itemOpts, full: true },
      { key: "name", label: "借出物品", placeholder: "如 电烙铁（关联物品时可留空）" },
      { key: "qty", label: "数量", type: "number", min: 1, step: 1 },
      { key: "unit", label: "单位", placeholder: "把 / 台 / 块" },
      { key: "borrower", label: "借用人", required: true, placeholder: "姓名或称呼" },
      { key: "contact", label: "联系方式", placeholder: "手机 / 微信（可选）" },
      { key: "outDate", label: "借出日期", type: "date" },
      { key: "dueDate", label: "约定归还", type: "date" },
      { key: "note", label: "备注", type: "textarea", rows: 2, full: true, placeholder: "用途、配件、归还条件" }
    ];
    if (!row) {
      fields.push({ key: "deduct", label: "库存", type: "checkbox", checkLabel: "同时从仓库库存扣减", full: true, hint: "登记归还时自动加回库存" });
    }

    UI.openForm({
      title: row ? "编辑借出记录" : "登记借出",
      sub: row && row.itemId ? itemPath(Store.get("storeItems", row.itemId)) : "从仓库物品发起时，会自动带出名称和位置",
      size: "lg",
      fields: fields,
      values: values,
      submitText: row ? "保存修改" : "登记借出",
      onSubmit: function (data) {
        var linked = Store.get("storeItems", data.itemId);
        var name = (data.name || "").trim() || (linked ? linked.name : "");
        if (!name) { UI.toast("请填写借出物品", "warn"); return false; }
        var qty = data.qty === "" ? 1 : Number(data.qty);
        if (qty < 1) qty = 1;
        var deduct = !row && !!data.deduct && !!linked;
        if (deduct && Number(linked.qty) < qty) {
          UI.toast("库存不足：现有 " + (Number(linked.qty) || 0) + " " + (linked.unit || ""), "warn");
          return false;
        }
        var payload = Object.assign({}, row || {}, {
          itemId: data.itemId || "",
          name: name,
          qty: qty,
          unit: data.unit || (linked ? linked.unit : "个") || "个",
          borrower: data.borrower,
          contact: data.contact || "",
          outDate: data.outDate || UI.today(),
          dueDate: data.dueDate || UI.addDays(UI.today(), 14),
          note: data.note || ""
        });
        if (!row) {
          payload.status = "借出";
          payload.returnDate = "";
          if (deduct) {
            linked.qty = Number(linked.qty) - qty;
            Store.save("storeItems", linked);
            payload.stockDeducted = true;
            payload.stockQty = qty;
            payload.stockRestored = false;
          }
        }
        Store.save(K, payload);
        if (after) after();
        return true;
      }
    });

    setTimeout(function () {
      var form = document.getElementById("uiForm");
      if (!form) return;
      var sel = form.querySelector('[data-key="itemId"]');
      if (!sel) return;
      sel.addEventListener("change", function () {
        var it = Store.get("storeItems", sel.value);
        if (!it) return;
        var nameEl = form.querySelector('[data-key="name"]');
        var unitEl = form.querySelector('[data-key="unit"]');
        if (nameEl && !nameEl.value) nameEl.value = it.name;
        if (unitEl && !unitEl.value) unitEl.value = it.unit || "个";
      });
    }, 50);
  }

  Pages.register({
    id: "lending",
    name: "借出归还",
    group: "工具",
    icon: "package",
    desc: "借出登记与归还提醒",
    keywords: "借出 归还 借用 工具 元件 邻居",
    render: function (root) {
      var state = { tab: "active", q: "" };

      function filtered() {
        var q = state.q.trim().toLowerCase();
        return sorted().filter(function (r) {
          if (state.tab === "active" && !isActive(r)) return false;
          if (state.tab === "returned" && isActive(r)) return false;
          if (state.tab === "overdue" && !isOverdue(r)) return false;
          if (!q) return true;
          var linked = r.itemId ? Store.get("storeItems", r.itemId) : null;
          return [r.name, r.borrower, r.contact, r.note, linked ? itemPath(linked) : ""]
            .join(" ").toLowerCase().indexOf(q) > -1;
        });
      }

      function paint() {
        var rows = all();
        var active = rows.filter(isActive).length;
        var overdue = rows.filter(isOverdue).length;
        var soon = rows.filter(function (r) {
          if (!isActive(r)) return false;
          var n = UI.daysFrom(r.dueDate);
          return n !== null && n >= 0 && n <= 7;
        }).length;
        var returned = rows.filter(function (r) { return !isActive(r); }).length;
        var list = filtered();

        root.innerHTML = UI.pageHead({
          eyebrow: "MyHome · 工具",
          icon: "package",
          title: "借出归还",
          desc: "工具、元件借给谁、什么时候还，一目了然；可从仓库物品直接发起。",
          actions: UI.btn({ label: "登记借出", icon: "plus", primary: true, id: "lendAdd" })
        }) +
          UI.statsHTML([
            { label: "借出中", value: active, note: "尚未归还" },
            { label: "逾期", value: overdue, note: overdue ? "建议催还" : "暂无逾期", tone: overdue ? "danger" : "", noteTone: overdue ? "danger" : "" },
            { label: "7 天内归还", value: soon, note: "即将到期" },
            { label: "已归还", value: returned, note: "累计记录" }
          ]) +
          '<div class="toolbar">' +
            '<div class="seg" id="lendSeg">' +
              '<button data-tab="active"' + (state.tab === "active" ? ' class="is-active"' : "") + ">借出中</button>" +
              '<button data-tab="overdue"' + (state.tab === "overdue" ? ' class="is-active"' : "") + ">逾期</button>" +
              '<button data-tab="returned"' + (state.tab === "returned" ? ' class="is-active"' : "") + ">已归还</button>" +
              '<button data-tab="all"' + (state.tab === "all" ? ' class="is-active"' : "") + ">全部</button>" +
            "</div>" +
            '<div class="searchbar">' + UI.icon("search", 14) +
              '<input class="input" id="lendSearch" type="search" placeholder="搜物品 / 借用人" value="' + UI.esc(state.q) + '">' +
            "</div>" +
            '<div class="spacer"></div><span class="pill">' + list.length + " 条</span>" +
          "</div>" +
          (list.length ? '<div class="grid grid--2">' + list.map(cardHTML).join("") + "</div>"
            : UI.emptyHTML("没有对应的借出记录", "登记一笔借出，或切换上面的筛选。")) +
          '<div class="card" style="margin-top:16px">' +
            '<div class="card-head"><div><div class="card-title">怎么用</div>' +
            '<div class="card-sub">借出后到期会在概览里提醒；归还时点一下即可。</div></div></div>' +
            '<div class="small muted" style="line-height:1.8">' +
              "· 在「仓库」物品清单里点借出图标，可直接带出物品与位置<br>" +
              "· 借出记录不自动扣减库存，归还后也不需要回填数量<br>" +
              "· 逾期记录会一直留在「逾期」标签里，直到登记归还" +
            "</div>" +
          "</div>";

        bind();
      }

      function cardHTML(r) {
        var st = statusOf(r);
        var linked = r.itemId ? Store.get("storeItems", r.itemId) : null;
        var days = UI.daysFrom(r.dueDate);
        return '<div class="card">' +
          '<div class="card-head"><div>' +
            '<div class="card-title">' + UI.esc(r.name) + " × " + (Number(r.qty) || 1) + " " + UI.esc(r.unit || "") + "</div>" +
            '<div class="card-sub">借给 ' + UI.esc(r.borrower) + (r.contact ? " · " + UI.esc(r.contact) : "") + "</div>" +
          "</div><div class=\"spacer\"></div>" +
            '<span class="tag tag--' + st.tone + '">' + UI.esc(st.text) + "</span>" +
          "</div>" +
          '<dl class="kv" style="grid-template-columns:76px minmax(0,1fr);gap:6px 10px">' +
            "<dt>借出日期</dt><dd>" + UI.md(r.outDate) + "</dd>" +
            "<dt>约定归还</dt><dd>" + (r.dueDate ? UI.md(r.dueDate) + "（" + UI.rel(r.dueDate) + "）" : "未约定") + "</dd>" +
            (r.status === "已归还" ? "<dt>归还日期</dt><dd>" + UI.md(r.returnDate) + "</dd>" : "") +
            (r.stockDeducted ? "<dt>库存</dt><dd>已扣减 " + (Number(r.stockQty) || 0) + " " + UI.esc(r.unit || "") + "</dd>" : "") +
            (r.stockRestored ? "<dt>库存</dt><dd>归还时已自动加回</dd>" : "") +
            (linked ? "<dt>存放位置</dt><dd>" + UI.esc(itemPath(linked)) + "</dd>" : "") +
          "</dl>" +
          (r.note ? '<div class="small muted" style="margin-top:8px;line-height:1.6">' + UI.esc(r.note) + "</div>" : "") +
          '<div class="row" style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border)">' +
            (isActive(r)
              ? '<button class="btn btn-sm btn-primary" data-return="' + UI.esc(r.id) + '">' + UI.icon("check", 13) + "登记归还</button>" +
                '<button class="btn btn-sm" data-renew="' + UI.esc(r.id) + '">' + UI.icon("refresh", 13) + "续借 7 天</button>"
              : "") +
            '<div class="spacer"></div>' +
            '<button class="icon-btn" data-edit="' + UI.esc(r.id) + '" title="编辑">' + UI.icon("edit", 14) + "</button>" +
            '<button class="icon-btn" data-del="' + UI.esc(r.id) + '" title="删除">' + UI.icon("trash", 14) + "</button>" +
          "</div>" +
        "</div>";
      }

      function bind() {
        root.querySelector("#lendAdd").addEventListener("click", function () {
          openLendForm(null, null, paint);
        });
        root.querySelectorAll("[data-tab]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            state.tab = btn.getAttribute("data-tab");
            paint();
          });
        });
        var search = root.querySelector("#lendSearch");
        if (search) {
          search.addEventListener("input", function () {
            state.q = search.value;
            paint();
            var s2 = root.querySelector("#lendSearch");
            if (s2) { s2.focus(); s2.setSelectionRange(state.q.length, state.q.length); }
          });
        }
        root.querySelectorAll("[data-return]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var row = Store.get(K, btn.getAttribute("data-return"));
            if (!row) return;
            if (row.stockDeducted && row.itemId) {
              var it = Store.get("storeItems", row.itemId);
              if (it) {
                it.qty = (Number(it.qty) || 0) + (Number(row.stockQty) || 0);
                Store.save("storeItems", it);
              }
              row.stockDeducted = false;
              row.stockRestored = true;
            }
            row.status = "已归还";
            row.returnDate = UI.today();
            Store.save(K, row);
            UI.toast("已归还「" + row.name + "」", "ok");
            paint();
          });
        });
        root.querySelectorAll("[data-renew]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var row = Store.get(K, btn.getAttribute("data-renew"));
            if (!row) return;
            var base = UI.daysFrom(row.dueDate) < 0 ? UI.today() : (row.dueDate || UI.today());
            row.dueDate = UI.addDays(base, 7);
            Store.save(K, row);
            UI.toast("已续借到 " + UI.md(row.dueDate), "ok");
            paint();
          });
        });
        root.querySelectorAll("[data-edit]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var row = Store.get(K, btn.getAttribute("data-edit"));
            if (row) openLendForm(row, null, paint);
          });
        });
        root.querySelectorAll("[data-del]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var row = Store.get(K, btn.getAttribute("data-del"));
            if (!row) return;
            UI.confirm({
              title: "删除借出记录",
              text: "将删除「" + row.name + "」这条借出记录。",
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
