/* Lessons: loads lesson chunks (js/lessons/*.js) on demand and renders their Markdown.
   Lesson sources live in content/lessons/<id>.md; tools/build-lessons.js bundles them. */
(function () {
  "use strict";

  const CHUNK = 50;
  const LANG_KEY = "planner.codeLang";
  const store = {};
  const chunks = {}; // name -> { done, cbs }
  const ids = new Set(String(window.LESSON_IDS || "").split(" ").filter(Boolean));
  const htmlCache = new Map();

  /* Chunk scripts call LESSONS.add(name, { id: markdown }). */
  window.LESSONS = { add(name, lessons) { Object.assign(store, lessons); } };

  const chunkOf = (id) => id[0] + "-" + Math.floor(Number(id.slice(1)) / CHUNK);
  function load(id, cb) {
    if (store[id] !== undefined || !ids.has(id)) { cb(); return; }
    const name = chunkOf(id);
    let c = chunks[name];
    if (!c) {
      c = chunks[name] = { done: false, cbs: [] };
      const s = document.createElement("script");
      s.src = `js/lessons/${name}.js?v=${encodeURIComponent(window.LESSON_VERSION || "1")}`;
      const finish = (ok) => { c.done = true; c.failed = !ok; if (!ok) delete chunks[name]; c.cbs.splice(0).forEach((f) => f()); };
      s.onload = () => finish(true);
      s.onerror = () => finish(false);
      document.head.appendChild(s);
    }
    if (c.done) cb(); else c.cbs.push(cb);
  }

  /* ---------- Markdown ---------- */
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const LANG_LABEL = { cpp: "C++", java: "Java", python: "Python", sql: "SQL", pseudo: "Pseudocode", text: "Text", bash: "Shell", js: "JavaScript", json: "JSON" };
  const LANG_ALIAS = { "c++": "cpp", c: "cpp", py: "python", python3: "python", javascript: "js", sh: "bash", shell: "bash", pseudocode: "pseudo", plaintext: "text", txt: "text", mysql: "sql", postgresql: "sql" };

  function fmt(s) { // s is already escaped
    return s
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1 ↗</a>')
      .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
      .replace(/(^|[^*\w])\*(?!\s)([^*]+?)\*(?![\w*])/g, "$1<i>$2</i>");
  }
  function inline(s) { // code spans become placeholders first, so **bold `code` text** still works
    const codes = [];
    const text = String(s).replace(/\u0000/g, "").replace(/`([^`]+)`/g, (_, c) => "\u0000" + (codes.push(c) - 1) + "\u0000");
    return fmt(esc(text)).replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${esc(codes[i])}</code>`);
  }

  /* Small keyword highlighter: comments, strings, numbers, keywords. */
  const KW = {
    cpp: "auto bool break case catch char class const constexpr continue default define delete do double else enum explicit false float for friend if include inline int long namespace new nullptr operator override private protected public return short signed sizeof static struct switch template this throw true try typedef typename unsigned using virtual void volatile while string vector map set unordered_map unordered_set multiset pair queue stack priority_queue deque list size_t std cout cin endl",
    java: "abstract boolean break byte case catch char class continue default do double else enum extends false final finally float for if implements import instanceof int interface long new null package private protected public return short static super switch synchronized this throw throws true try var void volatile while String List Map Set HashMap HashSet ArrayList LinkedList Queue Deque ArrayDeque PriorityQueue TreeMap TreeSet Integer Long Math System Arrays Collections",
    python: "and as assert async await break class continue def del elif else except False finally for from global if import in is lambda None nonlocal not or pass raise return True try while with yield self print len range int str list dict set tuple float bool min max sum sorted enumerate zip",
    sql: "select from where and or not in is null as join inner left right full outer cross on group by order having limit offset distinct count sum avg min max case when then else end insert into values update set delete create alter drop table view index primary key foreign references unique default check union all intersect except exists between like ilike with recursive over partition rank dense_rank row_number lag lead coalesce ifnull cast desc asc begin commit rollback transaction",
    js: "async await break case catch class const continue default delete do else export extends false finally for function if import in instanceof let new null of return static super switch this throw true try typeof undefined var void while yield",
    bash: "if then else fi for do done while case esac function echo cd export",
    pseudo: "READ PRINT DISPLAY IF THEN ELSE ELSEIF END FOR TO STEP WHILE DO REPEAT UNTIL RETURN FUNCTION PROCEDURE CALL AND OR NOT MOD SET INPUT OUTPUT BREAK EACH IN OF",
  };
  const KW_SETS = Object.fromEntries(Object.entries(KW).map(([k, v]) => [k, new Set(v.split(" "))]));
  function highlight(code, lang) {
    const set = KW_SETS[lang];
    if (!set) return esc(code);
    const ci = lang === "sql";
    const line = lang === "python" || lang === "bash" ? "#[^\\n]*" : lang === "sql" ? "--[^\\n]*" : lang === "pseudo" ? "\\/\\/[^\\n]*|#[^\\n]*" : "\\/\\/[^\\n]*";
    const block = lang === "python" || lang === "bash" ? "" : "|\\/\\*[\\s\\S]*?\\*\\/";
    const str = lang === "python" ? `"""[\\s\\S]*?"""|'''[\\s\\S]*?'''|` : "";
    const re = new RegExp(`(${line}${block})|(${str}"(?:\\\\.|[^"\\\\\\n])*"|'(?:\\\\.|[^'\\\\\\n])*')|(\\b\\d+(?:\\.\\d+)?\\b)|([A-Za-z_]\\w*)`, "g");
    let out = "", last = 0, m;
    while ((m = re.exec(code))) {
      out += esc(code.slice(last, m.index));
      const s = m[0];
      if (m[1]) out += `<span class="tk-c">${esc(s)}</span>`;
      else if (m[2]) out += `<span class="tk-s">${esc(s)}</span>`;
      else if (m[3]) out += `<span class="tk-n">${s}</span>`;
      else out += set.has(ci ? s.toLowerCase() : s) ? `<span class="tk-k">${s}</span>` : s;
      last = re.lastIndex;
    }
    return out + esc(code.slice(last));
  }

  const prefLang = () => { try { return localStorage.getItem(LANG_KEY) || "cpp"; } catch (e) { return "cpp"; } };
  function codeGroup(blocks) {
    const pref = prefLang();
    const active = blocks.some((b) => b.lang === pref) ? pref : blocks[0].lang;
    const tabs = blocks.length > 1;
    return `<div class="code-block">
      <div class="code-head">${tabs
        ? blocks.map((b) => `<button class="code-tab ${b.lang === active ? "on" : ""}" data-lang="${esc(b.lang)}">${esc(LANG_LABEL[b.lang] || b.lang)}</button>`).join("")
        : `<span class="code-lang">${esc(LANG_LABEL[blocks[0].lang] || blocks[0].lang)}</span>`}
        <button class="code-copy" title="Copy code">Copy</button></div>
      ${blocks.map((b) => `<pre class="code ${tabs && b.lang !== active ? "hidden" : ""}" data-lang="${esc(b.lang)}"><code>${highlight(b.code, b.lang)}</code></pre>`).join("")}
    </div>`;
  }

  function splitRow(r) {
    const s = r.trim().replace(/^\|/, "").replace(/\|$/, "");
    const cells = []; let cur = "", tick = false;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (ch === "\\" && s[i + 1] === "|") { cur += "|"; i++; continue; }
      if (ch === "`") tick = !tick;
      if (ch === "|" && !tick) { cells.push(cur.trim()); cur = ""; continue; }
      cur += ch;
    }
    cells.push(cur.trim());
    return cells;
  }
  function table(rows) {
    const isSep = (r) => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(r);
    const head = rows.length > 1 && isSep(rows[1]) ? splitRow(rows[0]) : null;
    const body = rows.filter((r, k) => !isSep(r) && !(head && k === 0)).map(splitRow);
    return `<div class="table-wrap"><table>${head ? `<thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join("")}</tr></thead>` : ""}<tbody>${body.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  }

  const LIST_RE = /^(\s*)([-*+]|\d+)[.)]?\s+(.*)$/;
  const isListLine = (l) => /^\s*([-*+]|\d+[.)])\s+/.test(l);
  function list(lines) {
    const items = [];
    for (const ln of lines) {
      const m = ln.match(LIST_RE);
      if (m && isListLine(ln)) items.push({ ind: m[1].length, ord: /\d/.test(m[2]), num: Number(m[2]) || 1, text: m[3] });
      else if (items.length) items[items.length - 1].text += " " + ln.trim();
    }
    const base = items[0].ind, top = [];
    for (const it of items) { if (it.ind > base + 1 && top.length) (top[top.length - 1].kids = top[top.length - 1].kids || []).push(it); else top.push(it); }
    const out = (arr) => {
      const tag = arr[0].ord ? "ol" : "ul";
      return `<${tag}${arr[0].ord && arr[0].num !== 1 ? ` start="${arr[0].num}"` : ""}>${arr.map((it) => `<li>${inline(it.text)}${it.kids ? out(it.kids) : ""}</li>`).join("")}</${tag}>`;
    };
    return out(top);
  }

  function parse(md) {
    const lines = String(md).replace(/\r/g, "").split("\n");
    const blocks = [];
    let i = 0;
    while (i < lines.length) {
      const l = lines[i];
      let m;
      if ((m = l.match(/^(\s*)(```|~~~)\s*([\w+#-]*)/))) {
        const ind = m[1].length, fence = m[2];
        let lang = (m[3] || "text").toLowerCase(); lang = LANG_ALIAS[lang] || lang;
        const buf = []; i++;
        const close = new RegExp("^\\s*" + fence + "\\s*$"), dedent = new RegExp("^ {0," + ind + "}");
        while (i < lines.length && !close.test(lines[i])) buf.push(lines[i++].replace(dedent, ""));
        i++;
        blocks.push({ t: "code", lang, code: buf.join("\n").replace(/\s+$/, "") });
        continue;
      }
      if (!l.trim()) { blocks.push({ t: "blank" }); i++; continue; }
      if ((m = l.match(/^(#{1,4})\s+(.*?)\s*#*\s*$/))) { blocks.push({ t: "h", n: Math.min(m[1].length, 3), text: m[2] }); i++; continue; }
      if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(l)) { blocks.push({ t: "hr" }); i++; continue; }
      if (/^\s*>/.test(l)) {
        const buf = [];
        while (i < lines.length && /^\s*>/.test(lines[i])) buf.push(lines[i++].replace(/^\s*>\s?/, ""));
        blocks.push({ t: "quote", md: buf.join("\n") });
        continue;
      }
      if (/^\s*\|/.test(l)) {
        const buf = [];
        while (i < lines.length && /^\s*\|/.test(lines[i])) buf.push(lines[i++]);
        blocks.push({ t: "table", rows: buf });
        continue;
      }
      if (isListLine(l)) {
        const buf = [];
        while (i < lines.length && lines[i].trim() && !/^\s*(```|~~~)/.test(lines[i]) && (isListLine(lines[i]) || /^\s{2,}\S/.test(lines[i]))) buf.push(lines[i++]);
        blocks.push({ t: "list", lines: buf });
        continue;
      }
      const buf = [lines[i++]];
      while (i < lines.length && lines[i].trim() && !/^(\s*(```|~~~)|#{1,4}\s|\s*>|\s*\||\s*([-*+]|\d+[.)])\s+|\s*(-{3,}|\*{3,})\s*$)/.test(lines[i])) buf.push(lines[i++]);
      blocks.push({ t: "p", text: buf.map((x) => x.trim()).join(" ") });
    }
    return blocks;
  }

  function renderBlocks(blocks, toc, skipTitle) {
    let html = "", k = 0;
    if (skipTitle) { while (k < blocks.length && blocks[k].t === "blank") k++; if (blocks[k] && blocks[k].t === "h" && blocks[k].n === 1) k++; }
    for (; k < blocks.length; k++) {
      const b = blocks[k];
      if (b.t === "blank") continue;
      if (b.t === "code") { // gather following code blocks (only blank lines between) into one tabbed block
        const group = [b]; let j = k + 1;
        while (j < blocks.length) {
          if (blocks[j].t === "blank") { j++; continue; }
          if (blocks[j].t === "code" && !group.some((g) => g.lang === blocks[j].lang) && group.every((g) => g.lang !== "text" && blocks[j].lang !== "text")) { group.push(blocks[j]); k = j; j++; continue; }
          break;
        }
        html += codeGroup(group);
      } else if (b.t === "h") {
        if (b.n === 2 && toc) { const id = "sec-" + toc.length; toc.push({ id, text: b.text.replace(/[`*]/g, "") }); html += `<h2 id="${id}">${inline(b.text)}</h2>`; }
        else html += `<h${b.n + 1}>${inline(b.text)}</h${b.n + 1}>`;
      } else if (b.t === "hr") html += "<hr>";
      else if (b.t === "quote") html += `<div class="callout">${renderBlocks(parse(b.md), null, false)}</div>`;
      else if (b.t === "table") html += table(b.rows);
      else if (b.t === "list") html += list(b.lines);
      else html += `<p>${inline(b.text)}</p>`;
    }
    return html;
  }

  function render(md) {
    const toc = [];
    const html = renderBlocks(parse(md), toc, true);
    const words = String(md).replace(/```[\s\S]*?```/g, " ").split(/\s+/).filter(Boolean).length;
    return { html: `<div class="lesson">${html}</div>`, toc, minutes: Math.max(1, Math.round(words / 200)) };
  }
  function rendered(id) {
    if (store[id] === undefined) return null;
    if (!htmlCache.has(id)) htmlCache.set(id, render(store[id]));
    return htmlCache.get(id);
  }

  /* ---------- interactions: code tabs, copy, table of contents ---------- */
  document.addEventListener("click", (e) => {
    const tab = e.target.closest(".code-tab");
    if (tab) {
      const lang = tab.dataset.lang;
      try { localStorage.setItem(LANG_KEY, lang); } catch (err) { /* ignore */ }
      document.querySelectorAll(".code-block").forEach((blk) => {
        if (!blk.querySelector(`.code-tab[data-lang="${lang}"]`)) return;
        blk.querySelectorAll(".code-tab").forEach((b) => b.classList.toggle("on", b.dataset.lang === lang));
        blk.querySelectorAll("pre.code").forEach((p) => p.classList.toggle("hidden", p.dataset.lang !== lang));
      });
      return;
    }
    const copy = e.target.closest(".code-copy");
    if (copy) {
      const pre = [...copy.closest(".code-block").querySelectorAll("pre.code")].find((p) => !p.classList.contains("hidden"));
      const done = () => { copy.textContent = "Copied"; setTimeout(() => { copy.textContent = "Copy"; }, 1500); };
      if (navigator.clipboard) navigator.clipboard.writeText(pre.textContent).then(done, () => {}); else done();
      return;
    }
    const toc = e.target.closest("[data-scroll]");
    if (toc) { e.preventDefault(); const el = document.getElementById(toc.dataset.scroll); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }
  });

  window.LessonView = { has: (id) => ids.has(id), count: () => ids.size, isLoaded: (id) => store[id] !== undefined, load, rendered, render };
})();
