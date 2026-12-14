"use strict";
/* Resume Builder CN — original clean-room implementation.
   All data stays in the browser (localStorage). No network requests. */

var STORAGE_KEY = "resume-builder-cn:v1";
var TEXT_FIELDS = ["name", "title", "city", "phone", "email", "school",
  "major", "degree", "eduPeriod", "eduNote", "skills", "summary"];

function blankEntry() { return { org: "", role: "", period: "", desc: "" }; }

function blankState() {
  var s = { theme: "blue", font: "normal", work: [blankEntry()], project: [blankEntry()] };
  TEXT_FIELDS.forEach(function (f) { s[f] = ""; });
  return s;
}

function sampleState() {
  var s = blankState();
  s.name = "张三（示例）"; s.title = "运营助理"; s.city = "杭州";
  s.phone = "13800000000"; s.email = "zhangsan@example.com";
  s.school = "某大学"; s.major = "工商管理"; s.degree = "本科";
  s.eduPeriod = "2023.09 - 2027.06";
  s.eduNote = "主修：市场营销、数据分析；校级奖学金（示例）";
  s.work = [{ org: "示例公司", role: "运营实习生", period: "2026.06 - 2026.09",
    desc: "负责公众号日常排版与发布，3 个月累计发布 40 篇；\n整理用户反馈表，推动 2 个常见问题上线修复。（示例内容，请替换）" }];
  s.project = [{ org: "校园新媒体社团", role: "内容组组长", period: "2024.09 - 至今",
    desc: "带 5 人小组做校园活动宣传，单篇最高阅读 8000+。（示例内容，请替换）" }];
  s.skills = "Excel / PPT 熟练，能做数据透视与汇报\n剪映、Canva 基础剪辑与排版\n英语四级";
  s.summary = "做事细致、能跟进到底，熟悉内容发布全流程；希望在运营岗位把数据分析和内容执行结合起来。（示例）";
  return s;
}

/* Validate imported JSON. Returns a normalized state or null. */
function validateState(obj) {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return null;
  var s = blankState();
  for (var i = 0; i < TEXT_FIELDS.length; i++) {
    var f = TEXT_FIELDS[i];
    if (obj[f] !== undefined && typeof obj[f] !== "string") return null;
    s[f] = obj[f] || "";
  }
  if (obj.theme !== undefined && obj.theme !== "blue" && obj.theme !== "gray") return null;
  if (obj.font !== undefined && ["normal", "small", "large"].indexOf(obj.font) < 0) return null;
  s.theme = obj.theme || "blue"; s.font = obj.font || "normal";
  var lists = ["work", "project"];
  for (var j = 0; j < lists.length; j++) {
    var key = lists[j], arr = obj[key];
    if (arr === undefined) { s[key] = [blankEntry()]; continue; }
    if (!Array.isArray(arr) || arr.length > 20) return null;
    s[key] = arr.map(function (e) {
      if (!e || typeof e !== "object") return null;
      var out = blankEntry();
      ["org", "role", "period", "desc"].forEach(function (k) {
        if (e[k] !== undefined && typeof e[k] !== "string") out = null;
        else if (out) out[k] = e[k] || "";
      });
      return out;
    });
    if (s[key].indexOf(null) >= 0) return null;
    if (!s[key].length) s[key] = [blankEntry()];
  }
  return s;
}

function escapeHtml(str) {
  return String(str == null ? "" : str)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { validateState: validateState, blankState: blankState,
    sampleState: sampleState, escapeHtml: escapeHtml };
}

