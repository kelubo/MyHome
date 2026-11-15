/* ==========================================================================
   mock.js — 唯一数据源（seed）
   日期均以“今天”为基准生成，保证倒计时 / 效期 / 保修提醒在演示时有意义。
   后续接入真实后端时，仅需替换 js/store.js 中的 API 实现，页面无需改动。
   ========================================================================== */
(function () {
  var pad = function (n) { return String(n).padStart(2, "0"); };
  var iso = function (x) { return x.getFullYear() + "-" + pad(x.getMonth() + 1) + "-" + pad(x.getDate()); };
  var today = new Date();
  var TODAY = iso(today);
  var d = function (n) {
    var x = new Date(today.getFullYear(), today.getMonth(), today.getDate() + n);
    return iso(x);
  };
  var monthKey = function (n) {
    var x = new Date(today.getFullYear(), today.getMonth() + n, 1);
    return x.getFullYear() + "-" + pad(x.getMonth() + 1);
  };
  var dow = (today.getDay() + 6) % 7; // 周一为 0
  var WEEK_START = d(-dow);

  window.SEED = {
    /* ---------------- 任务看板 ---------------- */
    tasks: [
      { id: "t1", title: "预约空调上门清洗", assignee: "王先生", priority: "高", status: "进行中", due: d(1), note: "客厅与主卧两台，联系售后 400-889-1234" },
      { id: "t2", title: "缴纳第四季度物业费", assignee: "王先生", priority: "高", status: "待办", due: d(5), note: "约 860 元，物业 App 可直接缴" },
      { id: "t3", title: "给客厅绿萝换盆", assignee: "王太太", priority: "中", status: "待办", due: d(3), note: "顺路买一袋营养土" },
      { id: "t4", title: "整理小满的秋季衣物", assignee: "王太太", priority: "低", status: "已完成", due: d(-2), note: "小了的捐到小区回收箱" },
      { id: "t5", title: "更换净水器滤芯", assignee: "王先生", priority: "中", status: "待办", due: d(12), note: "型号 RO-400G，滤芯在储物柜" },
      { id: "t6", title: "周末去菜市场采购", assignee: "我", priority: "低", status: "待办", due: d(2), note: "带上购物清单" },
      { id: "t7", title: "预约全家年度体检", assignee: "王太太", priority: "中", status: "进行中", due: d(7), note: "对比两家体检中心套餐" },
      { id: "t8", title: "修阳台晾衣杆", assignee: "王先生", priority: "低", status: "已完成", due: d(-6), note: "换了两个膨胀螺丝" },
      { id: "t9", title: "准备小满手工课材料", assignee: "王太太", priority: "中", status: "待办", due: d(4), note: "彩纸、胶棒、剪刀" }
    ],

    /* ---------------- 纪念日 / 日历 ---------------- */
    events: [
      { id: "e1", title: "爸爸生日", type: "生日", date: "1980-03-12", cycle: "每年", note: "提前订蛋糕，灵芝孢子粉" },
      { id: "e2", title: "结婚纪念日", type: "纪念日", date: "2014-05-20", cycle: "每年", note: "订那家江边餐厅" },
      { id: "e3", title: "第四季度物业费", type: "缴费", date: d(16), cycle: "每年", note: "约 860 元" },
      { id: "e4", title: "小满生日", type: "生日", date: "2018-09-08", cycle: "每年", note: "想要一套水彩笔" },
      { id: "e5", title: "家庭电影夜", type: "其他", date: d(4), cycle: "每月", note: "这次看《龙猫》" },
      { id: "e6", title: "车险续费", type: "缴费", date: d(21), cycle: "每年", note: "对比人保与平安报价" },
      { id: "e7", title: "春节", type: "节日", date: "2027-02-06", cycle: "每年", note: "提前订返乡车票" },
      { id: "e8", title: "全家体检", type: "其他", date: d(-3), cycle: "每年", note: "报告已出，各项正常" }
    ],

    /* ---------------- 菜谱 ---------------- */
    recipes: [
      {
        id: "r1", name: "番茄炒蛋", cat: "晚餐", time: 15, servings: 2,
        ingredients: [{ name: "番茄", qty: 2, unit: "个" }, { name: "鸡蛋", qty: 3, unit: "个" }, { name: "小葱", qty: 1, unit: "根" }],
        steps: ["番茄切块，鸡蛋加少许盐打散。", "热锅倒油，蛋液下锅炒至凝固盛出。", "下番茄炒出汁，回锅鸡蛋，调盐与少许糖。", "撒葱花出锅。"],
        tip: "番茄先用开水烫一下更容易去皮。"
      },
      {
        id: "r2", name: "小米粥", cat: "早餐", time: 30, servings: 3,
        ingredients: [{ name: "小米", qty: 80, unit: "g" }, { name: "清水", qty: 900, unit: "ml" }],
        steps: ["小米淘洗两遍。", "水开后下小米，转小火 25 分钟。", "关火焖 5 分钟更稠。"],
        tip: "加几颗红枣更香甜。"
      },
      {
        id: "r3", name: "可乐鸡翅", cat: "晚餐", time: 35, servings: 3,
        ingredients: [{ name: "鸡翅中", qty: 10, unit: "个" }, { name: "可乐", qty: 330, unit: "ml" }, { name: "姜", qty: 3, unit: "片" }],
        steps: ["鸡翅两面划刀，冷水下锅焯水。", "少油煎至两面金黄。", "倒入可乐没过鸡翅，加生抽老抽与姜片。", "大火收汁，撒白芝麻。"],
        tip: "收汁时勤翻动，避免糊底。"
      },
      {
        id: "r4", name: "清蒸鲈鱼", cat: "晚餐", time: 25, servings: 3,
        ingredients: [{ name: "鲈鱼", qty: 1, unit: "条" }, { name: "蒸鱼豉油", qty: 2, unit: "勺" }, { name: "葱姜", qty: 1, unit: "份" }],
        steps: ["鱼身划刀，抹盐与料酒腌 10 分钟。", "鱼腹与身上铺葱姜，水开上锅蒸 8 分钟。", "倒掉盘中水，淋豉油，浇热油。"],
        tip: "蒸好后焖 2 分钟再开盖，肉更嫩。"
      },
      {
        id: "r5", name: "蒜蓉西兰花", cat: "晚餐", time: 12, servings: 2,
        ingredients: [{ name: "西兰花", qty: 1, unit: "颗" }, { name: "蒜", qty: 4, unit: "瓣" }],
        steps: ["西兰花掰小朵，淡盐水泡 10 分钟。", "焯水 1 分钟捞出过凉。", "蒜末爆香，下西兰花快炒，调盐。"],
        tip: "焯水时加几滴油，颜色更绿。"
      },
      {
        id: "r6", name: "凉拌黄瓜", cat: "午餐", time: 8, servings: 2,
        ingredients: [{ name: "黄瓜", qty: 2, unit: "根" }, { name: "蒜", qty: 2, unit: "瓣" }, { name: "香醋", qty: 1, unit: "勺" }],
        steps: ["黄瓜拍裂切段。", "加蒜末、醋、生抽、糖与香油拌匀。", "冷藏 10 分钟更爽口。"],
        tip: "拍过的黄瓜更入味。"
      },
      {
        id: "r7", name: "银耳雪梨汤", cat: "汤羹", time: 60, servings: 4,
        ingredients: [{ name: "银耳", qty: 1, unit: "朵" }, { name: "雪梨", qty: 2, unit: "个" }, { name: "冰糖", qty: 30, unit: "g" }],
        steps: ["银耳提前泡发撕小朵。", "加水煮 40 分钟至出胶。", "下雪梨块与冰糖再煮 15 分钟。"],
        tip: "小火慢煮才出胶。"
      },
      {
        id: "r8", name: "红糖发糕", cat: "甜点", time: 90, servings: 6,
        ingredients: [{ name: "面粉", qty: 300, unit: "g" }, { name: "红糖", qty: 80, unit: "g" }, { name: "酵母", qty: 3, unit: "g" }],
        steps: ["红糖温水化开，加酵母静置 5 分钟。", "拌入面粉成稠糊，发酵至两倍大。", "倒入模具，上锅蒸 30 分钟。"],
        tip: "关火后焖 5 分钟再脱模。"
      }
    ],

    /* ---------------- 每周菜单 ---------------- */
    menu: [
      { id: "m1", weekStart: WEEK_START, day: 0, meal: "早", recipeId: "r2", text: "" },
      { id: "m2", weekStart: WEEK_START, day: 0, meal: "晚", recipeId: "r1", text: "" },
      { id: "m3", weekStart: WEEK_START, day: 1, meal: "午", recipeId: "r6", text: "" },
      { id: "m4", weekStart: WEEK_START, day: 1, meal: "晚", recipeId: "r3", text: "" },
      { id: "m5", weekStart: WEEK_START, day: 2, meal: "早", recipeId: "r2", text: "" },
      { id: "m6", weekStart: WEEK_START, day: 2, meal: "晚", recipeId: "r4", text: "" },
      { id: "m7", weekStart: WEEK_START, day: 3, meal: "晚", recipeId: "r5", text: "" },
      { id: "m8", weekStart: WEEK_START, day: 4, meal: "晚", recipeId: "", text: "奶奶家吃饭" },
      { id: "m9", weekStart: WEEK_START, day: 5, meal: "午", recipeId: "r1", text: "" },
      { id: "m10", weekStart: WEEK_START, day: 5, meal: "晚", recipeId: "r3", text: "" },
      { id: "m11", weekStart: WEEK_START, day: 6, meal: "早", recipeId: "", text: "楼下面馆" },
      { id: "m12", weekStart: WEEK_START, day: 6, meal: "加餐", recipeId: "r8", text: "" }
    ],

    /* ---------------- 购物清单 / 冰箱库存 ---------------- */
    shopping: [
      { id: "s1", name: "番茄", qty: 4, unit: "个", cat: "蔬果", done: false },
      { id: "s2", name: "鸡蛋", qty: 20, unit: "个", cat: "肉蛋", done: true },
      { id: "s3", name: "鸡翅中", qty: 1, unit: "kg", cat: "肉蛋", done: false },
      { id: "s4", name: "牛奶", qty: 2, unit: "盒", cat: "乳品", done: false },
      { id: "s5", name: "西兰花", qty: 1, unit: "颗", cat: "蔬果", done: false },
      { id: "s6", name: "小米", qty: 1, unit: "袋", cat: "主食", done: true },
      { id: "s7", name: "厨房纸", qty: 2, unit: "卷", cat: "日用", done: false },
      { id: "s8", name: "雪梨", qty: 3, unit: "个", cat: "蔬果", done: false },
      { id: "s9", name: "洗洁精", qty: 1, unit: "瓶", cat: "日用", done: false }
    ],
    stock: [
      { id: "k1", name: "牛奶", qty: 2, unit: "盒", cat: "乳品", expire: d(3) },
      { id: "k2", name: "鸡胸肉", qty: 1, unit: "袋", cat: "肉蛋", expire: d(2) },
      { id: "k3", name: "鸡蛋", qty: 12, unit: "个", cat: "肉蛋", expire: d(16) },
      { id: "k4", name: "西兰花", qty: 1, unit: "颗", cat: "蔬果", expire: d(5) },
      { id: "k5", name: "酸奶", qty: 4, unit: "杯", cat: "乳品", expire: d(-2) },
      { id: "k6", name: "冻虾", qty: 1, unit: "袋", cat: "肉蛋", expire: d(60) },
      { id: "k7", name: "银耳", qty: 1, unit: "包", cat: "干货", expire: d(240) },
      { id: "k8", name: "小葱", qty: 1, unit: "把", cat: "蔬果", expire: d(4) }
    ],

    /* ---------------- 公告板 ---------------- */
    board: [
      { id: "b1", title: "本月家庭会议改成周日晚上", content: "周六小满有兴趣班，家庭会议顺延到周日晚 8 点，客厅集合，聊聊下个月的开支和出行计划。", author: "王先生", tag: "通知", pinned: true, createdAt: d(-1) },
      { id: "b2", title: "周末大扫除分工", content: "爸爸：阳台 + 卫生间；妈妈：厨房 + 冰箱；小满：自己房间的书桌与玩具收纳。完成后一起下楼吃冰。", author: "王太太", tag: "分工", pinned: false, createdAt: d(-2) },
      { id: "b3", title: "楼下车位这周要挪", content: "物业通知周三上午做地面维护，车位 12:00 前需挪空，记得把车停到临时区。", author: "王先生", tag: "提醒", pinned: true, createdAt: d(-3) },
      { id: "b4", title: "新到的快递放玄关了", content: "净水器滤芯和一个工具箱，已拆箱检查，滤芯放到储物柜第二层。", author: "王太太", tag: "留言", pinned: false, createdAt: d(-4) },
      { id: "b5", title: "国庆出游照片已上传", content: "厦门那趟拍了 300 多张，精选的放到「家庭相册 · 厦门亲子游」，大家可以去挑几张冲印。", author: "我", tag: "公告", pinned: false, createdAt: d(-6) },
      { id: "b6", title: "奶奶复查时间", content: "下周三上午 9 点，市一医院三楼内分泌科，爸爸陪同，记得带上医保卡和上次报告。", author: "王太太", tag: "提醒", pinned: false, createdAt: d(-8) }
    ],

    /* ---------------- 文档归档 ---------------- */
    docs: [
      {
        id: "dc1", title: "房屋租赁合同（2026）", cat: "合同", date: d(-120), expire: d(245), note: "租客李女士，押一付三",
        files: [{ name: "租赁合同-签署版.pdf", size: "1.8 MB" }, { name: "房屋交接单.pdf", size: "640 KB" }]
      },
      {
        id: "dc2", title: "购房合同与补充协议", cat: "合同", date: "2021-06-18", expire: "", note: "共 3 份，含车位协议",
        files: [{ name: "购房合同.pdf", size: "6.2 MB" }, { name: "补充协议.pdf", size: "2.1 MB" }]
      },
      {
        id: "dc3", title: "车辆行驶证", cat: "证件", date: "2022-03-09", expire: d(420), note: "浙A·5D7K2",
        files: [{ name: "行驶证正本.jpg", size: "2.4 MB" }]
      },
      {
        id: "dc4", title: "西门子洗碗机保修卡", cat: "保修卡", date: d(-400), expire: d(330), note: "整机 5 年，含安装单",
        files: [{ name: "保修卡.jpg", size: "1.2 MB" }, { name: "购买发票.pdf", size: "320 KB" }]
      },
      {
        id: "dc5", title: "博世洗衣机说明书", cat: "说明书", date: "2023-05-02", expire: "", note: "含快速使用页",
        files: [{ name: "WG54A2X0AW-说明书.pdf", size: "8.4 MB" }]
      },
      {
        id: "dc6", title: "2025 年度家庭保险单", cat: "财务", date: "2025-11-01", expire: d(20), note: "车险 + 家财险",
        files: [{ name: "保单汇总.pdf", size: "1.1 MB" }]
      }
    ],

    /* ---------------- 订阅续费 ---------------- */
    subs: [
      { id: "u1", name: "视频会员", amount: 25, cycle: "月", next: d(6), remindDays: 7, cat: "娱乐", note: "年付更划算，可改年付" },
      { id: "u2", name: "家庭宽带 500M", amount: 1200, cycle: "年", next: d(38), remindDays: 15, cat: "网络", note: "含 IPTV" },
      { id: "u3", name: "云存储 2TB", amount: 18, cycle: "月", next: d(12), remindDays: 5, cat: "工具", note: "照片自动备份" },
      { id: "u4", name: "小满少儿编程课", amount: 2980, cycle: "年", next: d(72), remindDays: 30, cat: "教育", note: "每周六上午" },
      { id: "u5", name: "车险（交强 + 商业）", amount: 4260, cycle: "年", next: d(21), remindDays: 30, cat: "保险", note: "续保前比价" },
      { id: "u6", name: "健身房年卡", amount: 1980, cycle: "年", next: d(-5), remindDays: 20, cat: "健康", note: "已过期，考虑不续" }
    ],

    /* ---------------- 通讯录 ---------------- */
    contacts: [
      { id: "c1", name: "王先生", relation: "家人", phone: "138 0000 1122", wechat: "wang_home", email: "wang@example.com", org: "", address: "", note: "本人", emergency: true },
      { id: "c2", name: "王太太", relation: "家人", phone: "139 0000 3344", wechat: "wang_mrs", email: "mrs@example.com", org: "市第二小学", address: "", note: "", emergency: true },
      { id: "c3", name: "奶奶", relation: "家人", phone: "0571-8888 7766", wechat: "", email: "", org: "", address: "拱墅区和睦新村 8-302", note: "每周三复查", emergency: true },
      { id: "c4", name: "小满班主任 · 陈老师", relation: "服务商", phone: "137 0000 5566", wechat: "chen_teacher", email: "", org: "市第二小学 三(2)班", address: "", note: "", emergency: false },
      { id: "c5", name: "物业服务中心", relation: "服务商", phone: "0571-8612 3456", wechat: "", email: "service@wuye.example.com", org: "云栖花园物业", address: "小区东门 1 楼", note: "24 小时值班", emergency: false },
      { id: "c6", name: "家电维修 · 老周", relation: "服务商", phone: "136 0000 7788", wechat: "zhou_fix", email: "", org: "周师傅家电维修", address: "", note: "空调 / 冰箱都找他", emergency: false },
      { id: "c7", name: "社区医院", relation: "服务商", phone: "0571-8700 1200", wechat: "", email: "", org: "拱墅区社区卫生服务中心", address: "湖墅南路 100 号", note: "儿童疫苗在 2 楼", emergency: false },
      { id: "c8", name: "外公", relation: "亲友", phone: "135 0000 9900", wechat: "", email: "", org: "", address: "绍兴市越城区", note: "生日 3 月 12 日", emergency: false },
      { id: "c9", name: "李女士（租客）", relation: "服务商", phone: "133 0000 2211", wechat: "lily_rent", email: "", org: "", address: "城西公寓 2-701", note: "租金每月 5 号", emergency: false },
      { id: "c10", name: "紧急救援 / 火警", relation: "紧急联系人", phone: "119", wechat: "", email: "", org: "", address: "", note: "急救 120，报警 110", emergency: true }
    ],

    /* ---------------- 服药计划与打卡 ---------------- */
    medPlans: [
      { id: "mp1", member: "王先生", name: "苯磺酸氨氯地平片", dosage: "1 片", times: ["08:00", "20:00"], start: d(-90), end: "", note: "降压药，饭后服" },
      { id: "mp2", member: "王太太", name: "叶酸片", dosage: "1 片", times: ["09:00"], start: d(-30), end: d(60), note: "" },
      { id: "mp3", member: "小满", name: "维生素 D3 滴剂", dosage: "1 滴", times: ["08:00"], start: d(-180), end: "", note: "滴在牛奶里" },
      { id: "mp4", member: "奶奶", name: "碳酸钙 D3 片", dosage: "2 片", times: ["12:00"], start: d(-200), end: "", note: "随午餐" }
    ],
    medLogs: [
      { id: "ml1", planId: "mp1", date: TODAY, time: "08:00", status: "已服" },
      { id: "ml2", planId: "mp1", date: TODAY, time: "20:00", status: "待服" },
      { id: "ml3", planId: "mp2", date: TODAY, time: "09:00", status: "已服" },
      { id: "ml4", planId: "mp3", date: TODAY, time: "08:00", status: "已服" },
      { id: "ml5", planId: "mp4", date: TODAY, time: "12:00", status: "漏服" },
      { id: "ml6", planId: "mp1", date: d(-1), time: "08:00", status: "已服" },
      { id: "ml7", planId: "mp1", date: d(-1), time: "20:00", status: "已服" },
      { id: "ml8", planId: "mp4", date: d(-1), time: "12:00", status: "已服" }
    ],

    /* ---------------- 家庭账本 ---------------- */
    ledger: [
      { id: "l1", date: d(-1), type: "支出", cat: "餐饮", account: "微信", amount: 186, note: "周末家庭聚餐" },
      { id: "l2", date: d(-2), type: "支出", cat: "居家", account: "支付宝", amount: 89, note: "厨房纸、洗洁精等日用" },
      { id: "l3", date: d(-3), type: "收入", cat: "工资", account: "招商银行", amount: 18500, note: "11 月工资" },
      { id: "l4", date: d(-4), type: "支出", cat: "教育", account: "招商银行", amount: 1200, note: "小满美术课 12 课时" },
      { id: "l5", date: d(-5), type: "支出", cat: "交通", account: "微信", amount: 320, note: "加油" },
      { id: "l6", date: d(-7), type: "支出", cat: "医疗", account: "医保卡", amount: 246, note: "奶奶复查挂号与药费" },
      { id: "l7", date: d(-9), type: "支出", cat: "娱乐", account: "支付宝", amount: 128, note: "电影票 3 张" },
      { id: "l8", date: d(-11), type: "收入", cat: "理财", account: "招商银行", amount: 412, note: "基金分红" },
      { id: "l9", date: d(-14), type: "支出", cat: "餐饮", account: "支付宝", amount: 640, note: "菜市场 + 超市" },
      { id: "l10", date: d(-18), type: "支出", cat: "居家", account: "招商银行", amount: 860, note: "物业费" },
      { id: "l11", date: d(-36), type: "支出", cat: "教育", account: "招商银行", amount: 2980, note: "少儿编程年课" },
      { id: "l12", date: d(-40), type: "收入", cat: "工资", account: "招商银行", amount: 18500, note: "10 月工资" }
    ],

    /* ---------------- 能耗 ---------------- */
    energy: [
      { id: "en1", month: monthKey(-5), water: 12.4, waterFee: 43.2, electric: 168, electricFee: 98.4, gas: 8.2, gasFee: 27.8 },
      { id: "en2", month: monthKey(-4), water: 13.8, waterFee: 48.0, electric: 205, electricFee: 119.8, gas: 9.1, gasFee: 30.6 },
      { id: "en3", month: monthKey(-3), water: 14.2, waterFee: 49.4, electric: 228, electricFee: 133.2, gas: 9.8, gasFee: 33.0 },
      { id: "en4", month: monthKey(-2), water: 13.1, waterFee: 45.6, electric: 242, electricFee: 141.4, gas: 10.2, gasFee: 34.4 },
      { id: "en5", month: monthKey(-1), water: 11.9, waterFee: 41.4, electric: 196, electricFee: 114.6, gas: 8.6, gasFee: 29.0 },
      { id: "en6", month: monthKey(0), water: 10.6, waterFee: 36.8, electric: 174, electricFee: 101.8, gas: 7.4, gasFee: 25.0 }
    ],

    /* ---------------- 证件档案 ---------------- */
    certs: [
      { id: "ce1", holder: "王先生", name: "居民身份证", number: "3301**********0011", authority: "杭州市公安局", issue: "2016-03-18", expire: "2036-03-18", note: "扫描件在文档归档" },
      { id: "ce2", holder: "王太太", name: "护照", number: "E12345***", authority: "浙江省公安厅", issue: "2019-05-06", expire: d(180), note: "计划明年出境，注意有效期需 6 个月以上" },
      { id: "ce3", holder: "王先生", name: "机动车驾驶证", number: "3301**********0011", authority: "杭州市交警支队", issue: "2020-08-12", expire: d(45), note: "可线上换证" },
      { id: "ce4", holder: "王先生", name: "不动产权证书", number: "浙(2021)杭州第0012345号", authority: "杭州市规划和自然资源局", issue: "2021-06-30", expire: "", note: "云栖花园 8-302" },
      { id: "ce5", holder: "王小满", name: "港澳通行证", number: "C12345***", authority: "杭州市公安局出入境", issue: "2023-09-01", expire: d(660), note: "" },
      { id: "ce6", holder: "奶奶", name: "社会保障卡（医保）", number: "3301**********8821", authority: "杭州市人社局", issue: "2018-01-20", expire: "", note: "常用就诊卡" }
    ],

    /* ---------------- 保险保单 ---------------- */
    insurance: [
      { id: "in1", name: "家庭车险（交强 + 商业）", company: "中国人保", policyNo: "PICC-2025-88123", type: "车险", premium: 4260, start: "2025-12-01", end: d(21), remindDays: 30, note: "浙A·5D7K2" },
      { id: "in2", name: "家庭财产综合险", company: "平安产险", policyNo: "PA-2025-77420", type: "房屋险", premium: 680, start: "2025-11-20", end: d(10), remindDays: 30, note: "含水管爆裂责任" },
      { id: "in3", name: "百万医疗险（王先生）", company: "众安保险", policyNo: "ZA-2025-31002", type: "医疗险", premium: 486, start: "2025-06-01", end: d(198), remindDays: 30, note: "" },
      { id: "in4", name: "百万医疗险（王太太）", company: "众安保险", policyNo: "ZA-2025-31003", type: "医疗险", premium: 452, start: "2025-06-01", end: d(198), remindDays: 30, note: "" },
      { id: "in5", name: "少儿意外险（小满）", company: "太平洋保险", policyNo: "CPIC-2025-5521", type: "意外险", premium: 180, start: "2025-09-08", end: d(297), remindDays: 30, note: "含校内意外" }
    ],

    /* ---------------- 家电 / 资产 ---------------- */
    assets: [
      { id: "a1", name: "西门子洗碗机", cat: "大家电", place: "厨房", buyDate: "2025-10-12", price: 6899, warrantyMonths: 60, expire: d(328), serial: "SN-8823-0912", note: "13 套，含安装" },
      { id: "a2", name: "博世滚筒洗衣机", cat: "大家电", place: "阳台", buyDate: "2023-05-02", price: 4299, warrantyMonths: 36, expire: d(168), serial: "WG54A2X0AW", note: "10kg" },
      { id: "a3", name: "美的空调（主卧）", cat: "大家电", place: "主卧", buyDate: "2021-07-08", price: 3799, warrantyMonths: 72, expire: d(45), serial: "MD-KFR35-778", note: "1.5 匹变频" },
      { id: "a4", name: "海尔双开门冰箱", cat: "大家电", place: "厨房", buyDate: "2020-04-20", price: 5299, warrantyMonths: 120, expire: d(-260), serial: "HR-620L-8821", note: "已过保，运行正常" },
      { id: "a5", name: "索尼电视 65 寸", cat: "数码", place: "客厅", buyDate: "2022-11-11", price: 7999, warrantyMonths: 36, expire: d(120), serial: "SONY-65X90K", note: "" },
      { id: "a6", name: "石头扫地机器人", cat: "数码", place: "客厅", buyDate: "2024-06-18", price: 2699, warrantyMonths: 24, expire: d(86), serial: "ST-G20S-9921", note: "每两天跑一次" },
      { id: "a7", name: "松下净水器", cat: "厨卫", place: "厨房", buyDate: "2023-03-15", price: 2599, warrantyMonths: 24, expire: d(-30), serial: "PJ-RO400", note: "滤芯 6 个月一换" },
      { id: "a8", name: "实木餐桌（1.4m）", cat: "家具", place: "餐厅", buyDate: "2019-09-01", price: 3600, warrantyMonths: 12, expire: d(-1500), serial: "", note: "" }
    ],

    /* ---------------- 车辆保养 ---------------- */
    cars: [
      { id: "car1", name: "小灰", plate: "浙A·5D7K2", model: "大众途观 L 2021" },
      { id: "car2", name: "小白", plate: "浙A·8H3M6", model: "丰田卡罗拉 2018" }
    ],
    carRecords: [
      { id: "cr1", carId: "car1", date: d(-40), mileage: 48600, items: "更换机油机滤、空调滤芯", cost: 780, nextMileage: 53600, nextDate: d(320), note: "4S 店" },
      { id: "cr2", carId: "car1", date: d(-200), mileage: 43800, items: "大保养：火花塞、刹车油", cost: 1860, nextMileage: 53600, nextDate: d(160), note: "" },
      { id: "cr3", carId: "car1", date: d(-420), mileage: 39000, items: "更换四条轮胎", cost: 3200, nextMileage: 49000, nextDate: "", note: "米其林" },
      { id: "cr4", carId: "car2", date: d(-70), mileage: 76200, items: "更换机油机滤", cost: 460, nextMileage: 81200, nextDate: d(300), note: "途虎" },
      { id: "cr5", carId: "car2", date: d(-180), mileage: 72500, items: "更换电瓶、雨刮", cost: 720, nextMileage: 81200, nextDate: "", note: "" },
      { id: "cr6", carId: "car2", date: d(-380), mileage: 68000, items: "年检 + 四轮定位", cost: 520, nextMileage: 73000, nextDate: "", note: "" }
    ],

    /* ---------------- 房屋维修 ---------------- */
    repairs: [
      { id: "rp1", place: "厨房水槽", cat: "管道", date: d(-12), cost: 180, status: "已完成", nextCheck: d(178), note: "下水管接口渗水，已换软管" },
      { id: "rp2", place: "主卧空调", cat: "电器", date: d(-3), cost: 0, status: "进行中", nextCheck: "", note: "不制冷，售后上门检测，等配件" },
      { id: "rp3", place: "儿童房墙面", cat: "墙面", date: d(-60), cost: 620, status: "已完成", nextCheck: d(600), note: "靠窗位置返潮，重新批腻子" },
      { id: "rp4", place: "入户门锁", cat: "门锁", date: d(-150), cost: 980, status: "已完成", nextCheck: d(80), note: "换成指纹锁，质保两年" },
      { id: "rp5", place: "卫生间", cat: "水电", date: d(-25), cost: 240, status: "待处理", nextCheck: "", note: "浴霸开关偶尔跳闸，待换开关" },
      { id: "rp6", place: "阳台", cat: "防水", date: d(-400), cost: 2200, status: "已完成", nextCheck: d(-35), note: "地面防水重做，建议复查" }
    ],

    /* ---------------- 家庭环境 ---------------- */
    homeenv: [
      { id: "env1", room: "客厅", date: TODAY, temp: 22.4, humidity: 48, pm25: 18, co2: 620 },
      { id: "env2", room: "主卧", date: TODAY, temp: 21.8, humidity: 52, pm25: 15, co2: 560 },
      { id: "env3", room: "儿童房", date: TODAY, temp: 22.1, humidity: 50, pm25: 16, co2: 590 },
      { id: "env4", room: "厨房", date: TODAY, temp: 23.6, humidity: 55, pm25: 24, co2: 700 },
      { id: "env5", room: "客厅", date: d(-1), temp: 21.9, humidity: 51, pm25: 21, co2: 640 },
      { id: "env6", room: "主卧", date: d(-1), temp: 21.4, humidity: 54, pm25: 17, co2: 580 },
      { id: "env7", room: "儿童房", date: d(-1), temp: 21.7, humidity: 53, pm25: 19, co2: 610 },
      { id: "env8", room: "厨房", date: d(-1), temp: 23.1, humidity: 58, pm25: 29, co2: 720 }
    ],

    /* ---------------- 家庭药箱 ---------------- */
    medkit: [
      { id: "mk1", name: "布洛芬混悬液", cat: "退烧", spec: "100ml", qty: 1, unit: "瓶", place: "客厅药箱上层", expire: d(300), usage: "发热 ≥38.5℃ 时 5ml，间隔 6 小时" },
      { id: "mk2", name: "感冒灵颗粒", cat: "感冒", spec: "10g × 9 袋", qty: 1, unit: "盒", place: "客厅药箱上层", expire: d(80), usage: "一次 1 袋，一日 3 次" },
      { id: "mk3", name: "创可贴", cat: "外伤", spec: "100 片", qty: 1, unit: "盒", place: "玄关抽屉", expire: d(420), usage: "按需" },
      { id: "mk4", name: "碘伏消毒液", cat: "外伤", spec: "100ml", qty: 1, unit: "瓶", place: "玄关抽屉", expire: d(240), usage: "外用，涂擦伤口" },
      { id: "mk5", name: "蒙脱石散", cat: "肠胃", spec: "3g × 10 袋", qty: 1, unit: "盒", place: "客厅药箱下层", expire: d(55), usage: "一次 1 袋，一日 3 次" },
      { id: "mk6", name: "维生素 D3 滴剂", cat: "保健", spec: "10ml", qty: 1, unit: "瓶", place: "厨房冰箱门", expire: d(160), usage: "每日 1 滴" },
      { id: "mk7", name: "云南白药气雾剂", cat: "外伤", spec: "85g", qty: 1, unit: "瓶", place: "客厅药箱下层", expire: d(-20), usage: "外用，喷于患处" }
    ],

    /* ---------------- 健康档案 ---------------- */
    health: [
      { id: "h1", member: "王先生", date: d(-3), type: "体征", item: "体重", value: "72.6", unit: "kg", note: "比上月减少 0.8kg" },
      { id: "h2", member: "王先生", date: d(-3), type: "体征", item: "血压", value: "128/82", unit: "mmHg", note: "服药后稳定" },
      { id: "h3", member: "王太太", date: d(-5), type: "就诊", item: "年度体检", value: "", unit: "", note: "各项指标正常，建议补维 D" },
      { id: "h4", member: "小满", date: d(-14), type: "疫苗", item: "流感疫苗（第二针）", value: "", unit: "", note: "社区医院，无不良反应" },
      { id: "h5", member: "小满", date: d(-30), type: "体征", item: "身高", value: "128.5", unit: "cm", note: "" },
      { id: "h6", member: "奶奶", date: d(-7), type: "用药", item: "碳酸钙 D3", value: "2 片/日", unit: "", note: "随午餐" },
      { id: "h7", member: "奶奶", date: d(-7), type: "就诊", item: "内分泌复查", value: "", unit: "", note: "血糖偏高，调整饮食" },
      { id: "h8", member: "王太太", date: d(-40), type: "体征", item: "体重", value: "54.2", unit: "kg", note: "" }
    ],

    /* ---------------- 孩子成长 ---------------- */
    children: [
      { id: "ch1", name: "王小满", birth: "2018-09-08", gender: "女", note: "三年级，喜欢画画" },
      { id: "ch2", name: "王小川", birth: "2022-04-16", gender: "男", note: "幼儿园中班" }
    ],
    growthRecords: [
      { id: "g1", childId: "ch1", date: d(-30), type: "身高", title: "身高 128.5 cm", value: "128.5", unit: "cm", note: "" },
      { id: "g2", childId: "ch1", date: d(-30), type: "体重", title: "体重 26.4 kg", value: "26.4", unit: "kg", note: "" },
      { id: "g3", childId: "ch1", date: d(-14), type: "疫苗", title: "接种流感疫苗", value: "", unit: "", note: "第二针" },
      { id: "g4", childId: "ch1", date: d(-90), type: "里程碑", title: "第一次独立完成手抄报", value: "", unit: "", note: "主题是秋天" },
      { id: "g5", childId: "ch2", date: d(-20), type: "身高", title: "身高 104.2 cm", value: "104.2", unit: "cm", note: "" },
      { id: "g6", childId: "ch2", date: d(-20), type: "体重", title: "体重 17.1 kg", value: "17.1", unit: "kg", note: "" },
      { id: "g7", childId: "ch2", date: d(-60), type: "里程碑", title: "会说完整的句子", value: "", unit: "", note: "「妈妈我们再去公园吧」" },
      { id: "g8", childId: "ch2", date: d(-120), type: "疫苗", title: "水痘疫苗第二针", value: "", unit: "", note: "" }
    ],

    /* ---------------- 宠物 ---------------- */
    pets: [
      { id: "p1", name: "豆豆", species: "狗", breed: "柯基", birth: "2021-05-12", gender: "公", weight: 12.6, chip: "900215000123456", clinic: "爱宠动物医院", note: "怕打雷，喜欢球" },
      { id: "p2", name: "年糕", species: "猫", breed: "英国短毛猫", birth: "2023-02-08", gender: "母", weight: 4.3, chip: "900215000654321", clinic: "爱宠动物医院", note: "挑食，只吃冻干" }
    ],
    petRecords: [
      { id: "pr1", petId: "p1", date: d(-10), type: "驱虫", note: "体外驱虫，福来恩" },
      { id: "pr2", petId: "p1", date: d(-45), type: "疫苗", note: "狂犬疫苗年检" },
      { id: "pr3", petId: "p1", date: d(-2), type: "洗澡", note: "洗澡 + 修脚底毛" },
      { id: "pr4", petId: "p1", date: d(-90), type: "体检", note: "血常规正常，体重略增" },
      { id: "pr5", petId: "p2", date: d(-20), type: "驱虫", note: "体内驱虫" },
      { id: "pr6", petId: "p2", date: d(-60), type: "疫苗", note: "猫三联加强针" },
      { id: "pr7", petId: "p2", date: d(-8), type: "喂食", note: "换成低敏粮，观察中" }
    ],

    /* ---------------- 绿植 ---------------- */
    plants: [
      { id: "pl1", name: "绿萝", variety: "天南星科", place: "客厅电视柜", startDate: "2023-04-10", waterCycle: 5, fertCycle: 30, lastWater: d(-6), lastFert: d(-28), note: "叶片有点发黄，减少浇水" },
      { id: "pl2", name: "龟背竹", variety: "天南星科", place: "客厅窗边", startDate: "2024-03-18", waterCycle: 7, fertCycle: 30, lastWater: d(-2), lastFert: d(-20), note: "长了两片新叶" },
      { id: "pl3", name: "薄荷", variety: "唇形科", place: "厨房窗台", startDate: "2026-05-02", waterCycle: 2, fertCycle: 20, lastWater: d(-4), lastFert: d(-25), note: "可以摘来做冷饮" },
      { id: "pl4", name: "琴叶榕", variety: "桑科", place: "书房", startDate: "2022-10-01", waterCycle: 10, fertCycle: 45, lastWater: d(-9), lastFert: d(-50), note: "怕空调直吹" }
    ],
    plantLogs: [
      { id: "plg1", plantId: "pl1", date: d(-6), type: "浇水", note: "300ml" },
      { id: "plg2", plantId: "pl1", date: d(-28), type: "施肥", note: "通用营养液 5ml" },
      { id: "plg3", plantId: "pl2", date: d(-2), type: "浇水", note: "" },
      { id: "plg4", plantId: "pl2", date: d(-45), type: "换盆", note: "换 25cm 盆" },
      { id: "plg5", plantId: "pl3", date: d(-4), type: "浇水", note: "" },
      { id: "plg6", plantId: "pl4", date: d(-9), type: "浇水", note: "浇透" },
      { id: "plg7", plantId: "pl4", date: d(-70), type: "修剪", note: "剪掉底部老叶" }
    ],

    /* ---------------- 家用手册 Wiki ---------------- */
    wikiPages: [
      {
        id: "w1", title: "家里 WiFi 与网络设置", cat: "网络", tags: ["WiFi", "路由器", "必备"], updatedAt: d(-5),
        content: "## 主网络\n\n| 项目 | 内容 |\n| --- | --- |\n| 名称 | MyHome-5G |\n| 密码 | `home-2026-wifi` |\n| 路由器位置 | 客厅电视柜下层 |\n\n## 访客网络\n\n名称 `MyHome-Guest`，密码 `welcome-home`，限速 50M。\n\n## 常见问题\n\n- 网络变慢：先重启光猫，等 2 分钟再重启路由器。\n- 智能设备连不上：确认连的是 2.4G 频段。\n\n> 路由器管理地址 `192.168.1.1`，管理员密码在密码箱「家用」分类。"
      },
      {
        id: "w2", title: "热水器使用与保养", cat: "家电", tags: ["热水器", "说明书"], updatedAt: d(-18),
        content: "## 基本操作\n\n1. 通电后长按 power 键 2 秒开机。\n2. 旋钮调到 45℃ 即可，冬季可到 50℃。\n3. 长期不用请关闭进水阀并排空。\n\n## 保养\n\n- 每 6 个月清洗一次滤网。\n- 每 2 年请师傅除一次水垢。\n\n## 报修\n\n品牌：林内，售后电话 `400-888-1688`，报修时提供机身编号（在侧面铭牌）。"
      },
      {
        id: "w3", title: "物业 / 水电燃气联系方式", cat: "服务", tags: ["物业", "缴费", "电话"], updatedAt: d(-40),
        content: "## 联系方式\n\n- 物业服务中心：`0571-8612 3456`（24 小时）\n- 报修小程序：云栖花园 → 一键报修\n- 水电燃气：支付宝 → 生活缴费\n\n## 缴费时间\n\n- 物业费：每季度首月 10 日前\n- 水费 / 电费：每月自动扣款\n- 燃气费：每月 15 日前\n\n## 垃圾投放\n\n早上 7:00-9:00，晚上 18:00-20:00，投放点在 3 号楼东侧。"
      },
      {
        id: "w4", title: "冰箱除霜与清洁", cat: "家电", tags: ["冰箱", "清洁"], updatedAt: d(-60),
        content: "## 除霜步骤\n\n1. 提前清空冷藏室，食物放保温箱。\n2. 断电，打开门自然化霜（底部垫毛巾）。\n3. 用温水 + 小苏打擦拭内壁。\n4. 擦干后通电，2 小时后再放食物。\n\n## 日常\n\n- 每月擦一次密封条。\n- 冷藏 4℃、冷冻 -18℃ 最省电。"
      },
      {
        id: "w5", title: "家电保修卡放在哪", cat: "家电", tags: ["保修", "归档"], updatedAt: d(-100),
        content: "所有纸质保修卡、发票统一放在书房 **右侧抽屉第二格** 的透明文件袋里，按购买年份分袋。\n\n重要单据同时扫描存档在「家庭文档归档」应用：\n\n- 洗碗机保修卡（整机 5 年）\n- 洗衣机说明书\n- 购房合同与车位协议"
      },
      {
        id: "w6", title: "小满的过敏与用药须知", cat: "健康", tags: ["孩子", "过敏", "就医"], updatedAt: d(-9),
        content: "## 过敏史\n\n- 青霉素过敏（皮试阳性）\n- 芒果轻微口周发红\n\n## 常用药\n\n| 症状 | 药 | 剂量 |\n| --- | --- | --- |\n| 发热 ≥38.5℃ | 布洛芬混悬液 | 5ml / 次，间隔 6 小时 |\n| 流涕 | 生理性海水喷雾 | 每侧 2 喷 |\n\n> 就诊优先去社区医院儿科，医保卡在玄关卡包。"
      }
    ],

    /* ---------------- 家庭相册 ---------------- */
    albums: [
      { id: "al1", name: "西湖秋游", desc: "十一月的一个晴天", note: "北山街 → 曲院风荷 → 楼外楼，小满一路捡枫叶。", cover: "assets/photos/p1.jpg" },
      { id: "al2", name: "家里的日常", desc: "随手记录", note: "做饭、写作业、豆豆打盹。", cover: "assets/photos/p4.jpg" },
      { id: "al3", name: "小满的生日", desc: "八岁", note: "草莓蛋糕，邀请了两个同学来家里。", cover: "assets/photos/p7.jpg" }
    ],
    photos: [
      { id: "ph1", albumId: "al1", title: "北山街的梧桐", desc: "午后逆光", note: "", takenAt: d(-9), place: "杭州 · 北山街", device: "iPhone 15 Pro", people: "小满、王太太", src: "assets/photos/p1.jpg" },
      { id: "ph2", albumId: "al1", title: "曲院风荷", desc: "荷叶已枯，光很好", note: "", takenAt: d(-9), place: "杭州 · 曲院风荷", device: "iPhone 15 Pro", people: "", src: "assets/photos/p2.jpg" },
      { id: "ph3", albumId: "al1", title: "楼外楼午餐", desc: "西湖醋鱼和龙井虾仁", note: "小满最爱虾仁", takenAt: d(-9), place: "杭州 · 楼外楼", device: "iPhone 15 Pro", people: "", src: "assets/photos/p3.jpg" },
      { id: "ph4", albumId: "al2", title: "厨房的下午", desc: "准备晚饭", note: "", takenAt: d(-16), place: "家 · 厨房", device: "相机", people: "王太太", src: "assets/photos/p4.jpg" },
      { id: "ph5", albumId: "al2", title: "豆豆打盹", desc: "阳台的太阳", note: "它最喜欢那块垫子", takenAt: d(-20), place: "家 · 阳台", device: "相机", people: "", src: "assets/photos/p5.jpg" },
      { id: "ph6", albumId: "al2", title: "写作业", desc: "周日下午", note: "", takenAt: d(-23), place: "家 · 书房", device: "iPhone 15 Pro", people: "小满", src: "assets/photos/p6.jpg" },
      { id: "ph7", albumId: "al3", title: "八岁生日", desc: "许愿", note: "愿望是要一只小仓鼠", takenAt: d(-68), place: "家 · 餐厅", device: "相机", people: "小满、王太太、王先生", src: "assets/photos/p7.jpg" },
      { id: "ph8", albumId: "al3", title: "草莓蛋糕", desc: "自己挑的", note: "", takenAt: d(-68), place: "家 · 餐厅", device: "相机", people: "", src: "assets/photos/p8.jpg" },
      { id: "ph9", albumId: "al1", title: "回程的日落", desc: "车窗外", note: "", takenAt: d(-9), place: "杭州 · 南山路", device: "iPhone 15 Pro", people: "", src: "assets/photos/p9.jpg" }
    ],

    /* ---------------- 图书 ---------------- */
    books: [
      { id: "bk1", title: "人类简史", author: "尤瓦尔·赫拉利", cat: "历史", publisher: "中信出版社", pubDate: "2014-11", year: 2014, isbn: "9787508647357", status: "已读", borrowed: "在库", rating: 5, note: "值得重读" },
      { id: "bk2", title: "三体", author: "刘慈欣", cat: "科幻", publisher: "重庆出版社", pubDate: "2008-01", year: 2008, isbn: "9787536692930", status: "在读", borrowed: "借出", rating: 5, note: "借给老周了，月底要回" },
      { id: "bk3", title: "小狗钱钱", author: "博多·舍费尔", cat: "亲子", publisher: "四川文艺出版社", pubDate: "2019-06", year: 2019, isbn: "9787541153846", status: "在读", borrowed: "在库", rating: 4, note: "和小满一起读" },
      { id: "bk4", title: "设计中的设计", author: "原研哉", cat: "设计", publisher: "山东人民出版社", pubDate: "2006-11", year: 2006, isbn: "9787209040365", status: "已读", borrowed: "在库", rating: 4, note: "" },
      { id: "bk5", title: "家庭收纳全书", author: "石阪京子", cat: "生活", publisher: "江苏凤凰", pubDate: "2021-03", year: 2021, isbn: "9787559454881", status: "想读", borrowed: "在库", rating: 0, note: "等有空再看" },
      { id: "bk6", title: "DK 儿童百科", author: "DK 出版社", cat: "亲子", publisher: "科学普及出版社", pubDate: "2020-09", year: 2020, isbn: "9787110100141", status: "在读", borrowed: "在库", rating: 5, note: "小满的床头书" },
      { id: "bk7", title: "万历十五年", author: "黄仁宇", cat: "历史", publisher: "中华书局", pubDate: "2007-01", year: 2007, isbn: "9787101052039", status: "想读", borrowed: "在库", rating: 0, note: "" }
    ],

    /* ---------------- 影视 ---------------- */
    films: [
      { id: "f1", title: "漫长的季节", type: "剧集", platform: "腾讯视频", status: "已看", rating: 5, year: 2023, season: 1, episode: 12, note: "剧本和表演都好" },
      { id: "f2", title: "龙猫", type: "电影", platform: "本地", status: "在看", rating: 5, year: 1988, season: "", episode: "", note: "周末家庭电影夜" },
      { id: "f3", title: "蓝色星球 II", type: "纪录片", platform: "Bilibili", status: "已看", rating: 5, year: 2017, season: "", episode: "", note: "画面极美" },
      { id: "f4", title: "乐队的夏天 第三季", type: "综艺", platform: "爱奇艺", status: "在看", rating: 4, year: 2025, season: 3, episode: 5, note: "" },
      { id: "f5", title: "宇宙探索编辑部", type: "电影", platform: "爱奇艺", status: "想看", rating: 0, year: 2023, season: "", episode: "", note: "听说很怪但好看" },
      { id: "f6", title: "狂飙", type: "剧集", platform: "爱奇艺", status: "已看", rating: 4, year: 2023, season: 1, episode: 39, note: "" },
      { id: "f7", title: "小猪佩奇", type: "动画", platform: "本地", status: "在看", rating: 0, year: 2004, season: 8, episode: 12, note: "给弟弟看的" }
    ],

    /* ---------------- 旅游 ---------------- */
    trips: [
      { id: "tr1", name: "西湖秋游", dest: "杭州", start: d(-9), end: d(-9), budget: 600, currency: "CNY", note: "当天来回，步行 + 打车" },
      { id: "tr2", name: "厦门亲子游", dest: "厦门", start: d(-75), end: d(-71), budget: 8600, currency: "CNY", note: "住鼓浪屿一晚，环岛路骑车" },
      { id: "tr3", name: "春节回绍兴", dest: "绍兴", start: d(70), end: d(75), budget: 3000, currency: "CNY", note: "提前订高铁票" }
    ],
    tripNotes: [
      { id: "tn1", tripId: "tr2", date: d(-75), title: "第一天：到达与沙茶面", content: "中午到厦门，住在中山路附近。下午逛八市，晚上吃了沙茶面和土笋冻。" },
      { id: "tn2", tripId: "tr2", date: d(-74), title: "第二天：鼓浪屿", content: "早上第一班船上岛，人少。爬了日光岩，小满在沙滩上玩了很久。" },
      { id: "tn3", tripId: "tr2", date: d(-72), title: "第三天：环岛路骑行", content: "租了三人自行车，从曾厝垵骑到黄厝，海风很舒服。" },
      { id: "tn4", tripId: "tr1", date: d(-9), title: "北山街 → 曲院风荷", content: "沿着西湖走了半圈，梧桐叶开始黄了，中午在楼外楼吃饭。" },
      { id: "tn5", tripId: "tr3", date: d(70), title: "待办：订票与行程", content: "提前 30 天订高铁，外公家附近订一间民宿。" }
    ],
    footprints: [
      { id: "fp1", province: "浙江", city: "杭州", district: "西湖区", town: "", date: d(-9), note: "常住地" },
      { id: "fp2", province: "福建", city: "厦门", district: "思明区", town: "鼓浪屿", date: d(-74), note: "亲子游" },
      { id: "fp3", province: "浙江", city: "绍兴", district: "越城区", town: "", date: "2024-02-10", note: "外公家" },
      { id: "fp4", province: "北京", city: "北京", district: "东城区", town: "", date: "2023-10-02", note: "故宫与胡同" },
      { id: "fp5", province: "海南", city: "三亚", district: "海棠区", town: "", date: "2022-01-15", note: "第一次看海" },
      { id: "fp6", province: "上海", city: "上海", district: "黄浦区", town: "", date: "2021-05-01", note: "外滩" },
      { id: "fp7", province: "江苏", city: "苏州", district: "姑苏区", town: "平江路", date: "2020-10-03", note: "" },
      { id: "fp8", province: "安徽", city: "黄山", district: "黄山区", town: "", date: "2019-08-20", note: "爬山" }
    ],

    /* ---------------- 音乐（模拟播放） ---------------- */
    stations: [
      { id: "st1", name: "中央广播电视总台 · 音乐之声", desc: "华语流行与经典", genre: "流行" },
      { id: "st2", name: "中国国际广播电台 · 轻松调频", desc: "欧美流行", genre: "欧美" },
      { id: "st3", name: "上海经典音乐广播", desc: "古典与轻音乐", genre: "古典" },
      { id: "st4", name: "杭州交通之声", desc: "路况与早高峰", genre: "资讯" },
      { id: "st5", name: "亲子故事电台", desc: "睡前故事", genre: "亲子" },
      { id: "st6", name: "Lo-Fi 居家工作", desc: "安静背景音", genre: "氛围" }
    ],
    tracks: [
      { id: "s1", title: "晴天", artist: "周杰伦", album: "叶惠美", duration: 269, folder: "华语" },
      { id: "s2", title: "平凡之路", artist: "朴树", album: "猎户星座", duration: 302, folder: "华语" },
      { id: "s3", title: "Perfect", artist: "Ed Sheeran", album: "÷", duration: 263, folder: "欧美" },
      { id: "s4", title: "River Flows in You", artist: "Yiruma", album: "First Love", duration: 188, folder: "纯音乐" },
      { id: "s5", title: "夜空中最亮的星", artist: "逃跑计划", album: "世界", duration: 252, folder: "华语" },
      { id: "s6", title: "小星星变奏曲", artist: "群星", album: "儿童古典", duration: 356, folder: "亲子" },
      { id: "s7", title: "Sparks", artist: "Coldplay", album: "Parachutes", duration: 229, folder: "欧美" },
      { id: "s8", title: "菊次郎的夏天", artist: "久石让", album: "OST", duration: 195, folder: "纯音乐" }
    ],

    /* ---------------- 密码箱 ---------------- */
    vaultItems: [
      { id: "v1", name: "家庭 WiFi", cat: "网络", account: "MyHome-5G", password: "home-2026-wifi", url: "192.168.1.1", note: "管理员密码在路由器背面" },
      { id: "v2", name: "NAS 管理后台", cat: "网络", account: "admin", password: "Nas#Home2026", url: "192.168.1.20:5000", note: "照片自动备份" },
      { id: "v3", name: "视频会员", cat: "娱乐", account: "138****1122", password: "VipHome!2026", url: "v.qq.com", note: "月付 25 元" },
      { id: "v4", name: "招商银行网银", cat: "金融", account: "6225********8821", password: "Bank@2026#home", url: "cmbchina.com", note: "U 盾在书房抽屉" },
      { id: "v5", name: "小区门禁 App", cat: "生活", account: "138****1122", password: "Door2026", url: "", note: "" },
      { id: "v6", name: "医保服务平台", cat: "医疗", account: "3301**********0011", password: "Med!2026home", url: "fuwu.nhsa.gov.cn", note: "奶奶的账号也已绑定" }
    ],

    /* ---------------- 仓库 / 货架 / 收纳箱 / 物品 ----------------
       位置层级：仓库 → 货架 → 列/层 → 层上物品 或 收纳箱
       元器件箱额外有：抽屉（rows × cols）→ 小格（slots，1-3 格） */
    warehouses: [
      { id: "wh-a", name: "A 仓 · 电子工作室", code: "A", note: "靠窗货架，元件、开发板与常用工具" },
      { id: "wh-b", name: "B 仓 · 储藏间", code: "B", note: "大件耗材与备用工具" }
    ],
    shelves: [
      { id: "sh-a1", warehouseId: "wh-a", name: "货架 A1", cols: 5, layers: 4, note: "常用元件" },
      { id: "sh-a2", warehouseId: "wh-a", name: "货架 A2", cols: 4, layers: 5, note: "工具与测量" },
      { id: "sh-b1", warehouseId: "wh-b", name: "货架 B1", cols: 4, layers: 3, note: "耗材" },
      { id: "sh-b2", warehouseId: "wh-b", name: "货架 B2", cols: 3, layers: 4, note: "备用件" }
    ],
    storeBoxes: [
      { id: "bx-comp1", name: "电阻电容箱", type: "component", shelfId: "sh-a1", col: 1, layer: 1, rows: 4, cols: 6, slots: 2, slotMap: { "1-1": 3, "2-1": 3, "4-6": 1 }, note: "按阻值/容值分区" },
      { id: "bx-comp2", name: "芯片模块箱", type: "component", shelfId: "sh-a1", col: 1, layer: 2, rows: 3, cols: 4, slots: 3, slotMap: { "1-1": 2, "3-4": 1 }, note: "开发板与传感器" },
      { id: "bx-comp3", name: "螺丝垫片箱", type: "component", shelfId: "sh-b1", col: 1, layer: 1, rows: 2, cols: 3, slots: 2, slotMap: { "2-3": 1 }, note: "M2-M5 常用规格" },
      { id: "bx-n1", name: "工具收纳箱", type: "normal", shelfId: "sh-a2", col: 2, layer: 3, note: "常用工具" },
      { id: "bx-n2", name: "线材盒", type: "normal", shelfId: "sh-a2", col: 3, layer: 2, note: "杜邦线与电源线" }
    ],
    storeItems: [
      { id: "si-1", name: "电阻 10kΩ", model: "1/4W ±1%", cat: "电阻", qty: 200, unit: "只", minQty: 50, note: "最常用阻值", shelfId: "sh-a1", col: 1, layer: 1, boxId: "bx-comp1", drawerId: "bx-comp1-2-1", slot: 0 },
      { id: "si-2", name: "电阻 1kΩ", model: "1/4W ±1%", cat: "电阻", qty: 150, unit: "只", minQty: 50, note: "", shelfId: "sh-a1", col: 1, layer: 1, boxId: "bx-comp1", drawerId: "bx-comp1-2-1", slot: 1 },
      { id: "si-3", name: "电解电容 100µF", model: "25V 105℃", cat: "电容", qty: 80, unit: "只", minQty: 20, note: "", shelfId: "sh-a1", col: 1, layer: 1, boxId: "bx-comp1", drawerId: "bx-comp1-2-2", slot: 0 },
      { id: "si-4", name: "电解电容 10µF", model: "50V 105℃", cat: "电容", qty: 60, unit: "只", minQty: 20, note: "", shelfId: "sh-a1", col: 1, layer: 1, boxId: "bx-comp1", drawerId: "bx-comp1-2-2", slot: 1 },
      { id: "si-5", name: "LED 红色 5mm", model: "20mA 2.0V", cat: "其他", qty: 120, unit: "只", minQty: 30, note: "", shelfId: "sh-a1", col: 1, layer: 1, boxId: "bx-comp1", drawerId: "bx-comp1-3-1", slot: 0 },
      { id: "si-6", name: "二极管 1N4148", model: "DO-35", cat: "其他", qty: 90, unit: "只", minQty: 20, note: "", shelfId: "sh-a1", col: 1, layer: 1, boxId: "bx-comp1", drawerId: "bx-comp1-3-4", slot: 1 },
      { id: "si-7", name: "Arduino Nano", model: "CH340 兼容板", cat: "芯片/模块", qty: 2, unit: "块", minQty: 1, note: "含两片备用", shelfId: "sh-a1", col: 1, layer: 2, boxId: "bx-comp2", drawerId: "bx-comp2-1-1", slot: 0 },
      { id: "si-8", name: "ESP32 开发板", model: "WROOM-32", cat: "芯片/模块", qty: 3, unit: "块", minQty: 1, note: "", shelfId: "sh-a1", col: 1, layer: 2, boxId: "bx-comp2", drawerId: "bx-comp2-1-2", slot: 0 },
      { id: "si-9", name: "DHT22 温湿度传感器", model: "AM2302", cat: "传感器", qty: 5, unit: "个", minQty: 2, note: "", shelfId: "sh-a1", col: 1, layer: 2, boxId: "bx-comp2", drawerId: "bx-comp2-2-1", slot: 1 },
      { id: "si-10", name: "面包板", model: "830 孔", cat: "其他", qty: 4, unit: "块", minQty: 1, note: "", shelfId: "sh-a1", col: 3, layer: 2, boxId: "", drawerId: "", slot: "" },
      { id: "si-11", name: "杜邦线", model: "公对公 20cm", cat: "线材", qty: 3, unit: "包", minQty: 1, note: "", shelfId: "sh-a2", col: 3, layer: 2, boxId: "bx-n2", drawerId: "", slot: "" },
      { id: "si-12", name: "电烙铁", model: "60W 可调温", cat: "工具", qty: 1, unit: "把", minQty: 0, note: "", shelfId: "sh-a2", col: 2, layer: 3, boxId: "bx-n1", drawerId: "", slot: "" },
      { id: "si-13", name: "万用表", model: "UT61E", cat: "工具", qty: 1, unit: "台", minQty: 0, note: "", shelfId: "sh-a2", col: 2, layer: 4, boxId: "", drawerId: "", slot: "" },
      { id: "si-14", name: "螺丝刀套装", model: "24 合一", cat: "工具", qty: 1, unit: "套", minQty: 0, note: "", shelfId: "sh-a2", col: 2, layer: 3, boxId: "bx-n1", drawerId: "", slot: "" },
      { id: "si-15", name: "热缩管", model: "混装 2:1", cat: "耗材", qty: 2, unit: "盒", minQty: 1, note: "", shelfId: "sh-a2", col: 4, layer: 1, boxId: "", drawerId: "", slot: "" },
      { id: "si-16", name: "焊锡丝", model: "0.8mm 100g", cat: "耗材", qty: 1, unit: "卷", minQty: 2, note: "快用完了", shelfId: "sh-a2", col: 4, layer: 1, boxId: "", drawerId: "", slot: "" },
      { id: "si-17", name: "PLA 打印耗材", model: "1.75mm 白", cat: "耗材", qty: 5, unit: "卷", minQty: 2, note: "", shelfId: "sh-b1", col: 2, layer: 2, boxId: "", drawerId: "", slot: "" },
      { id: "si-18", name: "标签纸", model: "24×10mm", cat: "耗材", qty: 1, unit: "卷", minQty: 2, note: "", shelfId: "sh-b1", col: 3, layer: 1, boxId: "", drawerId: "", slot: "" },
      { id: "si-19", name: "M3 螺丝", model: "十字盘头 8mm", cat: "其他", qty: 300, unit: "颗", minQty: 80, note: "", shelfId: "sh-b1", col: 1, layer: 1, boxId: "bx-comp3", drawerId: "bx-comp3-1-2", slot: 0 },
      { id: "si-20", name: "扎带", model: "3×100mm", cat: "耗材", qty: 2, unit: "包", minQty: 1, note: "", shelfId: "sh-b2", col: 2, layer: 2, boxId: "", drawerId: "", slot: "" }
    ],

    /* ---------------- 借出归还 ---------------- */
    lendings: [
      { id: "ln1", itemId: "si-12", name: "电烙铁", qty: 1, unit: "把", borrower: "邻居老陈", contact: "微信", outDate: d(-6), dueDate: d(1), returnDate: "", status: "借出", note: "焊阳台灯带，含烙铁架" },
      { id: "ln2", itemId: "si-8", name: "ESP32 开发板", qty: 2, unit: "块", borrower: "同事小林", contact: "138****2233", outDate: d(-12), dueDate: d(-2), returnDate: "", status: "借出", note: "做温湿度项目，已逾期" },
      { id: "ln3", itemId: "", name: "冲击钻", qty: 1, unit: "台", borrower: "楼上刘师傅", contact: "", outDate: d(-20), dueDate: d(-15), returnDate: d(-14), status: "已归还", note: "装电视挂架，已还" },
      { id: "ln4", itemId: "si-13", name: "万用表", qty: 1, unit: "台", borrower: "王先生", contact: "", outDate: d(-30), dueDate: d(-20), returnDate: d(-22), status: "已归还", note: "带去公司用了两天" },
      { id: "ln5", itemId: "si-14", name: "螺丝刀套装", qty: 1, unit: "套", borrower: "邻居小周", contact: "微信", outDate: d(-3), dueDate: d(11), returnDate: "", status: "借出", note: "" }
    ],

    /* ---------------- 缴费与账单 ---------------- */
    bills: [
      { id: "bill1", name: "物业费", cat: "物业", amount: 860, cycle: "每季", nextDate: d(16), autoPay: false, account: "招商银行", lastPaid: d(-74), lastAmount: 860, note: "物业 App 可直接缴" },
      { id: "bill2", name: "电费", cat: "水电燃气", amount: 186, cycle: "每月", nextDate: d(3), autoPay: true, account: "支付宝代扣", lastPaid: d(-27), lastAmount: 174, note: "" },
      { id: "bill3", name: "水费", cat: "水电燃气", amount: 42, cycle: "每月", nextDate: d(5), autoPay: true, account: "支付宝代扣", lastPaid: d(-25), lastAmount: 41, note: "" },
      { id: "bill4", name: "燃气费", cat: "水电燃气", amount: 28, cycle: "每月", nextDate: d(8), autoPay: true, account: "支付宝代扣", lastPaid: d(-22), lastAmount: 30, note: "" },
      { id: "bill5", name: "宽带续费", cat: "通讯", amount: 129, cycle: "每月", nextDate: d(12), autoPay: true, account: "微信", lastPaid: d(-18), lastAmount: 129, note: "300M 家庭宽带" },
      { id: "bill6", name: "信用卡还款", cat: "金融", amount: 3200, cycle: "每月", nextDate: d(2), autoPay: false, account: "招商银行", lastPaid: d(-28), lastAmount: 2860, note: "账单日 5 号，还款日 25 号" },
      { id: "bill7", name: "小满美术课", cat: "教育", amount: 1200, cycle: "每季", nextDate: d(25), autoPay: false, account: "招商银行", lastPaid: d(-65), lastAmount: 1200, note: "12 课时" },
      { id: "bill8", name: "车险续费", cat: "保险", amount: 4260, cycle: "每年", nextDate: d(21), autoPay: false, account: "人保", lastPaid: d(-344), lastAmount: 4260, note: "与保险应用里的保单同步" }
    ],

    /* ---------------- 家务值日 ---------------- */
    chores: [
      { id: "ch1", name: "倒垃圾", cycle: "每天", points: 2, members: ["王先生", "王太太", "小满"], turnIndex: 0, nextDate: d(0), lastDone: d(-1), note: "厨余 20:00 前投放" },
      { id: "ch2", name: "扫地 / 拖地", cycle: "每周", points: 5, members: ["王先生", "王太太"], turnIndex: 1, nextDate: d(0), lastDone: d(-7), note: "客厅与餐厅" },
      { id: "ch3", name: "换床单", cycle: "每两周", points: 5, members: ["王先生", "王太太"], turnIndex: 0, nextDate: d(2), lastDone: d(-12), note: "主卧与次卧" },
      { id: "ch4", name: "浇花", cycle: "每周", points: 3, members: ["小满"], turnIndex: 0, nextDate: d(1), lastDone: d(-6), note: "阳台与客厅绿植" },
      { id: "ch5", name: "清理猫砂", cycle: "每天", points: 3, members: ["王先生", "王太太"], turnIndex: 1, nextDate: d(-1), lastDone: d(-2), note: "阳台猫砂盆" },
      { id: "ch6", name: "整理书桌", cycle: "每周", points: 2, members: ["小满"], turnIndex: 0, nextDate: d(3), lastDone: d(-4), note: "" }
    ],
    choreLogs: [
      { id: "cl1", choreId: "ch1", date: d(-1), member: "王先生", points: 2 },
      { id: "cl2", choreId: "ch1", date: d(-2), member: "王太太", points: 2 },
      { id: "cl3", choreId: "ch1", date: d(-3), member: "小满", points: 2 },
      { id: "cl4", choreId: "ch2", date: d(-7), member: "王太太", points: 5 },
      { id: "cl5", choreId: "ch3", date: d(-12), member: "王先生", points: 5 },
      { id: "cl6", choreId: "ch4", date: d(-6), member: "小满", points: 3 },
      { id: "cl7", choreId: "ch5", date: d(-2), member: "王太太", points: 3 },
      { id: "cl8", choreId: "ch6", date: d(-4), member: "小满", points: 2 }
    ],

    /* ---------------- 设备与网络档案 ---------------- */
    devices: [
      { id: "dv1", name: "主路由器", type: "路由器", brand: "华硕", model: "RT-AX88U", room: "客厅", ip: "192.168.1.1", mac: "A4:5E:60:11:22:21", firmware: "3.0.0.4.388", account: "admin（密码在密码箱）", purchase: d(-700), warrantyEnd: d(400), note: "双频合一，2.4G 供智能设备" },
      { id: "dv2", name: "NAS", type: "NAS", brand: "群晖", model: "DS923+", room: "书房", ip: "192.168.1.20", mac: "00:11:32:AA:BB:A7", firmware: "DSM 7.2", account: "admin（密码在密码箱）", purchase: d(-540), warrantyEnd: d(900), note: "照片自动备份" },
      { id: "dv3", name: "智能门锁", type: "智能家居", brand: "鹿客", model: "S50", room: "玄关", ip: "192.168.1.31", mac: "54:6C:AC:12:34:56", firmware: "1.8.2", account: "鹿客 App", purchase: d(-430), warrantyEnd: d(300), note: "电池约半年一换" },
      { id: "dv4", name: "扫地机器人", type: "智能家居", brand: "石头", model: "G20", room: "客厅", ip: "192.168.1.42", mac: "64:8C:BB:98:76:54", firmware: "4.5.6", account: "石头 App", purchase: d(-200), warrantyEnd: d(160), note: "每周清尘盒" },
      { id: "dv5", name: "打印机", type: "办公", brand: "爱普生", model: "L3253", room: "书房", ip: "192.168.1.50", mac: "38:9D:24:11:22:33", firmware: "1.0.4", account: "Epson Smart Panel", purchase: d(-320), warrantyEnd: d(45), note: "保修快到期" },
      { id: "dv6", name: "智能音箱", type: "智能家居", brand: "小米", model: "小爱 Pro", room: "客厅", ip: "192.168.1.55", mac: "50:8F:4C:AA:BB:CC", firmware: "1.9.6", account: "米家", purchase: d(-380), warrantyEnd: d(210), note: "" },
      { id: "dv7", name: "台式机", type: "电脑", brand: "自装", model: "i5-12400", room: "书房", ip: "192.168.1.60", mac: "2C:F0:5D:33:44:55", firmware: "Windows 11 24H2", account: "本地账户", purchase: d(-900), warrantyEnd: "", note: "主板保修到 2027 年" },
      { id: "dv8", name: "监控摄像头", type: "智能家居", brand: "萤石", model: "C6", room: "阳台", ip: "192.168.1.70", mac: "48:7A:3B:66:77:88", firmware: "5.3.2", account: "萤石云", purchase: d(-760), warrantyEnd: d(-30), note: "已过保，仍可正常使用" }
    ],

    /* ---------------- 预算与储蓄目标 ---------------- */
    budgets: [
      { id: "bg1", cat: "餐饮", limit: 3000, note: "含外卖与聚餐" },
      { id: "bg2", cat: "居家", limit: 1200, note: "日用与物业" },
      { id: "bg3", cat: "教育", limit: 1500, note: "课程与材料" },
      { id: "bg4", cat: "交通", limit: 800, note: "加油与打车" },
      { id: "bg5", cat: "医疗", limit: 500, note: "" },
      { id: "bg6", cat: "娱乐", limit: 500, note: "电影与周末" }
    ],
    goals: [
      { id: "goal1", name: "换车首付", target: 150000, saved: 52000, dueDate: "2027-06-30", monthlyPlan: 3000, note: "目标 15 万，先攒首付" },
      { id: "goal2", name: "家庭旅行基金", target: 20000, saved: 8500, dueDate: d(180), monthlyPlan: 1500, note: "明年暑假出行" },
      { id: "goal3", name: "应急备用金", target: 60000, saved: 32000, dueDate: "", monthlyPlan: 2000, note: "覆盖约 6 个月家庭开支" }
    ],

    /* ---------------- 快递与访客 ---------------- */
    parcels: [
      { id: "pk1", name: "3D 打印耗材", carrier: "顺丰", code: "SF1234 5678", pickup: "丰巢 A-12", arrived: d(0), status: "待取", pickedAt: "", note: "两卷 PLA，白色 + 黑色" },
      { id: "pk2", name: "元件收纳盒", carrier: "中通", code: "ZT-8823", pickup: "菜鸟驿站 3 号柜", arrived: d(-1), status: "待取", pickedAt: "", note: "6 个，放仓库" },
      { id: "pk3", name: "小满绘本", carrier: "京东", code: "JD-0921", pickup: "门口", arrived: d(-3), status: "已取", pickedAt: d(-3), note: "" }
    ],
    visitors: [
      { id: "vs1", name: "刘师傅", relation: "楼上邻居", date: d(0), time: "14:30", purpose: "还冲击钻", note: "" },
      { id: "vs2", name: "小林", relation: "同事", date: d(-4), time: "19:00", purpose: "来取 ESP32 开发板", note: "已离开" }
    ],

    /* ---------------- 孩子学习 ---------------- */
    courses: [
      { id: "co1", name: "美术", day: 6, start: "10:00", end: "11:30", place: "少年宫", teacher: "李老师", note: "带水彩笔" },
      { id: "co2", name: "钢琴", day: 3, start: "18:30", end: "19:15", place: "琴行", teacher: "周老师", note: "" },
      { id: "co3", name: "编程", day: 0, start: "14:00", end: "15:30", place: "线上", teacher: "王老师", note: "需要开电脑" },
      { id: "co4", name: "游泳", day: 6, start: "16:00", end: "17:00", place: "体育馆", teacher: "陈教练", note: "带泳镜" }
    ],
    homework: [
      { id: "hw1", subject: "语文", title: "朗读课文并写生字", due: d(0), status: "待完成", note: "" },
      { id: "hw2", subject: "数学", title: "口算练习 2 页", due: d(0), status: "待完成", note: "" },
      { id: "hw3", subject: "英语", title: "背 10 个单词", due: d(1), status: "待完成", note: "" },
      { id: "hw4", subject: "美术", title: "准备手工课彩纸", due: d(2), status: "已完成", note: "已放进书包" }
    ],
    readings: [
      { id: "rd1", title: "龙猫", author: "宫崎骏", date: d(-3), pages: 120, note: "一起读完" },
      { id: "rd2", title: "神奇校车 · 人体", author: "乔安娜·柯尔", date: d(-10), pages: 48, note: "" },
      { id: "rd3", title: "窗边的小豆豆", author: "黑柳彻子", date: d(-20), pages: 250, note: "读到第 6 章" }
    ],

    /* ---------------- 维保计划 ---------------- */
    upkeep: [
      { id: "up1", name: "空调清洗", cat: "家电", target: "客厅 + 主卧", cycle: "每半年", lastDone: d(-170), nextDate: d(14), cost: 240, vendor: "品牌售后", note: "两台挂机" },
      { id: "up2", name: "净水器滤芯", cat: "家电", target: "厨房 RO-400G", cycle: "每季", lastDone: d(-85), nextDate: d(5), cost: 180, vendor: "自己更换", note: "" },
      { id: "up3", name: "汽车保养", cat: "汽车", target: "浙A·5D7K2", cycle: "每半年", lastDone: d(-150), nextDate: d(30), cost: 800, vendor: "4S 店", note: "" },
      { id: "up4", name: "洗衣机清洁", cat: "家电", target: "阳台洗衣机", cycle: "每季", lastDone: d(-95), nextDate: d(-3), cost: 60, vendor: "自己清洁", note: "用清洁剂" },
      { id: "up5", name: "油烟机清洗", cat: "房屋", target: "厨房", cycle: "每年", lastDone: d(-270), nextDate: d(90), cost: 200, vendor: "家政", note: "" },
      { id: "up6", name: "燃气安检", cat: "房屋", target: "全屋", cycle: "每年", lastDone: d(-240), nextDate: d(120), cost: 0, vendor: "燃气公司", note: "免费安检" }
    ],

    /* ---------------- 应急与安全 ---------------- */
    emergencyContacts: [
      { id: "ec1", name: "急救", relation: "医疗", phone: "120", note: "说明地址、伤情与人数" },
      { id: "ec2", name: "火警", relation: "消防", phone: "119", note: "" },
      { id: "ec3", name: "报警", relation: "公安", phone: "110", note: "" },
      { id: "ec4", name: "物业服务中心", relation: "小区", phone: "0571-8612 3456", note: "24 小时值班" },
      { id: "ec5", name: "电力抢修", relation: "供电", phone: "95598", note: "" },
      { id: "ec6", name: "燃气抢修", relation: "燃气", phone: "95158", note: "闻到气味先关阀开窗" },
      { id: "ec7", name: "自来水服务", relation: "供水", phone: "96390", note: "" },
      { id: "ec8", name: "社区医院", relation: "医疗", phone: "0571-8600 1200", note: "步行约 10 分钟" }
    ],
    shutoffs: [
      { id: "so1", name: "总电闸", location: "玄关配电箱", note: "进门左手边，向上为开；跳闸前先关大功率电器" },
      { id: "so2", name: "总水阀", location: "厨房水槽下方", note: "顺时针关闭" },
      { id: "so3", name: "燃气总阀", location: "厨房灶台旁", note: "扳到与管道垂直即关闭" },
      { id: "so4", name: "热水器进水阀", location: "阳台", note: "长期不用时关闭并排空" }
    ],
    safetyGuides: [
      {
        id: "sg1", title: "燃气泄漏",
        steps: ["不要开关任何电器，也不要在室内打电话", "关闭燃气总阀，打开门窗通风", "到室外拨打燃气抢修 95158", "如有人头晕不适，拨打 120 并转移到通风处"]
      },
      {
        id: "sg2", title: "漏水",
        steps: ["关闭厨房总水阀", "断开可能进水区域的电源", "拍照记录，联系物业或维修", "用容器接水并移开电器与纸箱"]
      },
      {
        id: "sg3", title: "火灾",
        steps: ["拨打 119，说明小区、楼栋与楼层", "用湿毛巾捂住口鼻，低姿沿楼梯撤离", "不要乘坐电梯", "到小区集合点清点人数"]
      },
      {
        id: "sg4", title: "突然停电",
        steps: ["检查玄关总电闸是否跳闸", "确认邻居是否同样停电", "拨打 95598 报修", "关闭大功率电器，防止恢复瞬间过载"]
      }
    ],

    /* ---------------- 室外天气（演示数据） ----------------
       TODO: 接入真实天气 API 后替换，例如 GET /api/weather?city=杭州
       返回字段保持：city / condition / temp / low / high / wind / humidity / tip */
    outdoorWeather: [
      {
        id: "wx1",
        city: "杭州",
        lat: 30.2741,
        lon: 120.1551,
        condition: "多云",
        icon: "cloud-sun",
        temp: 20,
        low: 18,
        high: 24,
        wind: "东风 2 级",
        humidity: 61,
        tip: "早晚偏凉，出门加件薄外套",
        updatedAt: TODAY + " 07:40"
      }
    ]
  };
})();
