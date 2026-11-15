/* ==========================================================================
   misc.js — 证件档案 / 影视清单 / 家庭通讯录
   同时作为通用 CRUD 页面的参考实现：只需要声明式配置。
   ========================================================================== */
(function () {
  /* ---------------------------- 证件档案 ---------------------------- */
  Pages.register({
    id: "certs",
    name: "证件档案",
    group: "账目",
    icon: "file",
    desc: "身份证 / 护照 / 房产证等证照与到期提醒",
    keywords: "证件 护照 身份证 到期",
    render: function (root) {
      UI.crud(root, {
        eyebrow: "账目 · 06",
        icon: "file",
        title: "证件档案",
        desc: "重要证照集中登记，临期与过期自动高亮；扫描件可归档到「家庭文档归档」。",
        addLabel: "新增证件",
        createTitle: "登记证件",
        editTitle: "编辑证件",
        collection: "certs",
        search: { fields: ["holder", "name", "number", "authority", "note"], placeholder: "搜索持有人 / 证件号" },
        filters: [
          {
            field: "holder", label: "全部持有人",
            options: ["王先生", "王太太", "王小满", "王小川", "奶奶"]
          }
        ],
        stats: function (rows) {
          var soon = rows.filter(function (r) {
            var n = r.expire ? UI.daysFrom(r.expire) : null;
            return n !== null && n >= 0 && n <= 180;
          }).length;
          var expired = rows.filter(function (r) {
            var n = r.expire ? UI.daysFrom(r.expire) : null;
            return n !== null && n < 0;
          }).length;
          return [
            { label: "证件总数", value: rows.length, note: "本机存档" },
            { label: "180 天内到期", value: soon, note: "建议提前办理", tone: "warn", noteTone: "warn" },
            { label: "已过期", value: expired, note: expired ? "尽快更新" : "暂无", tone: expired ? "danger" : "" },
            { label: "持有人", value: new Set(rows.map(function (r) { return r.holder; })).size, note: "位家庭成员" }
          ];
        },
        sort: function (a, b) {
          var na = a.expire ? UI.daysFrom(a.expire) : 99999;
          var nb = b.expire ? UI.daysFrom(b.expire) : 99999;
          return na - nb;
        },
        card: function (r) {
          var n = r.expire ? UI.daysFrom(r.expire) : null;
          var badge = n === null
            ? { text: "长期有效", tone: "muted" }
            : n < 0
              ? { text: "已过期 " + (-n) + " 天", tone: "danger" }
              : n <= 180
                ? { text: n + " 天后到期", tone: "warn" }
                : { text: "有效", tone: "ok" };
          return {
            title: r.name,
            sub: r.holder + " · " + (r.authority || "—"),
            badges: [badge],
            meta: ["证件号 " + r.number, r.issue ? "签发 " + UI.fullDate(r.issue) : ""],
            body: r.expire
              ? "到期日 " + UI.fullDate(r.expire) + "（" + UI.rel(r.expire) + "）"
              : "无固定到期日",
            footer: '<span class="tag tag--outline">' + UI.esc(r.holder) + "</span>"
          };
        },
        detail: function (r) {
          return '<dl class="kv">' +
            "<dt>证件类型</dt><dd>" + UI.esc(r.name) + "</dd>" +
            "<dt>持有人</dt><dd>" + UI.esc(r.holder) + "</dd>" +
            "<dt>证件号</dt><dd class=\"mono\">" + UI.esc(r.number) + "</dd>" +
            "<dt>签发机关</dt><dd>" + UI.esc(r.authority || "—") + "</dd>" +
            "<dt>签发日期</dt><dd>" + UI.esc(r.issue || "—") + "</dd>" +
            "<dt>到期日期</dt><dd>" + (r.expire ? UI.fullDate(r.expire) + "（" + UI.rel(r.expire) + "）" : "长期有效") + "</dd>" +
            "<dt>备注</dt><dd>" + UI.esc(r.note || "—") + "</dd>" +
            "</dl>";
        },
        fields: [
          { key: "name", label: "证件类型", type: "select", required: true, options: ["居民身份证", "护照", "机动车驾驶证", "不动产权证书", "港澳通行证", "社会保障卡（医保）", "结婚证", "出生医学证明", "其他"] },
          { key: "holder", label: "持有人", type: "select", required: true, options: ["王先生", "王太太", "王小满", "王小川", "奶奶"] },
          { key: "number", label: "证件号", type: "text", required: true, placeholder: "建议脱敏，如 3301**********0011", full: true },
          { key: "authority", label: "签发机关", type: "text", placeholder: "如 杭州市公安局" },
          { key: "issue", label: "签发日期", type: "date" },
          { key: "expire", label: "到期日期", type: "date", hint: "长期有效可留空" },
          { key: "note", label: "备注", type: "textarea", full: true, placeholder: "扫描件位置、换证提醒等" }
        ],
        defaults: function () { return { expire: "", issue: "" }; },
        rowName: function (r) { return r.holder + " · " + r.name; },
        emptyTitle: "还没有登记证件",
        emptySub: "先登记身份证、护照、驾驶证与房产证，到期前会自动提醒。"
      });
    }
  });

  /* ---------------------------- 影视清单 ---------------------------- */
  Pages.register({
    id: "films",
    name: "影视清单",
    group: "知识",
    icon: "film",
    desc: "电影 / 剧集 / 纪录片，想看、在看、已看",
    keywords: "电影 剧集 综艺 纪录片 追剧",
    render: function (root) {
      UI.crud(root, {
        eyebrow: "知识 · 05",
        icon: "film",
        title: "影视清单",
        desc: "把想看的、在追的、看完的都放在一块儿；剧集可以记到第几季第几集。",
        addLabel: "添加影视",
        createTitle: "添加影视",
        collection: "films",
        search: { fields: ["title", "platform", "note"], placeholder: "搜索片名 / 平台" },
        filters: [
          { field: "status", label: "全部状态", options: ["想看", "在看", "已看"] },
          { field: "type", label: "全部类型", options: ["电影", "剧集", "综艺", "纪录片", "动画"] }
        ],
        stats: function (rows) {
          var count = function (s) { return rows.filter(function (r) { return r.status === s; }).length; };
          return [
            { label: "想看", value: count("想看"), note: "待看片单" },
            { label: "在看", value: count("在看"), note: "正在追", tone: "accent" },
            { label: "已看", value: count("已看"), note: "完成", tone: "" },
            { label: "总计", value: rows.length, note: "部 / 部剧" }
          ];
        },
        sort: function (a, b) {
          var order = { "在看": 0, "想看": 1, "已看": 2 };
          return (order[a.status] || 9) - (order[b.status] || 9);
        },
        card: function (r) {
          var tone = r.status === "已看" ? "ok" : r.status === "在看" ? "accent" : "muted";
          var progress = r.season ? "S" + r.season + (r.episode ? " · E" + r.episode : "") : "";
          return {
            title: r.title,
            sub: [r.year, r.platform].filter(Boolean).join(" · "),
            badges: [{ text: r.status, tone: tone }, { text: r.type, tone: "info" }],
            meta: [progress, r.rating ? "评分 " + r.rating + "/5" : "未评分"],
            body: (r.rating ? UI.stars(r.rating) + '<span style="margin-left:8px"></span>' : "") +
              (r.note ? UI.esc(r.note) : ""),
            footer: '<span class="tag tag--outline">' + UI.esc(r.type) + "</span>"
          };
        },
        fields: [
          { key: "title", label: "片名", type: "text", required: true },
          { key: "type", label: "类型", type: "select", required: true, options: ["电影", "剧集", "综艺", "纪录片", "动画"] },
          { key: "platform", label: "播放平台", type: "text", placeholder: "如 爱奇艺 / 本地" },
          { key: "year", label: "年份", type: "number", min: 1900, max: 2100 },
          { key: "status", label: "状态", type: "select", required: true, options: ["想看", "在看", "已看"] },
          { key: "rating", label: "评分", type: "stars" },
          { key: "season", label: "看到第几季", type: "number", min: 0, placeholder: "剧集可填" },
          { key: "episode", label: "看到第几集", type: "number", min: 0, placeholder: "剧集可填" },
          { key: "note", label: "备注", type: "textarea", full: true }
        ],
        defaults: function () { return { status: "想看", rating: 0, type: "电影" }; },
        rowName: function (r) { return r.title; },
        emptyTitle: "片单还是空的",
        emptySub: "先把最近想看的几部记下来。"
      });
    }
  });

  /* ---------------------------- 家庭通讯录 ---------------------------- */
  Pages.register({
    id: "contacts",
    name: "通讯录",
    group: "知识",
    icon: "users",
    desc: "家人、亲友、服务商与紧急联系人",
    keywords: "电话 联系人 拨号 紧急 物业",
    render: function (root) {
      UI.crud(root, {
        eyebrow: "知识 · 07",
        icon: "users",
        title: "家庭通讯录",
        desc: "找号码不用再翻聊天记录：家人、老师、物业、维修师傅都集中在这里。",
        addLabel: "新增联系人",
        collection: "contacts",
        search: { fields: ["name", "phone", "wechat", "org", "address", "note"], placeholder: "搜索姓名 / 电话 / 单位" },
        filters: [{ field: "relation", label: "全部关系", options: ["家人", "亲友", "服务商", "紧急联系人"] }],
        stats: function (rows) {
          return [
            { label: "联系人", value: rows.length, note: "条" },
            { label: "家人", value: rows.filter(function (r) { return r.relation === "家人"; }).length, note: "位" },
            { label: "服务商", value: rows.filter(function (r) { return r.relation === "服务商"; }).length, note: "位" },
            { label: "紧急联系人", value: rows.filter(function (r) { return r.emergency; }).length, note: "位", tone: "accent" }
          ];
        },
        sort: function (a, b) {
          if (!!b.emergency !== !!a.emergency) return b.emergency ? 1 : -1;
          return 0;
        },
        card: function (r) {
          return {
            title: r.name,
            sub: [r.org, r.address].filter(Boolean).join(" · ") || "—",
            badges: [{ text: r.relation, tone: r.relation === "家人" ? "ok" : r.relation === "紧急联系人" ? "danger" : "muted" }]
              .concat(r.emergency ? [{ text: "紧急", tone: "danger" }] : []),
            meta: [r.phone, r.wechat ? "微信 " + r.wechat : "", r.email || ""],
            body: r.note ? UI.esc(r.note) : "",
            footer: r.phone
              ? '<a class="btn btn-sm" href="tel:' + UI.esc(r.phone.replace(/\s/g, "")) + '">' + UI.icon("phone", 13) + "拨号</a>"
              : ""
          };
        },
        detail: function (r) {
          return '<dl class="kv">' +
            "<dt>关系</dt><dd>" + UI.esc(r.relation) + "</dd>" +
            "<dt>电话</dt><dd class=\"mono\">" + UI.esc(r.phone || "—") + "</dd>" +
            "<dt>微信</dt><dd>" + UI.esc(r.wechat || "—") + "</dd>" +
            "<dt>邮箱</dt><dd>" + UI.esc(r.email || "—") + "</dd>" +
            "<dt>单位</dt><dd>" + UI.esc(r.org || "—") + "</dd>" +
            "<dt>地址</dt><dd>" + UI.esc(r.address || "—") + "</dd>" +
            "<dt>备注</dt><dd>" + UI.esc(r.note || "—") + "</dd>" +
            "</dl>";
        },
        fields: [
          { key: "name", label: "姓名 / 称呼", type: "text", required: true },
          { key: "relation", label: "关系", type: "select", required: true, options: ["家人", "亲友", "服务商", "紧急联系人"] },
          { key: "phone", label: "电话", type: "tel", required: true, placeholder: "如 138 0000 1122" },
          { key: "wechat", label: "微信", type: "text" },
          { key: "email", label: "邮箱", type: "email" },
          { key: "org", label: "单位 / 机构", type: "text" },
          { key: "address", label: "地址", type: "text", full: true },
          { key: "note", label: "备注", type: "textarea", full: true },
          { key: "emergency", label: "紧急联系人", type: "checkbox", checkLabel: "设为紧急联系人" }
        ],
        defaults: function () { return { relation: "家人", emergency: false }; },
        rowName: function (r) { return r.name; },
        emptyTitle: "通讯录是空的",
        emptySub: "先存下家人、物业和常用维修师傅的电话。"
      });
    }
  });
  /* ---------------------------- 健康档案 ---------------------------- */
  Pages.register({
    id: "health",
    name: "健康档案",
    group: "健康",
    icon: "heart",
    desc: "家人的就诊、用药、体征与疫苗记录",
    keywords: "健康 体检 就诊 体征 血压 体重 疫苗",
    render: function (root) {
      UI.crud(root, {
        eyebrow: "健康 · 01",
        icon: "heart",
        title: "健康档案",
        desc: "把家人的就诊、用药、体征和疫苗记录留在一起，复诊和就医时能翻到。",
        addLabel: "新增记录",
        createTitle: "新增健康记录",
        editTitle: "编辑健康记录",
        collection: "health",
        search: { fields: ["member", "item", "note"], placeholder: "搜索成员 / 项目 / 备注" },
        filters: [
          { field: "member", label: "全部成员", options: ["王先生", "王太太", "王小满", "王小川", "奶奶"] },
          { field: "type", label: "全部类型", options: ["就诊", "用药", "体征", "疫苗", "其他"] }
        ],
        stats: function (rows) {
          var members = {};
          rows.forEach(function (r) { members[r.member] = 1; });
          var vaccine = rows.filter(function (r) { return r.type === "疫苗"; }).length;
          var lastVisit = rows.filter(function (r) { return r.type === "就诊"; })
            .sort(function (a, b) { return (b.date || "").localeCompare(a.date || ""); })[0];
          return [
            { label: "健康记录", value: rows.length, note: "条" },
            { label: "涉及成员", value: Object.keys(members).length, note: "位家人" },
            { label: "疫苗记录", value: vaccine, note: "针次", tone: "accent" },
            { label: "最近就诊", value: lastVisit ? UI.rel(lastVisit.date) : "暂无", note: lastVisit ? lastVisit.member + " · " + lastVisit.item : "还没有就诊记录" }
          ];
        },
        sort: function (a, b) { return String(b.date || "").localeCompare(String(a.date || "")); },
        card: function (r) {
          var tone = r.type === "就诊" ? "accent" : r.type === "体征" ? "info" : r.type === "疫苗" ? "ok" : "muted";
          return {
            title: r.item || r.type,
            sub: r.member + " · " + r.date,
            badges: [{ text: r.type, tone: tone }],
            meta: [
              r.value ? r.value + (r.unit ? " " + r.unit : "") : "",
              UI.rel(r.date)
            ],
            body: r.note ? UI.esc(r.note) : ""
          };
        },
        detail: function (r) {
          return '<dl class="kv">' +
            "<dt>成员</dt><dd>" + UI.esc(r.member) + "</dd>" +
            "<dt>日期</dt><dd>" + UI.fullDate(r.date) + "（" + UI.rel(r.date) + "）</dd>" +
            "<dt>类型</dt><dd>" + UI.esc(r.type) + "</dd>" +
            "<dt>项目</dt><dd>" + UI.esc(r.item || "—") + "</dd>" +
            "<dt>数值</dt><dd>" + (r.value ? UI.esc(r.value + " " + (r.unit || "")) : "—") + "</dd>" +
            "<dt>备注</dt><dd>" + UI.esc(r.note || "—") + "</dd>" +
            "</dl>";
        },
        fields: [
          { key: "member", label: "成员", type: "select", required: true, options: ["王先生", "王太太", "王小满", "王小川", "奶奶"] },
          { key: "date", label: "日期", type: "date", required: true },
          { key: "type", label: "类型", type: "select", required: true, options: ["就诊", "用药", "体征", "疫苗", "其他"] },
          { key: "item", label: "项目", type: "text", required: true, placeholder: "如 血压 / 体检 / 流感疫苗" },
          { key: "value", label: "数值", type: "text", placeholder: "如 72.6 / 128/82" },
          { key: "unit", label: "单位", type: "text", placeholder: "kg / mmHg / cm" },
          { key: "note", label: "备注", type: "textarea", full: true, placeholder: "医生建议、用药反应" }
        ],
        defaults: function () { return { date: UI.today(), type: "体征", member: "王先生" }; },
        rowName: function (r) { return r.member + " · " + (r.item || r.type); },
        emptyTitle: "还没有健康记录",
        emptySub: "从一次体检或一次就诊开始记，久了就能看出变化。"
      });
    }
  });
})();
