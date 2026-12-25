/* OS Lab 上机考试复习平台 —— 前端逻辑 */
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const STORE_KEY = "oslab_review_mastery_v2";
  const CODE_KEY = "oslab_review_code_v1";

  let current = null;              // 当前题目
  let currentTab = "statement";
  // 掌握程度：0=未掌握  1=掌握不完全  2=掌握
  const MASTERY = {
    0: { label: "未掌握", mark: "", cls: "m0" },
    1: { label: "掌握不完全", mark: "~", cls: "m1" },
    2: { label: "掌握", mark: "✓", cls: "m2" }
  };
  let mastery = loadJSON(STORE_KEY, {});   // {01:0/1/2,...}
  let codeCache = loadJSON(CODE_KEY, {}); // {01:"...",...}
  let busy = false;

  function loadJSON(k, def) {
    try { return JSON.parse(localStorage.getItem(k)) || def; } catch (e) { return def; }
  }
  function saveJSON(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
  }
  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  /* ---------- 进度 ---------- */
  function updateProgress() {
    const total = PROBLEMS.length;
    const mastered = PROBLEMS.filter(p => mastery[p.id] === 2).length;
    const partial = PROBLEMS.filter(p => mastery[p.id] === 1).length;
    $("progressChip").textContent = `${mastered} / ${total}`;
    $("sideCount").textContent = `${mastered} / ${total}`;
    $("progressBar").style.width = (mastered / total * 100) + "%";
    $("progressChip").title = `掌握 ${mastered} · 掌握不完全 ${partial} · 未掌握 ${total - mastered - partial}`;
  }

  /* ---------- 左侧列表 ---------- */
  function renderList(filter) {
    const q = (filter || "").trim().toLowerCase();
    const groups = {};
    PROBLEMS.forEach(p => {
      if (q && !(p.no.includes(q) || p.title.toLowerCase().includes(q) ||
                 (p.tags || []).some(t => t.toLowerCase().includes(q)))) return;
      (groups[p.category] = groups[p.category] || []).push(p);
    });
    const list = $("problemList");
    let html = "";
    for (const cat of Object.keys(groups)) {
      html += `<div class="cat-label">${esc(cat)}</div>`;
      for (const p of groups[cat]) {
        const st = mastery[p.id] || 0;
        const m = MASTERY[st];
        const active = current && current.id === p.id;
        html += `<div class="prob-item${active ? " active" : ""}" data-id="${p.id}">
          <span class="prob-check ${m.cls}" data-mastery="${p.id}" title="${m.label}（点击切换）">${m.mark}</span>
          <span class="prob-no">${p.no}</span>
          <span class="prob-name">${esc(p.title)}</span>
          <span class="level-dot level-${p.level}"></span>
        </div>`;
      }
    }
    list.innerHTML = html || `<div style="padding:20px;color:#9ca3af;font-size:12px;text-align:center">没有匹配的题目</div>`;
    list.querySelectorAll(".prob-item").forEach(el => {
      el.addEventListener("click", (e) => {
        // 点勾选框只切掌握程度，不切题
        if (e.target.classList.contains("prob-check")) {
          e.stopPropagation();
          cycleMastery(e.target.dataset.mastery);
          return;
        }
        selectProblem(el.dataset.id);
      });
    });
  }

  /* ---------- 掌握程度切换 ---------- */
  function cycleMastery(id) {
    const cur = mastery[id] || 0;
    mastery[id] = (cur + 1) % 3;
    saveJSON(STORE_KEY, mastery);
    updateProgress();
    renderList($("searchBox").value);
    if (current && current.id === id) renderStatement();
  }

  /* ---------- 选中题目 ---------- */
  function selectProblem(id) {
    const p = PROBLEMS.find(x => x.id === id);
    if (!p) return;
    current = p;
    $("fileName").textContent = p.id + ".c";
    // 代码：缓存优先，否则 starter
    const code = codeCache[p.id] !== undefined ? codeCache[p.id] : p.starter;
    $("codeEditor").value = code;
    updateGutter();
    clearResult();
    renderStatement();
    renderList($("searchBox").value);
  }

  /* ---------- 题面渲染 ---------- */
  function renderStatement() {
    const p = current;
    if (!p) return;
    let h = "";
    if (currentTab === "statement") {
      h = `<h2>${p.no}. ${esc(p.title)}</h2>
        <div class="meta-row">
          <span class="tag cat">${esc(p.category)}</span>
          <span class="tag lv">难度 ${"★".repeat(p.level)}</span>
          ${(p.tags || []).map(t => `<span class="tag">${esc(t)}</span>`).join("")}
        </div>
        <div class="callout">${esc(p.brief)}</div>
        ${p.statement}
        <h3>参数说明</h3>
        <table style="border-collapse:collapse;width:100%;font-size:13px">
          <tr><th style="text-align:left;border-bottom:1px solid #e2e5ea;padding:5px">参数</th><th style="text-align:left;border-bottom:1px solid #e2e5ea;padding:5px">说明</th></tr>
          ${p.params.map(x => `<tr><td style="padding:5px"><code>${esc(x.name)}</code></td><td style="padding:5px">${esc(x.desc)}</td></tr>`).join("")}
        </table>
        <h3>函数要满足哪些条件</h3>
        ${p.requirements}
        <h3>输入 / 输出</h3>
        <div class="io-box"><b>输入</b>　${esc(p.io.input)}<br><b>输出</b>　${esc(p.io.output)}</div>`;
    } else if (currentTab === "explain") {
      h = `<h2>讲解 · ${esc(p.title)}</h2>${p.explanation}
        <div class="callout"><b>提示：</b>${esc(p.hint)}</div>`;
    } else if (currentTab === "header") {
      h = `<h2>头文件 / 结构体声明</h2>
        <p>这些声明已在初始代码里给出，考试若提供框架就以框架为准。</p>
        <pre><code>${esc(p.header)}</code></pre>`;
    } else if (currentTab === "tests") {
      h = `<h2>测试用例</h2>
        <p>前几个是对照样例，标记为「隐藏」的测试点也会在运行时一并判分，但不在这里展示答案。</p>`;
      p.tests.forEach((t, i) => {
        h += `<div class="test-card">
          <div class="tc-head"><span>测试点 ${i + 1} · ${esc(t.name)}</span>
            ${t.hidden ? `<span class="hidden-tag">隐藏（答案不展示）</span>` : ""}</div>
          <pre><span class="lbl">输入</span>\n${esc(t.input)}</pre>
          ${t.hidden ? "" : `<pre><span class="lbl">期望输出</span>\n${esc(t.expected)}</pre>`}
        </div>`;
      });
    } else if (currentTab === "solution") {
      h = `<h2>参考答案</h2>
        <div class="callout">先自己写一遍再看答案。点右侧「填答案」可把这份代码放进编辑器。</div>
        <pre><code>${esc(p.solution)}</code></pre>`;
    }
    // 掌握程度切换条（所有标签页都显示）
    const st = mastery[p.id] || 0;
    const bar = `<div class="mastery-bar">
      <span class="mb-label">我的掌握程度</span>
      ${[0,1,2].map(v => `<button class="mb-btn ${MASTERY[v].cls}${st === v ? " sel" : ""}" data-mv="${v}">${MASTERY[v].mark ? MASTERY[v].mark + " " : ""}${MASTERY[v].label}</button>`).join("")}
    </div>`;
    $("stmtBody").innerHTML = bar + h;
    $("stmtBody").querySelectorAll(".mb-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        mastery[p.id] = Number(btn.dataset.mv);
        saveJSON(STORE_KEY, mastery);
        updateProgress();
        renderList($("searchBox").value);
        renderStatement();
      });
    });
  }

  /* ---------- 编辑器 ---------- */
  function updateGutter() {
    const lines = $("codeEditor").value.split("\n").length;
    let s = "";
    for (let i = 1; i <= lines; i++) s += i + "\n";
    $("gutter").textContent = s;
  }
  function syncGutterScroll() {
    $("gutter").scrollTop = $("codeEditor").scrollTop;
  }

  /* 编辑器自动缩进：延续上一行缩进、行尾 { 加一层、块缩进/反缩进 */
  const INDENT = "    ";
  function lineStartOf(v, pos) { return v.lastIndexOf("\n", pos - 1) + 1; }
  function lineEndOf(v, pos) {
    const i = v.indexOf("\n", pos);
    return i === -1 ? v.length : i;
  }
  function leadingIndent(line) {
    const m = line.match(/^[ \t]*/);
    return m ? m[0] : "";
  }
  function setSel(el, start, end) {
    el.selectionStart = start;
    el.selectionEnd = end;
  }
  function editorEnter(el) {
    const s = el.selectionStart, en = el.selectionEnd, v = el.value;
    const ls = lineStartOf(v, s), le = lineEndOf(v, en);
    const before = v.substring(ls, s), after = v.substring(en, le);
    const base = leadingIndent(before);
    // 去掉行尾注释，判断光标前的代码是否以 { 或 ( 结尾
    const codePart = before.replace(/\/\/.*$/, "").replace(/\/\*[\s\S]*?\*\//g, "").trimEnd();
    const indent = /[{(]\s*$/.test(codePart) ? base + INDENT : base;
    let insert;
    if (after.trimStart().startsWith("}")) {
      // 在 } 前回车：留出一层缩进的空行，把 } 留在下一行
      insert = "\n" + indent + "\n" + base;
    } else {
      insert = "\n" + indent;
    }
    el.value = v.substring(0, s) + insert + v.substring(en);
    const pos = s + 1 + indent.length;
    setSel(el, pos, pos);
    el.dispatchEvent(new Event("input"));
  }
  function editorTab(el, shift) {
    const s = el.selectionStart, en = el.selectionEnd, v = el.value;
    const ls = lineStartOf(v, s), le = lineEndOf(v, en);
    const multi = s !== en || v.substring(ls, le).indexOf("\n") !== -1;
    if (!multi && !shift) {
      el.value = v.substring(0, s) + INDENT + v.substring(en);
      setSel(el, s + INDENT.length, s + INDENT.length);
    } else {
      const lines = v.substring(ls, le).split("\n");
      let firstDelta = 0, totalDelta = 0;
      const out = lines.map((ln, idx) => {
        let res, delta;
        if (shift) {
          if (ln.startsWith(INDENT)) { res = ln.slice(INDENT.length); delta = -INDENT.length; }
          else if (/^[ \t]/.test(ln)) { res = ln.slice(1); delta = -1; }
          else { res = ln; delta = 0; }
        } else {
          res = INDENT + ln; delta = INDENT.length;
        }
        if (idx === 0) firstDelta = delta;
        totalDelta += delta;
        return res;
      }).join("\n");
      el.value = v.substring(0, ls) + out + v.substring(le);
      const start = s === ls ? ls : Math.max(ls, s + firstDelta);
      const end = en === le ? ls + out.length : Math.max(start, en + totalDelta);
      setSel(el, start, end);
    }
    el.dispatchEvent(new Event("input"));
  }
  function editorBackspace(el) {
    const s = el.selectionStart, en = el.selectionEnd;
    if (s !== en) return false;
    const v = el.value, ls = lineStartOf(v, s), cur = v.substring(ls, s);
    if (cur.length >= INDENT.length && /^ +$/.test(cur) && cur.endsWith(INDENT)) {
      el.value = v.substring(0, s - INDENT.length) + v.substring(s);
      setSel(el, s - INDENT.length, s - INDENT.length);
      el.dispatchEvent(new Event("input"));
      return true;
    }
    return false;
  }

  /* ---------- 判题 ---------- */
  let judgeBase = null;   // 探测成功的判题后端基址；"" = 同源（start.bat 托管），"http://127.0.0.1:17826" = 跨域（线上页 + 本机后端）
  async function detectJudge() {
    const candidates = ["/api/ping", "http://127.0.0.1:17826/api/ping"];
    for (const url of candidates) {
      try {
        const r = await fetch(url, { method: "POST" });
        if (r.ok) { judgeBase = url.replace("/api/ping", ""); setServerDot(true); return judgeBase; }
      } catch (e) { /* 试下一个候选 */ }
    }
    judgeBase = null;
    setServerDot(false);
    return null;
  }

  async function runTests() {
    if (!current || busy) return;
    busy = true;
    const btn = $("runBtn");
    btn.disabled = true;
    btn.textContent = "编译中…";
    $("resultBody").innerHTML = `<div class="running">正在编译并运行 ${current.tests.length} 个测试点…</div>`;
    $("resultSummary").textContent = "";
    $("resultSummary").className = "result-summary";

    if (judgeBase === null) await detectJudge();
    if (judgeBase === null) {
      $("resultBody").innerHTML = `<div class="compile-box err"><b>判题后端未连接</b>
浏览题目、讲解、测试用例与参考答案都不受影响。
要在线判题：在装有 gcc 的电脑上运行平台本地版的 start.bat，本页会自动连接 127.0.0.1:17826 上的本机判题服务。</div>`;
      $("resultSummary").textContent = "后端未连接";
      $("resultSummary").className = "result-summary fail";
      setServerDot(false);
      busy = false;
      btn.disabled = false;
      btn.innerHTML = '运行测试 <kbd>Ctrl+Enter</kbd>';
      return;
    }

    try {
      const resp = await fetch(judgeBase + "/api/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: $("codeEditor").value, tests: current.tests })
      });
      const data = await resp.json();
      renderResult(data);
    } catch (e) {
      $("resultBody").innerHTML = `<div class="compile-box err">无法连接判题后端：${esc(e.message)}\n请确认已运行 start.bat（或 python server.py）。</div>`;
      setServerDot(false);
      judgeBase = null;
    } finally {
      busy = false;
      btn.disabled = false;
      btn.innerHTML = '运行测试 <kbd>Ctrl+Enter</kbd>';
    }
  }

  function renderResult(data) {
    const body = $("resultBody");
    let html = "";
    if (!data.compile_ok) {
      html += `<div class="compile-box err"><b>编译失败</b>\n${esc(data.compile_stderr || "")}</div>`;
      body.innerHTML = html;
      $("resultSummary").textContent = "编译失败";
      $("resultSummary").className = "result-summary fail";
      return;
    }
    const warns = (data.compile_stderr || "").trim();
    html += `<div class="compile-box ok">编译成功${warns ? "\n⚠ warning:\n" + esc(warns) : ""}</div>`;
    let pass = 0;
    (data.results || []).forEach((r, i) => {
      if (r.passed) pass++;
      const cls = r.passed ? "pass" : "fail";
      html += `<div class="tc-result ${cls}">
        <div class="r-head"><span>${i + 1}. ${esc(r.name)}</span><span>${r.passed ? "✓ 通过" : "✗ 未通过"}${r.timeout ? "（超时）" : ""}</span></div>`;
      if (!r.passed) {
        html += `<div class="diff"><span class="k">期望输出：</span>\n<span class="exp">${esc(r.expected || "(空)")}</span>\n<span class="k">实际输出：</span>\n<span class="act">${esc(r.actual || "(空)")}</span></div>`;
      }
      html += `</div>`;
    });
    const total = (data.results || []).length;
    body.innerHTML = html;
    $("resultSummary").textContent = `${pass} / ${total} 通过`;
    $("resultSummary").className = "result-summary " + (pass === total ? "pass" : "fail");

    // 全部通过 → 标记完成
    if (total > 0 && pass === total) {
      mastery[current.id] = 2;   // 判题全绿 → 标记为「掌握」
      saveJSON(STORE_KEY, mastery);
      updateProgress();
      renderList($("searchBox").value);
    }
  }

  async function checkServer() {
    await detectJudge();
  }
  function setServerDot(on) {
    const d = $("serverDot");
    d.className = "server-dot " + (on ? "on" : "off");
    d.title = on
      ? "判题后端已连接"
      : "判题后端未连接（浏览题目/手册不受影响；本机运行 start.bat 后可在线判题）";
  }

  /* ---------- 复习手册渲染（极简 Markdown） ---------- */
  function mdToHtml(md) {
    const lines = md.split(/\r?\n/);
    let out = [], i = 0;
    function inline(s) {
      return esc(s)
        .replace(/`([^`]+)`/g, "<code>$1</code>")
        .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    }
    while (i < lines.length) {
      const ln = lines[i];
      // 代码块
      if (/^```/.test(ln.trim())) {
        const lang = ln.trim().slice(3);
        let code = []; i++;
        while (i < lines.length && !/^```/.test(lines[i].trim())) { code.push(lines[i]); i++; }
        i++; // skip closing ```
        out.push(`<pre><code>${esc(code.join("\n"))}</code></pre>`);
        continue;
      }
      // 标题
      let m = ln.match(/^(#{1,4})\s+(.*)$/);
      if (m) { const lv = m[1].length; out.push(`<h${lv}>${inline(m[2])}</h${lv}>`); i++; continue; }
      // 分隔线
      if (/^---+\s*$/.test(ln)) { out.push("<hr>"); i++; continue; }
      // 引用
      if (/^>\s?/.test(ln)) {
        let q = [];
        while (i < lines.length && /^>\s?/.test(lines[i])) { q.push(lines[i].replace(/^>\s?/, "")); i++; }
        out.push(`<blockquote>${q.map(inline).join("<br>")}</blockquote>`);
        continue;
      }
      // 表格
      if (/^\|/.test(ln) && i + 1 < lines.length && /^\|[\s:\-|]+\|/.test(lines[i + 1])) {
        const head = ln.split("|").slice(1, -1).map(x => x.trim());
        i += 2;
        let rows = [];
        while (i < lines.length && /^\|/.test(lines[i])) { rows.push(lines[i].split("|").slice(1, -1).map(x => x.trim())); i++; }
        let t = "<table><thead><tr>" + head.map(x => `<th>${inline(x)}</th>`).join("") + "</tr></thead><tbody>";
        rows.forEach(r => { t += "<tr>" + r.map(x => `<td>${inline(x)}</td>`).join("") + "</tr>"; });
        t += "</tbody></table>";
        out.push(t); continue;
      }
      // 列表
      if (/^\s*[-*]\s+/.test(ln)) {
        let items = [];
        while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*[-*]\s+/, "")); i++; }
        out.push("<ul>" + items.map(x => `<li>${inline(x)}</li>`).join("") + "</ul>");
        continue;
      }
      if (/^\s*\d+\.\s+/.test(ln)) {
        let items = [];
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*\d+\.\s+/, "")); i++; }
        out.push("<ol>" + items.map(x => `<li>${inline(x)}</li>`).join("") + "</ol>");
        continue;
      }
      // 空行
      if (ln.trim() === "") { i++; continue; }
      // 普通段落（合并连续行）
      let para = [ln]; i++;
      while (i < lines.length && lines[i].trim() !== "" && !/^(#{1,4}\s|```|\||>|>\s|\s*[-*]\s|\s*\d+\.\s|---)/.test(lines[i])) {
        para.push(lines[i]); i++;
      }
      out.push("<p>" + inline(para.join(" ")) + "</p>");
    }
    return out.join("\n");
  }

  /* ---------- 手册手写区：每个代码块下可手打一遍 ---------- */
  const HW_KEY_PREFIX = "hbhw.";
  function attachHandwrite() {
    const pres = $("handbookContent").querySelectorAll("pre");
    pres.forEach((pre, idx) => {
      if (pre.nextElementSibling && pre.nextElementSibling.classList.contains("hw")) return;
      const sig = (pre.textContent || "").replace(/\s+/g, " ").trim().slice(0, 48);

      const wrap = document.createElement("div");
      wrap.className = "hw";

      const btn = document.createElement("button");
      btn.className = "hw-toggle";
      btn.type = "button";

      const body = document.createElement("div");
      body.className = "hw-body";
      body.hidden = true;

      const ta = document.createElement("textarea");
      ta.className = "hw-ta";
      ta.spellcheck = false;
      ta.autocomplete = "off";
      ta.placeholder = "照着上面的代码手打一遍：Enter 延续缩进，行尾 { 自动加层，Tab / Shift+Tab 块缩进";

      const foot = document.createElement("div");
      foot.className = "hw-foot";
      const stat = document.createElement("span");
      stat.className = "hw-stat";
      const clearBtn = document.createElement("button");
      clearBtn.className = "hw-clear";
      clearBtn.type = "button";
      clearBtn.textContent = "清空";
      foot.append(stat, clearBtn);

      body.append(ta, foot);
      wrap.append(btn, body);
      pre.after(wrap);

      const key = HW_KEY_PREFIX + idx;
      const loadDraft = () => {
        try {
          const d = JSON.parse(localStorage.getItem(key) || "null");
          if (d && d.sig === sig && typeof d.text === "string") return d.text;
        } catch (e) { /* 草稿损坏则忽略 */ }
        return "";
      };
      const statText = t => (t ? t.split("\n").length : 0) + " 行 · " + t.length + " 字";
      const refreshBtn = () => {
        const d = loadDraft();
        btn.textContent = d ? "✍ 手写一遍（已有草稿 " + d.split("\n").length + " 行）" : "✍ 手写一遍";
      };

      ta.value = loadDraft();
      stat.textContent = statText(ta.value);
      refreshBtn();

      ta.addEventListener("input", () => {
        localStorage.setItem(key, JSON.stringify({ sig, text: ta.value }));
        stat.textContent = statText(ta.value);
        refreshBtn();
      });
      ta.addEventListener("keydown", e => {
        if (e.key === "Tab") { e.preventDefault(); editorTab(ta, e.shiftKey); }
        else if (e.key === "Enter" && !e.shiftKey && !e.ctrlKey && !e.metaKey) { e.preventDefault(); editorEnter(ta); }
        else if (e.key === "Backspace") { if (editorBackspace(ta)) e.preventDefault(); }
      });

      btn.addEventListener("click", () => {
        body.hidden = !body.hidden;
        btn.classList.toggle("open", !body.hidden);
        if (!body.hidden) {
          ta.value = loadDraft();
          stat.textContent = statText(ta.value);
          ta.focus();
        }
      });

      let armed = false, timer = null;
      clearBtn.addEventListener("click", () => {
        if (!armed) {
          armed = true;
          clearBtn.textContent = "确认清空？";
          clearBtn.classList.add("danger");
          timer = setTimeout(() => {
            armed = false;
            clearBtn.textContent = "清空";
            clearBtn.classList.remove("danger");
          }, 3000);
          return;
        }
        clearTimeout(timer);
        armed = false;
        clearBtn.textContent = "清空";
        clearBtn.classList.remove("danger");
        ta.value = "";
        localStorage.removeItem(key);
        stat.textContent = statText("");
        refreshBtn();
        ta.focus();
      });
    });
  }

  async function loadHandbook() {
    // 优先用内嵌常量（handbook.js），彻底避开中文文件名 fetch 的编码问题
    try {
      if (typeof HANDBOOK_MD !== "undefined" && HANDBOOK_MD) {
        $("handbookContent").innerHTML = mdToHtml(HANDBOOK_MD);
        attachHandwrite();
        return;
      }
      const r = await fetch("handbook.md?" + Date.now());
      if (!r.ok) throw new Error("HTTP " + r.status);
      const md = await r.text();
      $("handbookContent").innerHTML = mdToHtml(md);
      attachHandwrite();
    } catch (e) {
      $("handbookContent").innerHTML = `<p style="color:#dc2626">复习手册加载失败：${esc(e.message)}</p>`;
    }
  }

  /* ---------- 事件绑定 ---------- */
  function init() {
    updateProgress();
    if (PROBLEMS.length) selectProblem(PROBLEMS[0].id);

    $("searchBox").addEventListener("input", e => renderList(e.target.value));

    document.querySelectorAll(".main-tab").forEach(t => {
      t.addEventListener("click", () => {
        document.querySelectorAll(".main-tab").forEach(x => x.classList.remove("active"));
        t.classList.add("active");
        const v = t.dataset.view;
        $("practiceView").style.display = v === "practice" ? "grid" : "none";
        $("handbookView").style.display = v === "handbook" ? "flex" : "none";
        if (v === "handbook" && !$("handbookContent").innerHTML) loadHandbook();
      });
    });

    // 支持 index.html#handbook 直达手册视图
    if ((location.hash || "").replace(/^#/, "") === "handbook") {
      const t = document.querySelector('.main-tab[data-view="handbook"]');
      if (t) t.click();
    }

    document.querySelectorAll(".stmt-tab").forEach(t => {
      t.addEventListener("click", () => {
        document.querySelectorAll(".stmt-tab").forEach(x => x.classList.remove("active"));
        t.classList.add("active");
        currentTab = t.dataset.tab;
        renderStatement();
      });
    });

    $("codeEditor").addEventListener("input", e => {
      updateGutter();
      if (current) { codeCache[current.id] = e.target.value; saveJSON(CODE_KEY, codeCache); }
    });
    $("codeEditor").addEventListener("scroll", syncGutterScroll);
    $("codeEditor").addEventListener("keydown", e => {
      const el = e.target;
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        runTests();
      } else if (e.key === "Tab") {
        e.preventDefault();
        editorTab(el, e.shiftKey);
      } else if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        editorEnter(el);
      } else if (e.key === "Backspace") {
        if (editorBackspace(el)) e.preventDefault();
      }
    });

    $("runBtn").addEventListener("click", runTests);
    $("resetCodeBtn").addEventListener("click", () => {
      if (!current) return;
      if (!confirm("恢复这道题的初始代码？你写的修改会丢失。")) return;
      $("codeEditor").value = current.starter;
      delete codeCache[current.id];
      saveJSON(CODE_KEY, codeCache);
      updateGutter(); clearResult();
    });
    $("fillSolutionBtn").addEventListener("click", () => {
      if (!current) return;
      if (!confirm("填入参考答案？建议先自己写一遍。")) return;
      $("codeEditor").value = current.solution;
      codeCache[current.id] = current.solution;
      saveJSON(CODE_KEY, codeCache);
      updateGutter(); clearResult();
    });
    $("resetBtn").addEventListener("click", () => {
      if (!confirm("清除所有题目的完成进度？代码不会删除。")) return;
      mastery = {}; saveJSON(STORE_KEY, mastery); updateProgress(); renderList($("searchBox").value); renderStatement();
    });

    checkServer();
  }

  function clearResult() {
    $("resultBody").innerHTML = `<div class="empty-hint">点击「运行测试」编译并提交到本机 gcc 判题</div>`;
    $("resultSummary").textContent = "";
    $("resultSummary").className = "result-summary";
  }

  document.addEventListener("DOMContentLoaded", init);
})();
