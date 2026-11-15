/* ==========================================================================
   main.js — 路由、导航、顶栏与全局交互
   导航唯一来源：Pages 注册表；active 唯一机制：hash 匹配
   ========================================================================== */
(function () {
  var GROUPS = ["概览", "日常", "账目", "健康", "知识", "工具"];
  var ALWAYS_ON = ["portal", "home"];
  /* 入口合并：以下应用保留路由与门户入口，但不在侧栏重复占位 */
  var NAV_HIDDEN = ["budget", "maintenance", "parcels"];
  var MEMBER_AVATAR = { "全家": "全", "王先生": "爸", "王太太": "妈", "小满": "满" };
  /* 侧栏与门户的固定展示顺序（新增应用时在此追加） */
  var PAGE_ORDER = [
    "home", "portal",
    "tasks", "chores", "parcels", "calendar", "menu", "recipes", "pantry", "board", "subs",
    "ledger", "bills", "budget", "energy", "insurance", "assets", "carlog", "repair", "maintenance", "certs",
    "health", "meds", "medkit", "growth", "pets", "plants", "homeenv",
    "emergency", "study", "wiki", "docs", "album", "books", "films", "travel", "contacts", "music",
    "warehouse", "lending", "devices", "vault"
  ];

  window.orderedPages = function () {
    return Pages.all().slice().sort(function (a, b) {
      var ia = PAGE_ORDER.indexOf(a.id);
      var ib = PAGE_ORDER.indexOf(b.id);
      if (ia === -1) ia = 999;
      if (ib === -1) ib = 999;
      return ia - ib;
    });
  };

  var appEl = document.getElementById("app");
  var navEl = document.getElementById("nav");
  var viewEl = document.getElementById("view");
  var crumbEl = document.getElementById("crumb");
  var todayEl = document.getElementById("today");

  function currentId() {
    var raw = location.hash.replace(/^#\/?/, "").split("?")[0];
    return raw || "home";
  }

  /* ---------------- 顶栏日期 ---------------- */
  function renderToday() {
    var now = new Date();
    var wd = "日一二三四五六"[now.getDay()];
    todayEl.textContent = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" +
      String(now.getDate()).padStart(2, "0") + " · 周" + wd;
  }

  /* ---------------- 导航 ---------------- */
  function renderNav() {
    var pages = window.orderedPages().filter(function (p) {
      return Store.isEnabled(p.id) && NAV_HIDDEN.indexOf(p.id) === -1;
    });
    var html = "";
    GROUPS.forEach(function (group) {
      var items = pages.filter(function (p) { return p.group === group; });
      if (!items.length) return;
      html += '<div class="nav-group"><span class="nav-group-label">' + group + "</span>";
      items.forEach(function (p) {
        html += '<a class="nav-link" href="#/' + p.id + '" data-nav="' + p.id + '">' +
          UI.icon(p.icon, 16) + "<span>" + UI.esc(p.name) + '</span><span class="nav-dot"></span></a>';
      });
      html += "</div>";
    });
    navEl.innerHTML = html;
    markActive();
  }

  function markActive() {
    var id = currentId();
    var active = null;
    navEl.querySelectorAll("[data-nav]").forEach(function (a) {
      var on = a.dataset.nav === id;
      a.classList.toggle("is-active", on);
      if (on) active = a;
    });
    if (active) active.scrollIntoView({ block: "nearest" });
  }

  /* ---------------- 路由 ---------------- */
  function render() {
    var id = currentId();
    var page = Pages.get(id);
    if (!page) {
      id = "home";
      page = Pages.get("home");
      if (history.replaceState) history.replaceState(null, "", "#/home");
    }
    if (!page) {
      viewEl.innerHTML = UI.emptyHTML("页面未注册", "请检查 js/apps 下的页面模块是否加载。");
      return;
    }
    crumbEl.innerHTML = '<span class="crumb-group">' + UI.esc(page.group || "") + "</span>" +
      '<span class="crumb-sep">/</span><span class="crumb-page">' + UI.esc(page.name) + "</span>";
    document.title = page.name + " · MyHome 家庭应用中心";
    viewEl.innerHTML = "";
    /* 每次渲染使用独立的宿主节点：页面切换后旧页面的异步回调只会写入已脱离文档的节点 */
    var host = document.createElement("div");
    host.className = "page-host";
    viewEl.appendChild(host);
    try {
      page.render(host);
    } catch (err) {
      viewEl.innerHTML = '<div class="note note--danger">' + UI.icon("alert", 16) +
        "<span>页面渲染失败：" + UI.esc(err && err.message ? err.message : String(err)) + "</span></div>";
      console.error(err);
    }
    markActive();
    closeMobileNav();
    window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
  }

  /* ---------------- 移动端侧栏 ---------------- */
  function closeMobileNav() { appEl.classList.remove("nav-open"); }
  document.getElementById("navToggle").addEventListener("click", function () {
    appEl.classList.toggle("nav-open");
  });
  document.getElementById("navScrim").addEventListener("click", closeMobileNav);

  /* ---------------- 成员视角 ---------------- */
  var memberSelect = document.getElementById("memberSelect");
  var memberAvatar = document.getElementById("memberAvatar");

  function paintMember() {
    var cur = Member.current();
    if (memberSelect) memberSelect.value = cur;
    if (memberAvatar) memberAvatar.textContent = MEMBER_AVATAR[cur] || "全";
  }

  if (memberSelect) {
    memberSelect.innerHTML = Member.list().map(function (m) {
      return '<option value="' + UI.esc(m) + '">' + UI.esc(m) + "</option>";
    }).join("");
    memberSelect.addEventListener("change", function () {
      Member.set(memberSelect.value);
      paintMember();
      render();
      UI.toast(Member.isAll() ? "已切换为全家视角" : "已切换到 " + Member.current() + " 的视角", "ok");
    });
    paintMember();
  }

  /* ---------------- 全局搜索 ---------------- */
  var searchInput = document.getElementById("gsearchInput");
  var searchPop = document.getElementById("gsearchPop");

  /* 应用之外，把各应用里的数据也纳入搜索；点击后跳到对应应用 */
  var DATA_SOURCES = [
    { key: "storeItems", page: "warehouse", icon: "package", fields: ["name", "model", "cat", "note"],
      title: function (r) { return r.name; },
      sub: function (r) { return [r.model, "库存 " + (r.qty == null ? "-" : r.qty) + (r.unit || "")].filter(Boolean).join(" · "); } },
    { key: "bills", page: "bills", icon: "card", fields: ["name", "cycle", "note"],
      title: function (r) { return r.name; },
      sub: function (r) { return [UI.money(r.amount), r.cycle, r.nextDate ? "下次 " + r.nextDate : ""].filter(Boolean).join(" · "); } },
    { key: "devices", page: "devices", icon: "wifi", fields: ["name", "model", "ip", "place", "note"],
      title: function (r) { return r.name; },
      sub: function (r) { return [r.model, r.ip, r.place].filter(Boolean).join(" · "); } },
    { key: "tasks", page: "tasks", icon: "kanban", fields: ["title", "assignee", "note"],
      title: function (r) { return r.title; },
      sub: function (r) { return [r.assignee, r.status, r.due].filter(Boolean).join(" · "); } },
    { key: "contacts", page: "contacts", icon: "users", fields: ["name", "phone", "org", "note"],
      title: function (r) { return r.name; },
      sub: function (r) { return [r.phone, r.org].filter(Boolean).join(" · "); } },
    { key: "books", page: "books", icon: "book", fields: ["title", "author", "note"],
      title: function (r) { return r.title; },
      sub: function (r) { return r.author; } },
    { key: "films", page: "films", icon: "film", fields: ["title", "note"],
      title: function (r) { return r.title; },
      sub: function (r) { return r.year ? String(r.year) : ""; } },
    { key: "docs", page: "docs", icon: "file", fields: ["title", "tags", "note"],
      title: function (r) { return r.title; },
      sub: function (r) { return r.tags || ""; } },
    { key: "certs", page: "certs", icon: "key", fields: ["name", "holder", "note"],
      title: function (r) { return r.name; },
      sub: function (r) { return [r.holder, r.expire ? "到期 " + r.expire : ""].filter(Boolean).join(" · "); } },
    { key: "lendings", page: "lending", icon: "inbox", fields: ["name", "borrower", "note"],
      title: function (r) { return r.name; },
      sub: function (r) { return [r.borrower, r.status, r.dueDate ? "应还 " + r.dueDate : ""].filter(Boolean).join(" · "); } },
    { key: "parcels", page: "parcels", icon: "package", fields: ["name", "code", "carrier", "note"],
      title: function (r) { return r.name; },
      sub: function (r) { return [r.carrier, r.code, r.status].filter(Boolean).join(" · "); } },
    { key: "upkeep", page: "maintenance", icon: "wrench", fields: ["name", "target", "note"],
      title: function (r) { return r.name; },
      sub: function (r) { return [r.target, r.nextDate ? "下次 " + r.nextDate : ""].filter(Boolean).join(" · "); } },
    { key: "assets", page: "assets", icon: "briefcase", fields: ["name", "brand", "sn", "note"],
      title: function (r) { return r.name; },
      sub: function (r) { return [r.brand, r.sn].filter(Boolean).join(" · "); } },
    { key: "insurance", page: "insurance", icon: "shield", fields: ["name", "company", "note"],
      title: function (r) { return r.name; },
      sub: function (r) { return [r.company, r.end ? "到期 " + r.end : ""].filter(Boolean).join(" · "); } },
    { key: "events", page: "calendar", icon: "calendar", fields: ["title", "type", "note"],
      title: function (r) { return r.title; },
      sub: function (r) { return [r.type, r.date].filter(Boolean).join(" · "); } }
  ];

  function searchPages(q) {
    q = (q || "").trim().toLowerCase();
    var list = Pages.all().filter(function (p) { return Store.isEnabled(p.id); });
    if (!q) return list.slice(0, 6);
    return list.filter(function (p) {
      return (p.name + " " + (p.desc || "") + " " + (p.keywords || "")).toLowerCase().indexOf(q) > -1;
    }).slice(0, 8);
  }

  function searchData(q) {
    q = (q || "").trim().toLowerCase();
    if (!q) return [];
    var out = [];
    DATA_SOURCES.forEach(function (src) {
      if (out.length >= 12) return;
      var page = Pages.get(src.page);
      if (!page || !Store.isEnabled(src.page)) return;
      Store.all(src.key).some(function (r) {
        var hay = src.fields.map(function (f) { return r[f] == null ? "" : String(r[f]); }).join(" ").toLowerCase();
        if (hay.indexOf(q) === -1) return false;
        out.push({
          page: src.page, icon: src.icon, pageName: page.name,
          title: String(src.title(r) == null ? "" : src.title(r)),
          sub: String(src.sub ? (src.sub(r) || "") : "")
        });
        return out.length >= 12;
      });
    });
    return out;
  }

  function paintSearch(q) {
    var pageResults = searchPages(q);
    var dataResults = searchData(q);
    var html = "";

    if (pageResults.length) {
      html += '<div class="gsearch-group">应用</div>' + pageResults.map(function (p) {
        return '<div class="gsearch-item" data-go="' + p.id + '">' + UI.icon(p.icon, 15) +
          "<span>" + UI.esc(p.name) + "</span><small>" + UI.esc(p.group || "") + "</small></div>";
      }).join("");
    }
    if (dataResults.length) {
      html += '<div class="gsearch-group">数据</div>' + dataResults.map(function (r) {
        return '<div class="gsearch-item" data-go="' + r.page + '">' + UI.icon(r.icon, 15) +
          '<span class="gsearch-main"><span class="gsearch-title">' + UI.esc(r.title) + "</span>" +
          (r.sub ? '<span class="gsearch-sub">' + UI.esc(r.sub) + "</span>" : "") + "</span>" +
          "<small>" + UI.esc(r.pageName) + "</small></div>";
      }).join("");
    }
    if (!html) html = '<div class="gsearch-empty">没有匹配的应用或数据</div>';

    searchPop.innerHTML = html;
    searchPop.querySelectorAll("[data-go]").forEach(function (el) {
      el.addEventListener("mousedown", function (e) {
        e.preventDefault();
        location.hash = "#/" + el.dataset.go;
        hideSearch();
      });
    });
    searchPop.hidden = false;
  }

  function hideSearch() {
    searchPop.hidden = true;
    searchInput.value = "";
  }

  searchInput.addEventListener("focus", function () { paintSearch(searchInput.value); });
  searchInput.addEventListener("input", function () { paintSearch(searchInput.value); });
  searchInput.addEventListener("keydown", function (e) {
    if (e.key === "Enter") {
      var first = searchPages(searchInput.value)[0];
      var target = first ? first.id : (searchData(searchInput.value)[0] || {}).page;
      if (target) { location.hash = "#/" + target; hideSearch(); }
    } else if (e.key === "Escape") {
      hideSearch();
      searchInput.blur();
    }
  });
  document.addEventListener("click", function (e) {
    if (!document.getElementById("gsearch").contains(e.target)) searchPop.hidden = true;
  });
  document.addEventListener("keydown", function (e) {
    var tag = (document.activeElement && document.activeElement.tagName) || "";
    if (e.key === "/" && ["INPUT", "TEXTAREA", "SELECT"].indexOf(tag) === -1) {
      e.preventDefault();
      searchInput.focus();
    }
  });

  /* ---------------- 应用开关 ---------------- */
  function openManage() {
    var groupsHTML = GROUPS.map(function (group) {
      var items = Pages.all().filter(function (p) { return p.group === group; });
      if (!items.length) return "";
      return '<div class="section-label" style="margin-top:16px"><span class="txt">' + group + "</span></div>" +
        items.map(function (p) {
          var always = ALWAYS_ON.indexOf(p.id) > -1;
          var on = Store.isEnabled(p.id);
          return '<div class="manage-row">' +
            '<span class="app-icon">' + UI.icon(p.icon, 15) + "</span>" +
            '<div style="flex:1;min-width:0"><div style="font-size:13px;color:var(--ink)">' + UI.esc(p.name) + "</div>" +
            '<div class="small muted">' + UI.esc(p.desc || "") + "</div></div>" +
            (always
              ? '<span class="tag tag--ok">常开</span>'
              : '<button class="switch ' + (on ? "is-on" : "") + '" data-toggle="' + p.id + '" aria-label="切换 ' + UI.esc(p.name) + '"></button>') +
            "</div>";
        }).join("");
    }).join("");

    var remoteMode = window.Sync && Sync.mode() === "remote";
    var m = UI.modal({
      title: "管理应用",
      sub: "关闭后应用从导航与门户隐藏，数据不受影响",
      size: "lg",
      body: '<div class="row" style="justify-content:flex-end;gap:8px;margin-bottom:4px">' +
        '<button class="btn btn-sm" data-all="on">全部开启</button>' +
        '<button class="btn btn-sm" data-all="off">全部关闭</button></div>' +
        '<div style="max-height:52vh;overflow-y:auto;padding-right:6px">' + groupsHTML + "</div>" +
        '<div class="divider"></div>' +
        '<div class="row" style="flex-wrap:wrap;gap:6px"><span class="small muted" style="flex:1;min-width:180px">' +
        (remoteMode
          ? "已连接 MyHome 后端：任务、账本等应用直接读写真实数据库；尚未接入的应用仍使用本地演示数据。"
          : "数据保存在本机浏览器（localStorage），清除浏览器数据会一并丢失。建议定期导出备份。") + "</span>" +
        '<a class="btn btn-sm" href="door.html" target="_blank" rel="noopener">门口平板</a>' +
        '<button class="btn btn-sm" data-export>导出备份</button>' +
        '<label class="btn btn-sm" style="margin:0">导入备份<input type="file" accept=".json,application/json" data-import style="display:none"></label>' +
        '<button class="btn btn-sm btn-danger" data-reset>重置演示数据</button></div>',
      actions: [{ label: "完成", tone: "primary" }]
    });

    var exportBtn = m.el.querySelector("[data-export]");
    if (exportBtn) exportBtn.addEventListener("click", function () {
      try {
        var data = Store.exportData();
        var blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
        var url = URL.createObjectURL(blob);
        var d = new Date();
        var stamp = d.getFullYear() + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0") +
          "-" + String(d.getHours()).padStart(2, "0") + String(d.getMinutes()).padStart(2, "0");
        var a = document.createElement("a");
        a.href = url;
        a.download = "myhome-backup-" + stamp + ".json";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        UI.toast("备份已导出", "ok");
      } catch (e) {
        UI.toast("导出失败：" + e.message, "danger");
      }
    });

    var importInput = m.el.querySelector("[data-import]");
    if (importInput) importInput.addEventListener("change", function () {
      var file = importInput.files && importInput.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        var data;
        try {
          data = JSON.parse(String(reader.result));
        } catch (e) {
          UI.toast("文件不是有效的 JSON", "danger");
          importInput.value = "";
          return;
        }
        UI.confirm({
          title: "导入备份",
          text: "将用备份覆盖当前本机的全部数据与设置，确定继续吗？",
          confirmText: "覆盖导入"
        }).then(function (ok) {
          if (!ok) { importInput.value = ""; return; }
          try {
            Store.importData(data);
            UI.toast("导入成功，正在刷新", "ok");
            setTimeout(function () { location.reload(); }, 500);
          } catch (err) {
            UI.toast(err.message || "导入失败", "danger");
            importInput.value = "";
          }
        });
      };
      reader.readAsText(file);
    });

    var resetBtn = m.el.querySelector("[data-reset]");
    if (resetBtn) resetBtn.addEventListener("click", function () {
      UI.confirm({
        title: "重置演示数据",
        text: "将清空本机保存的所有改动，并恢复初始演示数据。此操作不可撤销。",
        confirmText: "重置"
      }).then(function (ok) {
        if (!ok) return;
        Store.reset();
        try { localStorage.removeItem("myhome.settings.v1"); } catch (e) {}
        location.reload();
      });
    });

    m.el.querySelectorAll("[data-toggle]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.dataset.toggle;
        var next = !btn.classList.contains("is-on");
        btn.classList.toggle("is-on", next);
        API.setEnabled(id, next).then(function () {
          renderNav();
          if (currentId() === "portal") render();
          UI.toast((next ? "已开启 " : "已关闭 ") + (Pages.get(id).name), "ok");
        });
      });
    });

    m.el.querySelectorAll("[data-all]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var on = btn.dataset.all === "on";
        Pages.all().forEach(function (p) {
          if (ALWAYS_ON.indexOf(p.id) > -1) return;
          Store.setEnabled(p.id, on);
        });
        m.el.querySelectorAll("[data-toggle]").forEach(function (sw) {
          sw.classList.toggle("is-on", on);
        });
        renderNav();
        if (currentId() === "portal") render();
        UI.toast(on ? "已开启全部应用" : "已关闭全部应用", "ok");
      });
    });
  }

  document.getElementById("manageBtn").addEventListener("click", openManage);

  /* ---------------- 启动 ---------------- */
  function paintSyncNote() {
    var el = document.getElementById("syncNote");
    if (!el || !window.Sync) return;
    if (Sync.mode() === "remote") {
      el.textContent = "已连接 MyHome 后端 · 任务、账本等应用读写真实数据";
      el.title = "后端模式：已接入应用直接读写 /apps/*/api";
    } else {
      el.textContent = "本地演示模式 · 未连接后端，数据仅存于本机浏览器";
      el.title = "如需连接后端，请通过 MyHome 门户访问；加 ?offline=1 可强制本地模式";
    }
  }

  function boot() {
    window.addEventListener("hashchange", render);
    renderToday();
    renderNav();
    if (!location.hash) {
      if (history.replaceState) history.replaceState(null, "", "#/home");
    }
    render();
  }

  if (window.Sync && Sync.hydrate) {
    Sync.hydrate().then(function () {
      paintSyncNote();
      boot();
    });
  } else {
    boot();
  }

  /* 供页面模块使用的轻量导航助手 */
  window.go = function (id) { location.hash = "#/" + id; };
})();
