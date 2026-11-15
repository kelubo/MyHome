/* ==========================================================================
   warehouse.js — 仓库与元器件（原型）
   结构：仓库 → 货架（列 × 层）→ 层上物品 / 收纳箱
         普通收纳箱：直接放物品
         元器件箱：抽屉（行列）→ 小格（每抽屉 1-3 格）
   能力：货架地图、层详情、抽屉/小格浏览、搜索定位、库存增减
   ========================================================================== */
(function () {
  var K_WH = "warehouses";
  var K_SH = "shelves";
  var K_BX = "storeBoxes";
  var K_IT = "storeItems";
  var CATS = ["电阻", "电容", "芯片/模块", "传感器", "接插件", "线材", "工具", "耗材", "其他"];

  function all(key) { return Store.all(key); }
  function get(key, id) { return Store.get(key, id); }

  /* ---------- 收纳箱抽屉 ---------- */
  function drawersOf(box) {
    if (!box) return [];
    if (Array.isArray(box.drawers) && box.drawers.length) return box.drawers;
    var rows = Number(box.rows) || 0;
    var cols = Number(box.cols) || 0;
    var defSlots = Math.max(1, Math.min(3, Number(box.slots) || 1));
    var map = box.slotMap || {};
    var out = [];
    for (var r = 1; r <= rows; r++) {
      for (var c = 1; c <= cols; c++) {
        var label = r + "-" + c;
        var s = Number(map[label]);
        if (!(s >= 1 && s <= 3)) s = defSlots;
        out.push({ id: box.id + "-" + r + "-" + c, label: label, slots: s });
      }
    }
    return out;
  }
  function drawerOf(box, drawerId) {
    return drawersOf(box).filter(function (d) { return d.id === drawerId; })[0] || null;
  }
  function isComponent(box) { return !!box && box.type === "component"; }

  /* ---------- 查询 ---------- */
  function shelfOf(item) { return get(K_SH, item.shelfId); }
  function warehouseOfShelf(shelf) { return shelf ? get(K_WH, shelf.warehouseId) : null; }
  function itemsInBox(boxId) {
    return all(K_IT).filter(function (it) { return it.boxId === boxId; });
  }
  function itemsInDrawer(boxId, drawerId) {
    return all(K_IT).filter(function (it) { return it.boxId === boxId && it.drawerId === drawerId; });
  }
  function itemsAtCell(shelfId, col, layer, looseOnly) {
    return all(K_IT).filter(function (it) {
      return it.shelfId === shelfId && Number(it.col) === Number(col) && Number(it.layer) === Number(layer) &&
        (!looseOnly || !it.boxId);
    });
  }
  function boxesAtCell(shelfId, col, layer) {
    return all(K_BX).filter(function (b) {
      return b.shelfId === shelfId && Number(b.col) === Number(col) && Number(b.layer) === Number(layer);
    });
  }
  function isLow(it) { return Number(it.minQty) > 0 && Number(it.qty) <= Number(it.minQty); }
  function totalQty(rows) {
    return rows.reduce(function (s, it) { return s + (Number(it.qty) || 0); }, 0);
  }

  /* ---------- 位置 ---------- */
  function locationText(loc) {
    var shelf = get(K_SH, loc.shelfId);
    var wh = warehouseOfShelf(shelf);
    var parts = [];
    if (wh) parts.push(wh.name);
    if (shelf) parts.push(shelf.name);
    if (loc.col) parts.push("第" + loc.col + "列 · 第" + loc.layer + "层");
    var box = loc.boxId ? get(K_BX, loc.boxId) : null;
    if (box) {
      parts.push("「" + box.name + "」");
      if (isComponent(box) && loc.drawerId) {
        var d = drawerOf(box, loc.drawerId);
        if (d) parts.push("抽屉 " + d.label);
        if (loc.slot != null && loc.slot !== "") parts.push("第" + (Number(loc.slot) + 1) + "格");
      }
    }
    return parts.join(" / ");
  }
  function pathOf(it) { return locationText(it); }

  function locKeyOf(it) {
    if (!it) return "";
    if (it.boxId) {
      var box = get(K_BX, it.boxId);
      if (box && isComponent(box) && it.drawerId) {
        return "slot|" + it.boxId + "|" + it.drawerId + "|" + (Number(it.slot) || 0);
      }
      return "box|" + it.boxId;
    }
    return "cell|" + it.shelfId + "|" + it.col + "|" + it.layer;
  }

  function parseLoc(value) {
    var p = String(value || "").split("|");
    if (p[0] === "cell") {
      return { shelfId: p[1], col: Number(p[2]), layer: Number(p[3]), boxId: "", drawerId: "", slot: null };
    }
    if (p[0] === "box") {
      var b = get(K_BX, p[1]);
      if (!b) return null;
      return { shelfId: b.shelfId, col: b.col, layer: b.layer, boxId: b.id, drawerId: "", slot: null };
    }
    if (p[0] === "slot") {
      var b2 = get(K_BX, p[1]);
      if (!b2) return null;
      return { shelfId: b2.shelfId, col: b2.col, layer: b2.layer, boxId: b2.id, drawerId: p[2], slot: Number(p[3]) };
    }
    return null;
  }

  /* 所有可选位置：层 / 普通箱 / 元器件箱的每个小格 */
  function locationOptions() {
    var out = [];
    all(K_WH).forEach(function (w) {
      all(K_SH).filter(function (s) { return s.warehouseId === w.id; }).forEach(function (s) {
        var prefix = w.name + " / " + s.name + " / ";
        for (var c = 1; c <= Number(s.cols); c++) {
          for (var l = 1; l <= Number(s.layers); l++) {
            out.push({
              value: "cell|" + s.id + "|" + c + "|" + l,
              label: prefix + "第" + c + "列 · 第" + l + "层（层上直接放）"
            });
          }
        }
        all(K_BX).filter(function (b) { return b.shelfId === s.id; }).forEach(function (b) {
          if (isComponent(b)) {
            drawersOf(b).forEach(function (d) {
              for (var i = 0; i < Number(d.slots); i++) {
                out.push({
                  value: "slot|" + b.id + "|" + d.id + "|" + i,
                  label: prefix + "「" + b.name + "」 · 抽屉 " + d.label + " · 第" + (i + 1) + "格"
                });
              }
            });
          } else {
            out.push({
              value: "box|" + b.id,
              label: prefix + "收纳箱「" + b.name + "」"
            });
          }
        });
      });
    });
    return out;
  }

  function firstSlotKey(boxId) {
    var b = get(K_BX, boxId);
    if (!b) return "";
    if (isComponent(b)) {
      var d = drawersOf(b)[0];
      if (d) return "slot|" + b.id + "|" + d.id + "|0";
    }
    return "box|" + b.id;
  }

  /* ---------- 小行（层详情 / 抽屉 / 搜索共用） ---------- */
  function itemRow(it, withQty) {
    var meta = [];
    if (it.model) meta.push('<span>' + UI.esc(it.model) + "</span>");
    if (it.cat) meta.push('<span class="tag tag--outline">' + UI.esc(it.cat) + "</span>");
    if (it.note) meta.push("<span>" + UI.esc(it.note) + "</span>");
    var qtyHTML = withQty === false ? "" :
      '<div class="wh-qty">' +
        '<button data-mqty="' + UI.esc(it.id) + '|-1" title="减少 1" aria-label="减少">−</button>' +
        "<b>" + (Number(it.qty) || 0) + "</b>" +
        "<span>" + UI.esc(it.unit || "") + "</span>" +
        '<button data-mqty="' + UI.esc(it.id) + '|1" title="增加 1" aria-label="增加">+</button>' +
      "</div>";
    return '<div class="list-item">' +
      '<div class="item-main">' +
        '<div class="item-title">' + UI.esc(it.name) +
          (isLow(it) ? ' <span class="tag tag--warn">低库存</span>' : "") + "</div>" +
        '<div class="item-meta">' + meta.join("") + "</div>" +
      "</div>" + qtyHTML +
    "</div>";
  }

  Pages.register({
    id: "warehouse",
    name: "仓库",
    group: "工具",
    icon: "package",
    desc: "多仓货架与元器件定位",
    keywords: "仓库 货架 收纳箱 元器件 抽屉 库存 定位 元件",
    render: function (root) {
      var state = { tab: "map", whId: "", q: "", filterWh: "", lowOnly: false, countWh: "" };

      function ensureWh() {
        if (!state.whId || !get(K_WH, state.whId)) {
          var w = all(K_WH)[0];
          state.whId = w ? w.id : "";
        }
      }

      function viewTop() {
        var view = document.getElementById("view");
        return view ? view.scrollTop : 0;
      }
      function restoreTop(top) {
        var view = document.getElementById("view");
        if (view) view.scrollTop = top;
      }

      function paint() {
        ensureWh();
        var top = viewTop();
        root.innerHTML = UI.pageHead({
          eyebrow: "MyHome · 工具",
          icon: "package",
          title: "仓库与元器件",
          desc: "多仓、多货架、分层分列；元器件箱精确到抽屉与小格，其他物品到层或收纳箱。",
          actions: UI.btn({ label: "新增物品", icon: "plus", primary: true, attrs: 'data-add-item' }) +
            " " + UI.btn({ label: "新增仓库", icon: "folder", attrs: 'data-add-wh' })
        }) +
          statsHTML() +
          '<div class="toolbar">' +
            '<div class="seg" id="whSeg">' +
              '<button data-tab="map"' + (state.tab === "map" ? ' class="is-active"' : "") + ">货架地图</button>" +
              '<button data-tab="list"' + (state.tab === "list" ? ' class="is-active"' : "") + ">物品清单</button>" +
              '<button data-tab="count"' + (state.tab === "count" ? ' class="is-active"' : "") + ">盘点</button>" +
            "</div>" +
            '<div class="searchbar" style="width:340px">' + UI.icon("search", 14) +
              '<input class="input" id="whSearch" type="search" placeholder="搜名称 / 型号 / 分类，直接定位" value="' + UI.esc(state.q) + '">' +
            "</div>" +
            '<div class="spacer"></div>' +
            '<span class="pill">' + all(K_IT).length + " 类物品</span>" +
          "</div>" +
          '<div id="whResults">' + searchHTML() + "</div>" +
          '<div id="whBody">' + (state.tab === "map" ? mapHTML() : state.tab === "count" ? countHTML() : listHTML()) + "</div>";
        restoreTop(top);
      }

      function statsHTML() {
        var items = all(K_IT);
        var low = items.filter(isLow).length;
        return UI.statsHTML([
          { label: "仓库", value: all(K_WH).length, note: "独立存放点" },
          { label: "货架", value: all(K_SH).length, note: "列 × 层" },
          { label: "物品", value: items.length, note: "登记品类" },
          { label: "低库存", value: low, note: low ? "建议补货" : "库存充足", tone: low ? "warn" : "", noteTone: low ? "warn" : "" }
        ]);
      }

      /* ---------- 搜索 ---------- */
      function searchHTML() {
        var q = state.q.trim().toLowerCase();
        if (!q) return "";
        var rows = all(K_IT).filter(function (it) {
          return [it.name, it.model, it.cat, pathOf(it)].join(" ").toLowerCase().indexOf(q) > -1;
        });
        if (!rows.length) {
          return '<div class="card" style="margin-bottom:16px"><div class="wh-empty" style="padding:16px 0">' +
            "没有找到「" + UI.esc(state.q) + "」，换个名称、型号或分类试试。</div></div>";
        }
        return '<div class="card wh-results" style="margin-bottom:16px">' +
          '<div class="card-head"><div><div class="card-title">定位结果</div>' +
          '<div class="card-sub">' + rows.length + " 项匹配 · 点「定位」查看所在货架 / 抽屉</div></div>" +
          '<div class="spacer"></div><span class="pill">' + all(K_IT).length + " 类总量</span></div>" +
          '<div class="list">' + rows.slice(0, 20).map(function (it) {
            return '<div class="list-item">' +
              '<div class="item-main">' +
                '<div class="item-title">' + UI.esc(it.name) + "</div>" +
                '<div class="item-meta"><span>' + UI.esc(it.model || "") + "</span>" +
                  '<span class="tag tag--outline">' + UI.esc(it.cat) + "</span>" +
                  '<span class="wh-path-inline">' + UI.esc(pathOf(it)) + "</span></div>" +
              "</div>" +
              '<span class="wh-qty-static"><b>' + (Number(it.qty) || 0) + "</b> " + UI.esc(it.unit || "") + "</span>" +
              '<div class="item-actions">' +
                '<button class="btn btn-sm" data-locate="' + UI.esc(it.id) + '">定位</button>' +
                '<button class="icon-btn" data-lend="' + UI.esc(it.id) + '" title="借出">' + UI.icon("arrow-right", 14) + "</button>" +
                '<button class="icon-btn" data-edit="' + UI.esc(it.id) + '" title="编辑">' + UI.icon("edit", 14) + "</button>" +
              "</div>" +
            "</div>";
          }).join("") + "</div>" +
          (rows.length > 20 ? '<div class="small muted" style="padding:8px 2px 0">只显示前 20 项，输入更精确的关键词继续缩小范围。</div>' : "") +
        "</div>";
      }

      /* ---------- 地图 ---------- */
      function mapHTML() {
        var whs = all(K_WH);
        if (!whs.length) {
          return UI.emptyHTML("还没有仓库", "先新增一个仓库，再在里面添加货架。") +
            '<div class="row" style="justify-content:center"><button class="btn btn-primary" data-add-wh>' +
            UI.icon("plus", 15) + "新增仓库</button></div>";
        }
        ensureWh();
        var current = get(K_WH, state.whId);
        var shelves = all(K_SH).filter(function (s) { return s.warehouseId === state.whId; });
        var whItems = all(K_IT).filter(function (it) {
          var s = shelfOf(it);
          return s && s.warehouseId === state.whId;
        });

        var html = '<div class="wh-switch">' + whs.map(function (w) {
          var shs = all(K_SH).filter(function (s) { return s.warehouseId === w.id; });
          var count = all(K_IT).filter(function (it) {
            var s = shelfOf(it);
            return s && s.warehouseId === w.id;
          }).length;
          return '<button class="wh-tab' + (w.id === state.whId ? " is-active" : "") + '" data-wh="' + UI.esc(w.id) + '">' +
            '<span class="wh-tab-name">' + UI.esc(w.name) + "</span>" +
            '<span class="wh-tab-meta">' + shs.length + " 架 · " + count + " 类</span>" +
          "</button>";
        }).join("") + "</div>";

        html += '<div class="card wh-head-card">' +
          '<div class="between">' +
            "<div>" +
              '<div class="card-title">' + UI.esc(current.name) + "</div>" +
              '<div class="card-sub">' + UI.esc(current.note || "还没有备注") + "</div>" +
            "</div>" +
            '<div class="row">' +
              '<span class="pill">' + shelves.length + " 个货架</span>" +
              '<span class="pill">' + whItems.length + " 类物品</span>" +
              '<button class="btn btn-sm" data-add-shelf>' + UI.icon("plus", 13) + "新增货架</button>" +
            "</div>" +
          "</div>" +
        "</div>";

        if (!shelves.length) {
          html += UI.emptyHTML("这个仓库还没有货架", "新增货架时填写列数和层数，就能画出货架地图。");
        } else {
          html += '<div class="grid grid--2">' + shelves.map(shelfCardHTML).join("") + "</div>" +
            '<div class="wh-legend">' +
              '<span><i class="dot dot--item"></i>层上有物品</span>' +
              '<span><i class="dot dot--box"></i>有收纳箱</span>' +
              '<span><i class="dot dot--comp"></i>元器件箱</span>' +
              '<span class="muted">数字为层上物品数量，点格子查看详情</span>' +
            "</div>";
        }
        return html;
      }

      function shelfCardHTML(shelf) {
        var cols = Number(shelf.cols) || 1;
        var layers = Number(shelf.layers) || 1;
        var shelfItems = all(K_IT).filter(function (it) { return it.shelfId === shelf.id; });
        var shelfBoxes = all(K_BX).filter(function (b) { return b.shelfId === shelf.id; });
        var grid = '<span class="shelf-corner"></span>';
        for (var c = 1; c <= cols; c++) {
          grid += '<span class="shelf-col">' + c + "</span>";
        }
        for (var l = layers; l >= 1; l--) {
          grid += '<span class="shelf-layer">L' + l + "</span>";
          for (var c2 = 1; c2 <= cols; c2++) {
            var loose = itemsAtCell(shelf.id, c2, l, true);
            var boxes = boxesAtCell(shelf.id, c2, l);
            var qty = totalQty(loose);
            var hasComp = boxes.some(isComponent);
            var cls = "shelf-cell";
            if (!loose.length && !boxes.length) cls += " is-empty";
            if (loose.length) cls += " has-items";
            if (boxes.length) cls += " has-box";
            if (hasComp) cls += " has-comp";
            var title = "第" + c2 + "列 · 第" + l + "层";
            if (loose.length) title += " · " + loose.length + " 类 / " + qty + " 件";
            if (boxes.length) title += " · " + boxes.length + " 个收纳箱";
            grid += '<button class="' + cls + '" data-cell="' + UI.esc(shelf.id) + "|" + c2 + "|" + l + '" title="' + UI.esc(title) + '">' +
              (loose.length ? '<span class="sc-qty">' + qty + "</span>" : (boxes.length ? "" : '<span class="sc-dot">·</span>')) +
              (boxes.length ? '<span class="sc-box">' + UI.icon("package", 9) + boxes.length + "</span>" : "") +
            "</button>";
          }
        }
        return '<div class="card">' +
          '<div class="card-head">' +
            "<div>" +
              '<div class="card-title">' + UI.esc(shelf.name) + "</div>" +
              '<div class="card-sub">' + cols + " 列 × " + layers + " 层 · " + shelfBoxes.length + " 个收纳箱</div>" +
            "</div>" +
            '<div class="spacer"></div>' +
            '<span class="pill">' + shelfItems.length + " 类</span>" +
          "</div>" +
          '<div class="shelf-grid" style="--cols:' + cols + '">' + grid + "</div>" +
          '<div class="shelf-hint">' + UI.esc(shelf.note || "点格子查看这一层") + "</div>" +
        "</div>";
      }

      /* ---------- 清单 ---------- */
      function filteredItems() {
        var rows = all(K_IT).slice();
        if (state.filterWh) {
          rows = rows.filter(function (it) {
            var s = shelfOf(it);
            return s && s.warehouseId === state.filterWh;
          });
        }
        if (state.lowOnly) rows = rows.filter(isLow);
        return rows.sort(function (a, b) {
          var sa = shelfOf(a), sb = shelfOf(b);
          var ka = (sa ? sa.name : "") + "-" + (Number(a.col) || 0) + "-" + (Number(a.layer) || 0) + "-" + a.name;
          var kb = (sb ? sb.name : "") + "-" + (Number(b.col) || 0) + "-" + (Number(b.layer) || 0) + "-" + b.name;
          return ka.localeCompare(kb, "zh");
        });
      }

      function listHTML() {
        var whs = all(K_WH);
        var rows = filteredItems();
        var opts = '<option value="">全部仓库</option>' + whs.map(function (w) {
          return '<option value="' + UI.esc(w.id) + '"' + (state.filterWh === w.id ? " selected" : "") + ">" + UI.esc(w.name) + "</option>";
        }).join("");

        var html = '<div class="toolbar">' +
          '<select class="select" id="whFilterWh">' + opts + "</select>" +
          '<label class="check"><input type="checkbox" id="whLowOnly"' + (state.lowOnly ? " checked" : "") + '><span>仅低库存</span></label>' +
          '<div class="spacer"></div>' +
          '<span class="pill">' + rows.length + " / " + all(K_IT).length + " 类</span>" +
        "</div>";

        if (!rows.length) return html + UI.emptyHTML("没有符合条件的物品", "调整筛选条件，或新增一件物品。");

        return html + '<div class="card" style="padding:4px 14px">' +
          '<div class="wh-table-wrap"><table class="table">' +
            "<thead><tr>" +
              "<th>物品</th><th>分类</th><th>库存</th><th>存放位置</th><th></th>" +
            "</tr></thead><tbody>" +
            rows.map(function (it) {
              return "<tr>" +
                '<td><div class="item-title">' + UI.esc(it.name) +
                  (isLow(it) ? ' <span class="tag tag--warn">低库存</span>' : "") + "</div>" +
                  '<div class="item-meta"><span>' + UI.esc(it.model || "") + "</span>" +
                  (it.note ? "<span>" + UI.esc(it.note) + "</span>" : "") + "</div></td>" +
                '<td><span class="tag tag--outline">' + UI.esc(it.cat) + "</span></td>" +
                '<td><div class="wh-qty">' +
                  '<button data-dec="' + UI.esc(it.id) + '" title="减少 1">−</button>' +
                  "<b>" + (Number(it.qty) || 0) + "</b>" +
                  "<span>" + UI.esc(it.unit || "") + "</span>" +
                  '<button data-inc="' + UI.esc(it.id) + '" title="增加 1">+</button>' +
                "</div>" +
                (Number(it.minQty) ? '<div class="small muted" style="margin-top:3px">阈值 ' + it.minQty + "</div>" : "") +
                "</td>" +
                '<td><div class="wh-path">' + UI.esc(pathOf(it)) + "</div></td>" +
                '<td><div class="item-actions">' +
                  '<button class="icon-btn" data-lend="' + UI.esc(it.id) + '" title="借出">' + UI.icon("arrow-right", 14) + "</button>" +
                  '<button class="icon-btn" data-edit="' + UI.esc(it.id) + '" title="编辑">' + UI.icon("edit", 14) + "</button>" +
                  '<button class="icon-btn" data-del="' + UI.esc(it.id) + '" title="删除">' + UI.icon("trash", 14) + "</button>" +
                "</div></td>" +
              "</tr>";
            }).join("") +
          "</tbody></table></div></div>";
      }

      /* ---------- 数量 ---------- */
      function bump(id, delta, after) {
        var row = get(K_IT, id);
        if (!row) return;
        row.qty = Math.max(0, (Number(row.qty) || 0) + delta);
        Store.save(K_IT, row);
        if (after) after();
        else paint();
      }

      /* ---------- 盘点 ---------- */
      function countHTML() {
        var whs = all(K_WH);
        var rows = all(K_IT).filter(function (it) {
          if (!state.countWh) return true;
          var s = shelfOf(it);
          return s && s.warehouseId === state.countWh;
        }).sort(function (a, b) {
          var sa = shelfOf(a), sb = shelfOf(b);
          var ka = (sa ? sa.name : "") + "-" + (Number(a.col) || 0) + "-" + (Number(a.layer) || 0) + "-" + a.name;
          var kb = (sb ? sb.name : "") + "-" + (Number(b.col) || 0) + "-" + (Number(b.layer) || 0) + "-" + b.name;
          return ka.localeCompare(kb, "zh");
        });
        var options = '<option value="">全部仓库</option>' + whs.map(function (w) {
          return '<option value="' + UI.esc(w.id) + '"' + (state.countWh === w.id ? " selected" : "") + ">" + UI.esc(w.name) + "</option>";
        }).join("");
        var html = '<div class="toolbar">' +
          '<select class="select" id="countWh">' + options + "</select>" +
          '<span class="small muted">填写实际数量，留空表示这项不盘</span>' +
          '<div class="spacer"></div>' +
          '<button class="btn btn-primary" id="countSubmit">' + UI.icon("check", 15) + "提交盘点</button>" +
        "</div>";
        if (!rows.length) return html + UI.emptyHTML("没有可盘点的物品", "先在物品清单里登记物品。");
        return html + '<div class="card" style="padding:4px 14px"><div class="wh-table-wrap"><table class="table">' +
          "<thead><tr><th>物品</th><th>位置</th><th>系统数量</th><th>实盘数量</th></tr></thead><tbody>" +
          rows.map(function (it) {
            return "<tr>" +
              '<td><div class="item-title">' + UI.esc(it.name) + "</div>" +
              '<div class="item-meta"><span>' + UI.esc(it.model || "") + "</span></div></td>" +
              '<td><div class="wh-path">' + UI.esc(pathOf(it)) + "</div></td>" +
              '<td><span class="mono">' + (Number(it.qty) || 0) + " " + UI.esc(it.unit || "") + "</span></td>" +
              '<td><input class="input" type="number" min="0" step="1" data-count="' + UI.esc(it.id) + '" placeholder="—" style="width:92px;height:30px"></td>' +
            "</tr>";
          }).join("") + "</tbody></table></div></div>";
      }

      function submitCount() {
        var inputs = root.querySelectorAll("[data-count]");
        var checked = 0;
        var changed = 0;
        var changes = [];
        inputs.forEach(function (inp) {
          if (inp.value === "") return;
          checked++;
          var row = get(K_IT, inp.getAttribute("data-count"));
          if (!row) return;
          var before = Number(row.qty) || 0;
          var val = Math.max(0, Number(inp.value) || 0);
          if (before !== val) {
            row.qty = val;
            Store.save(K_IT, row);
            changed++;
            changes.push({ id: row.id, name: row.name, from: before, to: val });
          }
        });
        if (!checked) { UI.toast("还没有填写实盘数量", "warn"); return; }
        Store.save("stocktakeLogs", { date: UI.today(), checked: checked, changed: changed, changes: changes });
        UI.toast("盘点完成：核对 " + checked + " 项，调整 " + changed + " 项", "ok");
        paint();
      }

      /* ---------- 标签打印 ---------- */
      function printCellLabels(shelfId, col, layer) {
        var shelf = get(K_SH, shelfId);
        if (!shelf) return;
        var wh = warehouseOfShelf(shelf);
        var boxes = boxesAtCell(shelfId, col, layer);
        var labels = [];
        labels.push({
          title: shelf.name + " · " + col + "列" + layer + "层",
          sub: (wh ? wh.name : "") + " / " + shelf.name
        });
        boxes.forEach(function (b) {
          if (isComponent(b)) {
            drawersOf(b).forEach(function (d) {
              labels.push({
                title: "抽屉 " + d.label,
                sub: b.name + " / " + shelf.name + " · " + col + "列" + layer + "层"
              });
            });
          } else {
            labels.push({
              title: b.name,
              sub: "收纳箱 / " + shelf.name + " · " + col + "列" + layer + "层"
            });
          }
        });
        var win = window.open("", "_blank");
        if (!win) { UI.toast("请允许弹出窗口后再打印", "warn"); return; }
        var esc = UI.esc;
        var body = labels.map(function (l) {
          return '<div class="label"><b>' + esc(l.title) + "</b><span>" + esc(l.sub) + "</span></div>";
        }).join("");
        win.document.open();
        win.document.write('<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><title>仓库标签</title><style>' +
          "@page{margin:8mm}*{box-sizing:border-box}body{margin:0;padding:8mm;font-family:'Microsoft YaHei',sans-serif;display:flex;flex-wrap:wrap;gap:4mm;color:#111}" +
          ".label{width:55mm;height:22mm;border:1px dashed #888;border-radius:2mm;padding:3mm;display:flex;flex-direction:column;justify-content:center;gap:1.5mm}" +
          ".label b{font-size:11pt;line-height:1.2}.label span{font-size:7.5pt;color:#555;line-height:1.35}" +
          "</style></head><body>" + body + "</body></html>");
        win.document.close();
        setTimeout(function () { win.focus(); win.print(); }, 350);
      }

      /* ---------- 层详情 ---------- */
      function openCell(shelfId, col, layer) {
        var shelf = get(K_SH, shelfId);
        if (!shelf) return;
        var wh = warehouseOfShelf(shelf);
        var loose = itemsAtCell(shelfId, col, layer, true);
        var boxes = boxesAtCell(shelfId, col, layer);
        var locText = locationText({ shelfId: shelfId, col: col, layer: layer, boxId: "", drawerId: "", slot: null });

        var html = '<div class="wh-modal-loc">' + UI.icon("pin", 13) + "<span>" + UI.esc(locText) + "</span></div>" +
          '<div class="wh-sec"><div class="wh-sec-label">层上直接放置 · ' + loose.length + " 类</div>" +
            (loose.length ? '<div class="list">' + loose.map(function (it) { return itemRow(it); }).join("") + "</div>"
              : '<div class="wh-empty">这一层还没有直接放置的物品。</div>') +
          "</div>" +
          '<div class="wh-sec"><div class="wh-sec-label">收纳箱 · ' + boxes.length + " 个</div>" +
            (boxes.length ? boxes.map(boxCardHTML).join("") : '<div class="wh-empty">还没有收纳箱，可以把小件装进箱子。</div>') +
          "</div>";

        UI.modal({
          title: "第 " + col + " 列 · 第 " + layer + " 层",
          sub: (wh ? wh.name + " / " : "") + shelf.name,
          size: "lg",
          body: html,
          actions: [
            { label: "关闭" },
            {
              label: "打印标签",
              onClick: function () { printCellLabels(shelfId, col, layer); return false; }
            },
            {
              label: "放物品",
              onClick: function () {
                openItemForm(null, "cell|" + shelfId + "|" + col + "|" + layer);
                return false;
              }
            },
            {
              label: "放收纳箱", tone: "primary",
              onClick: function () { openNewBox(shelfId, col, layer); return false; }
            }
          ],
          onMount: function (wrap) {
            bindQty(wrap, function () { openCell(shelfId, col, layer); });
            wrap.querySelectorAll("[data-open-drawer]").forEach(function (btn) {
              btn.addEventListener("click", function () {
                var p = btn.getAttribute("data-open-drawer").split("|");
                openDrawer(p[0], p[1]);
              });
            });
            wrap.querySelectorAll("[data-addbox]").forEach(function (btn) {
              btn.addEventListener("click", function () {
                openItemForm(null, firstSlotKey(btn.getAttribute("data-addbox")));
              });
            });
            wrap.querySelectorAll("[data-edit-drawers]").forEach(function (btn) {
              btn.addEventListener("click", function () {
                openDrawerConfig(btn.getAttribute("data-edit-drawers"));
              });
            });
          }
        });
      }

      function boxCardHTML(box) {
        var items = itemsInBox(box.id);
        var drawers = drawersOf(box);
        var comp = isComponent(box);
        var totalSlots = drawers.reduce(function (s, d) { return s + Number(d.slots || 0); }, 0);
        var html = '<div class="wh-box">' +
          '<div class="wh-box-head">' +
            '<span class="wh-box-icon">' + UI.icon(comp ? "grid" : "package", 15) + "</span>" +
            '<div class="item-main">' +
              '<div class="item-title">' + UI.esc(box.name) + "</div>" +
              '<div class="item-meta">' +
                '<span class="tag ' + (comp ? "tag--accent" : "tag--outline") + '">' + (comp ? "元器件箱" : "收纳箱") + "</span>" +
                (comp
                  ? "<span>" + drawers.length + " 个抽屉 · 共 " + totalSlots + " 格</span>"
                  : "<span>" + items.length + " 类物品</span>") +
              "</div>" +
            "</div>" +
            '<div class="row" style="gap:4px">' +
              (comp ? '<button class="btn btn-sm" data-edit-drawers="' + UI.esc(box.id) + '">' + UI.icon("grid", 12) + "格数</button>" : "") +
              '<button class="btn btn-sm" data-addbox="' + UI.esc(box.id) + '">' + UI.icon("plus", 12) + "放入</button>" +
            "</div>" +
          "</div>";

        if (comp) {
          html += '<div class="box-drawers" style="--cols:' + (Number(box.cols) || 1) + '">' +
            drawers.map(function (d) {
              var n = itemsInDrawer(box.id, d.id).length;
              return '<button class="drawer-btn' + (n ? " has-items" : "") + '" data-open-drawer="' + UI.esc(box.id) + "|" + UI.esc(d.id) + '"' +
                ' title="抽屉 ' + UI.esc(d.label) + (n ? " · " + n + " 类物品" : " · 空") + '">' +
                "<span>" + UI.esc(d.label) + "</span>" +
                "<b>" + (n || "") + "</b>" +
              "</button>";
            }).join("") + "</div>";
        } else {
          html += items.length
            ? '<div class="list" style="margin-top:6px">' + items.map(function (it) { return itemRow(it); }).join("") + "</div>"
            : '<div class="wh-empty">箱内还是空的。</div>';
        }
        return html + "</div>";
      }

      /* ---------- 抽屉 / 小格 ---------- */
      function openDrawer(boxId, drawerId) {
        var box = get(K_BX, boxId);
        if (!box) return;
        var drawer = drawerOf(box, drawerId);
        if (!drawer) return;
        var items = itemsInDrawer(boxId, drawerId);
        var locText = locationText({
          shelfId: box.shelfId, col: box.col, layer: box.layer,
          boxId: box.id, drawerId: drawer.id, slot: null
        });

        var html = '<div class="wh-modal-loc">' + UI.icon("pin", 13) + "<span>" + UI.esc(locText) + "</span></div>";
        for (var i = 0; i < Number(drawer.slots); i++) {
          var its = items.filter(function (x) { return Number(x.slot) === i; });
          html += '<div class="slot-card">' +
            '<div class="slot-head"><span>第 ' + (i + 1) + " 格</span>" +
              '<span class="tag ' + (its.length ? "tag--ok" : "") + '">' + (its.length ? its.length + " 类" : "空格") + "</span>" +
              '<span class="spacer"></span>' +
              '<button class="btn btn-sm" data-addslot="' + i + '">' + UI.icon("plus", 12) + "放入此格</button>" +
            "</div>" +
            (its.length ? '<div class="list">' + its.map(function (it) { return itemRow(it); }).join("") + "</div>"
              : '<div class="wh-empty" style="padding:2px 0">这一格还是空的。</div>') +
          "</div>";
        }

        UI.modal({
          title: "抽屉 " + drawer.label,
          sub: "「" + box.name + "」 · " + drawersOf(box).length + " 个抽屉 · 本抽屉 " + drawer.slots + " 格",
          size: "lg",
          body: html,
          actions: [
            { label: "关闭" },
            {
              label: "返回层",
              onClick: function () { openCell(box.shelfId, box.col, box.layer); return false; }
            }
          ],
          onMount: function (wrap) {
            bindQty(wrap, function () { openDrawer(boxId, drawerId); });
            wrap.querySelectorAll("[data-addslot]").forEach(function (btn) {
              var idx = Number(btn.getAttribute("data-addslot"));
              btn.addEventListener("click", function () {
                openItemForm(null, "slot|" + box.id + "|" + drawer.id + "|" + idx);
              });
            });
          }
        });
      }

      function bindQty(wrap, reopen) {
        wrap.querySelectorAll("[data-mqty]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var p = btn.getAttribute("data-mqty").split("|");
            bump(p[0], Number(p[1]), reopen);
          });
        });
      }

      /* ---------- 每个抽屉独立格数 ---------- */
      function openDrawerConfig(boxId) {
        var box = get(K_BX, boxId);
        if (!box) return;
        var drawers = drawersOf(box);
        if (!drawers.length) { UI.toast("这个箱子还没有抽屉", "warn"); return; }

        var html = '<div class="drawer-config-grid">' + drawers.map(function (d) {
          return '<label class="drawer-config">' +
            "<span>" + UI.esc(d.label) + "</span>" +
            '<select class="select" data-slot-drawer="' + UI.esc(d.id) + '">' +
              [1, 2, 3].map(function (n) {
                return '<option value="' + n + '"' + (Number(d.slots) === n ? " selected" : "") + ">" + n + " 格</option>";
              }).join("") +
            "</select>" +
          "</label>";
        }).join("") + "</div>";

        function backToCell() {
          openCell(box.shelfId, box.col, box.layer);
        }

        UI.modal({
          title: "每个抽屉的格数",
          sub: "「" + box.name + "」 · 可分别设置 1–3 格",
          size: "lg",
          body: html,
          actions: [
            { label: "取消", onClick: function () { backToCell(); return false; } },
            {
              label: "保存设置", tone: "primary",
              onClick: function (wrap) {
                var slotMap = {};
                var bad = "";
                drawers.forEach(function (d) {
                  var sel = wrap.querySelector('[data-slot-drawer="' + d.id + '"]');
                  var n = Number(sel ? sel.value : d.slots) || 1;
                  slotMap[d.label] = n;
                  var used = itemsInDrawer(box.id, d.id).map(function (x) { return Number(x.slot) || 0; });
                  var maxUsed = used.length ? Math.max.apply(Math, used) : -1;
                  if (!bad && n <= maxUsed) {
                    bad = "抽屉 " + d.label + " 第 " + (maxUsed + 1) + " 格还有物品，至少要保留 " + (maxUsed + 1) + " 格";
                  }
                });
                if (bad) { UI.toast(bad, "warn"); return false; }
                Store.save(K_BX, Object.assign({}, box, { slotMap: slotMap }));
                paint();
                setTimeout(backToCell, 40);
                return true;
              }
            }
          ]
        });
      }

      /* ---------- 物品表单 ---------- */
      function openItemForm(item, presetKey) {
        var isNew = !item;
        var values = item ? {
          name: item.name, model: item.model, cat: item.cat, qty: item.qty,
          unit: item.unit, minQty: item.minQty, note: item.note,
          location: locKeyOf(item)
        } : {
          name: "", model: "", cat: CATS[0], qty: 1, unit: "个", minQty: 0, note: "",
          location: presetKey || ""
        };

        var fields = [
          { key: "name", label: "名称", required: true, placeholder: "如 电阻 10kΩ" },
          { key: "model", label: "型号 / 规格", placeholder: "如 1/4W ±1%" },
          { key: "cat", label: "分类", type: "select", options: CATS },
          { key: "qty", label: "数量", type: "number", min: 0, step: 1 },
          { key: "unit", label: "单位", placeholder: "只 / 个 / 卷" },
          { key: "minQty", label: "低库存阈值", type: "number", min: 0, step: 1, hint: "数量 ≤ 阈值时标红" },
          { key: "location", label: "存放位置", type: "select", options: locationOptions(), required: true, full: true, hint: "元器件请选到具体抽屉的小格" },
          { key: "note", label: "备注", type: "textarea", rows: 2, full: true }
        ];

        UI.openForm({
          title: isNew ? "新增物品" : "编辑物品",
          sub: isNew ? "位置会显示为完整路径，方便以后找" : pathOf(item),
          size: "lg",
          fields: fields,
          values: values,
          submitText: isNew ? "添加物品" : "保存修改",
          onSubmit: function (data) {
            var loc = parseLoc(data.location);
            if (!loc) { UI.toast("请选择存放位置", "warn"); return false; }
            var row = Object.assign({}, item || {}, {
              name: data.name,
              model: data.model || "",
              cat: data.cat || CATS[0],
              qty: data.qty === "" ? 0 : Number(data.qty),
              unit: data.unit || "个",
              minQty: data.minQty === "" ? 0 : Number(data.minQty),
              note: data.note || "",
              shelfId: loc.shelfId,
              col: loc.col,
              layer: loc.layer,
              boxId: loc.boxId || "",
              drawerId: loc.drawerId || "",
              slot: loc.slot == null ? "" : loc.slot
            });
            Store.save(K_IT, row);
            paint();
            if (presetKey) {
              setTimeout(function () {
                var b = row.boxId ? get(K_BX, row.boxId) : null;
                if (b && isComponent(b) && loc.drawerId) openDrawer(row.boxId, loc.drawerId);
                else openCell(loc.shelfId, loc.col, loc.layer);
              }, 40);
            }
            return true;
          }
        });
      }

      /* ---------- 新增结构 ---------- */
      function openNewBox(shelfId, col, layer) {
        UI.openForm({
          title: "放置收纳箱",
          sub: locationText({ shelfId: shelfId, col: col, layer: layer, boxId: "", drawerId: "", slot: null }),
          fields: [
            { key: "name", label: "名称", required: true, placeholder: "如 电阻电容箱" },
            { key: "type", label: "类型", type: "select", options: ["普通收纳箱", "元器件收纳箱"] },
            { key: "rows", label: "抽屉行数", type: "number", min: 1, max: 12, hint: "仅元器件箱使用" },
            { key: "cols", label: "抽屉列数", type: "number", min: 1, max: 12, hint: "仅元器件箱使用" },
            { key: "slots", label: "默认格数", type: "select", options: ["1", "2", "3"], hint: "建好后可逐个抽屉调整" }
          ],
          values: { name: "", type: "普通收纳箱", rows: 4, cols: 6, slots: "2" },
          submitText: "放置",
          validate: function (d) {
            if (d.type === "元器件收纳箱" && (!(Number(d.rows) > 0) || !(Number(d.cols) > 0))) {
              return "元器件箱需要填写抽屉行数和列数";
            }
            return "";
          },
          onSubmit: function (d) {
            var comp = d.type === "元器件收纳箱";
            var row = Store.save(K_BX, {
              name: d.name,
              type: comp ? "component" : "normal",
              shelfId: shelfId, col: col, layer: layer,
              rows: Number(d.rows) || 0,
              cols: Number(d.cols) || 0,
              slots: Number(d.slots) || 1
            });
            paint();
            setTimeout(function () {
              if (comp) openDrawerConfig(row.id);
              else openCell(shelfId, col, layer);
            }, 40);
          }
        });
      }

      function openNewShelf() {
        var w = get(K_WH, state.whId);
        if (!w) { UI.toast("请先新增仓库", "warn"); return; }
        UI.openForm({
          title: "新增货架",
          sub: w.name,
          fields: [
            { key: "name", label: "货架名称", required: true, placeholder: "如 货架 A3" },
            { key: "cols", label: "列数", type: "number", min: 1, max: 20 },
            { key: "layers", label: "层数", type: "number", min: 1, max: 20 },
            { key: "note", label: "备注", type: "text", full: true, placeholder: "如 常用元件" }
          ],
          values: { name: "", cols: 5, layers: 4, note: "" },
          submitText: "新增货架",
          validate: function (d) {
            if (!(Number(d.cols) > 0) || !(Number(d.layers) > 0)) return "列数和层数需要大于 0";
            return "";
          },
          onSubmit: function (d) {
            Store.save(K_SH, {
              warehouseId: state.whId,
              name: d.name,
              cols: Number(d.cols),
              layers: Number(d.layers),
              note: d.note || ""
            });
            paint();
          }
        });
      }

      function openNewWarehouse() {
        UI.openForm({
          title: "新增仓库",
          fields: [
            { key: "name", label: "仓库名称", required: true, placeholder: "如 C 仓 · 车库" },
            { key: "code", label: "编号", placeholder: "如 C" },
            { key: "note", label: "备注", type: "textarea", rows: 2, full: true, placeholder: "位置、环境或用途" }
          ],
          values: { name: "", code: "", note: "" },
          submitText: "新增仓库",
          onSubmit: function (d) {
            var row = Store.save(K_WH, { name: d.name, code: d.code || "", note: d.note || "" });
            state.whId = row.id;
            paint();
          }
        });
      }

      /* ---------- 定位 ---------- */
      function locateItem(id) {
        var it = get(K_IT, id);
        if (!it) return;
        var s = shelfOf(it);
        if (s) state.whId = s.warehouseId;
        state.tab = "map";
        paint();
        var b = it.boxId ? get(K_BX, it.boxId) : null;
        if (b && isComponent(b) && it.drawerId) openDrawer(b.id, it.drawerId);
        else openCell(it.shelfId, it.col, it.layer);
      }

      /* ---------- 事件 ---------- */
      root.addEventListener("click", function (e) {
        var el;
        if (e.target.closest("#countSubmit")) { submitCount(); return; }
        if ((el = e.target.closest("[data-tab]"))) {
          state.tab = el.getAttribute("data-tab");
          paint();
          return;
        }
        if ((el = e.target.closest("[data-wh]"))) {
          state.whId = el.getAttribute("data-wh");
          paint();
          return;
        }
        if ((el = e.target.closest("[data-cell]"))) {
          var p = el.getAttribute("data-cell").split("|");
          openCell(p[0], Number(p[1]), Number(p[2]));
          return;
        }
        if (e.target.closest("[data-add-item]")) { openItemForm(null); return; }
        if (e.target.closest("[data-add-wh]")) { openNewWarehouse(); return; }
        if (e.target.closest("[data-add-shelf]")) { openNewShelf(); return; }
        if ((el = e.target.closest("[data-inc]"))) { bump(el.getAttribute("data-inc"), 1); return; }
        if ((el = e.target.closest("[data-dec]"))) { bump(el.getAttribute("data-dec"), -1); return; }
        if ((el = e.target.closest("[data-edit]"))) {
          var item = get(K_IT, el.getAttribute("data-edit"));
          if (item) openItemForm(item);
          return;
        }
        if ((el = e.target.closest("[data-del]"))) {
          var row = get(K_IT, el.getAttribute("data-del"));
          if (!row) return;
          UI.confirm({
            title: "删除物品",
            text: "将删除「" + row.name + "」这条记录，数量与位置信息都会移除。",
            confirmText: "删除"
          }).then(function (ok) {
            if (!ok) return;
            Store.remove(K_IT, row.id);
            UI.toast("已删除「" + row.name + "」", "ok");
            paint();
          });
          return;
        }
        if ((el = e.target.closest("[data-locate]"))) {
          locateItem(el.getAttribute("data-locate"));
          return;
        }
        if ((el = e.target.closest("[data-lend]"))) {
          var lendId = el.getAttribute("data-lend");
          if (window.Lending) Lending.open(lendId, paint);
          else UI.toast("借出归还应用未加载", "warn");
        }
      });

      root.addEventListener("input", function (e) {
        if (e.target.id !== "whSearch") return;
        state.q = e.target.value;
        var box = root.querySelector("#whResults");
        if (box) box.innerHTML = searchHTML();
      });

      root.addEventListener("change", function (e) {
        if (e.target.id === "countWh") {
          state.countWh = e.target.value;
          var countBody = root.querySelector("#whBody");
          if (countBody) countBody.innerHTML = countHTML();
          return;
        }
        if (e.target.id === "whFilterWh") {
          state.filterWh = e.target.value;
          var body = root.querySelector("#whBody");
          if (body) body.innerHTML = listHTML();
          return;
        }
        if (e.target.id === "whLowOnly") {
          state.lowOnly = e.target.checked;
          var body2 = root.querySelector("#whBody");
          if (body2) body2.innerHTML = listHTML();
        }
      });

      ensureWh();
      paint();
    }
  });
})();
