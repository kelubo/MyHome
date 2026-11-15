/* ==========================================================================
   weather.js — 室外天气（Open-Meteo 实时数据）
   · 免费、无需 API Key、支持浏览器 CORS
   · 15 分钟本地缓存；请求超时/断网时回退缓存或 mock 演示数据
   · 对页面统一输出：city / condition / icon / temp / low / high / wind / humidity / tip / updatedAt / isLive
   ========================================================================== */
(function (global) {
  var API = "https://api.open-meteo.com/v1/forecast";
  var CACHE_KEY = "myhome.weather.v1";
  var TTL = 15 * 60 * 1000;
  var TIMEOUT = 8000;

  /* WMO weather code → 中文描述 + 图标名（图标定义见 ui.js） */
  var CODES = {
    0: ["晴", "sun"],
    1: ["晴间多云", "cloud-sun"],
    2: ["多云", "cloud-sun"],
    3: ["阴", "cloud"],
    45: ["雾", "haze"],
    48: ["雾凇", "haze"],
    51: ["毛毛雨", "cloud-rain"],
    53: ["毛毛雨", "cloud-rain"],
    55: ["毛毛雨", "cloud-rain"],
    56: ["冻雨", "cloud-rain"],
    57: ["冻雨", "cloud-rain"],
    61: ["小雨", "cloud-rain"],
    63: ["中雨", "cloud-rain"],
    65: ["大雨", "cloud-rain"],
    66: ["冻雨", "cloud-rain"],
    67: ["冻雨", "cloud-rain"],
    71: ["小雪", "cloud-snow"],
    73: ["中雪", "cloud-snow"],
    75: ["大雪", "cloud-snow"],
    77: ["米雪", "cloud-snow"],
    80: ["阵雨", "cloud-rain"],
    81: ["阵雨", "cloud-rain"],
    82: ["强阵雨", "cloud-rain"],
    85: ["阵雪", "cloud-snow"],
    86: ["阵雪", "cloud-snow"],
    95: ["雷阵雨", "cloud-lightning"],
    96: ["雷阵雨", "cloud-lightning"],
    99: ["雷阵雨", "cloud-lightning"]
  };
  var RAIN = [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99];
  var SNOW = [71, 73, 75, 77, 85, 86];
  /* 图标 → 配色分组（页面用它给图标上色） */
  var TONES = {
    sun: "sun", "cloud-sun": "sun", cloud: "cloud",
    "cloud-rain": "rain", "cloud-snow": "snow",
    "cloud-lightning": "storm", haze: "haze"
  };

  function pad(n) { return String(n).padStart(2, "0"); }
  function timeText(d) { return pad(d.getHours()) + ":" + pad(d.getMinutes()); }

  function seed() {
    if (!global.Store) return null;
    var row = global.Store.all("outdoorWeather")[0];
    if (!row) return null;
    return row;
  }

  function fallback() {
    var row = seed();
    if (!row) {
      return {
        city: "杭州", condition: "暂无数据", icon: "cloud",
        temp: "--", low: "--", high: "--", wind: "", humidity: "",
        tip: "天气服务暂不可用", updatedAt: "", isLive: false
      };
    }
    return {
      city: row.city || "杭州",
      condition: row.condition || "多云",
      icon: row.icon || "cloud",
      temp: row.temp,
      low: row.low,
      high: row.high,
      wind: row.wind || "",
      humidity: row.humidity || "",
      tip: row.tip || "",
      updatedAt: row.updatedAt ? String(row.updatedAt).slice(11, 16) : "",
      isLive: false
    };
  }

  function readCache() {
    try {
      var raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      var o = JSON.parse(raw);
      return o && o.data ? o : null;
    } catch (e) { return null; }
  }
  function writeCache(data) {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify({ savedAt: Date.now(), data: data })); } catch (e) { /* 忽略 */ }
  }

  function dirText(deg) {
    var dirs = ["北", "东北", "东", "东南", "南", "西南", "西", "西北"];
    var n = Number(deg);
    if (isNaN(n)) return "";
    return dirs[Math.round(((n % 360) + 360) % 360 / 45) % 8] + "风";
  }

  function beaufort(kmh) {
    var t = [1, 6, 12, 20, 29, 39, 50, 62, 75, 89, 103, 118];
    var lv = 0;
    for (var i = 0; i < t.length; i++) if (kmh >= t[i]) lv = i + 1;
    return lv;
  }

  function buildTip(code, temp, high, low, windLv) {
    if (RAIN.indexOf(code) > -1) return "有雨，出门记得带伞";
    if (SNOW.indexOf(code) > -1) return "有雪，路面湿滑，注意保暖";
    if (temp >= 32) return "天气炎热，注意防晒补水";
    if (temp <= 3) return "天气寒冷，注意保暖";
    if (high - low >= 9) return "早晚温差大，出门带件外套";
    if (windLv >= 5) return "风力较大，注意防风";
    return "天气平稳，适合出门";
  }

  function normalize(j) {
    var row = seed() || {};
    var cur = j.current || {};
    var daily = j.daily || {};
    var code = Number(cur.weather_code);
    var info = CODES[code] || ["多云", "cloud"];
    var highs = daily.temperature_2m_max || [];
    var lows = daily.temperature_2m_min || [];
    var temp = Math.round(Number(cur.temperature_2m));
    var high = highs.length ? Math.round(Number(highs[0])) : temp;
    var low = lows.length ? Math.round(Number(lows[0])) : temp;
    var windLv = beaufort(Number(cur.wind_speed_10m) || 0);
    var dir = dirText(cur.wind_direction_10m);
    var wind = (dir ? dir + " " : "") + windLv + " 级";

    return {
      city: row.city || "杭州",
      condition: info[0],
      icon: info[1],
      temp: temp,
      low: low,
      high: high,
      wind: wind,
      humidity: Math.round(Number(cur.relative_humidity_2m) || 0),
      tip: buildTip(code, temp, high, low, windLv),
      updatedAt: timeText(new Date()),
      isLive: true
    };
  }

  function fetchWeather() {
    return new Promise(function (resolve, reject) {
      var row = seed() || {};
      var lat = row.lat || 30.2741;
      var lon = row.lon || 120.1551;
      var url = API + "?latitude=" + lat + "&longitude=" + lon +
        "&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,wind_direction_10m" +
        "&daily=temperature_2m_max,temperature_2m_min&timezone=Asia%2FShanghai&forecast_days=1";

      var ctrl = global.AbortController ? new AbortController() : null;
      var done = false;
      var timer = setTimeout(function () {
        if (done) return;
        done = true;
        if (ctrl) ctrl.abort();
        reject(new Error("weather timeout"));
      }, TIMEOUT);

      fetch(url, { signal: ctrl ? ctrl.signal : undefined, cache: "no-store" })
        .then(function (r) {
          if (!r.ok) throw new Error("weather http " + r.status);
          return r.json();
        })
        .then(function (j) {
          if (done) return;
          done = true;
          clearTimeout(timer);
          var data = normalize(j);
          writeCache(data);
          resolve(data);
        })
        .then(null, function (err) {
          if (done) return;
          done = true;
          clearTimeout(timer);
          reject(err);
        });
    });
  }

  var pending = null;

  global.Weather = {
    /* 天气图标配色分组：sun / cloud / rain / snow / storm / haze */
    tone: function (icon) { return TONES[icon] || "cloud"; },

    /* 同步读取：缓存 → 演示数据（用于首屏立即渲染） */
    cached: function () {
      var c = readCache();
      return c ? c.data : fallback();
    },

    /* 异步获取：缓存未过期直接返回，否则请求接口；失败时回退 */
    refresh: function (force) {
      if (!force) {
        var c = readCache();
        if (c && Date.now() - c.savedAt < TTL) return Promise.resolve(c.data);
      }
      if (pending) return pending;
      pending = fetchWeather().then(function (d) {
        pending = null;
        return d;
      }, function () {
        pending = null;
        var c2 = readCache();
        return c2 ? c2.data : fallback();
      });
      return pending;
    }
  };
})(window);
