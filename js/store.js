/* ==========================================================================
   store.js — 数据层
   1) Pages 注册表（导航与路由的唯一来源）
   2) Store：localStorage 持久化的本地“数据库”
   3) API：带延迟的异步 stub 服务，接口形状即未来真实后端
   ========================================================================== */
(function () {
  var DB_KEY = "myhome.db.v1";
  var SETTINGS_KEY = "myhome.settings.v1";

  /* ---------------- 页面注册表 ---------------- */
  var pages = {};
  var order = [];

  window.Pages = {
    register: function (cfg) {
      if (!cfg || !cfg.id) return;
      pages[cfg.id] = cfg;
      order.push(cfg.id);
    },
    get: function (id) { return pages[id]; },
    all: function () {
      return order.map(function (id) { return pages[id]; }).filter(Boolean);
    }
  };

  /* ---------------- 本地存储 ---------------- */
  var db = null;

  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }

  function readJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      /* 隐私模式或空间不足时静默降级为内存数据 */
    }
  }

  function loadDB() {
    if (db) return db;
    var seed = clone(window.SEED || {});
    var stored = readJSON(DB_KEY, null);
    if (stored && typeof stored === "object") {
      Object.keys(stored).forEach(function (k) { seed[k] = stored[k]; });
    }
    db = seed;
    return db;
  }

  function persist() { writeJSON(DB_KEY, db); }

  function uid(prefix) {
    return (prefix || "id") + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  window.Store = {
    all: function (key) {
      if (window.Sync && Sync.isRemote(key)) return Sync.rows(key);
      var data = loadDB();
      if (!Array.isArray(data[key])) data[key] = [];
      return data[key];
    },
    get: function (key, id) {
      return Store.all(key).filter(function (r) { return r.id === id; })[0] || null;
    },
    set: function (key, rows) {
      if (window.Sync && Sync.isRemote(key)) return Sync.setAll(key, rows);
      loadDB()[key] = rows;
      persist();
      return rows;
    },
    save: function (key, row) {
      if (window.Sync && Sync.isRemote(key)) return Sync.save(key, row);
      var rows = Store.all(key);
      if (row.id) {
        for (var i = 0; i < rows.length; i++) {
          if (rows[i].id === row.id) {
            rows[i] = Object.assign({}, rows[i], row);
            persist();
            return rows[i];
          }
        }
      }
      row.id = row.id || uid(key.slice(0, 3));
      rows.push(row);
      persist();
      return row;
    },
    remove: function (key, id) {
      if (window.Sync && Sync.isRemote(key)) return Sync.remove(key, id);
      var rows = Store.all(key).filter(function (r) { return r.id !== id; });
      loadDB()[key] = rows;
      persist();
      return rows;
    },
    removeBy: function (key, field, value) {
      if (window.Sync && Sync.isRemote(key)) return Sync.removeBy(key, field, value);
      var rows = Store.all(key).filter(function (r) { return r[field] !== value; });
      loadDB()[key] = rows;
      persist();
      return rows;
    },
    exportData: function () {
      loadDB();
      return {
        app: "MyHome",
        version: 1,
        exportedAt: new Date().toISOString(),
        db: clone(db),
        settings: Store.settings()
      };
    },
    importData: function (data) {
      if (!data || typeof data !== "object" || !data.db || typeof data.db !== "object") {
        throw new Error("备份格式不正确");
      }
      db = clone(data.db);
      persist();
      if (data.settings && typeof data.settings === "object") Store.saveSettings(data.settings);
      return true;
    },
    uid: uid,
    settings: function () {
      return readJSON(SETTINGS_KEY, { disabled: [] });
    },
    saveSettings: function (s) {
      writeJSON(SETTINGS_KEY, s);
      return s;
    },
    isEnabled: function (id) {
      return Store.settings().disabled.indexOf(id) === -1;
    },
    setEnabled: function (id, on) {
      var s = Store.settings();
      var idx = s.disabled.indexOf(id);
      if (on && idx > -1) s.disabled.splice(idx, 1);
      if (!on && idx === -1) s.disabled.push(id);
      Store.saveSettings(s);
    },
    reset: function () {
      try { localStorage.removeItem(DB_KEY); } catch (e) {}
      db = null;
    },
    today: function () {
      var t = new Date();
      var p = function (n) { return String(n).padStart(2, "0"); };
      return t.getFullYear() + "-" + p(t.getMonth() + 1) + "-" + p(t.getDate());
    }
  };

  /* ---------------- 成员视角 ---------------- */
  var MEMBER_KEY = "myhome.member.v1";
  var MEMBERS = ["全家", "王先生", "王太太", "小满"];

  window.Member = {
    list: function () { return MEMBERS.slice(); },
    current: function () {
      var m = readJSON(MEMBER_KEY, "全家");
      return MEMBERS.indexOf(m) > -1 ? m : "全家";
    },
    isAll: function () { return Member.current() === "全家"; },
    set: function (m) {
      if (MEMBERS.indexOf(m) === -1) return;
      writeJSON(MEMBER_KEY, m);
    },
    /* 任务/内容里偶尔写「我」，统一按王先生处理 */
    match: function (assignee) {
      var cur = Member.current();
      if (cur === "全家") return true;
      var a = String(assignee || "");
      if (cur === "王先生" && (a === "我" || !a)) return true;
      return a === cur;
    }
  };

  /* ---------------- API stub ---------------- */
  function delay(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  window.API = {
    /**
     * GET /api/<app>/items
     * TODO: 替换为真实接口 fetch('/api/' + collection)
     * response: { code: 0, data: Row[] }
     */
    list: function (collection) {
      if (window.Sync && Sync.isRemote(collection)) return Sync.fetchList(collection);
      return delay(120 + Math.random() * 120).then(function () {
        return clone(Store.all(collection));
      });
    },
    /**
     * POST/PUT /api/<app>/items
     * TODO: 替换为真实接口 fetch('/api/' + collection, { method: 'POST', body })
     */
    save: function (collection, row) {
      if (window.Sync && Sync.isRemote(collection)) {
        return Sync.writeAsync(collection, clone(row)).catch(function () {
          var saved = Sync.save(collection, clone(row));
          if (window.UI) UI.toast("后端未响应，改动暂存本机", "danger");
          return saved;
        });
      }
      return delay(160 + Math.random() * 140).then(function () {
        return clone(Store.save(collection, clone(row)));
      });
    },
    /**
     * DELETE /api/<app>/items/:id
     * TODO: 替换为真实接口 fetch('/api/' + collection + '/' + id, { method: 'DELETE' })
     */
    remove: function (collection, id) {
      if (window.Sync && Sync.isRemote(collection)) {
        return Sync.removeAsync(collection, id).catch(function () {
          Sync.remove(collection, id);
          if (window.UI) UI.toast("后端未响应，已仅在本机删除", "danger");
          return { ok: true, id: id };
        });
      }
      return delay(140 + Math.random() * 140).then(function () {
        return { ok: true, id: id, data: clone(Store.remove(collection, id)) };
      });
    },
    /**
     * PUT /api/settings/apps
     * TODO: 替换为 portal-api 的 /apps.json 开关同步接口
     */
    setEnabled: function (id, on) {
      return delay(100).then(function () {
        Store.setEnabled(id, on);
        return { ok: true, id: id, enabled: on };
      });
    },
    delay: delay
  };
})();