if (typeof document !== "undefined") {
  var state = load() || sampleState();

  function load() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      return raw ? validateState(JSON.parse(raw)) : null;
    } catch (e) { return null; }
  }
  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  var sheet = document.getElementById("sheet");

  function entryHtml(e) {
    if (!e.org && !e.role && !e.desc) return "";
    return '<div class="r-row"><span>' + escapeHtml(e.org) +
      (e.role ? ' <span class="r-sub">· ' + escapeHtml(e.role) + "</span>" : "") +
      "</span><span class=\"r-sub\">" + escapeHtml(e.period) + "</span></div>" +
      (e.desc ? '<p class="r-desc">' + escapeHtml(e.desc) + "</p>" : "");
  }

  function section(title, inner) {
    return inner ? "<h2>" + title + "</h2>" + inner : "";
  }

  function render() {
    sheet.dataset.theme = state.theme;
    sheet.dataset.font = state.font;
    var contact = [state.city, state.phone, state.email].filter(Boolean)
      .map(function (v) { return "<span>" + escapeHtml(v) + "</span>"; }).join("");
    var edu = "";
    if (state.school || state.major) {
      edu = '<div class="r-row"><span>' + escapeHtml(state.school) +
        ' <span class="r-sub">' + escapeHtml([state.major, state.degree].filter(Boolean).join(" · ")) +
        '</span></span><span class="r-sub">' + escapeHtml(state.eduPeriod) + "</span></div>" +
        (state.eduNote ? '<p class="r-desc">' + escapeHtml(state.eduNote) + "</p>" : "");
    }
    var skills = state.skills.split("\n").map(function (x) { return x.trim(); }).filter(Boolean);
    sheet.innerHTML =
      '<p class="r-name">' + escapeHtml(state.name || "你的姓名") + "</p>" +
      (state.title ? '<p class="r-title">意向岗位：' + escapeHtml(state.title) + "</p>" : "") +
      (contact ? '<div class="r-contact">' + contact + "</div>" : "") +
      section("教育背景", edu) +
      section("实习 / 工作经历", state.work.map(entryHtml).join("")) +
      section("校园 / 项目经历", state.project.map(entryHtml).join("")) +
      section("技能证书", skills.length
        ? '<ul class="r-list">' + skills.map(function (x) {
            return "<li>" + escapeHtml(x) + "</li>"; }).join("") + "</ul>" : "") +
      section("自我评价", state.summary
        ? '<p class="r-desc">' + escapeHtml(state.summary) + "</p>" : "");
    var hint = document.getElementById("overflow-hint");
    /* A4 at 96dpi ≈ 794x1123px. The on-screen sheet may be narrower than
       210mm, so measure the real content height (not min-height) and scale
       it to full A4 width before comparing with one page. */
    var last = sheet.lastElementChild;
    var contentH = last
      ? last.getBoundingClientRect().bottom - sheet.getBoundingClientRect().top +
        parseFloat(getComputedStyle(sheet).paddingBottom)
      : 0;
    var scaledH = sheet.offsetWidth ? contentH * (794 / sheet.offsetWidth) : contentH;
    hint.hidden = scaledH <= 1123;
  }

  function renderList(key) {
    var box = document.getElementById("list-" + key);
    box.innerHTML = "";
    state[key].forEach(function (e, idx) {
      var div = document.createElement("div");
      div.className = "entry";
      div.innerHTML =
        '<div class="entry-head"><span>第 ' + (idx + 1) + ' 段</span>' +
        '<button type="button" data-remove="' + idx + '">删除</button></div>' +
        '<div class="grid2">' +
        '<label>公司 / 组织<input data-k="org"></label>' +
        '<label>岗位 / 角色<input data-k="role"></label>' +
        '<label class="span2">时间<input data-k="period" placeholder="如：2026.06 - 2026.09"></label></div>' +
        '<label>做了什么（每行一条，写清结果）<textarea data-k="desc" rows="3"></textarea></label>';
      div.querySelectorAll("[data-k]").forEach(function (input) {
        input.value = e[input.dataset.k] || "";
        input.addEventListener("input", function () {
          state[key][idx][input.dataset.k] = input.value;
          save(); render();
        });
      });
      div.querySelector("[data-remove]").addEventListener("click", function () {
        state[key].splice(idx, 1);
        if (!state[key].length) state[key] = [blankEntry()];
        save(); renderList(key); render();
      });
      box.appendChild(div);
    });
  }

  function syncForm() {
    document.querySelectorAll("[data-field]").forEach(function (input) {
      input.value = state[input.dataset.field] || "";
    });
    document.getElementById("opt-theme").value = state.theme;
    document.getElementById("opt-font").value = state.font;
    renderList("work"); renderList("project"); render();
  }

  document.querySelectorAll("[data-field]").forEach(function (input) {
    input.addEventListener("input", function () {
      state[input.dataset.field] = input.value;
      save(); render();
    });
  });
  document.querySelectorAll("[data-add]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      state[btn.dataset.add].push(blankEntry());
      save(); renderList(btn.dataset.add);
    });
  });
  document.getElementById("opt-theme").addEventListener("change", function (e) {
    state.theme = e.target.value; save(); render();
  });
  document.getElementById("opt-font").addEventListener("change", function (e) {
    state.font = e.target.value; save(); render();
  });
  document.getElementById("btn-print").addEventListener("click", function () { window.print(); });
  document.getElementById("btn-sample").addEventListener("click", function () {
    state = sampleState(); save(); syncForm();
  });
  document.getElementById("btn-clear-sample").addEventListener("click", function () {
    state = blankState(); save(); syncForm();
  });
  document.getElementById("btn-clear").addEventListener("click", function () {
    if (!window.confirm("确定清空全部内容吗？清空后无法恢复（导出的 JSON 不受影响）。")) return;
    state = blankState(); save(); syncForm();
  });
  document.getElementById("btn-export").addEventListener("click", function () {
    var blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "resume.json";
    a.click();
    URL.revokeObjectURL(a.href);
  });
  document.getElementById("file-import").addEventListener("change", function (e) {
    var file = e.target.files[0];
    if (!file) return;
    file.text().then(function (text) {
      var parsed = null;
      try { parsed = validateState(JSON.parse(text)); } catch (err) {}
      if (!parsed) { window.alert("导入失败：文件格式不正确，请选择本工具导出的 JSON。"); return; }
      state = parsed; save(); syncForm();
    });
    e.target.value = "";
  });

  window.addEventListener("resize", render);
  syncForm();
}
