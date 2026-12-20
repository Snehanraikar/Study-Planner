/* Planner — Placement Mastery + AI track. Vanilla JS, data saved in localStorage. */
(function () {
  "use strict";

  /* ---------- constants ---------- */
  const STORE_KEY = "planner.v1";
  const SUBJECTS = {
    dsa: "DSA", oops: "OOPS", os: "Operating Systems", cn: "Computer Networks",
    lld: "Low Level Design", dbms: "DBMS", sql: "SQL", ai: "AI / ML"
  };
  const CORE_SUBJECTS = ["dsa", "oops", "os", "cn", "lld", "dbms", "sql"];
  const DOW = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const SPRINT_LEN = 7;

  /* ---------- date helpers (local, date-only "YYYY-MM-DD") ---------- */
  const pad = (n) => String(n).padStart(2, "0");
  const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const fromISO = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const todayISO = () => toISO(new Date());
  const addDays = (iso, n) => { const d = fromISO(iso); d.setDate(d.getDate() + n); return toISO(d); };
  const diffDays = (a, b) => Math.round((fromISO(b) - fromISO(a)) / 86400000); // b - a
  const ordinal = (n) => n + (["th", "st", "nd", "rd"][(n % 100 - 20) % 10] || ["th", "st", "nd", "rd"][n % 100] || "th");
  const fmtDate = (iso) => { const d = fromISO(iso); return `${pad(d.getDate())} ${MON[d.getMonth()]} ${d.getFullYear()}`; };
  const fmtDayLong = (iso) => { const d = fromISO(iso); return `${ordinal(d.getDate())} ${MON[d.getMonth()]} (${DOW[d.getDay()]})`; };
  const fmtMin = (m) => { m = Math.round(m); const h = Math.floor(m / 60), r = m % 60; return h ? `${h}h ${r}m` : `${r}m`; };
  const fmtSecs = (s) => { s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return h ? `${h}h ${m}m ${x}s` : m ? `${m}m ${x}s` : `${x}s`; };
  const clock = (s) => { s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ":" + pad(m) : m) + ":" + pad(x); };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------- catalog ---------- */
  const slugify = (s) => s.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const TUF_EX = new Map(window.TUF_EXCEPTIONS.split("~").filter(Boolean).map((l) => {
    const [i, slug, route] = l.split("|"); return [Number(i), { slug, route }];
  }));
  function parseCore() {
    const items = window.CORE_RAW.split(/[~\n]/).map((s) => s.trim()).filter(Boolean);
    const sprints = []; const tasks = [];
    let sp = null, day = null, idx = 0;
    for (const it of items) {
      if (it.startsWith("#S")) { sp = { days: [] }; sprints.push(sp); }
      else if (it.startsWith("@D")) { day = []; sp.days.push(day); }
      else {
        const p = it.split("|");
        const est = Number(p[p.length - 1]);
        const type = p[p.length - 2] === "P" ? "Practice" : "Theory";
        const src = Number(p[p.length - 3]);
        const name = p.slice(0, p.length - 3).join("|");
        const [subject, source, route, progSubject] = window.CORE_SOURCES[src];
        const i = idx++;
        const ex = TUF_EX.get(i) || {};
        const slug = ex.slug || slugify(name);
        const t = { id: "c" + i, name, subject, source, type, est, track: "core" };
        tasks.push(t); day.push(t);
      }
    }
    return { sprints, tasks };
  }
  function parseAI() {
    const tasks = []; let idx = 0;
    for (const m of window.AI_MODULES) {
      for (const [name, ty, est] of m.topics) {
        tasks.push({ id: "a" + idx++, name, subject: "ai", source: m.title, module: m.id, level: m.level, type: ty === "P" ? "Practice" : "Theory", est, track: "ai" });
      }
    }
    return tasks;
  }
  const CORE = parseCore();
  const AI_TASKS = parseAI();
  const ALL_TASKS = new Map([...CORE.tasks, ...AI_TASKS].map((t) => [t.id, t]));

  /* ---------- state ---------- */
  /* Personal setup (answered 19 Dec 2026). Start date matches the Planly plan start. */
  const PROFILE_VERSION = 2;
  const defaultProfile = () => ({
    name: "", planName: "Placement Mastery",
    role: "Software Engineer", experience: "2-5 years", target: "All Product Based Companies", region: "India",
    level: "Intermediate", subjects: [...CORE_SUBJECTS], includeAI: true, aiMode: "parallel", aiDailyMin: 45,
    weekdayMin: 120, weekendMin: 240, startDate: "2026-12-19"
  });
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(STORE_KEY));
      if (s && s.profile) return s;
    } catch (e) { /* ignore */ }
    return null;
  }
  let state = load();
  const freshState = (profile) => ({ profile, progress: {}, anchors: [{ from: 0, date: profile.startDate }], timer: null, log: {}, reviews: {}, theme: (state && state.theme) || "dark", setupDone: false });
  if (!state) { state = freshState(defaultProfile()); state.setupDone = true; state.profileVersion = PROFILE_VERSION; }
  /* Apply the personal setup to browsers that still have the old built-in defaults (never customised). */
  if ((state.profileVersion || 1) < PROFILE_VERSION && !state.settingsTs) {
    const prof = defaultProfile();
    state.profile = prof; state.anchors = [{ from: 0, date: prof.startDate }]; state.setupDone = true;
  }
  // Fixed timestamp for the built-in setup: beats older synced copies, loses to any later change the user makes.
  if (state.profileVersion !== PROFILE_VERSION || !state.settingsTs) state.settingsTs = state.settingsTs || new Date(2026, 11, 19, 23, 0).getTime();
  state.profileVersion = PROFILE_VERSION;
  /* One-time import of progress already made on Planly (Day 1, 19 Dec 2026). */
  if (!state.planlyImported) {
    const done = [["c0", 73], ["c1", 1819], ["c2", 4]];
    const at = fromISO("2026-12-19").getTime();
    let added = 0;
    for (const [id, secs] of done) {
      const p = state.progress[id] || (state.progress[id] = { done: false, secs: 0, star: false, notes: "" });
      if (!p.done) { p.done = true; p.doneAt = at; }
      if (p.secs < secs) { added += secs - p.secs; p.secs = secs; }
    }
    if (added) state.log["2026-12-19"] = (state.log["2026-12-19"] || 0) + added;
    state.planlyImported = true;
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }
  const saveLocal = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { toast("Could not save progress (storage blocked)"); } };
  const save = () => { saveLocal(); scheduleSync(); };
  const prog = (id) => state.progress[id] || (state.progress[id] = { done: false, secs: 0, star: false, notes: "" });
  const touch = (id) => { const p = prog(id); p.ts = Date.now(); return p; };     // per-topic change time, used by sync merge
  const touchSettings = () => { state.settingsTs = Date.now(); };

  /* ---------- cloud sync (private GitHub Gist) ---------- */
  const SYNC_KEY = "planner.sync";          // {token, gistId, lastSync} — kept in this browser only, never uploaded
  const GIST_FILE = "study-planner-progress.json";
  const GH = "https://api.github.com";
  let syncCfg = (() => { try { return JSON.parse(localStorage.getItem(SYNC_KEY)) || {}; } catch (e) { return {}; } })();
  let syncStatus = syncCfg.token ? "idle" : "off"; // off | idle | syncing | ok | error
  let syncError = "", syncTimer = null, syncBusy = false, syncAgain = false;
  const saveSyncCfg = () => { try { localStorage.setItem(SYNC_KEY, JSON.stringify(syncCfg)); } catch (e) { /* ignore */ } };

  async function gh(path, opts = {}) {
    const res = await fetch(GH + path, {
      ...opts,
      headers: { Accept: "application/vnd.github+json", Authorization: "Bearer " + syncCfg.token, "X-GitHub-Api-Version": "2022-11-28", ...(opts.body ? { "Content-Type": "application/json" } : {}) }
    });
    if (res.status === 401) throw new Error("GitHub rejected the token (401). Check it has the 'gist' permission and hasn't expired.");
    if (res.status === 404) { const e = new Error("Gist not found (404)."); e.notFound = true; throw e; }
    if (!res.ok) throw new Error(`GitHub error ${res.status}`);
    return res.status === 204 ? null : res.json();
  }
  const shareable = (s) => { const { theme, ...rest } = s; return rest; }; // theme stays per device

  async function findOrCreateGist() {
    for (let page = 1; page <= 5; page++) {
      const list = await gh(`/gists?per_page=100&page=${page}`);
      const hit = list.find((g) => g.files && g.files[GIST_FILE]);
      if (hit) return hit.id;
      if (list.length < 100) break;
    }
    const created = await gh("/gists", { method: "POST", body: JSON.stringify({ description: "Study Planner progress (synced by the app)", public: false, files: { [GIST_FILE]: { content: JSON.stringify(shareable(state)) } } }) });
    return created.id;
  }
  async function readRemote() {
    const g = await gh(`/gists/${syncCfg.gistId}`);
    const f = g.files && g.files[GIST_FILE];
    if (!f) return null;
    let text = f.content;
    if (f.truncated && f.raw_url) text = await (await fetch(f.raw_url)).text();
    try { return JSON.parse(text); } catch (e) { return null; }
  }
  function mergeStates(local, remote) {
    if (!remote || !remote.progress) return local;
    const out = JSON.parse(JSON.stringify(local));
    const resetAt = Math.max(local.resetAt || 0, remote.resetAt || 0);
    out.resetAt = resetAt;
    if ((remote.settingsTs || 0) > (local.settingsTs || 0) || (!local.settingsTs && remote.profile)) {
      for (const k of ["profile", "anchors", "setupDone", "settingsTs"]) out[k] = remote[k];
    }
    for (const [id, rp] of Object.entries(remote.progress)) {
      const lp = out.progress[id];
      if (!lp || (rp.ts || 0) > (lp.ts || 0)) out.progress[id] = rp;
    }
    if (resetAt) for (const id of Object.keys(out.progress)) if ((out.progress[id].ts || 0) < resetAt) delete out.progress[id];
    out.log = out.log || {};
    for (const [d, s] of Object.entries(remote.log || {})) out.log[d] = Math.max(out.log[d] || 0, s);
    if (resetAt > (local.resetAt || 0)) out.log = { ...(remote.log || {}) };
    out.reviews = out.reviews || {};
    for (const [k, v] of Object.entries(remote.reviews || {})) if (!out.reviews[k] || (v.at || 0) > (out.reviews[k].at || 0)) out.reviews[k] = v;
    if ((remote.timerTs || 0) > (local.timerTs || 0)) { out.timer = remote.timer; out.timerTs = remote.timerTs; }
    out.planlyImported = !!(local.planlyImported || remote.planlyImported);
    out.theme = local.theme;
    return out;
  }
  async function syncNow(manual) {
    if (!syncCfg.token) return;
    if (syncBusy) { syncAgain = true; return; }
    syncBusy = true; syncStatus = "syncing"; renderSyncBadge();
    try {
      if (!syncCfg.gistId) { syncCfg.gistId = await findOrCreateGist(); saveSyncCfg(); }
      let remote;
      try { remote = await readRemote(); }
      catch (e) { if (e.notFound) { syncCfg.gistId = await findOrCreateGist(); saveSyncCfg(); remote = await readRemote(); } else throw e; }
      const before = JSON.stringify(shareable(state));
      state = mergeStates(state, remote);
      saveLocal();
      const merged = JSON.stringify(shareable(state));
      if (!remote || merged !== JSON.stringify(remote)) {
        await gh(`/gists/${syncCfg.gistId}`, { method: "PATCH", body: JSON.stringify({ files: { [GIST_FILE]: { content: merged } } }) });
      }
      syncCfg.lastSync = Date.now(); saveSyncCfg();
      syncStatus = "ok"; syncError = "";
      if (merged !== before) { buildSchedule(); render(); }
      if (manual) toast("Synced with GitHub.");
    } catch (e) {
      syncStatus = "error"; syncError = e.message || String(e);
      if (manual) toast("Sync failed: " + syncError);
    } finally {
      syncBusy = false; renderSyncBadge();
      if (syncAgain) { syncAgain = false; scheduleSync(); }
    }
  }
  function scheduleSync() {
    if (!syncCfg.token) return;
    clearTimeout(syncTimer); syncTimer = setTimeout(() => syncNow(false), 4000);
  }
  async function connectSync(token) {
    syncCfg = { token: token.trim() }; saveSyncCfg();
    try {
      await gh("/gists?per_page=1");
      await syncNow(false);
      if (syncStatus === "ok") toast("Cloud sync connected."); else toast("Sync failed: " + syncError);
    } catch (e) { syncStatus = "error"; syncError = e.message; toast("Sync failed: " + e.message); }
    render();
  }
  function disconnectSync() { syncCfg = {}; try { localStorage.removeItem(SYNC_KEY); } catch (e) { /* ignore */ } syncStatus = "off"; render(); toast("Cloud sync turned off on this device."); }
  function renderSyncBadge() {
    const el = document.getElementById("syncBadge"); if (!el) return;
    const ago = syncCfg.lastSync ? Math.max(0, Math.round((Date.now() - syncCfg.lastSync) / 60000)) : null;
    const map = { off: ["☁ Sync off", ""], idle: ["☁ Not synced yet", ""], syncing: ["☁ Syncing…", ""], ok: [`☁ Synced${ago != null ? (ago ? " " + ago + "m ago" : " just now") : ""}`, "good"], error: ["☁ Sync error", "bad"] };
    const [txt, cls] = map[syncStatus];
    el.textContent = txt; el.className = "pill " + cls; el.title = syncStatus === "error" ? syncError : "Cloud sync via a private GitHub Gist";
  }
  const peek = (id) => state.progress[id] || { done: false, secs: 0, star: false, notes: "" };

  /* ---------- schedule builder ---------- */
  let SCHED = null; // {days: [[task]], sprints: [{no, from, to, track}]}

  function capFor(iso, p) { const d = fromISO(iso).getDay(); return d === 0 || d === 6 ? p.weekendMin : p.weekdayMin; }
  function pack(tasks, startIso, capFn) {
    const days = []; let cur = [], used = 0;
    for (const t of tasks) {
      const cap = capFn(addDays(startIso, days.length));
      if (cur.length && used + t.est > cap) { days.push(cur); cur = []; used = 0; }
      cur.push(t); used += t.est;
    }
    if (cur.length) days.push(cur);
    return days;
  }
  function chunkSprints(fromDay, count, startNo, track) {
    const out = [];
    for (let i = 0; i < count; i += SPRINT_LEN) out.push({ no: startNo + out.length, from: fromDay + i, to: fromDay + Math.min(i + SPRINT_LEN, count) - 1, track });
    return out;
  }
  function buildSchedule() {
    const p = state.profile;
    const coreSel = CORE.tasks.filter((t) => p.subjects.includes(t.subject));
    const allCore = CORE_SUBJECTS.every((s) => p.subjects.includes(s));
    const parallel = p.includeAI && p.aiMode === "parallel";
    const useOriginal = allCore && !parallel && p.weekdayMin === 180 && p.weekendMin === 240;
    let days = [], sprints = [];

    if (useOriginal) {
      for (const sp of CORE.sprints) {
        const from = days.length;
        sp.days.forEach((d) => days.push(d.slice()));
        sprints.push({ no: sprints.length + 1, from, to: days.length - 1, track: "core" });
      }
    } else if (parallel) {
      const aiMin = Math.max(15, Math.min(p.aiDailyMin, p.weekdayMin - 30));
      const coreDays = pack(coreSel, p.startDate, (iso) => capFor(iso, p) - aiMin);
      const aiDays = pack(AI_TASKS, p.startDate, () => aiMin);
      const n = Math.max(coreDays.length, aiDays.length);
      for (let i = 0; i < n; i++) days.push([...(coreDays[i] || []), ...(aiDays[i] || [])]);
      sprints = chunkSprints(0, days.length, 1, "mixed");
    } else {
      days = pack(coreSel, p.startDate, (iso) => capFor(iso, p));
      sprints = chunkSprints(0, days.length, 1, "core");
    }
    if (p.includeAI && !parallel) {
      const start = addDays(p.startDate, days.length);
      const aiDays = pack(AI_TASKS, start, (iso) => capFor(iso, p));
      const from = days.length;
      days.push(...aiDays);
      sprints.push(...chunkSprints(from, aiDays.length, sprints.length + 1, "ai"));
    }
    SCHED = { days, sprints };
  }

  /* ---------- schedule queries ---------- */
  function dateOf(i) {
    let a = state.anchors[0];
    for (const x of state.anchors) if (x.from <= i) a = x;
    return addDays(a.date, i - a.from);
  }
  function todayIndex() { // last day whose date <= today; -1 if plan not started
    const t = todayISO(); let idx = -1;
    for (let i = 0; i < SCHED.days.length; i++) { if (dateOf(i) <= t) idx = i; else break; }
    return idx;
  }
  const dayDone = (i) => SCHED.days[i].every((t) => peek(t.id).done);
  const dayCount = (i) => SCHED.days[i].filter((t) => peek(t.id).done).length;
  const dayEst = (i) => SCHED.days[i].reduce((s, t) => s + t.est, 0);
  const daySecs = (i) => SCHED.days[i].reduce((s, t) => s + liveSecs(t.id), 0);
  const sprintOf = (i) => SCHED.sprints.find((s) => i >= s.from && i <= s.to) || SCHED.sprints[0];
  const sprintTasks = (sp) => { const out = []; for (let i = sp.from; i <= sp.to; i++) out.push(...SCHED.days[i]); return out; };
  const sprintDone = (sp) => sprintTasks(sp).every((t) => peek(t.id).done);
  const planTasks = () => SCHED.days.flat();
  function backlog() {
    const ti = todayIndex(); const out = [];
    for (let i = 0; i < ti; i++) for (const t of SCHED.days[i]) if (!peek(t.id).done) out.push({ t, day: i });
    return out;
  }
  function liveSecs(id) {
    let s = peek(id).secs || 0;
    if (state.timer && state.timer.id === id) s += (Date.now() - state.timer.start) / 1000;
    return s;
  }
  function totals() {
    const all = planTasks();
    const done = all.filter((t) => peek(t.id).done).length;
    const est = all.reduce((s, t) => s + t.est, 0);
    const secs = all.reduce((s, t) => s + liveSecs(t.id), 0);
    const sprintsDone = SCHED.sprints.filter(sprintDone).length;
    return { all: all.length, done, est, secs, sprintsDone, pct: all.length ? Math.floor((done / all.length) * 100) : 0 };
  }
  function streak() {
    let n = 0; let d = todayISO();
    if (!(state.log[d] > 0)) d = addDays(d, -1);
    while (state.log[d] > 0) { n++; d = addDays(d, -1); }
    return n;
  }

  /* ---------- actions ---------- */
  function stopTimer() {
    if (!state.timer) return;
    const secs = (Date.now() - state.timer.start) / 1000;
    touch(state.timer.id).secs += secs;
    const d = todayISO(); state.log[d] = (state.log[d] || 0) + secs;
    state.timer = null; state.timerTs = Date.now();
  }
  function startTimer(id) { stopTimer(); state.timer = { id, start: Date.now() }; state.timerTs = Date.now(); }
  function toggleTimer(id) {
    if (state.timer && state.timer.id === id) stopTimer(); else startTimer(id);
    save(); render();
  }
  function toggleDone(id) {
    const p = touch(id);
    if (!p.done && state.timer && state.timer.id === id) stopTimer();
    p.done = !p.done; p.doneAt = p.done ? Date.now() : null;
    if (p.done) { const d = todayISO(); state.log[d] = state.log[d] || 0.001; }
    save(); render();
    if (p.done) {
      const ti = todayIndex();
      if (ti >= 0 && SCHED.days[ti].some((t) => t.id === id) && dayDone(ti)) toast("Day complete. Great work!");
    }
  }
  function toggleStar(id) { const p = touch(id); p.star = !p.star; save(); render(); }
  function setAnchor(from, date) {
    touchSettings();
    state.anchors = state.anchors.filter((a) => a.from < from);
    state.anchors.push({ from, date });
    state.anchors.sort((a, b) => a.from - b.from);
  }
  function reschedule() {
    const bl = backlog(); if (!bl.length) return;
    setAnchor(bl[0].day, todayISO());
    save(); render(); toast("Plan shifted: missed days now start today.");
  }
  function takeBreak(n) {
    const ti = todayIndex();
    let from = ti < 0 ? 0 : ti;
    if (ti >= 0 && dateOf(ti) < todayISO()) from = ti + 1; // today has no plan day yet
    if (from >= SCHED.days.length) return;
    setAnchor(from, addDays(todayISO(), n));
    save(); render(); toast(`Break added: plan resumes on ${fmtDate(addDays(todayISO(), n))}.`);
  }
  function continueNext() {
    const ti = todayIndex();
    const pool = [...backlog().map((b) => b.t), ...(ti >= 0 ? SCHED.days[ti] : SCHED.days[0])];
    const next = pool.find((t) => !peek(t.id).done);
    if (!next) { toast("Nothing pending for today."); return; }
    learn(next.id);
  }
  /* Opening a topic shows its page inside the planner and starts the study timer. */
  function learn(id) {
    if (!ALL_TASKS.get(id)) return;
    closeDrawer();
    if (!peek(id).done && !(state.timer && state.timer.id === id)) { startTimer(id); save(); }
    const h = "#/topic/" + id;
    if (location.hash === h) render(); else location.hash = h;
  }

  /* ---------- UI primitives ---------- */
  const $ = (sel) => document.querySelector(sel);
  let toastTimer = null;
  function toast(msg) {
    const el = $("#toast"); el.textContent = msg; el.classList.remove("hidden");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.add("hidden"), 2600);
  }
  function ring(pct, size = 110, stroke = 10, label = "") {
    const r = (size - stroke) / 2, c = 2 * Math.PI * r, off = c * (1 - pct / 100);
    return `<div class="ring" style="width:${size}px;height:${size}px"><svg width="${size}" height="${size}">
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--panel-2)" stroke-width="${stroke}"/>
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--accent)" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${off}"/>
      </svg><div class="lbl"><div><b>${pct}%</b><span class="small muted">${label}</span></div></div></div>`;
  }
  const bar = (pct, color) => `<div class="bar"><i style="width:${Math.min(100, pct)}%;${color ? "background:" + color : ""}"></i></div>`;
  const chip = (t) => `<span class="chip s-${t.subject}">${esc(t.track === "ai" ? t.source : SUBJECTS[t.subject])}</span>`;

  function taskRow(t, opts = {}) {
    const p = peek(t.id); const running = state.timer && state.timer.id === t.id;
    const secs = liveSecs(t.id);
    const time = secs >= 1 ? fmtSecs(secs) : `Est. ${t.est} min`;
    return `<div class="task ${p.done ? "done" : ""} ${running ? "running" : ""}">
      <button class="check ${p.done ? "on" : ""}" data-action="done" data-id="${t.id}" title="Mark complete">✓</button>
      <div class="name" data-action="learn" data-id="${t.id}" title="Open topic page and start the timer">
        <span class="t">${esc(t.name)}</span>
        <div class="meta">${chip(t)}<span class="chip type">${t.type}</span>${opts.dayLabel ? `<span class="small faint">${opts.dayLabel}</span>` : ""}</div>
      </div>
      <span class="time" data-live="${t.id}">${time}</span>
      <button class="icon-btn" data-action="open" data-id="${t.id}" title="Details, notes and resources">ⓘ</button>
      <button class="icon-btn ${p.star ? "on" : ""}" data-action="star" data-id="${t.id}" title="Add to revision list">${p.star ? "★" : "☆"}</button>
      ${p.done ? `<span></span>` : `<button class="play ${running ? "on" : ""}" data-action="timer" data-id="${t.id}" title="${running ? "Pause" : "Start"} timer">${running ? "❚❚" : "▶"}</button>`}
    </div>`;
  }

  /* ---------- views ---------- */
  let viewSprintNo = null; // sprint shown in dashboard sprint-progress card

  function viewDashboard() {
    const p = state.profile; const T = totals(); const ti = todayIndex();
    const curIdx = Math.max(0, Math.min(ti, SCHED.days.length - 1));
    const cur = sprintOf(curIdx);
    if (viewSprintNo == null) viewSprintNo = cur.no;
    const vs = SCHED.sprints.find((s) => s.no === viewSprintNo) || cur;
    const bl = backlog();
    const finished = T.done === T.all;
    const notStarted = ti < 0;
    const todayTasks = notStarted ? [] : (ti < SCHED.days.length ? SCHED.days[ti] : []);
    const isTodayExact = !notStarted && dateOf(ti) === todayISO();
    const tDone = todayTasks.filter((t) => peek(t.id).done).length;
    const tSecs = todayTasks.reduce((s, t) => s + liveSecs(t.id), 0);
    const tEst = todayTasks.reduce((s, t) => s + t.est, 0);
    const health = bl.length ? `<span class="pill warn">● Behind: ${bl.length} backlog topics</span>` : `<span class="pill good">● On track</span>`;
    const lastActive = Object.keys(state.log).sort().pop();

    const dots = [];
    for (let i = vs.from; i <= vs.to; i++) {
      const c = dayCount(i), n = SCHED.days[i].length;
      let cls = c === n ? "done" : c > 0 ? "partial" : "";
      if (i === ti && isTodayExact) cls += " today";
      else if (i < ti && c < n) cls += " missed";
      dots.push(`<button class="day-dot ${cls}" data-action="goday" data-day="${i}" title="${fmtDayLong(dateOf(i))}: ${c}/${n} done"><div class="c">${c === n ? "✓" : i - vs.from + 1}</div><span>Day ${i - vs.from + 1}</span></button>`);
    }
    const aiTotal = SCHED.days.flat().filter((t) => t.track === "ai");
    const aiDone = aiTotal.filter((t) => peek(t.id).done).length;

    return `
    ${!state.setupDone ? `<div class="banner mb"><div><b>Welcome!</b> This plan mirrors <i>Placement Mastery</i> (18 sprints, 1010 topics) plus an AI/ML track. Personalise it in Plan Setup.</div><a class="btn primary sm" href="#/setup">Personalise plan</a></div>` : ""}
    ${bl.length ? `<div class="banner mb"><div><b>Missed a day?</b> You have ${bl.length} unfinished topics from earlier days. Work through them as backlog, or shift the plan so they start today.</div>
      <div class="row"><a class="btn sm" href="#/plan?tab=backlog">View backlog</a><button class="btn primary sm" data-action="reschedule">Shift plan to today</button></div></div>` : ""}
    <div class="card mb">
      <div class="hero">
        <div><h2>${esc(p.planName)}${p.includeAI ? ` <span class="chip s-ai">+ AI track</span>` : ""}</h2>
          <div class="muted small mt" style="margin-top:4px">Started on: ${fmtDate(dateOf(0))} · Currently on: Sprint ${cur.no}${cur.track === "ai" ? " (AI)" : ""}</div></div>
        <div class="row wrap">${health}<a class="btn" href="#/plan">View your plan</a></div>
      </div>
    </div>
    <div class="grid g2">
      <div class="card"><h3>Overall progress</h3>
        <div class="ring-wrap">${ring(T.pct, 110, 10, "completed")}
          <dl class="kv"><dt>Sprints</dt><dd>${T.sprintsDone} / ${SCHED.sprints.length}</dd>
          <dt>Topics</dt><dd>${T.done} / ${T.all}</dd>
          <dt>Time spent</dt><dd>${fmtSecs(T.secs)} / ${fmtMin(T.est)}</dd>
          ${p.includeAI ? `<dt>AI track</dt><dd>${aiDone} / ${aiTotal.length}</dd>` : ""}</dl>
        </div>
      </div>
      <div class="card"><h3>Sprint progress <span class="row"><button class="icon-btn" data-action="sprintnav" data-d="-1">‹</button><span class="small">Sprint ${vs.no}${vs.track === "ai" ? " · AI" : ""}</span><button class="icon-btn" data-action="sprintnav" data-d="1">›</button></span></h3>
        <div class="days">${dots.join("")}</div>
        <div class="small muted mt">${fmtDate(dateOf(vs.from))} → ${fmtDate(dateOf(vs.to))} · ${sprintTasks(vs).filter((t) => peek(t.id).done).length}/${sprintTasks(vs).length} topics</div>
      </div>
    </div>
    <div class="grid g-main mt">
      <div class="card"><h3>${notStarted ? "Plan starts " + fmtDate(dateOf(0)) : isTodayExact ? "Today's tasks" : finished ? "All done" : "Latest plan day"} <span class="muted">${tDone} / ${todayTasks.length} topics</span></h3>
        ${notStarted ? `<p class="muted">Your plan starts on ${fmtDayLong(dateOf(0))}. Here is Day 1:</p><div class="tasks">${SCHED.days[0].map((t) => taskRow(t)).join("")}</div>`
          : `<div class="tasks">${todayTasks.map((t) => taskRow(t)).join("") || `<p class="muted">No tasks scheduled today.</p>`}</div>`}
        ${bl.length ? `<h3 class="mt">Backlog <span class="muted">${bl.length}</span></h3><div class="tasks">${bl.slice(0, 5).map((b) => taskRow(b.t, { dayLabel: "Day " + (b.day + 1) })).join("")}</div>${bl.length > 5 ? `<a class="small muted" href="#/plan?tab=backlog">View all ${bl.length} →</a>` : ""}` : ""}
      </div>
      <div class="grid">
        <div class="card"><h3>Today's progress</h3>
          <div class="stat-list">
            <div class="row"><span class="muted">Topics</span><b>${tDone} / ${todayTasks.length}</b></div>
            <div class="row"><span class="muted">Time spent</span><b data-live-total="today">${fmtSecs(tSecs)}</b></div>
            <div class="row"><span class="muted">Scheduled</span><b>${fmtMin(tEst)}</b></div>
            <div class="row"><span class="muted">Last active</span><b>${lastActive ? (lastActive === todayISO() ? "Today" : fmtDate(lastActive)) : "—"}</b></div>
            <div class="row"><span class="muted">Progress</span><b>${todayTasks.length ? Math.round((tDone / todayTasks.length) * 100) : 0}%</b></div>
            ${bar(todayTasks.length ? (tDone / todayTasks.length) * 100 : 0)}
          </div>
        </div>
        <div class="card">
          <div class="muted small">Est. completion on</div>
          <div class="big">${fmtDate(dateOf(SCHED.days.length - 1))}</div>
          <button class="btn primary mt" style="width:100%;justify-content:center" data-action="continue">Continue where you left off →</button>
        </div>
      </div>
    </div>`;
  }

  let planTab = "current", planFilter = "all", planSearch = "", openSprints = new Set();
  function viewPlan(params) {
    if (params.get("tab")) planTab = params.get("tab");
    const p = state.profile; const T = totals(); const ti = todayIndex();
    const cur = sprintOf(Math.max(0, Math.min(ti, SCHED.days.length - 1)));
    const bl = backlog();
    const match = (t) => (planFilter === "all" || t.subject === planFilter) && (!planSearch || t.name.toLowerCase().includes(planSearch) || t.source.toLowerCase().includes(planSearch));

    let sprints = [];
    if (planTab === "current") sprints = [cur];
    else if (planTab === "upcoming") sprints = SCHED.sprints.filter((s) => s.no > cur.no);
    else if (planTab === "completed") sprints = SCHED.sprints.filter((s) => sprintDone(s) || state.reviews[s.no]);
    else if (planTab === "all") sprints = SCHED.sprints;
    if (planTab === "current") openSprints.add(cur.no);

    const subjectsInPlan = [...new Set(planTasks().map((t) => t.subject))];
    const filters = `<div class="filters mb">
      <button class="chipbtn ${planFilter === "all" ? "on" : ""}" data-action="filter" data-f="all">All</button>
      ${subjectsInPlan.map((s) => `<button class="chipbtn ${planFilter === s ? "on" : ""}" data-action="filter" data-f="${s}"><span class="s-${s}">●</span> ${SUBJECTS[s]}</button>`).join("")}
      <input class="search" id="planSearch" placeholder="Search topics…" value="${esc(planSearch)}" />
    </div>`;

    const sprintCard = (sp) => {
      const tasks = sprintTasks(sp); const done = tasks.filter((t) => peek(t.id).done).length;
      const daysDone = []; for (let i = sp.from; i <= sp.to; i++) if (dayDone(i)) daysDone.push(i);
      const open = openSprints.has(sp.no) || !!planSearch || planFilter !== "all";
      let body = "";
      if (open) {
        for (let i = sp.from; i <= sp.to; i++) {
          const list = SCHED.days[i].filter(match); if (!list.length) continue;
          const isToday = i === ti && dateOf(i) === todayISO();
          body += `<div class="day-head" id="day-${i}"><div class="d">Day ${i + 1} · ${fmtDayLong(dateOf(i))} ${isToday ? `<span class="tag-today">Today</span>` : ""}<span class="muted small">${dayCount(i)}/${SCHED.days[i].length} tasks</span></div>
            <span class="small muted">${fmtSecs(daySecs(i))} spent · est ${fmtMin(dayEst(i))}</span></div>
            <div class="tasks">${list.map((t) => taskRow(t)).join("")}</div>`;
        }
        if (!body) body = `<p class="muted">No topics match the filter.</p>`;
      }
      const reviewed = state.reviews[sp.no];
      return `<div class="card sprint"><div class="sprint-head" data-action="togglesprint" data-no="${sp.no}">
          <div><h4>Sprint ${sp.no}${sp.track === "ai" ? ` <span class="chip s-ai">AI</span>` : ""} ${reviewed ? `<span class="pill good">Reviewed</span>` : ""}</h4>
          <div class="small muted">${fmtDate(dateOf(sp.from))} → ${fmtDate(dateOf(sp.to))} · ${daysDone.length}/${sp.to - sp.from + 1} days completed · ${done}/${tasks.length} topics</div></div>
          <div class="row"><div style="width:120px">${bar(tasks.length ? (done / tasks.length) * 100 : 0)}</div>
          <button class="btn sm" data-action="review" data-no="${sp.no}">Review &amp; Complete</button><span class="muted">${open ? "▴" : "▾"}</span></div>
        </div>${open ? `<div class="sprint-body">${body}</div>` : ""}</div>`;
    };

    let content;
    if (planTab === "backlog") {
      const list = bl.filter((b) => match(b.t));
      content = `<div class="card mt"><h3>Backlog <span class="muted">${bl.length} topics</span></h3>
        ${bl.length ? `<div class="row mb"><button class="btn primary sm" data-action="reschedule">Shift plan so backlog starts today</button></div>` : ""}
        <div class="tasks">${list.map((b) => taskRow(b.t, { dayLabel: "Day " + (b.day + 1) + " · " + fmtDate(dateOf(b.day)) })).join("") || `<p class="muted">No backlog. You're on track!</p>`}</div></div>`;
    } else {
      content = sprints.map(sprintCard).join("") || `<p class="muted mt">Nothing here yet.</p>`;
    }

    return `
    <div class="row between wrap mb"><div><div class="small muted">Planner / ${esc(p.planName)}</div><h1 class="page">${esc(p.planName)}</h1></div>
      <div class="row"><button class="btn" data-action="break">☕ Take a break</button><a class="btn" href="#/setup">⚙ Adjust plan</a></div></div>
    <div class="stats-strip mb">
      <div class="card"><div class="lab">Sprints</div><div class="val">${T.sprintsDone} / ${SCHED.sprints.length}</div></div>
      <div class="card"><div class="lab">Time spent</div><div class="val">${fmtSecs(T.secs)}</div></div>
      <div class="card"><div class="lab">Started on</div><div class="val">${fmtDate(dateOf(0))}</div></div>
      <div class="card"><div class="lab">Est. completion</div><div class="val">${fmtDate(dateOf(SCHED.days.length - 1))}</div></div>
    </div>
    <div class="row between wrap mb">
      <div class="tabs">${[["current", "Current Sprint"], ["upcoming", "Upcoming"], ["completed", "Completed"], ["all", "All Sprints"], ["backlog", `Backlog${bl.length ? " (" + bl.length + ")" : ""}`]].map(([k, l]) => `<button class="${planTab === k ? "on" : ""}" data-action="tab" data-tab="${k}">${l}</button>`).join("")}</div>
    </div>
    ${filters}
    ${content}`;
  }

  function viewRevision() {
    const starred = planTasks().filter((t) => peek(t.id).star);
    return `<h1 class="page mb">Revision list</h1>
      <div class="card"><h3>Starred topics <span class="muted">${starred.length}</span></h3>
      <div class="tasks">${starred.map((t) => taskRow(t)).join("") || `<p class="muted">Star (☆) any topic to save it here for revision.</p>`}</div></div>`;
  }

  function viewInsights() {
    const all = planTasks(); const T = totals();
    const by = {};
    for (const t of all) {
      const b = by[t.subject] || (by[t.subject] = { n: 0, done: 0, est: 0, secs: 0 });
      b.n++; b.est += t.est; b.secs += liveSecs(t.id); if (peek(t.id).done) b.done++;
    }
    const cols = []; let maxS = 1;
    for (let i = 13; i >= 0; i--) { const d = addDays(todayISO(), -i); const s = (state.log[d] || 0) + (i === 0 && state.timer ? (Date.now() - state.timer.start) / 1000 : 0); maxS = Math.max(maxS, s); cols.push([d, s]); }
    const aiMods = window.AI_MODULES.map((m) => {
      const ts = AI_TASKS.filter((t) => t.module === m.id); const d = ts.filter((t) => peek(t.id).done).length;
      return `<div class="module"><div class="row between"><div><b>${esc(m.title)}</b> <span class="lvl">${m.level}</span></div><span class="small muted">${d}/${ts.length}</span></div><div class="mt" style="margin-top:6px">${bar((d / ts.length) * 100, "var(--c-ai)")}</div></div>`;
    }).join("");
    return `<h1 class="page mb">Insights</h1>
    <div class="grid g3 mb">
      <div class="card"><div class="muted small">Completed</div><div class="big">${T.done} / ${T.all}</div></div>
      <div class="card"><div class="muted small">Total study time</div><div class="big">${fmtSecs(T.secs)}</div></div>
      <div class="card"><div class="muted small">Current streak</div><div class="big">🔥 ${streak()} day${streak() === 1 ? "" : "s"}</div></div>
    </div>
    <div class="grid g2">
      <div class="card"><h3>By subject</h3><div class="stat-list">
        ${Object.entries(by).map(([s, b]) => `<div><div class="row between"><span><span class="s-${s}">●</span> ${SUBJECTS[s]}</span><span class="small muted">${b.done}/${b.n} · ${fmtSecs(b.secs)} / ${fmtMin(b.est)}</span></div>${bar((b.done / b.n) * 100, `var(--c-${s})`)}</div>`).join("")}
      </div></div>
      <div class="card"><h3>Study time · last 14 days</h3>
        <div class="chart">${cols.map(([d, s]) => `<div class="col" title="${fmtDate(d)}: ${fmtSecs(s)}"><i style="height:${(s / maxS) * 100}%"></i><span>${fromISO(d).getDate()}</span></div>`).join("")}</div>
      </div>
    </div>
    ${state.profile.includeAI ? `<div class="card mt"><h3>AI track · basic → advanced</h3>${aiMods}</div>` : ""}`;
  }

  let draft = null;
  function viewSetup() {
    if (!draft) draft = JSON.parse(JSON.stringify(state.profile));
    const d = draft;
    const opts = (key, list) => `<div class="opts">${list.map((v) => `<button class="opt ${d[key] === v ? "on" : ""}" data-action="opt" data-k="${key}" data-v="${esc(v)}">${esc(v)}</button>`).join("")}</div>`;
    const coreCount = CORE.tasks.filter((t) => d.subjects.includes(t.subject)).length;
    return `<h1 class="page mb">Plan setup</h1>
    <div class="grid g-main">
      <div>
        <div class="card form-sec"><h3>About you</h3>
          <div class="q">Which role are you preparing for?</div>${opts("role", ["SDE Intern", "Software Engineer", "AI / ML Engineer"])}
          <div class="q">How much experience do you have?</div>${opts("experience", ["0-2 years", "2-5 years", "5+ years"])}
          <div class="q">What kind of interviews are you mainly targeting?</div>${opts("target", ["Startups", "FAANG", "All Product Based Companies", "Open to all"])}
          <div class="q">Which region are you preparing for?</div>${opts("region", ["India", "US/Europe/Others"])}
          <div class="q">Your current level</div>${opts("level", ["Beginner", "Intermediate", "Advanced"])}
        </div>
        <div class="card form-sec"><h3>Subjects</h3>
          <div class="opts">${CORE_SUBJECTS.map((s) => `<button class="opt ${d.subjects.includes(s) ? "on" : ""}" data-action="subj" data-s="${s}"><span class="s-${s}">●</span> ${SUBJECTS[s]}</button>`).join("")}</div>
          <div class="q">AI / ML track (basic → advanced, ${AI_TASKS.length} topics)</div>
          <div class="opts">
            <button class="opt ${!d.includeAI ? "on" : ""}" data-action="ai" data-v="off">Don't include</button>
            <button class="opt ${d.includeAI && d.aiMode === "after" ? "on" : ""}" data-action="ai" data-v="after">After core plan</button>
            <button class="opt ${d.includeAI && d.aiMode === "parallel" ? "on" : ""}" data-action="ai" data-v="parallel">Parallel, every day</button>
          </div>
          ${d.includeAI && d.aiMode === "parallel" ? `<div class="field mt"><label class="small muted">Minutes per day reserved for AI</label><input type="number" min="15" max="180" step="5" data-field="aiDailyMin" value="${d.aiDailyMin}" style="width:140px"/></div>` : ""}
        </div>
        <div class="card form-sec"><h3>Time</h3>
          <div class="grid g3">
            <div class="field"><label class="small muted">Weekday hours</label><input type="number" min="0.5" max="12" step="0.5" data-field="weekdayMin" data-hours="1" value="${d.weekdayMin / 60}"/></div>
            <div class="field"><label class="small muted">Weekend hours</label><input type="number" min="0.5" max="14" step="0.5" data-field="weekendMin" data-hours="1" value="${d.weekendMin / 60}"/></div>
            <div class="field"><label class="small muted">Start date</label><input type="date" data-field="startDate" value="${d.startDate}"/></div>
          </div>
          <div class="field mt"><label class="small muted">Plan name</label><input data-field="planName" value="${esc(d.planName)}"/></div>
          <p class="small muted">Using all core subjects with 3h weekdays / 4h weekends keeps the original 18-sprint Placement Mastery day layout. Other settings re-pack the same topics in order to fit your hours.</p>
        </div>
        <div class="row"><button class="btn primary" data-action="savesetup">Save &amp; build my plan</button><button class="btn ghost" data-action="resetdraft">Discard changes</button></div>
      </div>
      <div class="grid">
        <div class="card"><h3>Summary</h3><div class="stat-list">
          <div class="row"><span class="muted">Core topics</span><b>${coreCount}</b></div>
          <div class="row"><span class="muted">AI topics</span><b>${d.includeAI ? AI_TASKS.length : 0}</b></div>
          <div class="row"><span class="muted">Daily time</span><b>${fmtMin(d.weekdayMin)} / ${fmtMin(d.weekendMin)}</b></div>
        </div></div>
        <div class="card"><h3>AI track modules</h3>${window.AI_MODULES.map((m) => `<div class="module"><div class="row between"><b>${esc(m.title)}</b><span class="lvl">${m.level}</span></div><div class="small muted">${m.topics.length} topics</div></div>`).join("")}</div>
        <div class="card"><h3>Cloud sync</h3>
          ${syncCfg.token ? `
            <p class="small muted">Progress syncs automatically to a private GitHub Gist${syncCfg.gistId ? ` (<a href="https://gist.github.com/${esc(syncCfg.gistId)}" target="_blank" rel="noopener" style="color:var(--accent)">view</a>)` : ""}. Use the same token on your other devices to share progress.</p>
            ${syncStatus === "error" ? `<p class="small" style="color:var(--bad)">${esc(syncError)}</p>` : ""}
            <div class="row wrap"><button class="btn sm primary" data-action="syncnow">Sync now</button><button class="btn sm danger" data-action="syncoff">Turn off on this device</button></div>`
          : `
            <p class="small muted">Keep progress in sync across devices using a private GitHub Gist on your account.</p>
            <ol class="small muted" style="padding-left:18px;margin:6px 0">
              <li>Create a token at <a href="https://github.com/settings/tokens/new?scopes=gist&description=Study%20Planner%20sync" target="_blank" rel="noopener" style="color:var(--accent)">GitHub → New token (classic)</a> with only the <b>gist</b> permission.</li>
              <li>Paste it below. Do the same on each device.</li>
            </ol>
            <div class="field"><input type="password" id="syncToken" placeholder="ghp_…" autocomplete="off" /></div>
            <div class="row mt"><button class="btn sm primary" data-action="syncon">Connect</button></div>
            <p class="small faint">The token is stored only in this browser and sent only to api.github.com.</p>`}
        </div>
        <div class="card"><h3>Data</h3><p class="small muted">Export a backup file or restore one.</p>
          <div class="row wrap"><button class="btn sm" data-action="export">Export</button><label class="btn sm">Import<input type="file" accept="application/json" id="importFile" hidden></label><button class="btn sm danger" data-action="reset">Reset progress</button></div></div>
      </div>
    </div>`;
  }

  /* ---------- topic page ---------- */
  const STUDY_GUIDE = {
    Theory: ["Read or watch the material for this topic.", "Write the key definitions and ideas in your own words.", "Work through one example by hand.", "Note common interview questions and pitfalls.", "Summarise the topic in 3–5 lines in your notes."],
    Practice: ["Read the problem and restate it in your own words.", "Work out a brute-force approach and its complexity.", "Find the optimal approach (pattern, data structure).", "Code it, then dry-run it on a small example.", "Test edge cases: empty, single element, duplicates, limits.", "Write the time and space complexity in your notes."]
  };
  const lessonFailed = new Set(); // lessons whose chunk failed to load: show the study guide instead of retrying forever
  function viewTopic(id) {
    const t = ALL_TASKS.get(id);
    if (!t) return `<div class="card"><p class="muted">Topic not found.</p><a class="btn" href="#/plan">← Back to My Plan</a></div>`;
    const p = peek(t.id); const running = state.timer && state.timer.id === t.id;
    const di = SCHED.days.findIndex((d) => d.some((x) => x.id === t.id));
    const sp = di >= 0 ? sprintOf(di) : null;
    const all = planTasks(); const k = all.findIndex((x) => x.id === t.id);
    const prev = k > 0 ? all[k - 1] : null, next = k >= 0 && k < all.length - 1 ? all[k + 1] : null;
    const q = encodeURIComponent(`${t.name} ${t.track === "ai" ? "machine learning" : SUBJECTS[t.subject]}`);
    const mod = t.module ? window.AI_MODULES.find((m) => m.id === t.module) : null;
    const dayList = di >= 0 ? SCHED.days[di] : [];
    const LV = window.LessonView;
    const hasLesson = !!(LV && LV.has(t.id)) && !lessonFailed.has(t.id);
    const L = hasLesson ? LV.rendered(t.id) : null;
    if (hasLesson && !L) LV.load(t.id, () => {
      if (!LV.isLoaded(t.id)) { lessonFailed.add(t.id); toast("Could not load this lesson."); }
      const r = route(); if (r.name === "topic" && r.id === t.id) render();
    });
    const lessonHtml = L ? `<div class="sec lesson-wrap">${L.html}</div>`
      : hasLesson ? `<div class="sec lesson-loading"><div class="sk"></div><div class="sk"></div><div class="sk short"></div></div>`
      : `<div class="sec"><h5>${t.type === "Practice" ? "How to solve it" : "How to study it"}</h5><ol class="guide">${STUDY_GUIDE[t.type].map((g) => `<li>${g}</li>`).join("")}</ol></div>`;
    return `<div class="crumbs small muted"><a href="#/plan">My Plan</a>${sp ? ` › Sprint ${sp.no}` : ""}${di >= 0 ? ` › Day ${di + 1} · ${fmtDayLong(dateOf(di))}` : ""}</div>
    <div class="grid g-main mt">
      <div class="card topic-main">
        <h1 class="topic-title">${esc(t.name)}</h1>
        <div class="row wrap">${chip(t)}<span class="chip type">${t.type}</span>${t.level ? `<span class="lvl">${t.level}</span>` : ""}<span class="small muted">${esc(t.source)} · Est. ${t.est} min${L ? ` · ${L.minutes} min read` : ""}</span>${p.done ? `<span class="pill good">✓ Completed</span>` : ""}</div>
        ${mod ? `<div class="sec"><h5>Module</h5><p class="muted" style="margin:0">${esc(mod.title)}${mod.level ? ` · ${esc(mod.level)}` : ""}</p></div>` : ""}
        ${lessonHtml}
        <div class="sec notes-sec"><h5>Your notes</h5><textarea id="topicNotes" data-id="${t.id}" class="topic-notes" placeholder="${t.type === "Practice" ? "Approach, code, complexity, edge cases…" : "Key ideas, definitions, examples…"}">${esc(p.notes || "")}</textarea><div class="small faint">Saved automatically.</div></div>
        <div class="row between sec">
          ${prev ? `<button class="btn" data-action="learn" data-id="${prev.id}" title="${esc(prev.name)}">← Previous</button>` : "<span></span>"}
          <button class="btn ${p.done ? "" : "primary"}" data-action="done" data-id="${t.id}">${p.done ? "↺ Mark incomplete" : "✓ Mark complete"}</button>
          ${next ? `<button class="btn" data-action="learn" data-id="${next.id}" title="${esc(next.name)}">Next →</button>` : "<span></span>"}
        </div>
      </div>
      <div class="grid topic-side">
        <div class="card"><div class="small muted">Time spent</div><div class="big" data-live="${t.id}">${fmtSecs(liveSecs(t.id))}</div><div class="small muted">Estimated ${t.est} min</div>
          <div class="row mt wrap">${p.done ? "" : `<button class="btn ${running ? "" : "primary"}" data-action="timer" data-id="${t.id}">${running ? "❚❚ Pause" : "▶ Start"}</button>`}<button class="btn" data-action="star" data-id="${t.id}">${p.star ? "★ In revision" : "☆ Add to revision"}</button></div></div>
        ${L && L.toc.length > 1 ? `<div class="card toc-card"><h3>On this page</h3><div class="toc">${L.toc.map((x) => `<a href="#" data-scroll="${x.id}">${esc(x.text)}</a>`).join("")}<a href="#" data-scroll="topicNotes" class="faint">Your notes</a></div></div>` : ""}
        ${dayList.length ? `<div class="card"><h3>Day ${di + 1} topics <span class="small">${dayList.filter((x) => peek(x.id).done).length}/${dayList.length}</span></h3><div class="day-list">${dayList.map((x) => `<div class="dl-item ${x.id === t.id ? "cur" : ""} ${peek(x.id).done ? "done" : ""}" data-action="learn" data-id="${x.id}"><span class="dl-check">${peek(x.id).done ? "✓" : ""}</span><span class="dl-name">${esc(x.name)}</span></div>`).join("")}</div></div>` : ""}
        <div class="card"><h3>Resources</h3><div class="links">
          ${mod ? mod.resources.map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${esc(n)} ↗</a>`).join("") : ""}
          <a href="https://www.youtube.com/results?search_query=${q}" target="_blank" rel="noopener">Search YouTube ↗</a>
          <a href="https://www.google.com/search?q=${q}" target="_blank" rel="noopener">Search the web ↗</a>
          ${t.type === "Practice" && (t.subject === "dsa" || t.subject === "sql") ? `<a href="https://leetcode.com/problemset/?search=${encodeURIComponent(t.name)}" target="_blank" rel="noopener">Find on LeetCode ↗</a>` : ""}
        </div></div>
      </div>
    </div>`;
  }

  /* ---------- drawer & modal ---------- */
  let drawerId = null;
  function openDrawer(id) { drawerId = id; renderDrawer(); }
  function closeDrawer() { drawerId = null; $("#drawer").classList.add("hidden"); }
  function renderDrawer() {
    const el = $("#drawer");
    if (!drawerId) { el.classList.add("hidden"); return; }
    const t = ALL_TASKS.get(drawerId); const p = peek(t.id);
    const running = state.timer && state.timer.id === t.id;
    const di = SCHED.days.findIndex((d) => d.some((x) => x.id === t.id));
    const q = encodeURIComponent(`${t.name} ${t.track === "ai" ? "machine learning" : SUBJECTS[t.subject]}`);
    const mod = t.module ? window.AI_MODULES.find((m) => m.id === t.module) : null;
    el.innerHTML = `<div class="row between"><span class="small muted">${di >= 0 ? `Day ${di + 1} · ${fmtDayLong(dateOf(di))}` : "Not in current plan"}</span><button class="icon-btn" data-action="closedrawer">✕</button></div>
      <h2>${esc(t.name)}</h2>
      <div class="row wrap">${chip(t)}<span class="chip type">${t.type}</span>${t.level ? `<span class="lvl">${t.level}</span>` : ""}<span class="small muted">${esc(t.source)}</span></div>
      <div class="sec card" style="padding:14px"><div class="row between"><div><div class="small muted">Time spent</div><div class="big" data-live="${t.id}">${fmtSecs(liveSecs(t.id))}</div><div class="small muted">Estimated ${t.est} min</div></div>
        <div class="row"><button class="btn ${running ? "" : "primary"}" data-action="timer" data-id="${t.id}">${running ? "❚❚ Pause" : "▶ Start"}</button></div></div></div>
      <div class="sec"><button class="btn primary" style="width:100%;justify-content:center" data-action="learn" data-id="${t.id}">Open lesson</button></div>
      <div class="row sec"><button class="btn ${p.done ? "" : "primary"}" data-action="done" data-id="${t.id}">${p.done ? "↺ Mark incomplete" : "✓ Mark complete"}</button><button class="btn" data-action="star" data-id="${t.id}">${p.star ? "★ In revision list" : "☆ Add to revision"}</button></div>
      ${mod ? `<div class="sec"><h5>Recommended resources</h5><div class="links">${mod.resources.map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${esc(n)} ↗</a>`).join("")}</div></div>` : ""}
      <div class="sec"><h5>Find learning material</h5><div class="links">
        <a href="https://www.google.com/search?q=${q}" target="_blank" rel="noopener">Search the web ↗</a>
        <a href="https://www.youtube.com/results?search_query=${q}" target="_blank" rel="noopener">Search YouTube ↗</a>
        ${t.type === "Practice" && (t.subject === "dsa" || t.subject === "sql") ? `<a href="https://leetcode.com/problemset/?search=${encodeURIComponent(t.name)}" target="_blank" rel="noopener">Find on LeetCode ↗</a>` : ""}
      </div></div>
      <div class="sec"><h5>Notes</h5><textarea id="notes" placeholder="Key ideas, edge cases, complexity…">${esc(p.notes || "")}</textarea></div>`;
    el.classList.remove("hidden");
  }
  function modal(html) { const m = $("#modal"); m.innerHTML = `<div class="box">${html}</div>`; m.classList.remove("hidden"); }
  function closeModal() { $("#modal").classList.add("hidden"); }

  function reviewModal(no) {
    const sp = SCHED.sprints.find((s) => s.no === no); const ts = sprintTasks(sp);
    const done = ts.filter((t) => peek(t.id).done); const est = ts.reduce((s, t) => s + t.est, 0); const secs = ts.reduce((s, t) => s + liveSecs(t.id), 0);
    const pending = ts.filter((t) => !peek(t.id).done);
    modal(`<h3>Sprint ${no} review</h3>
      <div class="stat-list"><div class="row"><span class="muted">Topics completed</span><b>${done.length} / ${ts.length}</b></div>
      <div class="row"><span class="muted">Time spent vs estimate</span><b>${fmtSecs(secs)} / ${fmtMin(est)}</b></div>
      <div class="row"><span class="muted">Starred for revision</span><b>${ts.filter((t) => peek(t.id).star).length}</b></div></div>
      ${pending.length ? `<p class="small muted mt">${pending.length} topics are still pending. Completing the review keeps them in your backlog.</p>` : `<p class="small mt">Every topic is done. Nice sprint!</p>`}
      <div class="field mt"><label class="small muted">Sprint reflection (what went well, what to revise)</label><textarea id="reviewNote">${esc((state.reviews[no] && state.reviews[no].note) || "")}</textarea></div>
      <div class="row mt"><button class="btn primary" data-action="completereview" data-no="${no}">Complete review</button><button class="btn ghost" data-action="closemodal">Cancel</button></div>`);
  }
  function breakModal() {
    modal(`<h3>Take a break</h3><p class="muted">Pause the plan. Today's and all upcoming days shift forward, and your completion date moves with them.</p>
      <div class="opts">${[1, 2, 3, 7].map((n) => `<button class="opt" data-action="dobreak" data-n="${n}">${n} day${n > 1 ? "s" : ""}</button>`).join("")}</div>
      <div class="row mt"><button class="btn ghost" data-action="closemodal">Cancel</button></div>`);
  }

  /* ---------- router & render ---------- */
  function route() {
    const h = location.hash.replace(/^#/, "") || "/";
    const [path, qs] = h.split("?");
    if (path.startsWith("/topic/")) return { name: "topic", id: decodeURIComponent(path.slice(7)), params: new URLSearchParams(qs || "") };
    return { name: { "/": "dashboard", "/plan": "plan", "/revision": "revision", "/insights": "insights", "/setup": "setup" }[path] || "dashboard", params: new URLSearchParams(qs || "") };
  }
  function render() {
    document.documentElement.setAttribute("data-theme", state.theme);
    const r = route();
    document.querySelectorAll(".nav a").forEach((a) => a.classList.toggle("active", a.dataset.route === (r.name === "topic" ? "plan" : r.name)));
    $("#topbarTitle").textContent = { dashboard: "Dashboard", plan: "My Plan", revision: "Revision List", insights: "Insights", setup: "Plan Setup", topic: "Topic" }[r.name];
    $("#streak").textContent = `🔥 ${streak()}`;
    const focused = document.activeElement && document.activeElement.id;
    const caret = focused === "planSearch" || focused === "topicNotes" ? [document.activeElement.selectionStart, document.activeElement.selectionEnd, document.activeElement.scrollTop] : null;
    const v = $("#view");
    v.innerHTML = r.name === "plan" ? viewPlan(r.params) : r.name === "revision" ? viewRevision() : r.name === "insights" ? viewInsights() : r.name === "setup" ? viewSetup() : r.name === "topic" ? viewTopic(r.id) : viewDashboard();
    if (caret) { const s = $("#" + focused); if (s) { s.focus(); s.setSelectionRange(caret[0], caret[1]); s.scrollTop = caret[2]; } }
    renderNowBar();
    renderSyncBadge();
    if (drawerId) renderDrawer();
  }
  function renderNowBar() {
    const el = $("#nowBar");
    if (!state.timer) { el.classList.add("hidden"); return; }
    const t = ALL_TASKS.get(state.timer.id);
    if (!t) { state.timer = null; el.classList.add("hidden"); return; }
    el.innerHTML = `<span class="small muted">Studying</span><span class="nm" data-action="learn" data-id="${t.id}" style="cursor:pointer">${esc(t.name)}</span><span class="tm" data-clock>${clock(liveSecs(t.id))}</span>
      <button class="btn sm" data-action="timer" data-id="${t.id}">❚❚ Pause</button><button class="btn primary sm" data-action="done" data-id="${t.id}">✓ Done</button>`;
    el.classList.remove("hidden");
  }
  function tick() {
    if (!state.timer) return;
    const id = state.timer.id; const s = liveSecs(id);
    document.querySelectorAll(`[data-live="${id}"]`).forEach((e) => (e.textContent = fmtSecs(s)));
    const c = document.querySelector("[data-clock]"); if (c) c.textContent = clock(s);
  }

  /* ---------- events ---------- */
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-action]"); if (!el) {
      if (e.target.id === "modal") closeModal();
      return;
    }
    const a = el.dataset.action, id = el.dataset.id;
    if (a !== "open" && a !== "togglesprint") e.stopPropagation();
    switch (a) {
      case "done": toggleDone(id); break;
      case "timer": toggleTimer(id); break;
      case "star": toggleStar(id); break;
      case "open": openDrawer(id); break;
      case "learn": learn(id); break;
      case "closedrawer": closeDrawer(); break;
      case "theme": state.theme = state.theme === "dark" ? "light" : "dark"; save(); render(); break;
      case "continue": continueNext(); break;
      case "reschedule": reschedule(); break;
      case "break": breakModal(); break;
      case "dobreak": closeModal(); takeBreak(Number(el.dataset.n)); break;
      case "closemodal": closeModal(); break;
      case "sprintnav": {
        const i = SCHED.sprints.findIndex((s) => s.no === viewSprintNo) + Number(el.dataset.d);
        if (i >= 0 && i < SCHED.sprints.length) { viewSprintNo = SCHED.sprints[i].no; render(); } break;
      }
      case "goday": {
        const di = Number(el.dataset.day); const sp = sprintOf(di); openSprints.add(sp.no); planTab = "all";
        location.hash = "#/plan"; setTimeout(() => { const d = document.getElementById("day-" + di); if (d) d.scrollIntoView({ behavior: "smooth", block: "start" }); }, 30); break;
      }
      case "tab": planTab = el.dataset.tab; location.hash = "#/plan"; render(); break;
      case "filter": planFilter = el.dataset.f; render(); break;
      case "togglesprint": { if (e.target.closest("button")) break; const n = Number(el.dataset.no); openSprints.has(n) ? openSprints.delete(n) : openSprints.add(n); render(); break; }
      case "review": reviewModal(Number(el.dataset.no)); break;
      case "completereview": {
        const n = Number(el.dataset.no); state.reviews[n] = { at: Date.now(), note: ($("#reviewNote") || {}).value || "" };
        save(); closeModal(); render(); toast(`Sprint ${n} reviewed.`); break;
      }
      case "opt": draft[el.dataset.k] = el.dataset.v; render(); break;
      case "subj": { const s = el.dataset.s; draft.subjects = draft.subjects.includes(s) ? draft.subjects.filter((x) => x !== s) : [...draft.subjects, s]; render(); break; }
      case "ai": { const v = el.dataset.v; draft.includeAI = v !== "off"; if (v !== "off") draft.aiMode = v; render(); break; }
      case "resetdraft": draft = null; render(); break;
      case "savesetup": saveSetup(); break;
      case "syncon": { const v = ($("#syncToken") || {}).value || ""; if (!v.trim()) { toast("Paste your GitHub token first."); break; } connectSync(v); break; }
      case "syncnow": syncNow(true); break;
      case "syncoff": disconnectSync(); break;
      case "export": exportData(); break;
      case "reset": modal(`<h3>Reset all progress?</h3><p class="muted">This clears completed topics, timers, notes and stars${syncCfg.token ? " on every synced device" : " in this browser"}. Export first if you want a backup.</p><div class="row mt"><button class="btn danger" data-action="doreset">Reset progress</button><button class="btn ghost" data-action="closemodal">Cancel</button></div>`); break;
      case "doreset": { const prof = state.profile; state = freshState(prof); state.setupDone = true; state.planlyImported = true; state.resetAt = Date.now(); touchSettings(); save(); buildSchedule(); closeModal(); render(); toast("Progress reset."); break; }
    }
  });
  document.addEventListener("input", (e) => {
    const t = e.target;
    if (t.id === "planSearch") { planSearch = t.value.trim().toLowerCase(); render(); return; }
    if (t.id === "notes" && drawerId) { touch(drawerId).notes = t.value; save(); return; }
    if (t.id === "topicNotes" && t.dataset.id) { touch(t.dataset.id).notes = t.value; save(); return; }
    if (t.dataset && t.dataset.field && draft) {
      const k = t.dataset.field;
      if (t.dataset.hours) draft[k] = Math.max(30, Math.round(Number(t.value || 0) * 60));
      else if (t.type === "number") draft[k] = Number(t.value || 0);
      else draft[k] = t.value;
    }
  });
  document.addEventListener("change", (e) => {
    if (e.target.id === "importFile" && e.target.files[0]) {
      const r = new FileReader();
      r.onload = () => {
        try { const s = JSON.parse(r.result); if (!s.profile || !s.progress) throw 0; const now = Date.now(); for (const p of Object.values(s.progress)) p.ts = now; s.settingsTs = now; s.theme = state.theme; state = s; save(); draft = null; buildSchedule(); render(); toast("Progress imported."); }
        catch (err) { toast("That file is not a valid Planner backup."); }
      };
      r.readAsText(e.target.files[0]);
    }
    if (e.target.dataset && e.target.dataset.field) render(); // refresh summary
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { closeModal(); closeDrawer(); } });
  window.addEventListener("hashchange", () => { if (route().name !== "setup") draft = null; render(); window.scrollTo(0, 0); });

  function saveSetup() {
    const d = draft;
    if (!d.subjects.length && !d.includeAI) { toast("Pick at least one subject."); return; }
    if (!d.startDate) d.startDate = todayISO();
    const restart = d.startDate !== state.profile.startDate;
    const structural = ["subjects", "includeAI", "aiMode", "aiDailyMin", "weekdayMin", "weekendMin", "startDate"].some((k) => JSON.stringify(d[k]) !== JSON.stringify(state.profile[k]));
    state.profile = JSON.parse(JSON.stringify(d));
    if (structural || restart) state.anchors = [{ from: 0, date: d.startDate }];
    state.setupDone = true; draft = null; touchSettings();
    buildSchedule(); save();
    location.hash = "#/"; render(); toast("Plan built: " + SCHED.days.length + " days, " + SCHED.sprints.length + " sprints.");
  }
  function exportData() {
    stopTimer(); save();
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `planner-backup-${todayISO()}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  /* ---------- boot ---------- */
  buildSchedule();
  render();
  setInterval(tick, 1000);
  window.addEventListener("beforeunload", saveLocal);
  // Pull other devices' changes on start, when returning to the tab, and every 5 minutes; push when leaving.
  if (syncCfg.token) syncNow(false);
  document.addEventListener("visibilitychange", () => { if (syncCfg.token) syncNow(false); });
  setInterval(() => { if (syncCfg.token && !document.hidden) syncNow(false); }, 5 * 60 * 1000);
  setInterval(renderSyncBadge, 60 * 1000);
  window.__planner = { state: () => state, sched: () => SCHED, totals, mergeStates };
})();
