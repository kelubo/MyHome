/* ==========================================================================
   library.js — 家用手册 / 家庭相册 / 音乐 / 旅游地图 / 家庭密码箱
   说明：全部交互基于 mock.js 数据与 store.js 的 Store / API，无外部依赖。
   ========================================================================== */
(function () {
  "use strict";

  /* ---------------------------- 公共工具 ---------------------------- */
  var PHOTO_SRC = [];
  for (var pi = 1; pi <= 9; pi++) PHOTO_SRC.push("assets/photos/p" + pi + ".jpg");

  var PROVINCES = [
    { full: "北京", abbr: "京" }, { full: "天津", abbr: "津" }, { full: "河北", abbr: "冀" },
    { full: "山西", abbr: "晋" }, { full: "内蒙古", abbr: "蒙" }, { full: "辽宁", abbr: "辽" },
    { full: "吉林", abbr: "吉" }, { full: "黑龙江", abbr: "黑" }, { full: "上海", abbr: "沪" },
    { full: "江苏", abbr: "苏" }, { full: "浙江", abbr: "浙" }, { full: "安徽", abbr: "皖" },
    { full: "福建", abbr: "闽" }, { full: "江西", abbr: "赣" }, { full: "山东", abbr: "鲁" },
    { full: "河南", abbr: "豫" }, { full: "湖北", abbr: "鄂" }, { full: "湖南", abbr: "湘" },
    { full: "广东", abbr: "粤" }, { full: "广西", abbr: "桂" }, { full: "海南", abbr: "琼" },
    { full: "重庆", abbr: "渝" }, { full: "四川", abbr: "川" }, { full: "贵州", abbr: "贵" },
    { full: "云南", abbr: "云" }, { full: "西藏", abbr: "藏" }, { full: "陕西", abbr: "陕" },
    { full: "甘肃", abbr: "甘" }, { full: "青海", abbr: "青" }, { full: "宁夏", abbr: "宁" },
    { full: "新疆", abbr: "新" }
  ];

  var tokenSeq = 0;

  function begin(root) {
    tokenSeq += 1;
    var token = "lib-" + tokenSeq;
    root.__libToken = token;
    return token;
  }

  function live(root, token) {
    return root.__libToken === token;
  }

  function skeletonHTML(rows) {
    var html = '<div class="stack">';
    var count = rows || 3;
    for (var i = 0; i < count; i++) {
      html += '<div class="skeleton" style="height:' + (i === 0 ? 84 : 118) + 'px"></div>';
    }
    return html + "</div>";
  }

  function splitTags(value) {
    return String(value || "")
      .split(/[,，;；]/)
      .map(function (s) { return s.trim(); })
      .filter(Boolean);
  }

  function fmtTime(sec) {
    var total = Math.max(0, Math.floor(Number(sec) || 0));
    var m = Math.floor(total / 60);
    var s = total % 60;
    return m + ":" + (s < 10 ? "0" + s : String(s));
  }

  /* 极简 Markdown：先整体转义，再做受控的行内格式，避免注入 */
  function mdInline(text) {
    var codes = [];
    var s = String(text == null ? "" : text).replace(/`([^`]+)`/g, function (m, code) {
      codes.push("<code>" + code + "</code>");
      return "\u0000" + (codes.length - 1) + "\u0000";
    });
    s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (m, label, url) {
      if (!/^(https?:\/\/|mailto:|#|\/(?!\/)|\.\.?\/)/i.test(url)) return label;
      var external = /^(https?:\/\/|mailto:)/i.test(url);
      return '<a href="' + url + '"' + (external ? ' target="_blank" rel="noopener noreferrer"' : "") + ">" + label + "</a>";
    });
    s = s.replace(/\u0000(\d+)\u0000/g, function (m, idx) {
      return codes[Number(idx)] || "";
    });
    return s;
  }

  function mdToHTML(src) {
    var lines = String(src || "").replace(/\r\n?/g, "\n").split("\n");
    var html = [];
    var i = 0;

    function isSpecial(line, idx) {
      if (/^\s*$/.test(line)) return true;
      if (/^\s*(#{1,4}\s|```|>\s?|[-*]\s|\d+\.\s)/.test(line)) return true;
      if (line.indexOf("|") > -1 && idx + 1 < lines.length &&
        /^[\s|:-]+$/.test(lines[idx + 1]) && lines[idx + 1].indexOf("-") > -1) return true;
      return false;
    }

    while (i < lines.length) {
      var line = lines[i];

      if (/^\s*$/.test(line)) { i++; continue; }

      if (/^```/.test(line)) {
        i++;
        var codeBuf = [];
        while (i < lines.length && !/^```/.test(lines[i])) {
          codeBuf.push(lines[i]);
          i++;
        }
        i++;
        html.push("<pre><code>" + UI.esc(codeBuf.join("\n")) + "</code></pre>");
        continue;
      }

      var heading = line.match(/^(#{1,4})\s+(.*)$/);
      if (heading) {
        var level = Math.min(3, heading[1].length);
        html.push("<h" + level + ">" + mdInline(UI.esc(heading[2])) + "</h" + level + ">");
        i++;
        continue;
      }

      if (/^\s*>\s?/.test(line)) {
        var quoteBuf = [];
        while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
          quoteBuf.push(lines[i].replace(/^\s*>\s?/, ""));
          i++;
        }
        html.push("<blockquote>" + mdInline(UI.esc(quoteBuf.join(" "))) + "</blockquote>");
        continue;
      }

      if (/^\s*[-*]\s+/.test(line)) {
        var ulItems = [];
        while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
          ulItems.push(lines[i].replace(/^\s*[-*]\s+/, ""));
          i++;
        }
        html.push("<ul>" + ulItems.map(function (item) {
          return "<li>" + mdInline(UI.esc(item)) + "</li>";
        }).join("") + "</ul>");
        continue;
      }

      if (/^\s*\d+\.\s+/.test(line)) {
        var olItems = [];
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
          olItems.push(lines[i].replace(/^\s*\d+\.\s+/, ""));
          i++;
        }
        html.push("<ol>" + olItems.map(function (item) {
          return "<li>" + mdInline(UI.esc(item)) + "</li>";
        }).join("") + "</ol>");
        continue;
      }

      if (line.indexOf("|") > -1 && i + 1 < lines.length &&
        /^[\s|:-]+$/.test(lines[i + 1]) && lines[i + 1].indexOf("-") > -1) {
        var headCells = line.replace(/^\s*\|/, "").replace(/\|\s*$/, "").split("|");
        i += 2;
        var bodyRows = [];
        while (i < lines.length && lines[i].indexOf("|") > -1 && !/^\s*$/.test(lines[i])) {
          bodyRows.push(lines[i].replace(/^\s*\|/, "").replace(/\|\s*$/, "").split("|"));
          i++;
        }
        var table = "<table><thead><tr>" + headCells.map(function (cell) {
          return "<th>" + mdInline(UI.esc(cell.trim())) + "</th>";
        }).join("") + "</tr></thead><tbody>" + bodyRows.map(function (row) {
          return "<tr>" + row.map(function (cell) {
            return "<td>" + mdInline(UI.esc(cell.trim())) + "</td>";
          }).join("") + "</tr>";
        }).join("") + "</tbody></table>";
        html.push(table);
        continue;
      }

      var para = [line];
      i++;
      while (i < lines.length && !isSpecial(lines[i], i)) {
        para.push(lines[i]);
        i++;
      }
      html.push("<p>" + mdInline(UI.esc(para.join(" "))) + "</p>");
    }

    return html.join("");
  }

  /* 复制到剪贴板：clipboard API 优先，失败时降级到临时 textarea */
  function copyText(text, okMsg) {
    var value = String(text == null ? "" : text);
    function fallback() {
      try {
        var ta = document.createElement("textarea");
        ta.value = value;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
        UI.toast(okMsg || "已复制", "ok");
      } catch (e) {
        UI.toast("复制失败，请手动选择文本", "danger");
      }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(value).then(function () {
        UI.toast(okMsg || "已复制", "ok");
      }).catch(fallback);
    } else {
      fallback();
    }
  }

  function downloadJSON(filename, data) {
    try {
      var blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
      UI.toast("已导出 " + filename, "ok");
    } catch (e) {
      UI.toast("导出失败，请检查浏览器权限", "danger");
    }
  }

  /* 音乐页计时器：离开页面时清理（模块级只注册一次 hashchange） */
  var musicTimer = null;
  function stopMusicTimer() {
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  }
  window.addEventListener("hashchange", stopMusicTimer);

  /* ============================= 1. 家用手册 ============================= */
  Pages.register({
    id: "wiki",
    name: "家用手册",
    group: "知识",
    icon: "book-open",
    desc: "WiFi、家电说明与家里那些口口相传的经验",
    keywords: "wiki 手册 说明书 知识库 家电 wifi 路由器 物业",
    render: function (root) {
      var token = begin(root);
      var all = [];
      var state = { q: "", cat: "全部", activeId: "" };
      var catsEl = null;
      var pageListEl = null;
      var mainEl = null;

      root.innerHTML = UI.pageHead({
        eyebrow: "知识 · 01",
        icon: "book-open",
        title: "家用手册",
        desc: "把 WiFi 密码、家电操作和物业电话写成能传下去的手册；支持极简 Markdown，改完即时生效。",
        actions: UI.btn({ label: "新建页面", icon: "plus", primary: true, id: "wikiNew" })
      }) + skeletonHTML(3);

      function cats() {
        var fixed = ["网络", "家电", "服务", "健康", "生活", "其他"];
        var found = [];
        all.forEach(function (p) {
          if (p.cat && found.indexOf(p.cat) === -1) found.push(p.cat);
        });
        found.sort(function (a, b) {
          var ia = fixed.indexOf(a);
          var ib = fixed.indexOf(b);
          if (ia === -1) ia = 99;
          if (ib === -1) ib = 99;
          return ia - ib;
        });
        var out = fixed.slice();
        found.forEach(function (cat) {
          if (out.indexOf(cat) === -1) out.push(cat);
        });
        return out;
      }

      function visiblePages() {
        var q = state.q.trim().toLowerCase();
        return all.filter(function (p) {
          if (state.cat !== "全部" && p.cat !== state.cat) return false;
          if (!q) return true;
          var hay = [p.title, p.cat, (p.tags || []).join(" "), p.content].join(" ").toLowerCase();
          return hay.indexOf(q) > -1;
        });
      }

      function current() {
        return all.filter(function (p) { return p.id === state.activeId; })[0] || null;
      }

      function openEditor(row) {
        var options = cats();
        UI.openForm({
          title: row ? "编辑页面" : "新建页面",
          sub: "正文支持 ## 标题、列表、表格、`代码`、代码块、引用、粗体与链接",
          size: "lg",
          fields: [
            { key: "title", label: "标题", type: "text", required: true, placeholder: "如 空调遥控器说明" },
            { key: "cat", label: "分类", type: "select", required: true, options: options },
            { key: "tags", label: "标签", type: "text", placeholder: "逗号分隔，如 WiFi, 路由器", hint: "中英文逗号均可" },
            { key: "content", label: "正文（Markdown）", type: "textarea", full: true, rows: 12, placeholder: "## 小标题\n\n- 一条说明\n- 另一条" }
          ],
          values: row ? {
            title: row.title,
            cat: row.cat,
            tags: (row.tags || []).join("，"),
            content: row.content
          } : {
            title: "",
            cat: state.cat === "全部" ? options[0] : state.cat,
            tags: "",
            content: ""
          },
          onSubmit: function (data) {
            var payload = {
              id: row ? row.id : Store.uid("w"),
              title: data.title,
              cat: data.cat,
              tags: splitTags(data.tags),
              content: data.content,
              updatedAt: Store.today()
            };
            return API.save("wikiPages", payload).then(function () {
              state.activeId = payload.id;
              state.cat = "全部";
              state.q = "";
              var search = root.querySelector("#wikiSearch");
              if (search) search.value = "";
              return reload();
            });
          }
        });
      }

      function removePage(row) {
        UI.confirm({
          title: "删除页面",
          text: "将删除「" + row.title + "」及其正文，删除后无法恢复。",
          confirmText: "删除页面"
        }).then(function (ok) {
          if (!ok) return;
          API.remove("wikiPages", row.id).then(function () {
            state.activeId = "";
            UI.toast("已删除页面", "ok");
            reload();
          });
        });
      }

      function renderCats() {
        var html = '<div class="side-item ' + (state.cat === "全部" ? "is-active" : "") + '" data-cat="全部" tabindex="0" role="button">' +
          '<span style="flex:1">全部</span><span class="count">' + all.length + "</span></div>";
        cats().forEach(function (cat) {
          var count = all.filter(function (p) { return p.cat === cat; }).length;
          if (!count) return;
          html += '<div class="side-item ' + (state.cat === cat ? "is-active" : "") + '" data-cat="' + UI.esc(cat) + '" tabindex="0" role="button">' +
            "<span style=\"flex:1\">" + UI.esc(cat) + '</span><span class="count">' + count + "</span></div>";
        });
        catsEl.innerHTML = html;
      }

      function renderPageList() {
        var list = visiblePages();
        if (!list.filter(function (p) { return p.id === state.activeId; }).length) {
          state.activeId = list.length ? list[0].id : "";
        }
        pageListEl.innerHTML = list.length ? list.map(function (p) {
          return '<div class="side-item ' + (p.id === state.activeId ? "is-active" : "") + '" data-page="' + p.id + '" tabindex="0" role="button">' +
            UI.icon("file", 14) +
            '<span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' +
            UI.esc(p.title) + "</span></div>";
        }).join("") : '<div class="small muted" style="padding:8px 10px">' +
          (all.length ? "没有匹配的页面" : "还没有页面") + "</div>";
      }

      function renderMain() {
        var page = current();
        if (!page) {
          mainEl.innerHTML = UI.emptyHTML(
            state.q ? "没有找到相关页面" : "手册还是空的",
            state.q ? "换个关键词，或把分类切回「全部」。" : "先把 WiFi、热水器和物业电话写下来，家里人都能查。"
          );
          return;
        }
        mainEl.innerHTML = '<article class="card">' +
          '<div class="row" style="align-items:flex-start;gap:14px">' +
            '<div style="flex:1;min-width:0">' +
              '<div class="row" style="gap:6px;margin-bottom:8px">' +
                '<span class="tag tag--accent">' + UI.esc(page.cat) + "</span>" +
                UI.badges(page.tags) +
              "</div>" +
              "<h2 class=\"page-title\">" + UI.esc(page.title) + "</h2>" +
              '<div class="item-meta"><span>更新于 ' + UI.fullDate(page.updatedAt) + "</span><span>" +
                UI.rel(page.updatedAt) + "</span><span>" + UI.esc(page.cat) + "分类</span></div>" +
            "</div>" +
            '<div class="item-actions">' +
              '<button class="icon-btn" data-act="edit" data-id="' + page.id + '" title="编辑">' + UI.icon("edit", 16) + "</button>" +
              '<button class="icon-btn" data-act="del" data-id="' + page.id + '" title="删除">' + UI.icon("trash", 16) + "</button>" +
            "</div>" +
          "</div>" +
          '<hr class="divider">' +
          '<div class="prose">' + mdToHTML(page.content) + "</div>" +
        "</article>";
      }

      function paintFrame() {
        root.innerHTML = UI.pageHead({
          eyebrow: "知识 · 01",
          icon: "book-open",
          title: "家用手册",
          desc: "把 WiFi 密码、家电操作和物业电话写成能传下去的手册；支持极简 Markdown，改完即时生效。",
          actions: UI.btn({ label: "新建页面", icon: "plus", primary: true, id: "wikiNew" })
        }) +
        '<div class="grid grid--aside" style="display:flex;flex-wrap:wrap;align-items:flex-start;gap:16px">' +
          '<aside style="flex:1 1 240px;max-width:300px;min-width:200px">' +
            '<div class="card card--tight">' +
              '<div class="searchbar" style="width:100%">' + UI.icon("search", 14) +
                '<input class="input" id="wikiSearch" type="search" placeholder="搜索标题 / 正文 / 标签" value="' + UI.esc(state.q) + '">' +
              "</div>" +
              '<div class="side-list" id="wikiCats" style="margin-top:12px"></div>' +
              '<hr class="divider" style="margin:12px 0">' +
              '<div class="side-list" id="wikiPageList"></div>' +
              '<div style="margin-top:12px">' +
                UI.btn({ label: "新建页面", icon: "plus", small: true, id: "wikiNewAside", attrs: 'style="width:100%;justify-content:center"' }) +
              "</div>" +
            "</div>" +
          "</aside>" +
          '<div id="wikiMain" style="flex:3 1 520px;min-width:0"></div>' +
        "</div>";

        catsEl = root.querySelector("#wikiCats");
        pageListEl = root.querySelector("#wikiPageList");
        mainEl = root.querySelector("#wikiMain");

        root.querySelector("#wikiNew").addEventListener("click", function () { openEditor(null); });
        root.querySelector("#wikiNewAside").addEventListener("click", function () { openEditor(null); });

        var search = root.querySelector("#wikiSearch");
        search.addEventListener("input", function () {
          state.q = search.value;
          renderPageList();
          renderMain();
        });

        catsEl.addEventListener("click", function (e) {
          var item = e.target.closest("[data-cat]");
          if (!item) return;
          state.cat = item.getAttribute("data-cat");
          renderCats();
          renderPageList();
          renderMain();
        });

        catsEl.addEventListener("keydown", function (e) {
          if (e.key !== "Enter" && e.key !== " ") return;
          var item = e.target.closest("[data-cat]");
          if (!item) return;
          e.preventDefault();
          item.click();
        });

        pageListEl.addEventListener("click", function (e) {
          var item = e.target.closest("[data-page]");
          if (!item) return;
          state.activeId = item.getAttribute("data-page");
          renderPageList();
          renderMain();
        });

        pageListEl.addEventListener("keydown", function (e) {
          if (e.key !== "Enter" && e.key !== " ") return;
          var item = e.target.closest("[data-page]");
          if (!item) return;
          e.preventDefault();
          item.click();
        });

        mainEl.addEventListener("click", function (e) {
          var btn = e.target.closest("[data-act]");
          if (!btn) return;
          var row = all.filter(function (p) { return p.id === btn.getAttribute("data-id"); })[0];
          if (!row) return;
          if (btn.getAttribute("data-act") === "edit") openEditor(row);
          else removePage(row);
        });

        renderCats();
        renderPageList();
        renderMain();
      }

      function reload() {
        return API.list("wikiPages").then(function (rows) {
          if (!live(root, token)) return;
          all = rows;
          if (!current() && all.length) state.activeId = all[0].id;
          renderCats();
          renderPageList();
          renderMain();
        });
      }

      API.list("wikiPages").then(function (rows) {
        if (!live(root, token)) return;
        all = rows;
        state.activeId = all.length ? all[0].id : "";
        paintFrame();
      });
    }
  });

  /* ============================= 2. 家庭相册 ============================= */
  Pages.register({
    id: "album",
    name: "家庭相册",
    group: "知识",
    icon: "image",
    desc: "按相册归档照片，记住时间、地点与同行的人",
    keywords: "照片 相册 图片 回忆 上传 西湖 生日",
    render: function (root) {
      var token = begin(root);
      var albums = [];
      var photos = [];
      var state = { albumId: "all" };
      var remote = window.Sync && Sync.isRemote("photos");
      var lb = null;
      var sideEl = null;
      var mainEl = null;

      function onLeaveAlbum() {
        closeLightbox();
        window.removeEventListener("hashchange", onLeaveAlbum);
      }
      window.addEventListener("hashchange", onLeaveAlbum);

      root.innerHTML = UI.pageHead({
        eyebrow: "知识 · 03",
        icon: "image",
        title: "家庭相册",
        desc: "把散在手机里的照片按相册收好，顺手记下那天在哪、和谁一起。",
        actions: UI.btn({ label: "上传照片", icon: "upload", primary: true, id: "albumUpload" })
      }) + skeletonHTML(3);

      function albumById(id) {
        return albums.filter(function (a) { return a.id === id; })[0] || null;
      }

      function albumPhotos(id) {
        return photos.filter(function (p) { return id === "all" || p.albumId === id; });
      }

      function openAlbumForm(row) {
        var fields = [
          { key: "name", label: "相册名称", type: "text", required: true, placeholder: "如 厦门亲子游" }
        ];
        if (!remote) {
          fields.push({ key: "cover", label: "封面", type: "select", options: PHOTO_SRC.map(function (src, idx) {
            return { value: src, label: "示例照片 " + (idx + 1) };
          }) });
        }
        fields.push(
          { key: "desc", label: "一句话描述", type: "text", full: true, placeholder: "如 十一月的一个晴天" },
          { key: "note", label: "备注", type: "textarea", full: true, placeholder: "行程、同行的人、想说的话" }
        );
        UI.openForm({
          title: row ? "编辑相册" : "新建相册",
          sub: remote ? "相册封面会在上传第一张照片时自动设置" : "封面可以先用示例照片占位",
          fields: fields,
          values: row || { name: "", cover: PHOTO_SRC[0], desc: "", note: "" },
          onSubmit: function (data) {
            var payload = {
              id: row ? row.id : Store.uid("al"),
              name: data.name,
              cover: data.cover,
              desc: data.desc,
              note: data.note
            };
            return API.save("albums", payload).then(function (saved) {
              if (!row) state.albumId = saved && saved.id ? saved.id : payload.id;
              return reload();
            });
          }
        });
      }

      function removeAlbum(row) {
        var count = photos.filter(function (p) { return p.albumId === row.id; }).length;
        UI.confirm({
          title: "删除相册",
          text: "将删除「" + row.name + "」以及其中 " + count + " 张照片记录，无法恢复。",
          confirmText: "删除相册"
        }).then(function (ok) {
          if (!ok) return;
          API.remove("albums", row.id).then(function () {
            Store.removeBy("photos", "albumId", row.id);
            state.albumId = "all";
            UI.toast("相册与 " + count + " 张照片已删除", "ok");
            reload();
          });
        });
      }

      function openPhotoForm(row) {
        if (!albums.length) {
          UI.toast("请先新建一个相册", "warn");
          return;
        }
        var fields = [
          { key: "title", label: "标题", type: "text", required: true },
          { key: "albumId", label: "所属相册", type: "select", required: true, options: albums.map(function (a) {
            return { value: a.id, label: a.name };
          }) },
          { key: "takenAt", label: "拍摄时间", type: "date" },
          { key: "place", label: "地点", type: "text", placeholder: "如 杭州 · 曲院风荷" },
          { key: "device", label: "设备", type: "text", placeholder: "如 iPhone 15 Pro" },
          { key: "people", label: "人物", type: "text", placeholder: "如 小满、王太太" },
          { key: "desc", label: "描述", type: "text", full: true },
          { key: "note", label: "备注", type: "textarea", full: true }
        ];
        if (!remote) {
          fields.push({ key: "src", label: "图片文件", type: "select", full: true, options: PHOTO_SRC.map(function (src, idx) {
            return { value: src, label: "示例照片 " + (idx + 1) + " · " + src };
          }) });
        }
        UI.openForm({
          title: "编辑照片信息",
          sub: "照片文件本身不变，只更新说明与归属",
          size: "lg",
          fields: fields,
          values: row,
          onSubmit: function (data) {
            return API.save("photos", Object.assign({}, row, data)).then(function () {
              return reload();
            });
          }
        });
      }

      function removePhoto(row) {
        UI.confirm({
          title: "删除照片",
          text: "将删除「" + row.title + "」这条照片记录。",
          confirmText: "删除照片"
        }).then(function (ok) {
          if (!ok) return;
          API.remove("photos", row.id).then(function () {
            closeLightbox();
            UI.toast("照片已删除", "ok");
            reload();
          });
        });
      }

      function closeLightbox() {
        if (lb && lb.el && lb.el.parentNode) lb.el.parentNode.removeChild(lb.el);
        if (lb && lb.onKey) document.removeEventListener("keydown", lb.onKey);
        lb = null;
      }

      function paintLightbox() {
        if (!lb) return;
        var list = lb.list;
        var index = lb.index;
        var photo = list[index];
        if (!photo) return;
        var album = albumById(photo.albumId);
        var box = lb.el;
        box.innerHTML =
          '<button class="lb-close" data-lb="close" aria-label="关闭" style="display:grid;place-items:center">' +
            UI.icon("x", 17) + "</button>" +
          '<button class="lb-nav lb-prev" data-lb="prev" aria-label="上一张">' + UI.icon("chevron-left", 18) + "</button>" +
          '<button class="lb-nav lb-next" data-lb="next" aria-label="下一张">' + UI.icon("chevron-right", 18) + "</button>" +
          '<figure class="lb-figure">' +
            '<img src="' + UI.esc(photo.src) + '" alt="' + UI.esc(photo.title) + '">' +
            '<figcaption class="lb-caption">' + UI.esc(photo.title) + " · " +
              (photo.place ? UI.esc(photo.place) + " · " : "") + UI.esc(UI.fullDate(photo.takenAt)) +
            "</figcaption>" +
          "</figure>" +
          '<aside class="lb-panel">' +
            "<h3>" + UI.esc(photo.title) + "</h3>" +
            '<div class="small muted">' + UI.esc(album ? album.name : "未归入相册") + " · 第 " + (index + 1) + " / " + list.length + " 张</div>" +
            '<div class="kv" style="margin-top:14px;grid-template-columns:64px minmax(0,1fr)">' +
              "<dt>描述</dt><dd>" + UI.esc(photo.desc || "—") + "</dd>" +
              "<dt>拍摄时间</dt><dd>" + UI.esc(UI.fullDate(photo.takenAt)) + "</dd>" +
              "<dt>地点</dt><dd>" + UI.esc(photo.place || "—") + "</dd>" +
              "<dt>设备</dt><dd>" + UI.esc(photo.device || "—") + "</dd>" +
              "<dt>人物</dt><dd>" + UI.esc(photo.people || "—") + "</dd>" +
              "<dt>备注</dt><dd>" + UI.esc(photo.note || "—") + "</dd>" +
              "<dt>所属相册</dt><dd>" + UI.esc(album ? album.name : "—") + "</dd>" +
            "</div>" +
            '<div class="row" style="margin-top:16px">' +
              '<button class="btn btn-sm" data-lb="edit">' + UI.icon("edit", 13) + "编辑</button>" +
              '<button class="btn btn-sm btn-danger" data-lb="del">' + UI.icon("trash", 13) + "删除</button>" +
            "</div>" +
          "</aside>";
      }

      function openLightbox(list, index) {
        closeLightbox();
        var box = document.createElement("div");
        box.className = "lightbox";
        box.setAttribute("role", "dialog");
        box.setAttribute("aria-modal", "true");
        document.body.appendChild(box);
        lb = { el: box, list: list, index: index };
        paintLightbox();

        box.addEventListener("click", function (e) {
          if (e.target === box) { closeLightbox(); return; }
          var act = e.target.closest("[data-lb]");
          if (!act || !lb) return;
          var action = act.getAttribute("data-lb");
          var photo = lb.list[lb.index];
          if (action === "close") closeLightbox();
          else if (action === "prev") {
            lb.index = (lb.index - 1 + lb.list.length) % lb.list.length;
            paintLightbox();
          } else if (action === "next") {
            lb.index = (lb.index + 1) % lb.list.length;
            paintLightbox();
          } else if (action === "edit") {
            closeLightbox();
            openPhotoForm(photo);
          } else if (action === "del") {
            closeLightbox();
            removePhoto(photo);
          }
        });

        function onKey(e) {
          if (!lb) return;
          if (e.key === "Escape") closeLightbox();
          else if (e.key === "ArrowLeft") {
            lb.index = (lb.index - 1 + lb.list.length) % lb.list.length;
            paintLightbox();
          } else if (e.key === "ArrowRight") {
            lb.index = (lb.index + 1) % lb.list.length;
            paintLightbox();
          }
        }
        lb.onKey = onKey;
        document.addEventListener("keydown", onKey);
      }

      function openUpload() {
        if (!albums.length) {
          UI.toast("请先新建一个相册", "warn");
          return;
        }
        var defaultAlbum = state.albumId === "all" ? albums[0].id : state.albumId;
        var options = albums.map(function (a) {
          return '<option value="' + UI.esc(a.id) + '"' + (a.id === defaultAlbum ? " selected" : "") + ">" + UI.esc(a.name) + "</option>";
        }).join("");
        UI.modal({
          title: "上传照片",
          sub: remote ? "图片会上传到 MyHome 相册服务，并按相册归档" : "原型演示：只记录文件名与元信息，不会真正写入磁盘",
          size: "sm",
          body: '<div class="stack">' +
            '<div class="field"><label class="field-label" for="upFile">选择图片文件</label>' +
              '<input class="input" type="file" id="upFile" accept="image/*">' +
              '<span class="field-hint">' + (remote ? "支持 jpg / png / gif / webp / bmp，单张上传" : "选择后会读取文件名；不选则使用示例图片") + "</span></div>" +
            '<div class="field"><label class="field-label" for="upAlbum">目标相册<span class="req">*</span></label>' +
              '<select class="select" id="upAlbum">' + options + "</select></div>" +
            '<div class="field"><label class="field-label" for="upTitle">照片标题</label>' +
              '<input class="input" id="upTitle" placeholder="留空则用文件名"></div>' +
          "</div>",
          actions: [
            { label: "取消" },
            {
              label: "上传", tone: "primary",
              onClick: function (wrap) {
                var fileInput = wrap.querySelector("#upFile");
                var titleInput = wrap.querySelector("#upTitle");
                var albumSelect = wrap.querySelector("#upAlbum");
                var file = fileInput.files && fileInput.files[0];
                var fileName = file ? file.name : "";
                var title = (titleInput.value || fileName.replace(/\.[^.]+$/, "") || "未命名照片").trim();
                if (!albumSelect.value) {
                  UI.toast("请选择目标相册", "warn");
                  return false;
                }

                /* 后端模式：真正走 multipart 上传，然后补齐标题等元信息 */
                if (remote) {
                  if (!file) { UI.toast("请选择图片文件", "warn"); return false; }
                  return Sync.albumUpload(albumSelect.value, [file]).then(function (res) {
                    var ids = (res && res.ids) || [];
                    var chain = Promise.resolve();
                    ids.forEach(function (id, i) {
                      chain = chain.then(function () {
                        return Sync.albumUpdatePhoto(id, {
                          title: ids.length > 1 ? title + " " + (i + 1) : title,
                          description: "本机上传",
                          notes: "",
                          taken_at: Store.today() + "T00:00:00"
                        });
                      });
                    });
                    return chain;
                  }).then(function () {
                    return reload();
                  }).then(function () {
                    UI.toast("已上传照片", "ok");
                  }).catch(function (e) {
                    UI.toast("上传失败：" + (e && e.message ? e.message : e), "danger");
                    return false;
                  });
                }

                var payload = {
                  id: Store.uid("ph"),
                  albumId: albumSelect.value,
                  title: title,
                  desc: fileName ? "本机文件 · " + fileName : "示例图片占位",
                  note: "",
                  takenAt: Store.today(),
                  place: "",
                  device: "本机上传",
                  people: "",
                  src: PHOTO_SRC[photos.length % PHOTO_SRC.length]
                };
                return API.save("photos", payload).then(function () {
                  return reload();
                }).then(function () {
                  UI.toast(fileName ? "已加入相册：" + fileName : "未选择文件，已用示例图片模拟上传", "ok");
                });
              }
            }
          ],
          onMount: function (wrap) {
            var fileInput = wrap.querySelector("#upFile");
            var titleInput = wrap.querySelector("#upTitle");
            fileInput.addEventListener("change", function () {
              var file = fileInput.files && fileInput.files[0];
              if (file && !titleInput.value) {
                titleInput.value = file.name.replace(/\.[^.]+$/, "");
              }
            });
          }
        });
      }

      function renderSidebar() {
        var html = '<div class="side-item ' + (state.albumId === "all" ? "is-active" : "") + '" data-album="all" tabindex="0" role="button">' +
          '<span class="app-icon" style="width:26px;height:26px">' + UI.icon("image", 14) + "</span>" +
          '<span style="flex:1;min-width:0">全部照片</span>' +
          '<span class="count">' + photos.length + "</span></div>";
        albums.forEach(function (album) {
          var count = photos.filter(function (p) { return p.albumId === album.id; }).length;
          html += '<div class="side-item ' + (state.albumId === album.id ? "is-active" : "") + '" data-album="' + album.id + '" tabindex="0" role="button">' +
            (album.cover
              ? '<img src="' + UI.esc(album.cover) + '" alt="" style="width:26px;height:26px;border-radius:6px;object-fit:cover;flex:none">'
              : '<span class="app-icon" style="width:26px;height:26px">' + UI.icon("image", 14) + "</span>") +
            '<span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' +
            UI.esc(album.name) + "</span>" +
            '<span class="count">' + count + "</span></div>";
        });
        sideEl.innerHTML = html;
      }

      function renderMain() {
        var album = state.albumId === "all" ? null : albumById(state.albumId);
        var list = albumPhotos(state.albumId);
        var title = album ? album.name : "全部照片";
        var desc = album
          ? [album.desc, album.note].filter(Boolean).join(" · ")
          : "共 " + albums.length + " 个相册、 " + photos.length + " 张照片，点开可查看大图与拍摄信息。";

        var actions = '<button class="btn btn-sm" data-upload>' + UI.icon("upload", 13) + "上传照片</button>";
        if (album) {
          actions += '<button class="btn btn-sm" data-edit-album="' + album.id + '">' + UI.icon("edit", 13) + "编辑相册</button>" +
            '<button class="btn btn-sm btn-danger" data-del-album="' + album.id + '">' + UI.icon("trash", 13) + "删除</button>";
        }

        mainEl.innerHTML =
          '<div class="between" style="align-items:flex-start;margin-bottom:14px">' +
            "<div>" +
              '<h2 class="page-title">' + UI.esc(title) + "</h2>" +
              '<p class="page-desc">' + UI.esc(desc || "这个相册还没有描述。") + "</p>" +
            "</div>" +
            '<div class="row" style="justify-content:flex-end">' + actions + "</div>" +
          "</div>" +
          (list.length
            ? '<div class="gallery" id="albumGallery">' + list.map(function (photo, idx) {
                return '<div class="photo" data-photo="' + photo.id + '" data-index="' + idx + '" tabindex="0" role="button" aria-label="查看 ' + UI.esc(photo.title) + '">' +
                  '<img src="' + UI.esc(photo.thumb || photo.src) + '" alt="' + UI.esc(photo.title) + '" loading="lazy">' +
                  '<div class="photo-cap">' + UI.esc(photo.title) + "</div>" +
                "</div>";
              }).join("") + "</div>"
            : UI.emptyHTML(
                album ? "这个相册还没有照片" : "还没有照片",
                album ? "点右上角「上传照片」，把这次出行的照片放进来。" : "先建一个相册，再从本机选择照片。"
              ));
      }

      function paintFrame() {
        root.innerHTML = UI.pageHead({
          eyebrow: "知识 · 03",
          icon: "image",
          title: "家庭相册",
          desc: "把散在手机里的照片按相册收好，顺手记下那天在哪、和谁一起。",
          actions: UI.btn({ label: "上传照片", icon: "upload", primary: true, id: "albumUpload" })
        }) +
        '<div class="grid grid--aside" style="display:flex;flex-wrap:wrap;align-items:flex-start;gap:16px">' +
          '<aside style="flex:1 1 240px;max-width:300px;min-width:200px">' +
            '<div class="card card--tight">' +
              '<div class="section-label" style="margin-bottom:8px"><span class="txt">相册</span>' +
                '<span class="more">' + albums.length + " 本</span></div>" +
              '<div class="side-list" id="albumSide"></div>' +
              '<div style="margin-top:12px">' +
                UI.btn({ label: "新建相册", icon: "plus", small: true, id: "albumNew", attrs: 'style="width:100%;justify-content:center"' }) +
              "</div>" +
            "</div>" +
          "</aside>" +
          '<div id="albumMain" style="flex:3 1 520px;min-width:0"></div>' +
        "</div>";

        sideEl = root.querySelector("#albumSide");
        mainEl = root.querySelector("#albumMain");

        root.querySelector("#albumUpload").addEventListener("click", openUpload);
        root.querySelector("#albumNew").addEventListener("click", function () { openAlbumForm(null); });

        sideEl.addEventListener("click", function (e) {
          var item = e.target.closest("[data-album]");
          if (!item) return;
          state.albumId = item.getAttribute("data-album");
          renderSidebar();
          renderMain();
        });

        sideEl.addEventListener("keydown", function (e) {
          if (e.key !== "Enter" && e.key !== " ") return;
          var item = e.target.closest("[data-album]");
          if (!item) return;
          e.preventDefault();
          item.click();
        });

        mainEl.addEventListener("click", function (e) {
          var photoEl = e.target.closest("[data-photo]");
          if (photoEl) {
            var list = albumPhotos(state.albumId);
            openLightbox(list, Number(photoEl.getAttribute("data-index")));
            return;
          }
          if (e.target.closest("[data-upload]")) { openUpload(); return; }
          var editAlbum = e.target.closest("[data-edit-album]");
          if (editAlbum) {
            var album = albumById(editAlbum.getAttribute("data-edit-album"));
            if (album) openAlbumForm(album);
            return;
          }
          var delAlbum = e.target.closest("[data-del-album]");
          if (delAlbum) {
            var target = albumById(delAlbum.getAttribute("data-del-album"));
            if (target) removeAlbum(target);
          }
        });

        mainEl.addEventListener("keydown", function (e) {
          if (e.key !== "Enter" && e.key !== " ") return;
          var photoEl = e.target.closest("[data-photo]");
          if (!photoEl) return;
          e.preventDefault();
          openLightbox(albumPhotos(state.albumId), Number(photoEl.getAttribute("data-index")));
        });

        renderSidebar();
        renderMain();
      }

      function reload() {
        return Promise.all([API.list("albums"), API.list("photos")]).then(function (res) {
          if (!live(root, token)) return;
          albums = res[0];
          photos = res[1];
          if (state.albumId !== "all" && !albumById(state.albumId)) state.albumId = "all";
          renderSidebar();
          renderMain();
        });
      }

      Promise.all([API.list("albums"), API.list("photos")]).then(function (res) {
        if (!live(root, token)) return;
        albums = res[0];
        photos = res[1];
        paintFrame();
      });
    }
  });

  /* ============================== 3. 音乐 =============================== */
  Pages.register({
    id: "music",
    name: "音乐",
    group: "知识",
    icon: "music",
    desc: "电台、本地曲库与 NAS 音乐，一个播放条",
    keywords: "音乐 电台 播放 歌 nas 音箱 本地",
    render: function (root) {
      var token = begin(root);
      var state = {
        tab: "radio",
        stations: [],
        tracks: [],
        folder: "全部",
        current: null,
        elapsed: 0,
        playing: false,
        output: "device",
        volume: 70,
        nas: []
      };
      var remote = window.Sync && Sync.mode() === "remote";
      var audio = null;
      var hls = null;
      var serverPoll = null;
      var heartbeat = null;
      var clientId = (function () {
        try {
          var id = sessionStorage.getItem("myhome_client_id");
          if (!id) {
            id = "c-" + Math.random().toString(36).slice(2, 10);
            sessionStorage.setItem("myhome_client_id", id);
          }
          return id;
        } catch (e) {
          return "c-" + Math.random().toString(36).slice(2, 10);
        }
      })();

      stopMusicTimer();

      root.innerHTML = UI.pageHead({
        eyebrow: "知识 · 08",
        icon: "music",
        title: "音乐",
        desc: remote ? "电台、本地曲库与 NAS 音乐，一个播放条。" : "电台、本地曲库和 NAS 上的歌放在一起；播放为原型模拟，不加载真实音频。",
        actions: '<span class="pill">' + UI.icon("info", 13) + (remote ? "已连接音乐服务" : "原型模拟播放") + "</span>"
      }) + skeletonHTML(2);

      function api(path, opt) {
        return fetch("/apps/music/api" + path, opt).then(function (res) {
          return res.text().then(function (txt) {
            var data = null;
            try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = null; }
            if (!res.ok) throw new Error((data && data.error) || ("HTTP " + res.status));
            return data;
          });
        });
      }
      function mediaUrl(lib, path) {
        return "/apps/music/api/media?lib=" + encodeURIComponent(lib) + "&path=" + encodeURIComponent(path);
      }

      /* 从后端加载电台、音乐库与 NAS 源 */
      function loadRemoteMusic() {
        return Promise.all([
          api("/stations").catch(function () { return []; }),
          api("/libraries").catch(function () { return []; }),
          api("/nas").catch(function () { return []; })
        ]).then(function (res) {
          state.stations = (res[0] || []).map(function (st) {
            return {
              id: "st-" + st.id, rawId: st.id, name: st.name,
              desc: "在线直播 · " + (st.genre || "综合"),
              genre: st.genre || "综合", url: st.url
            };
          });
          state.nas = res[2] || [];
          var libs = (res[1] || []).filter(function (l) { return l.available; });
          return Promise.all(libs.map(function (lib) {
            return api("/tracks?lib=" + encodeURIComponent(lib.key) + "&limit=300").then(function (rows) {
              return (rows || []).map(function (t) {
                var folder = lib.label + (t.folder ? " / " + t.folder : "");
                return {
                  id: lib.key + ":" + t.path, lib: t.lib, path: t.path,
                  title: t.title || t.name,
                  artist: t.artist || "未知艺术家",
                  album: t.album || folder || "本地音乐",
                  duration: t.duration || 0, folder: folder
                };
              });
            }).catch(function () { return []; });
          })).then(function (lists) {
            state.tracks = Array.prototype.concat.apply([], lists);
          });
        });
      }

      function currentList() {
        return state.current && state.current.kind === "station" ? state.stations : state.tracks;
      }

      function paintProgress() {
        var fill = root.querySelector("#mpFill");
        var cur = root.querySelector("#mpCur");
        var dur = root.querySelector("#mpDur");
        if (!fill || !cur || !dur) return;
        if (state.current && state.current.kind === "station") {
          fill.style.width = "100%";
          cur.textContent = "LIVE";
          dur.textContent = "直播";
          return;
        }
        var total = state.current ? state.current.duration : 0;
        var pct = total ? Math.min(100, state.elapsed / total * 100) : 0;
        fill.style.width = pct + "%";
        cur.textContent = fmtTime(state.elapsed);
        dur.textContent = fmtTime(total);
      }

      function paintPlayer() {
        var titleEl = root.querySelector("#mpTitle");
        if (!titleEl) return;
        var cur = state.current;
        titleEl.textContent = cur ? cur.title : "还没有选择播放内容";
        root.querySelector("#mpSub").textContent = cur ? cur.sub : "从电台或本地音乐里挑一个";
        var toggle = root.querySelector("#mpToggle");
        toggle.innerHTML = UI.icon(state.playing ? "pause" : "play", 17);
        toggle.setAttribute("aria-label", state.playing ? "暂停" : "播放");
        root.querySelectorAll("#mpOut [data-out]").forEach(function (btn) {
          btn.classList.toggle("is-active", btn.getAttribute("data-out") === state.output);
        });
        paintProgress();
      }

      function destroyHls() {
        if (hls) {
          try { hls.destroy(); } catch (e) { /* 忽略 */ }
          hls = null;
        }
      }

      function attachStream(url) {
        destroyHls();
        if (!audio) return;
        var isHls = /\.m3u8(\?.*)?$/i.test(url);
        var nativeHls = audio.canPlayType("application/vnd.apple.mpegurl");
        if (isHls && window.Hls && Hls.isSupported() && !nativeHls) {
          hls = new Hls();
          hls.loadSource(url);
          hls.attachMedia(audio);
          hls.on(Hls.Events.ERROR, function (e, data) {
            if (data && data.fatal) {
              destroyHls();
              UI.toast("该 HLS 电台加载失败", "warn");
            }
          });
        } else {
          audio.src = url;
        }
      }

      function loadHls(cb) {
        if (window.Hls) { cb(); return; }
        if (document.getElementById("hlsScript")) {
          var ticker = setInterval(function () {
            if (window.Hls) { clearInterval(ticker); cb(); }
          }, 300);
          setTimeout(function () { clearInterval(ticker); cb(); }, 4000);
          return;
        }
        var s = document.createElement("script");
        s.id = "hlsScript";
        s.src = "https://cdn.jsdelivr.net/npm/hls.js@1.5.17/dist/hls.min.js";
        s.onload = cb;
        s.onerror = cb;
        document.head.appendChild(s);
      }

      function reportHeartbeat(active) {
        if (!remote) return;
        api("/player/global", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ client_id: clientId, active: !!active })
        }).then(function (g) {
          if (g && g.client_must_mute && state.output === "device" && audio && !audio.paused) {
            audio.pause();
            state.playing = false;
            UI.toast("服务器正在全屋播放，本机已停止", "warn");
            paintPlayer();
          }
        }).catch(function () { /* 忽略心跳失败 */ });
      }

      function startHeartbeat() {
        stopHeartbeat();
        reportHeartbeat(true);
        heartbeat = setInterval(function () {
          reportHeartbeat(state.playing && state.output === "device");
        }, 5000);
      }

      function stopHeartbeat() {
        if (heartbeat) { clearInterval(heartbeat); heartbeat = null; }
        if (remote) reportHeartbeat(false);
      }

      function startServerPoll() {
        stopServerPoll();
        serverPoll = setInterval(function () {
          if (!live(root, token) || state.output !== "server") { stopServerPoll(); return; }
          api("/player/status").then(function (st) {
            if (!st) return;
            state.playing = !!st.active && !st.paused;
            if (typeof st.position === "number") state.elapsed = st.position;
            if (st.duration && state.current) state.current.duration = st.duration;
            paintProgress();
            paintPlayer();
          }).catch(function () { /* 忽略轮询失败 */ });
        }, 1000);
      }

      function stopServerPoll() {
        if (serverPoll) { clearInterval(serverPoll); serverPoll = null; }
      }

      function playLocalNow() {
        var cur = state.current;
        if (!cur || !audio) return;
        audio.volume = Math.max(0, Math.min(100, state.volume)) / 100;
        if (cur.kind === "station") {
          var go = function () {
            attachStream(cur.url);
            audio.play().catch(function () { UI.toast("该电台可能无法播放", "warn"); });
          };
          if (/\.m3u8(\?.*)?$/i.test(cur.url)) loadHls(go);
          else go();
        } else {
          destroyHls();
          audio.src = mediaUrl(cur.lib, cur.path);
          audio.play().catch(function () { UI.toast("音频加载失败", "warn"); });
        }
        state.playing = true;
        reportHeartbeat(true);
      }

      function playOnServer() {
        var cur = state.current;
        if (!cur) return;
        if (audio) audio.pause();
        destroyHls();
        var body = cur.kind === "station"
          ? { kind: "radio", url: cur.url, name: cur.title }
          : { kind: "file", lib_key: cur.lib, path: cur.path, name: cur.title };
        stopHeartbeat();
        api("/player/play", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body)
        }).then(function (st) {
          if (st && st.error) {
            state.playing = false;
            UI.toast("服务器播放失败：" + st.error, "danger");
            paintPlayer();
            return;
          }
          state.playing = true;
          startServerPoll();
          paintPlayer();
        }).catch(function (e) {
          state.playing = false;
          UI.toast("服务器播放失败：" + (e && e.message ? e.message : e), "danger");
          paintPlayer();
        });
      }

      function startCurrent() {
        if (!state.current) return;
        if (!remote) {
          state.playing = true;
          startTick();
          return;
        }
        if (state.output === "server") {
          playOnServer();
        } else {
          startHeartbeat();
          playLocalNow();
        }
        paintPlayer();
      }

      function startTick() {
        stopMusicTimer();
        musicTimer = setInterval(function () {
          if (!live(root, token)) { stopMusicTimer(); return; }
          if (!state.current) { stopMusicTimer(); return; }
          state.elapsed += 1;
          if (state.elapsed >= state.current.duration) {
            step(1, false);
            return;
          }
          paintProgress();
        }, 1000);
      }

      function announce(title) {
        UI.toast(remote ? "正在播放：" + title : "原型模拟播放：" + title + "（不加载真实音频）", "ok");
      }

      function selectStation(st, quiet) {
        state.current = {
          kind: "station",
          id: st.id,
          title: st.name,
          sub: st.genre + " · 广播电台",
          duration: 0,
          url: st.url
        };
        state.elapsed = 0;
        startCurrent();
        renderBody();
        paintPlayer();
        if (!quiet) announce(st.name);
      }

      function selectTrack(track, quiet) {
        state.current = {
          kind: "track",
          id: track.id,
          title: track.title,
          sub: track.artist + " · " + track.album,
          duration: track.duration || 0,
          lib: track.lib,
          path: track.path
        };
        state.elapsed = 0;
        startCurrent();
        renderBody();
        paintPlayer();
        if (!quiet) announce(track.title);
      }

      function step(delta, quiet) {
        var list = currentList();
        if (!list.length) return;
        var idx = -1;
        if (state.current) {
          list.forEach(function (item, i) {
            if (item.id === state.current.id) idx = i;
          });
        }
        idx = idx === -1 ? 0 : (idx + delta + list.length) % list.length;
        if (state.current && state.current.kind === "station") selectStation(list[idx], quiet);
        else selectTrack(list[idx], quiet);
      }

      function togglePlay() {
        if (!state.current) {
          if (state.tracks.length) selectTrack(state.tracks[0], false);
          else UI.toast("先选一首歌或一个电台", "warn");
          return;
        }
        if (remote) {
          if (state.output === "server") {
            api(state.playing ? "/player/pause" : "/player/resume", { method: "POST" }).then(function (st) {
              state.playing = st ? (!!st.active && !st.paused) : !state.playing;
              paintPlayer();
            }).catch(function () { UI.toast("服务器没有响应", "danger"); });
            UI.toast(state.playing ? "已暂停服务器播放" : "继续服务器播放", "ok");
            return;
          }
          if (!audio) return;
          if (audio.paused) {
            audio.play().catch(function () { UI.toast("音频加载失败", "warn"); });
            state.playing = true;
            startHeartbeat();
          } else {
            audio.pause();
            state.playing = false;
            stopHeartbeat();
          }
          paintPlayer();
          UI.toast(state.playing ? "继续播放" : "已暂停", state.playing ? "ok" : "warn");
          return;
        }
        state.playing = !state.playing;
        if (state.playing) startTick();
        else stopMusicTimer();
        paintPlayer();
        UI.toast(state.playing ? "继续播放" : "已暂停", state.playing ? "ok" : "warn");
      }

      function openNasForm() {
        var fields = [
          { key: "name", label: "名称", type: "text", required: true, placeholder: "如 客厅 NAS 音乐库" },
          { key: "protocol", label: "协议", type: "select", required: true, options: ["SMB", "NFS"] },
          { key: "address", label: "地址", type: "text", required: true, placeholder: "如 192.168.1.20" },
          { key: "path", label: "共享路径", type: "text", required: true, placeholder: "如 music 或 /volume1/music" },
          { key: "user", label: "用户名", type: "text", placeholder: "如 family" }
        ];
        if (remote) {
          fields.push({ key: "password", label: "密码", type: "password", full: true, placeholder: "SMB 密码，NFS 可留空" });
        } else {
          fields.push({ key: "note", label: "备注", type: "textarea", full: true, placeholder: "挂载频率、曲库规模等" });
        }
        UI.openForm({
          title: "管理 NAS 音乐源",
          sub: remote ? "保存后会由服务器真实挂载，成功后可在这里和本地音乐里看到" : "仅作原型演示：保存到浏览器本地，不会发起真实 SMB/NFS 连接",
          fields: fields,
          values: { protocol: "SMB" },
          onSubmit: function (data) {
            if (!remote) {
              Store.save("nasSources", data);
              renderBody();
              return true;
            }
            return api("/nas/mount", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                name: data.name,
                protocol: String(data.protocol || "SMB").toLowerCase(),
                host: data.address,
                share: data.path,
                username: data.user || "",
                password: data.password || ""
              })
            }).then(function (res) {
              if (res && res.status && res.status !== "mounted") {
                UI.toast("挂载未成功：" + (res.error || res.status), "danger");
              } else {
                UI.toast("音乐源已挂载", "ok");
              }
              return loadRemoteMusic();
            }).then(function () {
              renderBody();
              paintCount();
            }).catch(function (e) {
              UI.toast("挂载失败：" + (e && e.message ? e.message : e), "danger");
              return false;
            });
          }
        });
      }

      function renderRadio() {
        if (!state.stations.length) return UI.emptyHTML("没有可用电台", "稍后再试，或去本地音乐里挑一首。");
        return '<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr))">' +
          state.stations.map(function (st) {
            var on = state.current && state.current.kind === "station" && state.current.id === st.id;
            return '<div class="card card--hover" data-station="' + st.id + '" tabindex="0" role="button" style="cursor:pointer">' +
              '<div class="row" style="align-items:flex-start">' +
                '<span class="app-icon">' + UI.icon("radio", 17) + "</span>" +
                '<div style="flex:1;min-width:0">' +
                  '<div class="item-title">' + UI.esc(st.name) +
                    (on ? ' <span class="tag tag--accent">正在播放</span>' : "") + "</div>" +
                  '<div class="item-sub">' + UI.esc(st.desc) + "</div>" +
                "</div>" +
              "</div>" +
              '<div class="item-meta"><span class="tag tag--outline">' + UI.esc(st.genre) + "</span><span>" + (remote ? "电台直播 · 在线流" : "电台直播 · 30:00 模拟") + "</span></div>" +
            "</div>";
          }).join("") + "</div>";
      }

      function renderLocal() {
        if (!state.tracks.length) return UI.emptyHTML("本地曲库是空的", remote ? "把歌放进 data/music，或在 NAS 音乐里挂载一个共享。" : "把歌放进 data/music 后刷新即可出现。");
        var folders = [];
        state.tracks.forEach(function (t) {
          if (t.folder && folders.indexOf(t.folder) === -1) folders.push(t.folder);
        });
        var filter = '<div class="seg" style="margin-bottom:14px">' +
          '<button data-folder="全部" class="' + (state.folder === "全部" ? "is-active" : "") + '">全部</button>' +
          folders.map(function (f) {
            return '<button data-folder="' + UI.esc(f) + '" class="' + (state.folder === f ? "is-active" : "") + '">' + UI.esc(f) + "</button>";
          }).join("") + "</div>";

        var shown = state.folder === "全部" ? state.tracks : state.tracks.filter(function (t) { return t.folder === state.folder; });
        if (!shown.length) return filter + UI.emptyHTML("该文件夹下没有歌曲", "换个文件夹看看。");

        var groups = state.folder === "全部" ? folders : [state.folder];
        return filter + groups.map(function (folder) {
          var items = state.tracks.filter(function (t) { return t.folder === folder; });
          if (!items.length) return "";
          return '<div class="section-label" style="margin-top:6px"><span class="txt">' + UI.esc(folder) + "</span>" +
            '<span class="more">' + items.length + " 首</span></div>" +
            '<div class="card" style="padding:6px 12px">' + items.map(function (tr) {
              var on = state.current && state.current.kind === "track" && state.current.id === tr.id;
              return '<div class="side-item ' + (on ? "is-active" : "") + '" data-track="' + tr.id + '" tabindex="0" role="button">' +
                '<span class="app-icon" style="width:28px;height:28px">' +
                  UI.icon(on && state.playing ? "volume" : "play", 13) + "</span>" +
                '<div class="item-main"><div class="item-title">' + UI.esc(tr.title) + "</div>" +
                  '<div class="item-sub">' + UI.esc(tr.artist) + " · " + UI.esc(tr.album) + "</div></div>" +
                (on ? '<span class="tag tag--accent">播放中</span>' : "") +
                '<span class="count">' + fmtTime(tr.duration) + "</span>" +
              "</div>";
            }).join("") + "</div>";
          }).join("");
      }

      function renderNas() {
        var nas = remote ? state.nas : Store.all("nasSources");
        var rows = nas.length ? nas.map(function (src) {
          var delKey = remote ? src.name : src.id;
          var addr = remote
            ? ((src.host || "") + (src.share ? " · " + src.share : ""))
            : (src.address + (src.path ? " · " + src.path : ""));
          var user = remote ? src.username : src.user;
          var statusTag = "";
          if (remote) {
            var ok = src.status === "mounted";
            statusTag = '<span class="tag tag--' + (ok ? "ok" : "warn") + '">' +
              UI.esc(ok ? "已挂载" : (src.status || "未挂载")) + "</span>";
          }
          return '<div class="list-item">' +
            '<span class="app-icon" style="width:30px;height:30px">' + UI.icon("folder", 15) + "</span>" +
            '<div class="item-main"><div class="item-title">' + UI.esc(src.name) +
              ' <span class="tag tag--outline">' + UI.esc(String(src.protocol || "").toUpperCase()) + "</span>" +
              statusTag + "</div>" +
              '<div class="item-sub mono">' + UI.esc(addr) +
              (user ? " · " + UI.esc(user) : "") +
              (remote && src.error ? " · " + UI.esc(src.error) : "") + "</div></div>" +
            '<button class="icon-btn" data-nas-del="' + UI.esc(delKey) + '" title="移除音乐源">' + UI.icon("trash", 15) + "</button>" +
          "</div>";
        }).join("") : UI.emptyHTML("尚未挂载 NAS 音乐源", "家里有 NAS 的话，添加一个 SMB 或 NFS 共享，就能在客厅播放曲库。");

        return '<div class="note note--plain">' + UI.icon("info", 16) +
            "<span>" + (remote
              ? "NAS 音乐源由服务器真实挂载；挂载成功后，曲库会出现在「本地音乐」里。"
              : "NAS 音乐源仅作原型演示：保存后只写入浏览器本地，不会建立真实连接，也不会读取真实文件。") + "</span></div>" +
          '<div class="card" style="margin-top:14px">' +
            '<div class="row" style="margin-bottom:8px">' +
              '<div class="card-title">已挂载的音乐源</div><div class="spacer"></div>' +
              '<button class="btn btn-sm" data-nas-scan>' + UI.icon("refresh", 13) + "扫描曲库</button>" +
              '<button class="btn btn-sm btn-primary" data-nas-add>' + UI.icon("plus", 13) + "管理 NAS 音乐源</button>" +
            "</div>" +
            rows +
          "</div>";
      }

      function renderBody() {
        var body = root.querySelector("#musicBody");
        if (!body) return;
        root.querySelectorAll("#musicTabs [data-tab]").forEach(function (btn) {
          btn.classList.toggle("is-active", btn.getAttribute("data-tab") === state.tab);
        });
        if (state.tab === "radio") body.innerHTML = renderRadio();
        else if (state.tab === "local") body.innerHTML = renderLocal();
        else body.innerHTML = renderNas();
        var count = root.querySelector("#musicCount");
        if (count) {
          var n = state.tab === "radio" ? state.stations.length
            : state.tab === "local" ? state.tracks.length
            : (remote ? state.nas.length : Store.all("nasSources").length);
          count.textContent = state.tab === "radio" ? n + " 个电台" : state.tab === "local" ? n + (remote ? " 首音乐" : " 首本地音乐") : n + " 个 NAS 源";
        }
      }

      function paint() {
        root.innerHTML = UI.pageHead({
          eyebrow: "知识 · 08",
          icon: "music",
          title: "音乐",
          desc: remote ? "电台、本地曲库与 NAS 音乐，一个播放条。" : "电台、本地曲库和 NAS 上的歌放在一起；播放为原型模拟，不加载真实音频。",
          actions: '<span class="pill">' + UI.icon("info", 13) + (remote ? "已连接音乐服务" : "原型模拟播放") + "</span>"
        }) +
        '<div class="toolbar">' +
          '<div class="seg" id="musicTabs">' +
            '<button data-tab="radio" class="is-active">电台</button>' +
            '<button data-tab="local">本地音乐</button>' +
            '<button data-tab="nas">NAS 音乐</button>' +
          "</div>" +
          '<div class="spacer"></div>' +
          '<span class="pill" id="musicCount"></span>' +
        "</div>" +
        '<div id="musicBody"></div>' +
        '<div id="musicPlayerWrap" style="position:sticky;bottom:12px;margin-top:20px;z-index:6">' +
          '<audio id="mpAudio" preload="none" style="display:none"></audio>' +
          '<div class="player">' +
            '<div class="player-art">' + UI.icon("music", 20) + "</div>" +
            '<div class="player-info">' +
              '<div class="player-title" id="mpTitle">还没有选择播放内容</div>' +
              '<div class="player-sub" id="mpSub">从电台或本地音乐里挑一个</div>' +
            "</div>" +
            '<div class="player-controls">' +
              '<button class="icon-btn" data-mp="prev" title="上一首">' + UI.icon("chevron-left", 16) + "</button>" +
              '<button class="play-btn" data-mp="toggle" id="mpToggle" aria-label="播放">' + UI.icon("play", 17) + "</button>" +
              '<button class="icon-btn" data-mp="next" title="下一首">' + UI.icon("chevron-right", 16) + "</button>" +
            "</div>" +
            '<div class="progress">' +
              '<span class="progress-time" id="mpCur">0:00</span>' +
              '<div class="progress-bar" id="mpBar"><span id="mpFill"></span></div>' +
              '<span class="progress-time" id="mpDur">0:00</span>' +
            "</div>" +
            '<div class="volume">' + UI.icon("volume", 15) +
              '<input type="range" min="0" max="100" value="70" id="mpVol" aria-label="音量">' +
            "</div>" +
            '<div class="seg" id="mpOut" style="flex:none">' +
              '<button data-out="device" class="is-active">此设备</button>' +
              '<button data-out="server">服务器音箱</button>' +
            "</div>" +
          "</div>" +
        "</div>";

        var countEl = root.querySelector("#musicCount");
        audio = root.querySelector("#mpAudio");
        if (audio) {
          audio.volume = state.volume / 100;
          if (remote) {
            audio.addEventListener("timeupdate", function () {
              if (state.output !== "device") return;
              state.elapsed = audio.currentTime || 0;
              if (isFinite(audio.duration) && audio.duration > 0 && state.current) {
                state.current.duration = audio.duration;
              }
              paintProgress();
            });
            audio.addEventListener("ended", function () { step(1, false); });
            audio.addEventListener("play", function () { state.playing = true; paintPlayer(); });
            audio.addEventListener("pause", function () { state.playing = false; paintPlayer(); });
          }
        }

        function paintCount() {
          var n = state.tab === "radio" ? state.stations.length
            : state.tab === "local" ? state.tracks.length
            : (remote ? state.nas.length : Store.all("nasSources").length);
          countEl.textContent = state.tab === "radio" ? n + " 个电台" : state.tab === "local" ? n + (remote ? " 首音乐" : " 首本地音乐") : n + " 个 NAS 源";
        }

        root.querySelectorAll("#musicTabs [data-tab]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            state.tab = btn.getAttribute("data-tab");
            renderBody();
            paintCount();
          });
        });

        var bodyEl = root.querySelector("#musicBody");
        bodyEl.addEventListener("click", function (e) {
          var folderBtn = e.target.closest("[data-folder]");
          if (folderBtn) {
            state.folder = folderBtn.getAttribute("data-folder");
            renderBody();
            return;
          }
          var trackEl = e.target.closest("[data-track]");
          if (trackEl) {
            var tr = state.tracks.filter(function (t) { return t.id === trackEl.getAttribute("data-track"); })[0];
            if (tr) selectTrack(tr, false);
            return;
          }
          var stationEl = e.target.closest("[data-station]");
          if (stationEl) {
            var st = state.stations.filter(function (s) { return s.id === stationEl.getAttribute("data-station"); })[0];
            if (st) selectStation(st, false);
            return;
          }
          if (e.target.closest("[data-nas-add]")) { openNasForm(); return; }
          var del = e.target.closest("[data-nas-del]");
          if (del) {
            var delKey = del.getAttribute("data-nas-del");
            UI.confirm({
              title: "移除音乐源",
              text: remote ? "将删除这个 NAS 音乐源的挂载记录，曲库中的歌曲会从列表消失。" : "将移除这个 NAS 音乐源的挂载记录（原型演示，不影响真实 NAS）。",
              confirmText: "移除"
            }).then(function (ok) {
              if (!ok) return;
              if (!remote) {
                Store.remove("nasSources", delKey);
                UI.toast("已移除音乐源", "ok");
                renderBody();
                paintCount();
                return;
              }
              api("/nas/" + encodeURIComponent(delKey), { method: "DELETE" }).then(function () {
                return loadRemoteMusic();
              }).then(function () {
                UI.toast("已移除音乐源", "ok");
                renderBody();
                paintCount();
              }).catch(function (e) {
                UI.toast("移除失败：" + (e && e.message ? e.message : e), "danger");
              });
            });
            return;
          }
          if (e.target.closest("[data-nas-scan]")) {
            if (!remote) {
              UI.toast("原型演示：不会真正扫描 NAS 目录", "warn");
              return;
            }
            loadRemoteMusic().then(function () {
              renderBody();
              paintCount();
              UI.toast("曲库已刷新", "ok");
            }).catch(function (e) {
              UI.toast("刷新失败：" + (e && e.message ? e.message : e), "danger");
            });
          }
        });

        bodyEl.addEventListener("keydown", function (e) {
          if (e.key !== "Enter" && e.key !== " ") return;
          var row = e.target.closest("[data-track],[data-station]");
          if (!row) return;
          e.preventDefault();
          row.click();
        });

        var playerWrap = root.querySelector("#musicPlayerWrap");
        playerWrap.addEventListener("click", function (e) {
          var action = e.target.closest("[data-mp]");
          if (action) {
            var kind = action.getAttribute("data-mp");
            if (kind === "toggle") togglePlay();
            else if (kind === "prev") step(-1, false);
            else step(1, false);
            return;
          }
          var out = e.target.closest("[data-out]");
          if (out) {
            var next = out.getAttribute("data-out");
            if (next === state.output) return;
            state.output = next;
            root.querySelectorAll("#mpOut [data-out]").forEach(function (btn) {
              btn.classList.toggle("is-active", btn.getAttribute("data-out") === next);
            });
            if (!remote) {
              UI.toast(next === "server"
                ? "已切换到客厅服务器音箱；全局互斥：其他设备上的播放将暂停"
                : "已切回此设备播放", "ok");
              return;
            }
            if (next === "server") {
              stopHeartbeat();
              if (audio) audio.pause();
              destroyHls();
              if (state.current) playOnServer();
              UI.toast("已切换到客厅服务器音箱", "ok");
            } else {
              stopServerPoll();
              api("/player/stop", { method: "POST" }).catch(function () {});
              if (state.current) {
                startHeartbeat();
                playLocalNow();
              }
              UI.toast("已切回此设备播放", "ok");
            }
            paintPlayer();
          }
        });

        var bar = root.querySelector("#mpBar");
        bar.addEventListener("click", function (e) {
          if (!state.current) {
            UI.toast("先选一首歌或一个电台", "warn");
            return;
          }
          if (remote && state.current.kind === "station") {
            UI.toast("直播电台不支持拖动进度", "warn");
            return;
          }
          var rect = bar.getBoundingClientRect();
          var ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
          if (remote && state.output === "server") {
            api("/player/seek", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ seconds: Math.floor(ratio * (state.current.duration || 0)) })
            }).catch(function () {});
            return;
          }
          if (remote && audio && state.current.kind === "track" && isFinite(audio.duration)) {
            audio.currentTime = ratio * audio.duration;
            return;
          }
          state.elapsed = Math.floor(ratio * state.current.duration);
          paintProgress();
        });

        root.querySelector("#mpVol").addEventListener("input", function (e) {
          state.volume = Number(e.target.value);
          if (remote) {
            if (audio) audio.volume = state.volume / 100;
            if (state.output === "server") {
              api("/player/volume", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ value: state.volume })
              }).catch(function () {});
            }
            UI.toast("音量 " + state.volume + "%", "ok");
            return;
          }
          UI.toast("音量 " + state.volume + "%（原型演示）", "ok");
        });

        renderBody();
        paintCount();
        paintPlayer();
      }

      function onLeaveMusic() {
        if (audio) audio.pause();
        destroyHls();
        stopMusicTimer();
        stopServerPoll();
        stopHeartbeat();
        window.removeEventListener("hashchange", onLeaveMusic);
      }
      window.addEventListener("hashchange", onLeaveMusic);

      if (remote) {
        loadRemoteMusic().then(function () {
          if (!live(root, token)) return;
          paint();
        }).catch(function (e) {
          if (!live(root, token)) return;
          UI.toast("音乐服务加载失败：" + (e && e.message ? e.message : e), "danger");
          paint();
        });
      } else {
        Promise.all([API.list("stations"), API.list("tracks")]).then(function (res) {
          if (!live(root, token)) return;
          state.stations = res[0];
          state.tracks = res[1];
          paint();
        });
      }
    }
  });

  /* ============================= 4. 旅游地图 ============================ */
  Pages.register({
    id: "travel",
    name: "旅游地图",
    group: "知识",
    icon: "plane",
    desc: "旅行档案、行程游记与中国足迹",
    keywords: "旅行 旅游 足迹 地图 游记 省份 厦门 西湖",
    render: function (root) {
      var token = begin(root);
      var trips = [];
      var notes = [];
      var footprints = [];
      var state = { prov: "" };

      root.innerHTML = UI.pageHead({
        eyebrow: "知识 · 06",
        icon: "plane",
        title: "旅游地图",
        desc: "每一趟出门都留一份档案：花了多少、去了哪、那天写了什么。",
        actions: UI.btn({ label: "新增旅行", icon: "plus", primary: true, id: "travelAdd" }) +
          UI.btn({ label: "导出足迹", icon: "download", id: "travelExport" })
      }) + skeletonHTML(3);

      function tripNotes(id) {
        return notes.filter(function (n) { return n.tripId === id; }).sort(function (a, b) {
          return String(a.date).localeCompare(String(b.date));
        });
      }

      function tripStatus(trip) {
        var start = UI.daysFrom(trip.start);
        var end = UI.daysFrom(trip.end || trip.start);
        if (start === null) return { text: "计划中", tone: "muted" };
        if (start > 0) return { text: "计划中", tone: "info" };
        if (end !== null && end < 0) return { text: "已结束", tone: "muted" };
        return { text: "进行中", tone: "ok" };
      }

      function moneyCur(value, currency) {
        if (!currency || currency === "CNY") return UI.money(value);
        return currency + " " + UI.num(value);
      }

      function dateRange(trip) {
        if (!trip.start) return "日期待定";
        if (!trip.end || trip.end === trip.start) return UI.fullDate(trip.start);
        return UI.fullDate(trip.start) + " 至 " + UI.fullDate(trip.end);
      }

      function openTripForm(row, reopen) {
        UI.openForm({
          title: row ? "编辑旅行" : "新增旅行",
          sub: "时间、目的地和预算先记下来，游记可以之后慢慢补",
          fields: [
            { key: "name", label: "旅行名称", type: "text", required: true, placeholder: "如 厦门亲子游" },
            { key: "dest", label: "目的地", type: "text", required: true, placeholder: "如 厦门" },
            { key: "start", label: "开始日期", type: "date", required: true },
            { key: "end", label: "结束日期", type: "date" },
            { key: "budget", label: "预算", type: "number", min: 0, placeholder: "如 8600" },
            { key: "currency", label: "货币", type: "select", options: ["CNY", "USD", "EUR", "JPY", "HKD"] },
            { key: "note", label: "备注", type: "textarea", full: true, placeholder: "交通、住宿、同行的人" }
          ],
          values: row || { name: "", dest: "", start: Store.today(), end: Store.today(), budget: 0, currency: "CNY", note: "" },
          validate: function (data) {
            if (data.end && data.start && data.end < data.start) return "结束日期不能早于开始日期";
            return null;
          },
          onSubmit: function (data) {
            var payload = {
              id: row ? row.id : Store.uid("tr"),
              name: data.name,
              dest: data.dest,
              start: data.start,
              end: data.end || data.start,
              budget: Number(data.budget) || 0,
              currency: data.currency,
              note: data.note
            };
            return API.save("trips", payload).then(function () {
              return reload();
            }).then(function () {
              if (row && reopen) setTimeout(function () { openTrip(row.id); }, 80);
            });
          }
        });
      }

      function openNoteForm(trip, note) {
        UI.openForm({
          title: note ? "编辑游记" : "新增游记",
          sub: trip.name + " · 按日期排进行程",
          fields: [
            { key: "date", label: "日期", type: "date", required: true },
            { key: "title", label: "标题", type: "text", required: true, placeholder: "如 第二天：鼓浪屿" },
            { key: "content", label: "正文", type: "textarea", full: true, rows: 5, placeholder: "那天发生了什么、吃了什么、有什么想记住的" }
          ],
          values: note || { date: trip.start, title: "", content: "" },
          onSubmit: function (data) {
            var payload = {
              id: note ? note.id : Store.uid("tn"),
              tripId: trip.id,
              date: data.date,
              title: data.title,
              content: data.content
            };
            return API.save("tripNotes", payload).then(function () {
              return reload();
            }).then(function () {
              setTimeout(function () { openTrip(trip.id); }, 80);
            });
          }
        });
      }

      function removeTrip(trip) {
        var count = tripNotes(trip.id).length;
        UI.confirm({
          title: "删除旅行",
          text: "将删除「" + trip.name + "」及其中 " + count + " 条游记，无法恢复。",
          confirmText: "删除旅行"
        }).then(function (ok) {
          if (!ok) return;
          API.remove("trips", trip.id).then(function () {
            Store.removeBy("tripNotes", "tripId", trip.id);
            UI.toast("旅行与 " + count + " 条游记已删除", "ok");
            reload();
          });
        });
      }

      function openTrip(id) {
        var trip = trips.filter(function (t) { return t.id === id; })[0];
        if (!trip) return;
        var list = tripNotes(trip.id);
        var status = tripStatus(trip);
        var body = '<div class="card card--flat">' +
          '<div class="kv" style="grid-template-columns:82px minmax(0,1fr)">' +
            "<dt>目的地</dt><dd>" + UI.esc(trip.dest) + "</dd>" +
            "<dt>时间</dt><dd>" + UI.esc(dateRange(trip)) + "</dd>" +
            "<dt>预算</dt><dd class=\"mono\">" + UI.esc(moneyCur(trip.budget, trip.currency)) + "</dd>" +
            "<dt>状态</dt><dd><span class=\"tag tag--" + status.tone + "\">" + status.text + "</span></dd>" +
            "<dt>备注</dt><dd>" + UI.esc(trip.note || "—") + "</dd>" +
          "</div>" +
        "</div>" +
        '<div class="section-label" style="margin-top:18px"><span class="txt">行程游记</span>' +
          '<span class="more">' + list.length + " 条</span></div>" +
        (list.length ? '<div class="timeline">' + list.map(function (note) {
          return '<div class="tl-item' + (note.date > Store.today() ? " is-accent" : "") + '">' +
            '<div class="row" style="align-items:flex-start;gap:8px">' +
              '<div style="flex:1;min-width:0">' +
                '<div class="tl-date">' + UI.esc(note.date) + " · " + UI.esc(UI.weekday(note.date)) + "</div>" +
                '<div class="tl-title">' + UI.esc(note.title) + "</div>" +
                '<div class="tl-sub">' + UI.esc(note.content || "").replace(/\n/g, "<br>") + "</div>" +
              "</div>" +
              '<div class="item-actions">' +
                '<button class="icon-btn" data-note-edit="' + note.id + '" title="编辑游记">' + UI.icon("edit", 14) + "</button>" +
                '<button class="icon-btn" data-note-del="' + note.id + '" title="删除游记">' + UI.icon("trash", 14) + "</button>" +
              "</div>" +
            "</div>" +
          "</div>";
        }).join("") + "</div>"
          : UI.emptyHTML("还没有游记", "把路上记得的几件事写下来，过后看很有意思。"));

        UI.modal({
          title: trip.name,
          sub: trip.dest + " · " + dateRange(trip),
          size: "lg",
          body: body,
          actions: [
            { label: "关闭" },
            {
              label: "编辑旅行", icon: "edit",
              onClick: function () { openTripForm(trip, true); return false; }
            },
            {
              label: "新增游记", icon: "plus", tone: "primary",
              onClick: function () { openNoteForm(trip, null); return false; }
            }
          ],
          onMount: function (wrap) {
            wrap.querySelectorAll("[data-note-edit]").forEach(function (btn) {
              btn.addEventListener("click", function () {
                var note = notes.filter(function (n) { return n.id === btn.getAttribute("data-note-edit"); })[0];
                if (note) openNoteForm(trip, note);
              });
            });
            wrap.querySelectorAll("[data-note-del]").forEach(function (btn) {
              btn.addEventListener("click", function () {
                var note = notes.filter(function (n) { return n.id === btn.getAttribute("data-note-del"); })[0];
                if (!note) return;
                UI.confirm({
                  title: "删除游记",
                  text: "将删除「" + note.title + "」，无法恢复。",
                  confirmText: "删除"
                }).then(function (ok) {
                  if (!ok) return;
                  API.remove("tripNotes", note.id).then(function () {
                    UI.toast("游记已删除", "ok");
                    reload().then(function () {
                      setTimeout(function () { openTrip(trip.id); }, 80);
                    });
                  });
                });
              });
            });
          }
        });
      }

      function openFootprintForm() {
        UI.openForm({
          title: "新增足迹",
          sub: "记录一个去过的省市，会同步点亮中国足迹图",
          fields: [
            { key: "province", label: "省级行政区", type: "select", required: true, options: PROVINCES.map(function (p) { return p.full; }) },
            { key: "city", label: "城市", type: "text", required: true, placeholder: "如 杭州" },
            { key: "district", label: "区 / 县", type: "text", placeholder: "如 西湖区" },
            { key: "town", label: "镇 / 街道", type: "text", placeholder: "如 鼓浪屿" },
            { key: "date", label: "日期", type: "date", required: true },
            { key: "note", label: "备注", type: "textarea", full: true, placeholder: "和谁去的、印象最深的事" }
          ],
          values: { province: state.prov || "浙江", city: "", district: "", town: "", date: Store.today(), note: "" },
          onSubmit: function (data) {
            var payload = {
              id: Store.uid("fp"),
              province: data.province,
              city: data.city,
              district: data.district,
              town: data.town,
              date: data.date,
              note: data.note
            };
            return API.save("footprints", payload).then(function () {
              return reload();
            });
          }
        });
      }

      function removeFootprint(row) {
        UI.confirm({
          title: "删除足迹",
          text: "将删除「" + row.province + " · " + row.city + "」这条足迹记录。",
          confirmText: "删除"
        }).then(function (ok) {
          if (!ok) return;
          API.remove("footprints", row.id).then(function () {
            UI.toast("足迹已删除", "ok");
            reload();
          });
        });
      }

      function exportFootprints() {
        downloadJSON("myhome-footprints-" + Store.today() + ".json", {
          app: "MyHome 旅游地图",
          exportedAt: new Date().toISOString(),
          count: footprints.length,
          footprints: footprints
        });
      }

      function paint() {
        var ongoing = trips.filter(function (t) { return tripStatus(t).text === "进行中"; }).length;
        var provCounts = {};
        footprints.forEach(function (fp) {
          provCounts[fp.province] = (provCounts[fp.province] || 0) + 1;
        });
        var visitedProvinces = Object.keys(provCounts).length;
        var shownFootprints = state.prov
          ? footprints.filter(function (fp) { return fp.province === state.prov; })
          : footprints;

        var cells = PROVINCES.map(function (p) {
          var count = provCounts[p.full] || 0;
          var classes = "fp-cell";
          if (count > 0) classes += " is-visited";
          if (count >= 2 || state.prov === p.full) classes += " is-hot";
          return '<button class="' + classes + '" data-prov="' + p.full + '" title="' +
            UI.esc(p.full + " · " + count + " 次足迹") + '" aria-pressed="' + (state.prov === p.full ? "true" : "false") + '">' +
            p.abbr + "</button>";
        }).join("");

        var cards = trips.length ? trips.map(function (trip) {
          var status = tripStatus(trip);
          var count = tripNotes(trip.id).length;
          return '<div class="card card--hover" data-trip="' + trip.id + '" tabindex="0" role="button" style="cursor:pointer">' +
            '<div class="row" style="align-items:flex-start">' +
              '<div style="flex:1;min-width:0">' +
                '<div class="item-title">' + UI.esc(trip.name) + "</div>" +
                '<div class="item-sub">' + UI.esc(trip.dest) + " · " + UI.esc(dateRange(trip)) + "</div>" +
              "</div>" +
              '<span class="tag tag--' + status.tone + '">' + status.text + "</span>" +
            "</div>" +
            '<div class="item-meta"><span>预算 ' + UI.esc(moneyCur(trip.budget, trip.currency)) + "</span>" +
              "<span>游记 " + count + " 条</span></div>" +
            (trip.note ? '<div class="small muted" style="margin-top:8px">' + UI.esc(trip.note) + "</div>" : "") +
            '<hr class="divider" style="margin:10px 0">' +
            '<div class="row">' +
              '<span class="tag tag--outline">' + UI.esc(trip.currency) + "</span>" +
              '<div class="spacer"></div>' +
              '<button class="icon-btn" data-trip-edit="' + trip.id + '" title="编辑旅行">' + UI.icon("edit", 15) + "</button>" +
              '<button class="icon-btn" data-trip-del="' + trip.id + '" title="删除旅行">' + UI.icon("trash", 15) + "</button>" +
            "</div>" +
          "</div>";
        }).join("") : "";

        var fpRows = shownFootprints.length ? shownFootprints.map(function (fp) {
          return '<div class="list-item">' +
            '<span class="dot dot--accent" style="margin-top:7px"></span>' +
            '<div class="item-main">' +
              '<div class="item-title">' + UI.esc(fp.city || "未填城市") +
                ' <span class="tag tag--outline">' + UI.esc(fp.province) + "</span></div>" +
              '<div class="item-sub">' + UI.esc([fp.district, fp.town].filter(Boolean).join(" · ") || "—") +
                " · " + UI.esc(UI.fullDate(fp.date)) + (fp.note ? " · " + UI.esc(fp.note) : "") + "</div>" +
            "</div>" +
            '<button class="icon-btn" data-fp-del="' + fp.id + '" title="删除足迹">' + UI.icon("trash", 15) + "</button>" +
          "</div>";
        }).join("") : UI.emptyHTML(
          state.prov ? "这个省份还没有足迹" : "还没有足迹记录",
          state.prov ? "点「新增足迹」补上这座城市。" : "从最近一次旅行开始记，慢慢把地图点亮。"
        );

        root.innerHTML = UI.pageHead({
          eyebrow: "知识 · 06",
          icon: "plane",
          title: "旅游地图",
          desc: "每一趟出门都留一份档案：花了多少、去了哪、那天写了什么。",
          actions: UI.btn({ label: "新增旅行", icon: "plus", primary: true, id: "travelAdd" }) +
            UI.btn({ label: "导出足迹", icon: "download", id: "travelExport" })
        }) +
        UI.statsHTML([
          { label: "旅行次数", value: trips.length, note: "段旅程" },
          { label: "进行中", value: ongoing, note: ongoing ? "正在路上" : "当前无在途", tone: ongoing ? "accent" : "" },
          { label: "已去过省份", value: visitedProvinces, note: "共 31 个省级行政区", tone: "accent" },
          { label: "足迹地点", value: footprints.length, note: "条记录" }
        ]) +
        '<section class="section" style="margin-top:0">' +
          '<div class="section-label"><span class="idx">01</span><span class="txt">旅行档案</span>' +
            '<span class="more">' + trips.length + " 段</span></div>" +
          (cards
            ? '<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr))">' + cards + "</div>"
            : UI.emptyHTML("还没有旅行档案", "点右上角「新增旅行」，把下一次出门记下来。")) +
        "</section>" +
        '<section class="section">' +
          '<div class="section-label"><span class="idx">02</span><span class="txt">中国足迹</span>' +
            '<span class="more">' + visitedProvinces + " / 31 已点亮</span></div>" +
          '<div class="grid grid--aside">' +
            '<div class="card card--tight"><div class="footprint">' + cells + "</div>" +
              '<div class="small muted" style="margin-top:10px">颜色越深表示到访次数越多；点击省份可筛选下方足迹。</div>' +
            "</div>" +
            '<div class="card card--tight">' +
              '<div class="row" style="margin-bottom:8px">' +
                '<div class="card-title">' + (state.prov ? UI.esc(state.prov) + " · 足迹" : "全部足迹") + "</div>" +
                '<div class="spacer"></div>' +
                (state.prov ? '<button class="btn btn-sm" data-prov-clear>清除</button>' : "") +
                '<button class="btn btn-sm btn-primary" data-fp-add>' + UI.icon("plus", 13) + "新增足迹</button>" +
              "</div>" +
              '<div>' + fpRows + "</div>" +
            "</div>" +
          "</div>" +
        "</section>";

        root.querySelector("#travelAdd").addEventListener("click", function () { openTripForm(null); });
        root.querySelector("#travelExport").addEventListener("click", exportFootprints);

        root.querySelectorAll("[data-prov]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var prov = btn.getAttribute("data-prov");
            state.prov = state.prov === prov ? "" : prov;
            paint();
          });
        });

        var clear = root.querySelector("[data-prov-clear]");
        if (clear) clear.addEventListener("click", function () { state.prov = ""; paint(); });

        root.querySelector("[data-fp-add]").addEventListener("click", openFootprintForm);

        root.querySelectorAll("[data-trip]").forEach(function (card) {
          card.addEventListener("click", function (e) {
            if (e.target.closest("[data-trip-edit],[data-trip-del]")) return;
            openTrip(card.getAttribute("data-trip"));
          });
          card.addEventListener("keydown", function (e) {
            if (e.key !== "Enter" && e.key !== " ") return;
            if (e.target.closest("[data-trip-edit],[data-trip-del]")) return;
            e.preventDefault();
            openTrip(card.getAttribute("data-trip"));
          });
        });

        root.querySelectorAll("[data-trip-edit]").forEach(function (btn) {
          btn.addEventListener("click", function (e) {
            e.stopPropagation();
            var trip = trips.filter(function (t) { return t.id === btn.getAttribute("data-trip-edit"); })[0];
            if (trip) openTripForm(trip);
          });
        });

        root.querySelectorAll("[data-trip-del]").forEach(function (btn) {
          btn.addEventListener("click", function (e) {
            e.stopPropagation();
            var trip = trips.filter(function (t) { return t.id === btn.getAttribute("data-trip-del"); })[0];
            if (trip) removeTrip(trip);
          });
        });

        root.querySelectorAll("[data-fp-del]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var row = footprints.filter(function (f) { return f.id === btn.getAttribute("data-fp-del"); })[0];
            if (row) removeFootprint(row);
          });
        });
      }

      function reload() {
        return Promise.all([API.list("trips"), API.list("tripNotes"), API.list("footprints")]).then(function (res) {
          if (!live(root, token)) return;
          trips = res[0];
          notes = res[1];
          footprints = res[2];
          paint();
        });
      }

      Promise.all([API.list("trips"), API.list("tripNotes"), API.list("footprints")]).then(function (res) {
        if (!live(root, token)) return;
        trips = res[0];
        notes = res[1];
        footprints = res[2];
        paint();
      });
    }
  });

  /* ============================ 5. 家庭密码箱 =========================== */
  Pages.register({
    id: "vault",
    name: "家庭密码箱",
    group: "工具",
    icon: "lock",
    desc: "账号密码集中保管，查看与复制都留痕",
    keywords: "密码 账号 vault 安全 加密 剪贴板",
    render: function (root) {
      var token = begin(root);
      var all = [];
      var state = { cat: "全部", q: "", revealed: {} };
      var CATS = ["网络", "娱乐", "金融", "生活", "医疗"];
      var MASK = "••••••••";
      var sideEl = null;
      var mainEl = null;

      root.innerHTML = UI.pageHead({
        eyebrow: "工具 · 01",
        icon: "lock",
        title: "家庭密码箱",
        desc: "WiFi、NAS、会员和银行账号集中一处；密码默认遮罩，复制时给出提示。",
        actions: UI.btn({ label: "新增账号", icon: "plus", primary: true, id: "vaultNew" })
      }) + skeletonHTML(3);

      function find(id) {
        return all.filter(function (r) { return r.id === id; })[0] || null;
      }

      function filtered() {
        var q = state.q.trim().toLowerCase();
        return all.filter(function (r) {
          if (state.cat !== "全部" && r.cat !== state.cat) return false;
          if (!q) return true;
          var hay = [r.name, r.cat, r.account, r.url, r.note].join(" ").toLowerCase();
          return hay.indexOf(q) > -1;
        });
      }

      function openItemForm(row) {
        UI.openForm({
          title: row ? "编辑账号" : "新增账号",
          sub: "原型数据仅存于本机浏览器，接入后端后将加密保存",
          fields: [
            { key: "name", label: "名称", type: "text", required: true, placeholder: "如 家庭 WiFi" },
            { key: "cat", label: "分类", type: "select", required: true, options: CATS },
            { key: "account", label: "账号", type: "text", required: true, placeholder: "手机号 / 用户名 / 卡号" },
            { key: "password", label: "密码", type: "text", required: true, placeholder: "演示数据，请勿填真实密码" },
            { key: "url", label: "网址 / 地址", type: "text", full: true, placeholder: "如 192.168.1.20:5000" },
            { key: "note", label: "备注", type: "textarea", full: true, placeholder: "U 盾位置、备用邮箱等" }
          ],
          values: row || { name: "", cat: state.cat === "全部" ? "网络" : state.cat, account: "", password: "", url: "", note: "" },
          onSubmit: function (data) {
            var payload = {
              id: row ? row.id : Store.uid("v"),
              name: data.name,
              cat: data.cat,
              account: data.account,
              password: data.password,
              url: data.url,
              note: data.note
            };
            return API.save("vaultItems", payload).then(function () {
              return reload();
            });
          }
        });
      }

      function removeItem(row) {
        UI.confirm({
          title: "删除账号",
          text: "将删除「" + row.name + "」的账号与密码记录，无法恢复。",
          confirmText: "删除账号"
        }).then(function (ok) {
          if (!ok) return;
          API.remove("vaultItems", row.id).then(function () {
            UI.toast("账号已删除", "ok");
            reload();
          });
        });
      }

      function renderSidebar() {
        var html = '<div class="side-item ' + (state.cat === "全部" ? "is-active" : "") + '" data-cat="全部" tabindex="0" role="button">' +
          '<span style="flex:1">全部账号</span><span class="count">' + all.length + "</span></div>";
        CATS.forEach(function (cat) {
          var count = all.filter(function (r) { return r.cat === cat; }).length;
          html += '<div class="side-item ' + (state.cat === cat ? "is-active" : "") + '" data-cat="' + cat + '" tabindex="0" role="button">' +
            "<span style=\"flex:1\">" + cat + '</span><span class="count">' + count + "</span></div>";
        });
        sideEl.innerHTML = html;
      }

      function cardHTML(row) {
        var shown = !!state.revealed[row.id];
        return '<div class="card">' +
          '<div class="row" style="align-items:flex-start">' +
            '<div style="flex:1;min-width:0">' +
              '<div class="item-title">' + UI.esc(row.name) + ' <span class="tag tag--outline">' + UI.esc(row.cat) + "</span></div>" +
              '<div class="item-sub mono">' + UI.esc(row.account) + "</div>" +
            "</div>" +
            '<div class="item-actions">' +
              '<button class="icon-btn" data-edit="' + row.id + '" title="编辑">' + UI.icon("edit", 15) + "</button>" +
              '<button class="icon-btn" data-del="' + row.id + '" title="删除">' + UI.icon("trash", 15) + "</button>" +
            "</div>" +
          "</div>" +
          '<div class="row" style="margin-top:12px">' +
            '<span class="password" data-pass="' + row.id + '">' + (shown ? UI.esc(row.password) : MASK) + "</span>" +
            '<button class="icon-btn' + (shown ? " is-on" : "") + '" data-eye="' + row.id + '" title="' +
              (shown ? "隐藏密码" : "显示密码") + '">' + UI.icon(shown ? "eye-off" : "eye", 15) + "</button>" +
            '<div class="spacer"></div>' +
            '<button class="btn btn-sm" data-copy="account" data-id="' + row.id + '">' + UI.icon("copy", 13) + "复制账号</button>" +
            '<button class="btn btn-sm" data-copy="password" data-id="' + row.id + '">' + UI.icon("key", 13) + "复制密码</button>" +
          "</div>" +
          '<div class="item-meta">' +
            "<span>" + UI.esc(row.url || "未记录网址") + "</span>" +
            (row.note ? "<span>" + UI.esc(row.note) + "</span>" : "") +
          "</div>" +
        "</div>";
      }

      function renderMain() {
        var rows = filtered();
        if (!rows.length) {
          mainEl.innerHTML = UI.emptyHTML(
            state.q ? "没有匹配的账号" : "这个分类还没有账号",
            state.q ? "换个关键词，或把分类切回「全部」。" : "点右上角「新增账号」添加第一条。"
          );
          return;
        }
        var cats = CATS.filter(function (cat) {
          return rows.filter(function (r) { return r.cat === cat; }).length > 0;
        });
        rows.forEach(function (r) {
          if (cats.indexOf(r.cat) === -1) cats.push(r.cat);
        });
        mainEl.innerHTML = cats.map(function (cat, idx) {
          var group = rows.filter(function (r) { return r.cat === cat; });
          return '<section class="section" style="margin-top:' + (idx === 0 ? "0" : "22px") + '">' +
            '<div class="section-label"><span class="txt">' + UI.esc(cat) + "</span>" +
              '<span class="more">' + group.length + " 个账号</span></div>" +
            '<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(290px,1fr))">' +
              group.map(cardHTML).join("") +
            "</div>" +
          "</section>";
        }).join("");
      }

      function paintFrame() {
        root.innerHTML = UI.pageHead({
          eyebrow: "工具 · 01",
          icon: "lock",
          title: "家庭密码箱",
          desc: "WiFi、NAS、会员和银行账号集中一处；密码默认遮罩，复制时给出提示。",
          actions: UI.btn({ label: "新增账号", icon: "plus", primary: true, id: "vaultNew" })
        }) +
        '<div class="note" style="margin-bottom:18px">' + UI.icon("shield", 16) +
          "<span>原型说明：账号与密码目前仅保存在本机浏览器（localStorage）中，未加密。接入后端后将使用 Fernet 对称加密存储，并记录访问审计。请仅在受信任的设备上使用，避免录入真实的高价值密码。</span>" +
        "</div>" +
        '<div class="grid grid--aside" style="display:flex;flex-wrap:wrap;align-items:flex-start;gap:16px">' +
          '<aside style="flex:1 1 220px;max-width:280px;min-width:190px">' +
            '<div class="card card--tight">' +
              '<div class="searchbar" style="width:100%">' + UI.icon("search", 14) +
                '<input class="input" id="vaultSearch" type="search" placeholder="搜索名称 / 账号 / 网址">' +
              "</div>" +
              '<div class="side-list" id="vaultCats" style="margin-top:12px"></div>' +
              '<div style="margin-top:12px">' +
                UI.btn({ label: "新增账号", icon: "plus", small: true, id: "vaultNewAside", attrs: 'style="width:100%;justify-content:center"' }) +
              "</div>" +
            "</div>" +
          "</aside>" +
          '<div id="vaultMain" style="flex:3 1 540px;min-width:0"></div>' +
        "</div>";

        sideEl = root.querySelector("#vaultCats");
        mainEl = root.querySelector("#vaultMain");

        root.querySelector("#vaultNew").addEventListener("click", function () { openItemForm(null); });
        root.querySelector("#vaultNewAside").addEventListener("click", function () { openItemForm(null); });

        var search = root.querySelector("#vaultSearch");
        search.addEventListener("input", function () {
          state.q = search.value;
          renderMain();
        });

        sideEl.addEventListener("click", function (e) {
          var item = e.target.closest("[data-cat]");
          if (!item) return;
          state.cat = item.getAttribute("data-cat");
          renderSidebar();
          renderMain();
        });

        sideEl.addEventListener("keydown", function (e) {
          if (e.key !== "Enter" && e.key !== " ") return;
          var item = e.target.closest("[data-cat]");
          if (!item) return;
          e.preventDefault();
          item.click();
        });

        mainEl.addEventListener("click", function (e) {
          var eye = e.target.closest("[data-eye]");
          if (eye) {
            var id = eye.getAttribute("data-eye");
            var row = find(id);
            if (!row) return;
            var span = mainEl.querySelector('[data-pass="' + id + '"]');
            var shown = !!state.revealed[id];
            state.revealed[id] = !shown;
            span.textContent = shown ? MASK : row.password;
            eye.innerHTML = UI.icon(shown ? "eye" : "eye-off", 15);
            eye.classList.toggle("is-on", !shown);
            eye.setAttribute("title", shown ? "显示密码" : "隐藏密码");
            return;
          }
          var copy = e.target.closest("[data-copy]");
          if (copy) {
            var target = find(copy.getAttribute("data-id"));
            if (!target) return;
            var field = copy.getAttribute("data-copy");
            if (field === "account") copyText(target.account, "账号已复制：" + target.name);
            else copyText(target.password, "密码已复制：" + target.name + "，用完请及时清除剪贴板");
            return;
          }
          var edit = e.target.closest("[data-edit]");
          if (edit) {
            var editRow = find(edit.getAttribute("data-edit"));
            if (editRow) openItemForm(editRow);
            return;
          }
          var del = e.target.closest("[data-del]");
          if (del) {
            var delRow = find(del.getAttribute("data-del"));
            if (delRow) removeItem(delRow);
          }
        });

        renderSidebar();
        renderMain();
      }

      function reload() {
        return API.list("vaultItems").then(function (rows) {
          if (!live(root, token)) return;
          all = rows;
          state.revealed = {};
          renderSidebar();
          renderMain();
        });
      }

      API.list("vaultItems").then(function (rows) {
        if (!live(root, token)) return;
        all = rows;
        paintFrame();
      });
    }
  });
})();
