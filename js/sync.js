/* ==========================================================================
   sync.js — MyHome 后端数据对接层
   ---------------------------------------------------------------
   1) 启动时探测 /portal-api/apps，可用则从各应用 REST 接口拉取数据
   2) Store.all() 对已接入集合返回后端缓存，页面代码无需改动
   3) Store.save()/API.save() 写回对应应用的 POST/PUT 接口
   4) 接口不可用时自动退回本地演示数据；?offline=1 可强制本地模式

   新增应用接入：在 ADAPTERS 里加一条 { app, path, from, to } 即可
   ========================================================================== */
(function () {
  var API_ROOT = "/apps/";
  var adapters = {};
  var cache = {};
  var hydrated = {};
  var failed = {};
  var online = null;
  var forceOffline = /[?&]offline=1(&|$)/.test(location.search);

  /* ---------------- 基础转换 ---------------- */
  function s(v) { return v == null ? "" : String(v); }
  function n(v) { var x = Number(v); return isNaN(x) ? 0 : x; }
  function b(v) { return v === true || v === 1 || v === "1" || v === "true"; }
  function d(v) { return v ? s(v).slice(0, 10) : ""; }
  function boolNum(v) { return v === true || v === "true" ? 1 : 0; }

  function stFrom(v) {
    return v === "doing" ? "进行中" : v === "done" ? "已完成" : "待办";
  }
  function stTo(v) {
    return v === "进行中" ? "doing" : v === "已完成" ? "done" : "todo";
  }
  function repFrom(v) {
    return v === "yearly" ? "每年" : v === "monthly" ? "每月" : "不重复";
  }
  function repTo(v) {
    return v === "每年" ? "yearly" : v === "每月" ? "monthly" : "none";
  }

  /* ---------------- 日期与菜谱文本工具 ---------------- */
  function parseD(str) {
    var p = String(str || "").slice(0, 10).split("-");
    if (p.length !== 3) return null;
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    return isNaN(d.getTime()) ? null : d;
  }
  function fmtD(dt) {
    var p = function (n) { return String(n).padStart(2, "0"); };
    return dt.getFullYear() + "-" + p(dt.getMonth() + 1) + "-" + p(dt.getDate());
  }
  function addDaysStr(str, n) {
    var dt = parseD(str);
    if (!dt) return "";
    dt.setDate(dt.getDate() + Number(n || 0));
    return fmtD(dt);
  }
  function mondayOf(str) {
    var dt = parseD(str);
    if (!dt) return "";
    dt.setDate(dt.getDate() - ((dt.getDay() + 6) % 7));
    return fmtD(dt);
  }
  function daysBetween(a, b) {
    var da = parseD(a), db = parseD(b);
    if (!da || !db) return 0;
    return Math.round((db - da) / 86400000);
  }
  function parseIngredients(text) {
    return String(text || "").split(/\r?\n/).map(function (line) {
      line = line.trim();
      if (!line) return null;
      var m = /^(.+?)\s+([\d.]+)\s*(.*)$/.exec(line);
      return m ? { name: m[1], qty: Number(m[2]), unit: m[3] || "" } : { name: line, qty: "", unit: "" };
    }).filter(Boolean);
  }
  function serializeIngredients(list) {
    return (list || []).map(function (x) {
      return [x.name, x.qty, x.unit].filter(function (v) { return v !== "" && v != null; }).join(" ");
    }).join("\n");
  }
  function parseSteps(text) {
    return String(text || "").split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
  }
  /* 后端可能存「晚餐」也可能存「晚」，统一成前端的一字餐次 */
  function mealFrom(v) {
    var map = { "早餐": "早", "午饭": "午", "午餐": "午", "晚饭": "晚", "晚餐": "晚" };
    var raw = s(v);
    return map[raw] || raw || "晚";
  }

  /* ---------------- 适配器注册 ---------------- */
  function reg(key, cfg) {
    cfg.key = key;
    cfg.base = API_ROOT + cfg.app + "/api";
    adapters[key] = cfg;
  }

  reg("tasks", {
    app: "tasks", path: "/tasks",
    from: function (r) {
      var note = s(r.notes);
      var m = /\[auto:([^\]]+)\]/.exec(note);
      return {
        id: s(r.id), title: s(r.title), assignee: s(r.assignee),
        priority: s(r.priority) || "中", status: stFrom(r.status),
        due: d(r.due_date), note: m ? note.replace(m[0], "").trim() : note,
        autoKey: m ? m[1] : ""
      };
    },
    to: function (r) {
      var note = s(r.note);
      if (r.autoKey) note = (note ? note + "\n" : "") + "[auto:" + r.autoKey + "]";
      return {
        title: s(r.title), assignee: s(r.assignee), status: stTo(r.status),
        priority: s(r.priority) || "中", due_date: s(r.due), notes: note
      };
    }
  });

  reg("events", {
    app: "calendar", path: "/events",
    from: function (r) {
      return {
        id: s(r.id), title: s(r.title), type: s(r.category) || "其他",
        date: d(r.date), cycle: repFrom(r.repeat), note: s(r.notes)
      };
    },
    to: function (r) {
      return {
        title: s(r.title), date: s(r.date), category: s(r.type) || "其他",
        notes: s(r.note), repeat: repTo(r.cycle)
      };
    }
  });

  reg("ledger", {
    app: "ledger", path: "/txns",
    from: function (r) {
      return {
        id: s(r.id), date: d(r.date), type: s(r.type) || "支出",
        cat: s(r.category) || "其他", account: s(r.account),
        amount: n(r.amount), note: s(r.note)
      };
    },
    to: function (r) {
      return {
        date: s(r.date), type: s(r.type) || "支出", category: s(r.cat) || "其他",
        account: s(r.account), amount: n(r.amount), note: s(r.note)
      };
    }
  });

  reg("board", {
    app: "board", path: "/posts",
    from: function (r) {
      return {
        id: s(r.id), title: s(r.title), content: s(r.content), author: s(r.author),
        tag: s(r.tag) || "公告", pinned: b(r.pinned), createdAt: d(r.created_at)
      };
    },
    to: function (r) {
      return {
        title: s(r.title), content: s(r.content), author: s(r.author),
        tag: s(r.tag) || "公告", pinned: !!r.pinned
      };
    }
  });

  reg("subs", {
    app: "subs", path: "/subs",
    from: function (r) {
      return {
        id: s(r.id), name: s(r.name), amount: n(r.amount), cycle: s(r.cycle) || "月",
        next: d(r.next_date), remindDays: n(r.remind_days),
        cat: s(r.category) || "其他", note: s(r.notes)
      };
    },
    to: function (r) {
      return {
        name: s(r.name), category: s(r.cat) || "其他", amount: n(r.amount),
        cycle: s(r.cycle) || "月", next_date: s(r.next),
        remind_days: n(r.remindDays), notes: s(r.note)
      };
    }
  });

  reg("contacts", {
    app: "contacts", path: "/contacts",
    from: function (r) {
      return {
        id: s(r.id), name: s(r.name), relation: s(r.relation), phone: s(r.phone),
        wechat: s(r.wechat), email: s(r.email), org: s(r.organization),
        address: s(r.address), note: s(r.notes),
        emergency: s(r.category) === "紧急联系人"
      };
    },
    to: function (r) {
      return {
        name: s(r.name), category: r.emergency ? "紧急联系人" : "其他",
        relation: s(r.relation), phone: s(r.phone), wechat: s(r.wechat),
        email: s(r.email), organization: s(r.org), address: s(r.address),
        notes: s(r.note)
      };
    }
  });

  reg("certs", {
    app: "certs", path: "/certs",
    from: function (r) {
      return {
        id: s(r.id), holder: s(r.holder), name: s(r.name), number: s(r.number),
        authority: s(r.issuer), issue: d(r.issue_date), expire: d(r.expire_date),
        note: s(r.notes)
      };
    },
    to: function (r) {
      return {
        name: s(r.name), holder: s(r.holder), number: s(r.number),
        issuer: s(r.authority), issue_date: s(r.issue), expire_date: s(r.expire),
        category: "其他", remind_days: 90, notes: s(r.note)
      };
    }
  });

  reg("insurance", {
    app: "insurance", path: "/policies",
    from: function (r) {
      return {
        id: s(r.id), name: s(r.name), company: s(r.company),
        policyNo: s(r.policy_no), type: s(r.category) || "其他",
        premium: n(r.premium), start: d(r.start_date), end: d(r.end_date),
        remindDays: n(r.remind_days), note: s(r.notes)
      };
    },
    to: function (r) {
      return {
        name: s(r.name), category: s(r.type) || "其他", company: s(r.company),
        policy_no: s(r.policyNo), premium: n(r.premium),
        start_date: s(r.start), end_date: s(r.end),
        remind_days: n(r.remindDays), notes: s(r.note)
      };
    }
  });

  reg("assets", {
    app: "assets", path: "/assets",
    from: function (r) {
      return {
        id: s(r.id), name: s(r.name), cat: s(r.category) || "其他",
        place: s(r.location), buyDate: d(r.purchase_date), price: n(r.price),
        warrantyMonths: n(r.warranty_months), expire: d(r.warranty_expire),
        serial: s(r.sn), note: s(r.notes)
      };
    },
    to: function (r) {
      return {
        name: s(r.name), category: s(r.cat) || "其他", location: s(r.place),
        purchase_date: s(r.buyDate), price: n(r.price),
        warranty_months: n(r.warrantyMonths), warranty_expire: s(r.expire),
        sn: s(r.serial), notes: s(r.note)
      };
    }
  });

  reg("repairs", {
    app: "repair", path: "/repairs",
    from: function (r) {
      return {
        id: s(r.id), place: s(r.location) || s(r.title), cat: s(r.category) || "其他",
        date: d(r.date), cost: n(r.cost), status: s(r.status) || "已完成",
        nextCheck: d(r.next_check), note: s(r.notes)
      };
    },
    to: function (r) {
      return {
        title: s(r.place) || "维修", location: s(r.place), category: s(r.cat) || "其他",
        date: s(r.date), cost: n(r.cost), status: s(r.status) || "已完成",
        next_check: s(r.nextCheck), notes: s(r.note)
      };
    }
  });

  reg("medkit", {
    app: "medkit", path: "/medicines",
    from: function (r) {
      return {
        id: s(r.id), name: s(r.name), cat: s(r.category) || "其他", spec: s(r.spec),
        qty: n(r.quantity), unit: s(r.unit) || "盒", place: s(r.location),
        expire: d(r.expiry), usage: s(r.usage), note: s(r.notes)
      };
    },
    to: function (r) {
      return {
        name: s(r.name), category: s(r.cat) || "其他", spec: s(r.spec),
        quantity: n(r.qty), unit: s(r.unit) || "盒", expiry: s(r.expire),
        location: s(r.place), usage: s(r.usage), notes: s(r.note)
      };
    }
  });

  reg("health", {
    app: "health", path: "/records",
    from: function (r) {
      return {
        id: s(r.id), member: s(r.member), date: d(r.date), type: s(r.type) || "其他",
        item: s(r.item), value: s(r.value), unit: s(r.unit), note: s(r.notes)
      };
    },
    to: function (r) {
      return {
        member: s(r.member), type: s(r.type) || "其他", date: s(r.date),
        item: s(r.item), value: s(r.value), unit: s(r.unit), notes: s(r.note)
      };
    }
  });

  reg("homeenv", {
    app: "homeenv", path: "/records",
    from: function (r) {
      return {
        id: s(r.id), room: s(r.room), date: d(r.recorded_at),
        temp: n(r.temperature), humidity: n(r.humidity),
        pm25: n(r.pm25), co2: n(r.co2)
      };
    },
    to: function (r) {
      return {
        room: s(r.room), recorded_at: (s(r.date) || d(new Date().toISOString())) + " 12:00:00",
        temperature: n(r.temp), humidity: n(r.humidity),
        pm25: n(r.pm25), co2: n(r.co2), notes: ""
      };
    }
  });

  reg("books", {
    app: "books", path: "/books",
    from: function (r) {
      return {
        id: s(r.id), title: s(r.title), author: s(r.author),
        cat: s(r.category) || "其他", publisher: s(r.publisher),
        pubDate: s(r.publish_date), year: n(r.year), isbn: s(r.isbn),
        status: s(r.status) || "想读", borrowed: s(r.borrow_status) || "在库",
        rating: n(r.rating), note: s(r.notes)
      };
    },
    to: function (r) {
      return {
        title: s(r.title), author: s(r.author), category: s(r.cat) || "其他",
        publisher: s(r.publisher), publish_date: s(r.pubDate), year: n(r.year),
        isbn: s(r.isbn), status: s(r.status) || "想读",
        borrow_status: s(r.borrowed) || "在库", rating: n(r.rating), notes: s(r.note)
      };
    }
  });

  reg("films", {
    app: "films", path: "/films",
    from: function (r) {
      return {
        id: s(r.id), title: s(r.title), type: s(r.ftype) || "电影",
        platform: s(r.platform) || "其他", status: s(r.status) || "想看",
        rating: n(r.rating), year: n(r.year),
        season: n(r.seasons) || "", episode: n(r.episode) || "", note: s(r.notes)
      };
    },
    to: function (r) {
      return {
        title: s(r.title), ftype: s(r.type) || "电影", platform: s(r.platform) || "其他",
        status: s(r.status) || "想看", rating: n(r.rating), seasons: n(r.season),
        episode: n(r.episode), year: n(r.year), notes: s(r.note)
      };
    }
  });

  reg("vaultItems", {
    app: "vault", path: "/secrets",
    from: function (r) {
      return {
        id: s(r.id), name: s(r.title), cat: s(r.category) || "其他",
        account: s(r.username), password: s(r.password), url: s(r.url), note: s(r.notes)
      };
    },
    to: function (r) {
      return {
        title: s(r.name), category: s(r.cat) || "其他", username: s(r.account),
        password: s(r.password), url: s(r.url), notes: s(r.note)
      };
    }
  });

  reg("wikiPages", {
    app: "wiki", path: "/pages",
    from: function (r) {
      return {
        id: s(r.id), title: s(r.title), cat: s(r.category) || "未分类",
        tags: s(r.tags), updatedAt: d(r.updated_at), content: s(r.content)
      };
    },
    to: function (r) {
      return {
        title: s(r.title), category: s(r.cat) || "未分类",
        tags: s(r.tags), content: s(r.content)
      };
    }
  });

  reg("docs", {
    app: "docs", path: "/documents",
    from: function (r) {
      return {
        id: s(r.id), title: s(r.title), cat: s(r.category) || "其他",
        date: d(r.doc_date), expire: "", note: s(r.description), files: []
      };
    },
    to: function (r) {
      return {
        title: s(r.title), category: s(r.cat) || "其他",
        description: s(r.note), doc_date: s(r.date)
      };
    }
  });

  /* 购物清单与冰箱库存共用 /items，用 location 区分 */
  reg("shopping", {
    app: "pantry", path: "/items", query: "?location=shopping",
    from: function (r) {
      return {
        id: s(r.id), name: s(r.name), qty: n(r.quantity), unit: s(r.unit),
        cat: s(r.category) || "其他", done: b(r.checked)
      };
    },
    to: function (r) {
      return {
        name: s(r.name), category: s(r.cat) || "其他", location: "shopping",
        quantity: n(r.qty), unit: s(r.unit), expiry: null,
        checked: !!r.done, note: ""
      };
    }
  });

  reg("stock", {
    app: "pantry", path: "/items", query: "?location=fridge",
    from: function (r) {
      return {
        id: s(r.id), name: s(r.name), qty: n(r.quantity), unit: s(r.unit),
        cat: s(r.category) || "其他", expire: d(r.expiry)
      };
    },
    to: function (r) {
      return {
        name: s(r.name), category: s(r.cat) || "其他", location: "fridge",
        quantity: n(r.qty), unit: s(r.unit), expiry: s(r.expire),
        checked: false, note: ""
      };
    }
  });

  /* 服药计划与打卡；打卡后端无 PUT，更新时删旧建新 */
  reg("medPlans", {
    app: "meds", path: "/plans",
    from: function (r) {
      var times = [];
      try { times = JSON.parse(r.time_slots || "[]"); } catch (e) { times = null; }
      if (!Array.isArray(times)) times = s(r.time_slots).split(/[,，\s]+/).filter(Boolean);
      return {
        id: s(r.id), member: s(r.member), name: s(r.medicine), dosage: s(r.dosage),
        times: times, start: d(r.start_date), end: d(r.end_date), note: s(r.notes)
      };
    },
    to: function (r) {
      var times = (r.times || []).slice().sort();
      return {
        member: s(r.member), medicine: s(r.name), dosage: s(r.dosage),
        frequency: times.length + " 次/日", time_slots: JSON.stringify(times),
        start_date: s(r.start), end_date: s(r.end), active: true, notes: s(r.note)
      };
    }
  });

  reg("medLogs", {
    app: "meds", path: "/logs", recreateOnUpdate: true,
    from: function (r) {
      var note = s(r.note);
      return {
        id: s(r.id), planId: s(r.plan_id), date: d(r.scheduled_date), time: s(r.scheduled_time),
        status: b(r.taken) ? "已服" : (/\[miss\]/.test(note) ? "漏服" : "待服")
      };
    },
    to: function (r) {
      return {
        plan_id: n(r.planId), scheduled_date: s(r.date), scheduled_time: s(r.time),
        taken: r.status === "已服", note: r.status === "漏服" ? "[miss]" : ""
      };
    }
  });

  /* 孩子档案：后端 children 默认返回「名字 + 记录数」，?full=1 才返回完整档案 */
  reg("children", {
    app: "growth", path: "/children", query: "?full=1",
    from: function (r) {
      return {
        id: s(r.id), name: s(r.name), birth: d(r.birthday),
        gender: s(r.gender), note: s(r.notes)
      };
    },
    to: function (r) {
      return {
        name: s(r.name), birthday: s(r.birth),
        gender: s(r.gender), notes: s(r.note)
      };
    }
  });

  /* 成长记录：后端按孩子名字关联，这里换成前端的孩子 id */
  reg("growthRecords", {
    app: "growth", path: "/records",
    load: function (a) {
      return request("GET", a.base + "/children?full=1").then(function (children) {
        var map = {};
        (children || []).forEach(function (c) { map[s(c.name)] = s(c.id); });
        return request("GET", a.base + "/records").then(function (rows) {
          return (rows || []).map(function (r) {
            return Object.assign({}, r, { _child_id: map[s(r.child)] || "" });
          });
        });
      });
    },
    from: function (r) {
      var raw = s(r.value);
      var m = /^([\d.]+)\s*(.*)$/.exec(raw);
      var childId = s(r._child_id);
      /* 列表加载时会注入 _child_id；新增/编辑返回的单条记录按名字回查 */
      if (!childId && r.child) {
        (window.Sync ? Sync.rows("children") : []).forEach(function (c) {
          if (String(c.name) === String(r.child)) childId = s(c.id);
        });
      }
      return {
        id: s(r.id), childId: childId, date: d(r.date),
        type: s(r.category) || "里程碑", title: s(r.title),
        value: m ? m[1] : raw, unit: m ? m[2] : "", note: s(r.notes)
      };
    },
    to: function (r) {
      var childName = "";
      (window.Sync ? Sync.rows("children") : []).forEach(function (c) {
        if (String(c.id) === String(r.childId)) childName = c.name;
      });
      return {
        child: childName, date: s(r.date), category: s(r.type) || "里程碑",
        value: s(r.value) + s(r.unit), title: s(r.title), notes: s(r.note)
      };
    }
  });

  /* 宠物档案与照护记录 */
  reg("pets", {
    app: "pets", path: "/pets",
    from: function (r) {
      return {
        id: s(r.id), name: s(r.name), species: s(r.species) || "其他",
        breed: s(r.breed), birth: d(r.birthday), gender: s(r.gender),
        weight: r.weight === "" || r.weight == null ? "" : n(r.weight),
        chip: s(r.microchip), clinic: s(r.vet), note: s(r.notes)
      };
    },
    to: function (r) {
      return {
        name: s(r.name), species: s(r.species) || "其他", breed: s(r.breed),
        birthday: s(r.birth), gender: s(r.gender), weight: s(r.weight),
        microchip: s(r.chip), vet: s(r.clinic), notes: s(r.note)
      };
    }
  });

  reg("petRecords", {
    app: "pets", path: "/pets",
    load: function (a) {
      return request("GET", a.base + "/pets").then(function (pets) {
        return Promise.all((pets || []).map(function (p) {
          return request("GET", a.base + "/pets/" + p.id + "/care").then(function (rows) {
            return (rows || []).map(function (r) {
              return Object.assign({}, r, { pet_id: r.pet_id || p.id });
            });
          });
        })).then(function (lists) { return Array.prototype.concat.apply([], lists); });
      });
    },
    createPath: function (r) { return "/pets/" + r.petId + "/care"; },
    removePath: function (id) { return "/care/" + encodeURIComponent(id); },
    from: function (r) {
      return { id: s(r.id), petId: s(r.pet_id), date: d(r.date), type: s(r.ctype) || "其他", note: s(r.note) };
    },
    to: function (r) { return { date: s(r.date), ctype: s(r.type) || "其他", note: s(r.note) }; }
  });

  /* 绿植档案与养护记录 */
  reg("plants", {
    app: "plants", path: "/plants",
    from: function (r) {
      return {
        id: s(r.id), name: s(r.name), variety: s(r.species), place: s(r.location),
        startDate: d(r.acquired_date), waterCycle: n(r.water_interval),
        fertCycle: n(r.fertilize_interval), lastWater: d(r.last_water),
        lastFert: d(r.last_fertilize), note: s(r.notes)
      };
    },
    to: function (r) {
      return {
        name: s(r.name), species: s(r.variety), location: s(r.place),
        acquired_date: s(r.startDate), water_interval: n(r.waterCycle),
        fertilize_interval: n(r.fertCycle), last_water: s(r.lastWater),
        last_fertilize: s(r.lastFert), notes: s(r.note)
      };
    }
  });

  reg("plantLogs", {
    app: "plants", path: "/plants",
    load: function (a) {
      return request("GET", a.base + "/plants").then(function (plants) {
        return Promise.all((plants || []).map(function (p) {
          return request("GET", a.base + "/plants/" + p.id + "/care").then(function (rows) {
            return (rows || []).map(function (r) {
              return Object.assign({}, r, { plant_id: r.plant_id || p.id });
            });
          });
        })).then(function (lists) { return Array.prototype.concat.apply([], lists); });
      });
    },
    createPath: function (r) { return "/plants/" + r.plantId + "/care"; },
    removePath: function (id) { return "/care/" + encodeURIComponent(id); },
    from: function (r) {
      return { id: s(r.id), plantId: s(r.plant_id), date: d(r.date), type: s(r.ctype) || "其他", note: s(r.note) };
    },
    to: function (r) { return { date: s(r.date), ctype: s(r.type) || "其他", note: s(r.note) }; }
  });

  /* 车辆：后端只有 name/note，用 note 存车牌与车型 */
  reg("cars", {
    app: "carlog", path: "/vehicles",
    from: function (r) {
      var meta = {};
      try { meta = JSON.parse(r.note || "{}"); } catch (e) { meta = { model: s(r.note) }; }
      return { id: s(r.id), name: s(r.name), plate: s(meta.plate), model: s(meta.model) };
    },
    to: function (r) {
      return {
        name: s(r.name),
        note: JSON.stringify({ plate: s(r.plate), model: s(r.model) })
      };
    }
  });

  reg("carRecords", {
    app: "carlog", path: "/records",
    from: function (r) {
      return {
        id: s(r.id), carId: s(r.vehicle_id), date: d(r.date), mileage: n(r.mileage),
        items: s(r.item), cost: n(r.cost), nextMileage: n(r.next_mileage),
        nextDate: d(r.next_date), note: s(r.note)
      };
    },
    to: function (r) {
      return {
        vehicle_id: n(r.carId), date: s(r.date), mileage: n(r.mileage),
        item: s(r.items), cost: n(r.cost), next_mileage: n(r.nextMileage),
        next_date: s(r.nextDate), note: s(r.note)
      };
    }
  });

  /* 菜谱：后端以「每行一条」文本存食材与步骤 */
  reg("recipes", {
    app: "recipes", path: "/recipes",
    from: function (r) {
      return {
        id: s(r.id), name: s(r.name), cat: s(r.category) || "其他",
        time: n(r.time_min), servings: n(r.servings),
        ingredients: parseIngredients(r.ingredients), steps: parseSteps(r.steps),
        tip: s(r.notes)
      };
    },
    to: function (r) {
      return {
        name: s(r.name), category: s(r.cat) || "其他", description: "",
        ingredients: serializeIngredients(r.ingredients),
        steps: (r.steps || []).join("\n"),
        servings: n(r.servings), time_min: n(r.time), notes: s(r.tip)
      };
    }
  });

  /* 每周菜单：按 weekStart + day 换算成具体日期 */
  reg("menu", {
    app: "menu", path: "/plans",
    from: function (r) {
      var date = d(r.date);
      var dt = parseD(date);
      return {
        id: s(r.id), weekStart: mondayOf(date),
        day: dt ? (dt.getDay() + 6) % 7 : 0,
        meal: mealFrom(r.meal_type),
        recipeId: r.recipe_id == null ? "" : s(r.recipe_id),
        text: s(r.note)
      };
    },
    to: function (r) {
      return {
        date: addDaysStr(r.weekStart, n(r.day)),
        meal_type: s(r.meal) || "晚",
        recipe_id: r.recipeId ? n(r.recipeId) : null,
        note: s(r.text)
      };
    }
  });

  /* 旅行：行程、游记、足迹 */
  reg("trips", {
    app: "travel", path: "/trips",
    from: function (r) {
      return {
        id: s(r.id), name: s(r.name), dest: s(r.destination),
        start: d(r.start_date), end: d(r.end_date),
        budget: n(r.budget), currency: s(r.currency) || "CNY", note: s(r.notes)
      };
    },
    to: function (r) {
      return {
        name: s(r.name), destination: s(r.dest), start_date: s(r.start),
        end_date: s(r.end), budget: n(r.budget), currency: s(r.currency) || "CNY",
        notes: s(r.note)
      };
    }
  });

  reg("tripNotes", {
    app: "travel", path: "/trips", recreateOnUpdate: true,
    load: function (a) {
      return request("GET", a.base + "/trips").then(function (trips) {
        return Promise.all((trips || []).map(function (t) {
          return request("GET", a.base + "/trips/" + t.id + "/logs").then(function (rows) {
            return (rows || []).map(function (r) {
              return Object.assign({}, r, { _trip_start: d(t.start_date) });
            });
          });
        })).then(function (lists) { return Array.prototype.concat.apply([], lists); });
      });
    },
    createPath: function (r) { return "/trips/" + r.tripId + "/logs"; },
    removePath: function (id) { return "/logs/" + encodeURIComponent(id); },
    from: function (r) {
      var day = n(r.day) || 1;
      return {
        id: s(r.id), tripId: s(r.trip_id),
        date: r._trip_start ? addDaysStr(r._trip_start, day - 1) : "",
        title: s(r.title), content: s(r.content)
      };
    },
    to: function (r) {
      var start = "";
      (window.Sync ? Sync.rows("trips") : []).forEach(function (t) {
        if (String(t.id) === String(r.tripId)) start = t.start;
      });
      return {
        day: start ? Math.max(1, daysBetween(start, r.date) + 1) : 1,
        title: s(r.title), content: s(r.content)
      };
    }
  });

  reg("footprints", {
    app: "travel", path: "/visits",
    from: function (r) {
      return {
        id: s(r.id), province: s(r.province), city: s(r.city),
        district: s(r.district), town: s(r.town),
        date: d(r.arrival), note: s(r.note)
      };
    },
    to: function (r) {
      return {
        province: s(r.province), city: s(r.city), district: s(r.district),
        town: s(r.town), arrival: s(r.date), color: "", note: s(r.note)
      };
    }
  });

  /* 能耗：后端按「水 / 电 / 燃气」逐条记录，前端按月汇总成一行 */
  function groupEnergy(records) {
    var map = {};
    (records || []).forEach(function (r) {
      var month = d(r.record_date).slice(0, 7);
      if (!month) return;
      if (!map[month]) {
        map[month] = {
          id: "en-" + month, month: month,
          water: 0, waterFee: 0, electric: 0, electricFee: 0, gas: 0, gasFee: 0,
          _ids: { water: [], electric: [], gas: [] }
        };
      }
      var row = map[month];
      var cat = s(r.category);
      if (cat === "水") {
        row.water += n(r.usage); row.waterFee += n(r.cost); row._ids.water.push(s(r.id));
      } else if (cat === "电") {
        row.electric += n(r.usage); row.electricFee += n(r.cost); row._ids.electric.push(s(r.id));
      } else if (cat === "燃气") {
        row.gas += n(r.usage); row.gasFee += n(r.cost); row._ids.gas.push(s(r.id));
      }
    });
    return Object.keys(map).sort().map(function (k) { return map[k]; });
  }

  reg("energy", {
    app: "energy", path: "/records",
    load: function (a) {
      return request("GET", a.base + "/records").then(groupEnergy);
    },
    from: function (r) { return r; },
    /* 一个月可能对应 0~3 条后端记录：逐项 PUT/POST，归零则 DELETE */
    saveRemote: function (row) {
      var base = adapters.energy.base;
      var month = s(row.month);
      var cur = null;
      Sync.rows("energy").forEach(function (x) { if (String(x.id) === String(row.id)) cur = x; });
      if (!cur) Sync.rows("energy").forEach(function (x) { if (x.month === month) cur = x; });
      var ids = cur && cur._ids ? JSON.parse(JSON.stringify(cur._ids)) : { water: [], electric: [], gas: [] };
      var tasks = [];

      /* 编辑时改了月份：先把旧月份的记录清掉 */
      if (cur && cur.month !== month) {
        Object.keys(ids).forEach(function (k) {
          ids[k].forEach(function (id) { tasks.push(request("DELETE", base + "/records/" + id).catch(function () {})); });
          ids[k] = [];
        });
      }

      var specs = [
        { key: "water", cat: "水", unit: "吨", usage: n(row.water), cost: n(row.waterFee) },
        { key: "electric", cat: "电", unit: "度", usage: n(row.electric), cost: n(row.electricFee) },
        { key: "gas", cat: "燃气", unit: "立方米", usage: n(row.gas), cost: n(row.gasFee) }
      ];

      specs.forEach(function (sp) {
        var old = (ids[sp.key] || []).slice();
        if (sp.usage === 0 && sp.cost === 0) {
          old.forEach(function (id) { tasks.push(request("DELETE", base + "/records/" + id).catch(function () {})); });
          return;
        }
        var payload = {
          record_date: month + "-01", category: sp.cat,
          usage: sp.usage, unit: sp.unit, cost: sp.cost, notes: ""
        };
        if (old.length) {
          tasks.push(request("PUT", base + "/records/" + old[0], payload).catch(function () {
            return request("POST", base + "/records", payload);
          }));
          old.slice(1).forEach(function (id) {
            tasks.push(request("DELETE", base + "/records/" + id).catch(function () {}));
          });
        } else {
          tasks.push(request("POST", base + "/records", payload));
        }
      });

      return Promise.all(tasks).then(function () {
        return request("GET", base + "/records");
      }).then(function (records) {
        var list = groupEnergy(records);
        Sync.setAll("energy", list);
        var hit = null;
        list.forEach(function (x) { if (x.month === month) hit = x; });
        return hit;
      });
    },
    removeRemote: function (id) {
      var base = adapters.energy.base;
      var hit = null;
      Sync.rows("energy").forEach(function (x) { if (String(x.id) === String(id)) hit = x; });
      var ids = (hit && hit._ids) || {};
      var tasks = [];
      Object.keys(ids).forEach(function (k) {
        ids[k].forEach(function (rid) {
          tasks.push(request("DELETE", base + "/records/" + rid).catch(function () {}));
        });
      });
      return Promise.all(tasks).then(function () {
        return request("GET", base + "/records");
      }).then(function (records) {
        Sync.setAll("energy", groupEnergy(records));
        return { ok: true, id: id };
      });
    }
  });

  /* 相册与照片：媒体文件经后端 /media、/thumbs 提供 */
  var ALBUM_MEDIA = "/apps/album/api/media/";
  var ALBUM_THUMB = "/apps/album/api/thumbs/";

  reg("albums", {
    app: "album", path: "/albums",
    from: function (r) {
      var cover = "";
      if (r.cover_thumb) cover = ALBUM_THUMB + r.cover_thumb;
      else if (r.cover_media) cover = ALBUM_MEDIA + r.cover_media;
      return {
        id: s(r.id), name: s(r.name), desc: s(r.description),
        note: s(r.notes), cover: cover
      };
    },
    to: function (r) {
      return { name: s(r.name), description: s(r.desc), notes: s(r.note) };
    }
  });

  reg("photos", {
    app: "album", path: "/photos",
    from: function (r) {
      return {
        id: s(r.id), albumId: r.album_id == null ? "" : s(r.album_id),
        title: s(r.title), desc: s(r.description), note: s(r.notes),
        takenAt: d(r.taken_at), place: s(r.location), device: s(r.camera),
        people: s(r.people),
        src: r.filename ? ALBUM_MEDIA + r.filename : "",
        thumb: r.thumb ? ALBUM_THUMB + r.thumb : ""
      };
    },
    to: function (r) {
      return {
        title: s(r.title), description: s(r.desc), notes: s(r.note),
        location: s(r.place), camera: s(r.device), people: s(r.people),
        album_id: r.albumId ? n(r.albumId) : null,
        taken_at: r.takenAt ? s(r.takenAt) + "T00:00:00" : null
      };
    }
  });

  /* 家庭运营通用后端：家务/账单/预算/维保/仓库/借出/设备/快递/学习/应急
     这些集合由同一个 household-api 承载，行数据按原样存取，无需字段转换 */
  var HOUSEHOLD_COLLECTIONS = [
    "chores", "choreLogs", "bills", "budgets", "goals", "upkeep",
    "warehouses", "shelves", "storeBoxes", "storeItems",
    "lendings", "devices", "parcels", "visitors",
    "courses", "homework", "readings",
    "emergencyContacts", "shutoffs", "safetyGuides"
  ];
  HOUSEHOLD_COLLECTIONS.forEach(function (key) {
    reg(key, {
      app: "household", path: "/items/" + key,
      from: function (r) {
        var row = Object.assign({}, r);
        row.id = s(r.id);
        return row;
      },
      to: function (r) {
        var out = Object.assign({}, r);
        delete out.id;
        return out;
      }
    });
  });

  /* ---------------- 网络请求 ---------------- */
  function request(method, url, body) {
    var opt = { method: method, headers: {} };
    if (body !== undefined) {
      opt.headers["Content-Type"] = "application/json";
      opt.body = JSON.stringify(body);
    }
    var timer;
    var timeout = new Promise(function (_, reject) {
      timer = setTimeout(function () { reject(new Error("请求超时")); }, 8000);
    });
    return Promise.race([
      fetch(url, opt).then(function (res) {
        return res.text().then(function (txt) {
          var data = null;
          try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = null; }
          if (!res.ok) throw new Error((data && (data.error || data.message)) || ("HTTP " + res.status));
          return data;
        });
      }),
      timeout
    ]).then(function (data) {
      clearTimeout(timer);
      return data;
    }, function (err) {
      clearTimeout(timer);
      throw err;
    });
  }

  function endpoint(key, id) {
    var a = adapters[key];
    return a.base + a.path + (id == null ? "" : "/" + encodeURIComponent(id));
  }

  function listEndpoint(key) {
    var a = adapters[key];
    return a.base + a.path + (a.query || "");
  }

  function isLocalId(id) { return !/^\d+$/.test(String(id || "")); }

  function listClone(key) {
    return JSON.parse(JSON.stringify(cache[key] || []));
  }

  function putCache(key, rows) {
    cache[key] = rows;
    hydrated[key] = true;
  }

  function replaceRow(key, oldId, row) {
    var rows = cache[key] || (cache[key] = []);
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i].id) === String(oldId)) {
        rows[i] = row;
        return;
      }
    }
    rows.push(row);
  }

  /* ---------------- 对外接口 ---------------- */
  var Sync = {
    has: function (key) { return !!adapters[key]; },
    isRemote: function (key) {
      return !!adapters[key] && online === true && !failed[key] && hydrated[key] === true;
    },
    rows: function (key) { return cache[key] || (cache[key] = []); },
    mode: function () { return online === true ? "remote" : online === false ? "local" : "pending"; },

    /* 相册上传走 multipart，不能复用 JSON request */
    albumUpload: function (albumId, files) {
      var fd = new FormData();
      if (albumId) fd.append("album_id", albumId);
      for (var i = 0; i < files.length; i++) fd.append("files", files[i]);
      return fetch(API_ROOT + "album/api/photos/upload", { method: "POST", body: fd }).then(function (res) {
        return res.text().then(function (txt) {
          var data = null;
          try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = null; }
          if (!res.ok) throw new Error((data && data.error) || ("HTTP " + res.status));
          return data || {};
        });
      });
    },
    albumUpdatePhoto: function (id, patch) {
      return request("PUT", API_ROOT + "album/api/photos/" + encodeURIComponent(id), patch);
    },

    /* 启动时调用：探测后端并拉取所有已接入集合 */
    hydrate: function () {
      if (forceOffline) { online = false; return Promise.resolve(false); }
      return request("GET", "/portal-api/apps").then(function () {
        online = true;
        var keys = Object.keys(adapters);
        return Promise.all(keys.map(function (key) {
          var a = adapters[key];
          var task = a.load ? a.load(a) : request("GET", listEndpoint(key));
          return task.then(function (rows) {
            putCache(key, (Array.isArray(rows) ? rows : []).map(a.from));
          }).catch(function () {
            failed[key] = true;
          });
        })).then(function () { return true; });
      }).catch(function () {
        online = false;
        return false;
      });
    },

    /* 供 API.list 使用：重新拉取单个集合 */
    fetchList: function (key) {
      var a = adapters[key];
      var task = a.load ? a.load(a) : request("GET", listEndpoint(key));
      return task.then(function (rows) {
        putCache(key, (Array.isArray(rows) ? rows : []).map(a.from));
        return listClone(key);
      });
    },

    /* 供 API.save 使用：等待写回结果 */
    writeAsync: function (key, row) {
      var a = adapters[key];
      if (a.saveRemote) return a.saveRemote(row);
      var isNew = isLocalId(row.id);
      var payload = a.to(row);

      /* 后端没有更新接口时：删旧记录再新建 */
      if (!isNew && a.recreateOnUpdate) {
        var oldUrl = a.base + (a.removePath ? a.removePath(row.id) : a.path + "/" + encodeURIComponent(row.id));
        return request("DELETE", oldUrl).catch(function () { return null; })
          .then(function () { return request("POST", a.base + (a.createPath ? a.createPath(row) : a.path), payload); })
          .then(function (saved) {
            var mapped = a.from(saved || {});
            replaceRow(key, row.id, mapped);
            return mapped;
          });
      }

      var url = isNew
        ? a.base + (a.createPath ? a.createPath(row) : a.path)
        : a.base + (a.updatePath ? a.updatePath(row) : a.path + "/" + encodeURIComponent(row.id));
      return request(isNew ? "POST" : "PUT", url, payload).then(function (saved) {
        var mapped = a.from(saved || {});
        replaceRow(key, row.id, mapped);
        return mapped;
      });
    },

    /* 供 Store.save 使用：先更新缓存，再后台写回 */
    save: function (key, row) {
      var rows = cache[key] || (cache[key] = []);
      if (isLocalId(row.id)) {
        row.id = Store.uid(key.slice(0, 3));
        rows.push(row);
      } else {
        var hit = false;
        for (var i = 0; i < rows.length; i++) {
          if (String(rows[i].id) === String(row.id)) {
            rows[i] = Object.assign({}, rows[i], row);
            hit = true;
            break;
          }
        }
        if (!hit) rows.push(row);
        else row = rows[i];
      }
      if (online === true) {
        Sync.writeAsync(key, row).catch(function () { /* 页面已渲染，静默保留本地改动 */ });
      }
      return row;
    },

    removeAsync: function (key, id) {
      var a = adapters[key];
      if (a.removeRemote) return a.removeRemote(id);
      if (isLocalId(id)) {
        Sync.remove(key, id);
        return Promise.resolve({ ok: true, id: id });
      }
      var url = a.base + (a.removePath ? a.removePath(id) : a.path + "/" + encodeURIComponent(id));
      return request("DELETE", url).then(function () {
        Sync.remove(key, id);
        return { ok: true, id: id };
      });
    },

    remove: function (key, id) {
      cache[key] = (cache[key] || []).filter(function (r) { return String(r.id) !== String(id); });
      return cache[key];
    },

    setAll: function (key, rows) { cache[key] = rows; },

    removeBy: function (key, field, value) {
      var rows = cache[key] || [];
      var hit = rows.filter(function (r) { return r[field] === value; });
      /* 远程集合要逐条删掉后端记录，避免只清了本地缓存 */
      if (online === true && !failed[key] && adapters[key]) {
        hit.forEach(function (r) {
          if (isLocalId(r.id)) return;
          var a = adapters[key];
          var url = a.base + (a.removePath ? a.removePath(r.id) : a.path + "/" + encodeURIComponent(r.id));
          request("DELETE", url).catch(function () { /* 忽略失败 */ });
        });
      }
      cache[key] = rows.filter(function (r) { return r[field] !== value; });
      return cache[key];
    }
  };

  window.Sync = Sync;
})();
