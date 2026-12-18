/* ============================================================
   STATE + STORAGE
   state = {
     v: 4,
     slv:    { "topicId/subKey": 1–4 },         level per subtopic — a topic's level is computed from these
     slvAt:  { "topicId/subKey": timestamp },   when that level last changed
     subs:   { topicId: [ {id, n, c, u} ] },    subtopics you added yourself
     rel:    { topicId: {off, at} },            off = moved to "Nerelevantné", left out of the estimate
     notes:  { topicId: [ {id, title, body, c, u, lv, sub, test?, res?, min?, ec?} ] }
                                                named notes; c = created, u = updated,
                                                lv = how well you understand it (0 = not set), sub = subtopic key;
                                                test = id of the topic test it belongs to (a task of that test),
                                                res = how that task went: "ok" | "part" | "bad" | "" (not marked),
                                                min = minutes from the task being posted to the first answer (from a zápis),
                                                ec = true: a task in the exam's form (a timed Part C task), counted in the EČ speed stats
     tests:  { topicId: [ {id, d:"YYYY-MM-DD", n, s, m, c, u} ] }
                                                short tests on a topic: d = the day it was written, n = name (optional),
                                                s, m = a score typed by hand (only tests from the first version; null now:
                                                the score comes from the tasks, see testScore)
                                                (not state.plan.tests: those are the plan's past papers, scored /30)
     ex:     { "topicId/hash": {r, a, h, n, u} }  worked examples of theory answered (js/exercise.js): r = "ok" | "part" |
                                                "bad" | "" (solution open, not marked), a = the answer typed, h = solution steps
                                                shown first, n = tries, u = when; a reset leaves the tombstone del["ex:" + key]
     ecRuns: { "year/task": [ {s, r, at, t} ] }  timed tries of a past EČ task (js/ecspeed.js): s = seconds, r = "ok" |
                                                "part" | "bad", at = when it ended, t = topic page it was timed on; a removed
                                                try leaves the tombstone del["ecr:year/task@at"]
     lvLog:  [ {k:"topicId/subKey", v:0–4, at} ]  every level a subtopic has had, from when (js/progress.js lvLogSync):
                                                what the Pokrok page draws levels and the estimate over time from; started from slvAt
     upd:    { topicId: timestamp },            last change to levels or notes
     log:    [ {id, d:"YYYY-MM-DD", text, ts, u, k?, m?, from?, to?, links:[{t, n?}]} ]
                                                study diary; links point at topics / notes. k = "day" (note about the day),
                                                "t" (about one topic that day), "s" (a study session from a zápis log); none = old.
                                                m = minutes studied, from / to = "HH:MM" (a session)
     del:    { noteOrEntryId: timestamp },      tombstones, so a deletion survives merging
     epoch:  timestamp,                         bumped by import / reset: a newer epoch wins outright
     recent: [ topicId ],                       last opened topics, newest first
     prefs:  { noteOrder: "new" | "old", scope: "min" | "ec" | "all" (js/ec.js) }
     plan:   { tests:{id: {s, at}}, def, at, hist, doneAt:{itemId: {d:"YYYY-MM-DD" | null, at}} }
                                                the plan (js/planmodel.js); doneAt = the day each plan item was first finished
                                                (planSyncDone in js/views/calendar.js), d null = no longer finished; at = when set
   }
   Three places progress can live:
     1. window.storage — exists when this page runs inside Claude
     2. the app's own database — when the desktop app or the Docker server serves the page (api/state)
     3. localStorage   — exists when the file is opened from disk
   If none works, the Copy / Paste buttons are the backup.
   ============================================================ */
const KEY = "maturita-mat-v2";              /* storage slot name; the data inside carries its own version */
const OLD_KEY = "maturita-mat-progress";
const STATE_V = 4;
/* untouched copy of an older save, written once before upgrading it */
const backupKey = v => `maturita-mat-v${v || 1}-backup`;

const emptyState = () => ({v:STATE_V, slv:{}, slvAt:{}, subs:{}, rel:{}, notes:{}, tests:{}, ex:{}, ecRuns:{}, lvLog:[], upd:{}, log:[], del:{}, epoch:0, recent:[], prefs:{}, plan:{tests:{}, def:null, at:0, hist:[], doneAt:{}}});
const PLAN_HIST = 10;   /* earlier plans kept in state.plan.hist */
let state = emptyState();
let store = "none";

const hasClaudeStore = typeof window !== "undefined"
  && window.storage && typeof window.storage.get === "function";

const hasLocal = (()=>{
  try{ localStorage.setItem("__probe","1"); localStorage.removeItem("__probe"); return true; }
  catch(e){ return false; }
})();

if(hasClaudeStore)   store = "claude";
else if(hasLocal)    store = "local";

const isObj = o => o && typeof o === "object" && !Array.isArray(o);
/* minutes of a session or a task: a whole number from 1 to 24 h; "9:05" → "09:05" */
const logMinOk = v => v !== "" && v != null && isFinite(+v) && Math.round(+v) >= 1 && +v <= 1440;
const hhmm = v => { const m = /^(\d{1,2}):(\d\d)$/.exec(String(v || "").trim()); return m && +m[1] < 24 && +m[2] < 60 ? m[1].padStart(2, "0") + ":" + m[2] : ""; };

/* subtopics: the list in SUBS, each keyed by its name */
const subKey = name => norm(name).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48);
const SUB_LIST = Object.fromEntries(T.map(x => [x.id, (SUBS[x.id] || [x.n]).map(n => ({k:subKey(n), n}))]));

/* bring any older or hand-edited save up to v4 */
function migrate(old){
  if(!isObj(old)) return emptyState();
  const s = emptyState();
  let levels = {}, levelAt = {};
  if(old.v >= 2 && old.v <= STATE_V){
    for(const k of ["slv","slvAt","subs","rel","notes","tests","ex","ecRuns","upd","del","prefs","plan"]) if(isObj(old[k])) s[k] = old[k];
    s.epoch = +old.epoch || 0;
    if(Array.isArray(old.log)) s.log = old.log;
    if(Array.isArray(old.lvLog)) s.lvLog = old.lvLog;
    if(Array.isArray(old.recent)) s.recent = old.recent;
    if(isObj(old.lv)) levels = old.lv;          /* v2, v3: one level per topic */
    if(isObj(old.lvAt)) levelAt = old.lvAt;
  } else {
    /* v1: {id: 0|1|2} or {id:{p,t}} → five-level scale */
    const map = [0, 2, 4];
    for(const id in old){
      const v = old[id];
      const p = typeof v === "number" ? v : (v && v.p) || 0;
      if(p > 0) levels[id] = map[p] || 0;
    }
  }
  /* from before subtopics: the topic's level becomes the level of each of its subtopics */
  for(const id in levels){
    const v = +levels[id];
    if(!BY_ID[id] || !(v >= 1 && v <= 4)) continue;
    const at = +levelAt[id] || +s.upd[id] || 0;
    for(const sb of SUB_LIST[id]){
      const key = `${id}/${sb.k}`;
      if(key in s.slv) continue;
      s.slv[key] = v;
      if(at) s.slvAt[key] = at;
    }
  }
  return tidy(s);
}

function tidy(s){
  for(const id in s.notes){
    const v = s.notes[id];
    let list = [];
    if(typeof v === "string"){
      /* v2 kept one plain-text note per topic */
      const ts = +s.upd[id] || Date.now();
      if(v.trim()) list = [{id:uid(), title:"", body:v, c:ts, u:ts}];
    } else if(Array.isArray(v)){
      list = v.filter(isObj).map(n => ({
        id: String(n.id || uid()), title: String(n.title || ""), body: String(n.body || ""),
        c: +n.c || Date.now(), u: +n.u || +n.c || Date.now(),
        lv: n.lv >= 1 && n.lv <= 4 ? +n.lv : 0, sub: String(n.sub || ""),
        ...(n.test ? {test: String(n.test), res: TASK_RES.includes(n.res) ? n.res : ""} : {}),
        ...(logMinOk(n.min) ? {min: Math.round(+n.min)} : {}),
        ...(n.ec === true ? {ec: true} : {})
      }));
    }
    if(list.length && BY_ID[id]) s.notes[id] = list; else delete s.notes[id];
  }
  s.log = s.log.filter(e => isObj(e) && typeof e.d === "string").map(e => ({
    id: String(e.id || uid()), d: e.d, text: String(e.text || ""), ts: +e.ts || Date.now(), u: +e.u || +e.ts || Date.now(),
    ...(e.k === "day" || e.k === "t" || e.k === "s" ? {k: e.k} : {}),
    ...(logMinOk(e.m) ? {m: Math.round(+e.m)} : {}),
    ...(hhmm(e.from) ? {from: hhmm(e.from)} : {}), ...(hhmm(e.to) ? {to: hhmm(e.to)} : {}),
    links: Array.isArray(e.links)
      ? e.links.filter(l => isObj(l) && BY_ID[l.t]).map(l => l.n ? {t:l.t, n:String(l.n)} : {t:l.t})
      : []
  }));
  for(const id in s.tests){
    const num = v => v == null || v === "" || !isFinite(+v) ? null : Math.max(0, +v);
    const list = Array.isArray(s.tests[id]) ? s.tests[id].filter(isObj).map(x => ({
      id: String(x.id || uid()), d: /^\d{4}-\d\d-\d\d$/.test(x.d) ? x.d : isoOf(+x.c || Date.now()), n: String(x.n || ""),
      s: num(x.s), m: num(x.m) || null, c: +x.c || Date.now(), u: +x.u || +x.c || Date.now()
    })) : [];
    if(list.length && BY_ID[id]) s.tests[id] = list; else delete s.tests[id];
  }
  for(const k in s.ex){
    const x = s.ex[k];
    if(isObj(x) && BY_ID[k.split("/")[0]] && +x.u) s.ex[k] = {r: TASK_RES.includes(x.r) ? x.r : "", a: String(x.a || "").slice(0, 400),
      h: Math.max(0, +x.h || 0), n: Math.max(0, +x.n || 0), u: +x.u};
    else delete s.ex[k];
  }
  if(!isObj(s.ecRuns)) s.ecRuns = {};
  for(const k in s.ecRuns){
    const runs = /^\d{4}\/\d{1,2}$/.test(k) && Array.isArray(s.ecRuns[k]) ? s.ecRuns[k].filter(x => isObj(x) && +x.s > 0 && +x.at > 0 && TASK_RES.includes(x.r))
      .map(x => ({s: Math.round(+x.s), r: x.r, at: +x.at, t: BY_ID[x.t] ? x.t : ""})) : [];
    if(runs.length) s.ecRuns[k] = runs.sort((a, b) => a.at - b.at); else delete s.ecRuns[k];
  }
  s.lvLog = (Array.isArray(s.lvLog) ? s.lvLog : []).filter(x => isObj(x) && typeof x.k === "string" && BY_ID[x.k.split("/")[0]] && +x.at > 0 && x.v >= 0 && x.v <= 4)
    .map(x => ({k:x.k, v:Math.round(+x.v), at:+x.at})).sort((a, b) => a.at - b.at);
  for(const id in s.subs){
    const list = Array.isArray(s.subs[id]) ? s.subs[id].filter(x => isObj(x) && String(x.n || "").trim()).map(x => ({
      id: String(x.id || "u" + uid()), n: String(x.n).trim(), c: +x.c || Date.now(), u: +x.u || +x.c || Date.now()
    })) : [];
    if(list.length && BY_ID[id]) s.subs[id] = list; else delete s.subs[id];
  }
  for(const id in s.rel){
    const r = s.rel[id];
    if(BY_ID[id] && isObj(r)) s.rel[id] = {off:!!r.off, at:+r.at || 0}; else delete s.rel[id];
  }
  for(const key in s.slv){
    const v = +s.slv[key];
    if(BY_ID[key.split("/")[0]] && v >= 1 && v <= 4) s.slv[key] = v; else delete s.slv[key];
  }
  s.recent = s.recent.filter(id => BY_ID[id]).slice(0, 8);
  /* study plan: test scores {id: {s: points or null when cleared, at}}; def = the plan pasted in Info
     (null = the default, PLAN_DEFAULT), at = when it was set, hist = the plans it replaced (newest first) */
  const op = isObj(s.plan) ? s.plan : {};
  const pt = isObj(op.tests) ? op.tests : {};
  const okDef = d => isObj(d) && d.format === "maturita-plan-1" && Array.isArray(d.weeks);
  s.plan = {tests:{}, def: okDef(op.def) ? op.def : null, at: +op.at || 0,
    hist: (Array.isArray(op.hist) ? op.hist : []).filter(h => isObj(h) && okDef(h.def) && +h.at).map(h => ({def:h.def, at:+h.at})).slice(0, PLAN_HIST)};
  const da = isObj(op.doneAt) ? op.doneAt : {};
  s.plan.doneAt = {};
  for(const id in da){
    const x = da[id];
    if(isObj(x) && +x.at && (x.d === null || (typeof x.d === "string" && /^\d{4}-\d\d-\d\d$/.test(x.d)))) s.plan.doneAt[id] = {d:x.d, at:+x.at};
  }
  for(const id in pt){
    const x = pt[id];
    if(isObj(x) && +x.at) s.plan.tests[id] = {s: x.s == null || x.s === "" || !isFinite(+x.s) ? null : Math.max(0, Math.min(30, +x.s)), at:+x.at};
  }
  return s;
}

async function readKey(k){
  if(hasClaudeStore){
    try{ const r = await window.storage.get(k); if(r && r.value) return r.value; }catch(e){}
  }
  if(hasLocal){
    try{ const v = localStorage.getItem(k); if(v) return v; }catch(e){}
  }
  return null;
}

async function writeKey(k, txt){
  let ok = false;
  if(hasClaudeStore){ try{ await window.storage.set(k, txt); ok = true; }catch(e){} }
  if(hasLocal){ try{ localStorage.setItem(k, txt); ok = true; }catch(e){} }
  return ok;
}

async function load(){
  if(!hasClaudeStore){
    const srv = await connectServer();
    if(srv){
      store = "server";
      server.rev = srv.rev; server.saved = srv.saved; server.where = srv.where || ""; server.version = srv.version || "";
      if(srv.state){
        state = migrate(srv.state);
        if(srv.state.v !== STATE_V) await save();   /* the server keeps the old version as a snapshot */
      }
      return;
    }
  }
  let raw = await readKey(KEY);
  if(raw){
    try{
      const parsed = JSON.parse(raw);
      state = migrate(parsed);
      if(parsed.v !== STATE_V){
        if(!(await readKey(backupKey(parsed.v)))) await writeKey(backupKey(parsed.v), raw);
        await save();
      }
      return;
    }catch(e){}
  }
  raw = await readKey(OLD_KEY);
  if(raw){ try{ state = migrate(JSON.parse(raw)); await save(); }catch(e){} }
}

async function save(){
  clearTimeout(saveTimer);
  saveTimer = null;
  if(store === "server") return saveToServer();
  /* another tab may have saved since we loaded — fold its changes in instead of overwriting them */
  if(hasLocal){
    try{
      const raw = localStorage.getItem(KEY);
      const stored = raw && JSON.parse(raw);
      /* only the current format carries ids and timestamps to merge by; an older save is being upgraded right now */
      if(stored && stored.v === STATE_V) state = mergeStates(state, migrate(stored));
    }catch(e){}
  }
  const ok = await writeKey(KEY, JSON.stringify(state));
  if(!ok) store = "none";
  renderStoreNote();
}

let saveTimer = null;
function saveSoon(){ clearTimeout(saveTimer); saveTimer = setTimeout(save, 400); }
/* a pending save must not be lost when the tab closes */
window.addEventListener("pagehide", () => { if(saveTimer || server.dirty) save(); });

/* ---------- the app's own database (desktop app, Docker) ----------
   The page was served by server/app.js: every save goes to its SQLite file.
   Each write names the revision it builds on; if another tab or window wrote in between,
   the server answers 409 with its copy, we merge the two and try again. */
const server = {rev:0, saved:0, where:"", version:"", dirty:false, busy:0, failing:false, retry:null, chain:Promise.resolve()};
const IN_DESKTOP = location.protocol === "app:";

async function connectServer(){
  if(!/^(https?|app):$/.test(location.protocol)) return null;
  try{
    const r = await fetch("api/state", {cache:"no-store"});
    const j = r.ok && await r.json();
    return j && j.app === "maturita-tracker" ? j : null;
  }catch(e){ return null; }
}

async function pushToServer(){
  for(let tries = 0; tries < 5; tries++){
    const r = await fetch("api/state", {
      method:"PUT", headers:{"Content-Type":"application/json"},
      body:JSON.stringify({base:server.rev, state})
    });
    const j = await r.json().catch(() => null);
    if(r.ok && j){ server.rev = j.rev; server.saved = j.saved; return true; }
    if(r.status !== 409 || !j) return false;
    server.rev = j.rev;
    if(j.state && j.state.v === STATE_V) takeRemote(migrate(j.state));
  }
  return false;
}

/* saves run one after another; one that finds nothing new to send is skipped */
function saveToServer(){
  server.dirty = true;
  server.busy++;
  const run = async () => {
    if(!server.dirty) return true;
    server.dirty = false;
    let ok = false;
    try{ ok = await pushToServer(); }catch(e){}
    if(ok){
      if(server.failing) toast("Uložené.");
      server.failing = false;
    } else {
      server.dirty = true;
      if(!server.failing) toast("Postup sa nepodarilo uložiť — skúšam znova…");
      server.failing = true;
      clearTimeout(server.retry);
      server.retry = setTimeout(saveToServer, 5000);
    }
    renderStoreNote();
    return ok;
  };
  return server.chain = server.chain.then(run).finally(() => { server.busy--; });
}
const unsaved = () => !!saveTimer || server.dirty || server.busy > 0;

/* the desktop app asks for this before closing its window */
window.flushSave = async () => {
  if(store !== "server") return true;
  if(saveTimer || server.dirty) save();
  await server.chain;
  return !server.dirty;
};
/* in a browser tab, ask before leaving while a save is still on its way */
window.addEventListener("beforeunload", e => {
  if(store !== "server" || IN_DESKTOP || !unsaved()) return;
  save();
  e.preventDefault();
  e.returnValue = "";
});
/* coming back to a tab: pick up what other tabs saved meanwhile */
document.addEventListener("visibilitychange", async () => {
  if(store !== "server" || document.visibilityState !== "visible") return;
  try{
    const r = await fetch("api/state", {cache:"no-store"});
    const j = r.ok && await r.json();
    if(!j || j.rev === server.rev || !j.state || j.state.v !== STATE_V) return;
    server.rev = j.rev; server.saved = j.saved;
    takeRemote(migrate(j.state));
  }catch(e){}
});

/* ---------- several tabs at once ----------
   Every level, note and diary entry carries the time it last changed; deletions leave a tombstone.
   Merging two copies keeps the newer version of each piece, so tabs never undo each other.
   Import and "Vymazať všetko" start a new epoch, which replaces older copies instead of merging. */
function mergeStates(a, b){
  if((a.epoch || 0) !== (b.epoch || 0)) return (b.epoch || 0) > (a.epoch || 0) ? b : a;
  const out = emptyState();
  out.epoch = a.epoch || 0;
  const cutoff = Date.now() - 90 * 86400000;
  for(const src of [b.del, a.del]) for(const id in src)
    if(src[id] > cutoff && !(out.del[id] >= src[id])) out.del[id] = src[id];
  const alive = x => !(out.del[x.id] >= x.u);

  const ids = new Set([a.upd, b.upd, a.notes, b.notes, a.subs, b.subs].flatMap(Object.keys));
  for(const id of ids){
    const u = Math.max(a.upd[id] || 0, b.upd[id] || 0);
    if(u) out.upd[id] = u;
    const notes = newest([...(b.notes[id] || []), ...(a.notes[id] || [])]).filter(alive);
    if(notes.length) out.notes[id] = notes;
    const subs = newest([...(b.subs[id] || []), ...(a.subs[id] || [])]).filter(alive);
    if(subs.length) out.subs[id] = subs;
  }
  const xa = a.tests || {}, xb = b.tests || {};
  for(const id of new Set([xa, xb].flatMap(Object.keys))){
    const tests = newest([...(xb[id] || []), ...(xa[id] || [])]).filter(alive);
    if(tests.length) out.tests[id] = tests;
  }
  const ea = a.ex || {}, eb = b.ex || {};
  for(const k of new Set([ea, eb].flatMap(Object.keys))){
    const x = !eb[k] || (ea[k] && ea[k].u >= eb[k].u) ? ea[k] : eb[k];
    if(!(out.del["ex:" + k] >= x.u)) out.ex[k] = x;
  }
  const ra = a.ecRuns || {}, rb = b.ecRuns || {};      /* timed tries: every try of either copy, unless removed */
  for(const k of new Set([ra, rb].flatMap(Object.keys))){
    const seen = new Set(), runs = [...(ra[k] || []), ...(rb[k] || [])]
      .filter(x => !seen.has(x.at) && seen.add(x.at) && !out.del[`ecr:${k}@${x.at}`]).sort((x, y) => x.at - y.at);
    if(runs.length) out.ecRuns[k] = runs;
  }
  const seenLv = new Set();      /* level history: every entry of either copy, once */
  out.lvLog = [...(a.lvLog || []), ...(b.lvLog || [])].filter(x => { const id = x.k + "@" + x.at; return !seenLv.has(id) && seenLv.add(id); })
    .sort((x, y) => x.at - y.at);
  for(const id of new Set([a.rel, b.rel].flatMap(Object.keys))){
    const ra = a.rel[id], rb = b.rel[id];
    out.rel[id] = !rb || (ra && ra.at >= rb.at) ? ra : rb;
  }
  for(const key of new Set([a.slv, b.slv, a.slvAt, b.slvAt].flatMap(Object.keys))){
    const la = a.slvAt[key] || 0, lb = b.slvAt[key] || 0;
    const v = (la >= lb ? a : b).slv[key];
    if(v) out.slv[key] = v;
    if(la || lb) out.slvAt[key] = Math.max(la, lb);
  }
  out.log = newest([...b.log, ...a.log]).filter(alive);
  out.recent = [...new Set([...a.recent, ...b.recent])].slice(0, 8);
  out.prefs = {...b.prefs, ...a.prefs};
  const ta = (a.plan || {}).tests || {}, tb = (b.plan || {}).tests || {};
  for(const id of new Set([ta, tb].flatMap(Object.keys)))
    out.plan.tests[id] = !tb[id] || (ta[id] && ta[id].at >= tb[id].at) ? ta[id] : tb[id];
  /* finish dates of plan items: per item, the one set later wins (a cleared one is d:null, so it stays cleared) */
  const da = (a.plan || {}).doneAt || {}, db = (b.plan || {}).doneAt || {};
  for(const id of new Set([da, db].flatMap(Object.keys)))
    out.plan.doneAt[id] = !db[id] || (da[id] && da[id].at >= db[id].at) ? da[id] : db[id];
  /* the plan: the one set later wins, with its history (a restored version leaves the history) */
  const pa = a.plan || {}, pb = b.plan || {}, pw = (pa.at || 0) >= (pb.at || 0) ? pa : pb;
  out.plan.def = pw.def || null;
  out.plan.at = pw.at || 0;
  out.plan.hist = (pw.hist || []).slice(0, PLAN_HIST);
  return out;
}
/* one item per id, the most recently changed (ties go to the later copy = this tab) */
function newest(list){
  const m = new Map();
  for(const x of list){ const y = m.get(x.id); if(!y || x.u >= y.u) m.set(x.id, x); }
  return [...m.values()];
}
/* nothing rated, written or opened yet */
const isEmptyState = () => !Object.keys(state.slv).length && !Object.keys(state.notes).length && !Object.keys(state.tests).length && !Object.keys(state.ex).length && !Object.keys(state.ecRuns || {}).length && !state.log.length;
const bury = id => { state.del[id] = Date.now(); };
function newEpoch(){ state.epoch = Date.now(); }

function renderStoreNote(){
  const el = document.getElementById("storeNote");
  if(!el) return;
  if(store === "server"){
    el.innerHTML = `Postup sa ukladá automaticky do databázy aplikácie — nič nemusíš kopírovať. Každý deň sa robí aj záloha celej databázy a staršie verzie nájdeš nižšie v Histórii.`
      + (server.where ? `<br><span class="muted">Dáta sú v: <code>${esc(server.where)}</code>${IN_DESKTOP ? " — otvoríš ich cez Súbor → Otvoriť priečinok s dátami." : ""}</span>` : "")
      + (server.failing ? `<br><b class="warn">Posledná zmena sa zatiaľ neuložila — skúšam znova.</b>`
         : server.saved ? `<br><span class="muted">Naposledy uložené ${fmtStamp(server.saved)}.</span>` : "")
      + (server.version ? `<br><span class="muted">Verzia aplikácie ${esc(server.version)}${IN_DESKTOP ? " — nové verzie si stiahne sama (Pomocník → Skontrolovať aktualizácie)." : ""}</span>` : "");
  } else if(store === "claude"){
    el.textContent = "Postup sa ukladá sem do Claude a nájdeš ho tu aj nabudúce. Ak si súbor stiahneš a otvoríš v prehliadači, ukladá sa doň zvlášť.";
  } else if(store === "local"){
    el.textContent = "Postup sa ukladá priamo v tomto prehliadači. Zostane tam, kým nevymažeš dáta stránok — priečinok si nechaj na jednom mieste a otváraj ten istý súbor.";
  } else {
    el.textContent = "Ukladanie tu nefunguje. Po každom sedení klikni Skopírovať postup a text si nechaj; cez Vložiť postup ho vrátiš späť.";
  }
}

/* ---------- levels: set per subtopic, computed per topic ---------- */
const touch = id => { state.upd[id] = Date.now(); };

function subsOf(tid){
  const own = state.subs[tid];
  return own ? [...SUB_LIST[tid], ...own.map(x => ({k:x.id, n:x.n, own:true}))] : SUB_LIST[tid];
}
const subLv = (tid, k) => state.slv[`${tid}/${k}`] || 0;
const subName = (tid, k) => (subsOf(tid).find(x => x.k === k) || {}).n || "";

/* all perfektne → perfektne; nothing rated → nepozreté; otherwise the rounded average, between neviem and ide to */
function lv(id){
  const subs = scopeSubs(id);         /* only the subtopics in the chosen scope (js/ec.js) */
  let sum = 0, any = false, all4 = true;
  for(const x of subs){
    const v = subLv(id, x.k);
    sum += v;
    if(v) any = true;
    if(v !== 4) all4 = false;
  }
  if(!any) return 0;
  if(all4) return 4;
  return Math.min(3, Math.max(1, Math.round(sum / subs.length)));
}
/* 0–1: how much of the topic you have — what the score estimate counts */
function understanding(id){
  const subs = scopeSubs(id);
  return subs.reduce((a, x) => a + LV[subLv(id, x.k)].w, 0) / subs.length;
}
const ratedSubs = id => subsOf(id).filter(x => subLv(id, x.k)).length;

function setSubLevel(tid, k, v){
  const key = `${tid}/${k}`;
  if(v === 0) delete state.slv[key]; else state.slv[key] = v;
  state.slvAt[key] = Date.now();
  touch(tid);
}
/* every subtopic at once; returns what was there before, for undo */
function setLevel(id, v){
  const before = {};
  for(const x of subsOf(id)){ before[x.k] = subLv(id, x.k); setSubLevel(id, x.k, v); }
  return before;
}
function restoreLevels(id, before){ for(const k in before) setSubLevel(id, k, before[k]); }
const allSubsAt = (id, v) => subsOf(id).every(x => subLv(id, x.k) === v);

function addSub(tid, n){
  const now = Date.now();
  const x = {id:"u" + uid(), n, c:now, u:now};
  (state.subs[tid] ||= []).push(x);
  touch(tid);
  return x;
}
function removeSub(tid, sid){
  const list = state.subs[tid] || [];
  const i = list.findIndex(x => x.id === sid);
  if(i < 0) return null;
  const [x] = list.splice(i, 1);
  if(!list.length) delete state.subs[tid];
  bury(sid);
  touch(tid);
  return x;
}
function restoreSub(tid, x){
  delete state.del[x.id];
  x.u = Date.now();
  (state.subs[tid] ||= []).push(x);
  touch(tid);
}

const changedToday = id => state.upd[id] && isoOf(state.upd[id]) === todayIso();
const blocked = item => (item.pre||[]).filter(p => lv(p) < 3);
const dependents = id => T.filter(x => (x.pre||[]).includes(id));

/* ---------- relevance: topics you've decided won't be on the test ---------- */
const isOff = id => !!(state.rel[id] && state.rel[id].off);
function setOff(id, off){ state.rel[id] = {off, at:Date.now()}; touch(id); }
/* which tab a topic shows in: its own, or "x" = Nerelevantné */
const tabOf = x => isOff(x.id) ? "x" : x.t;
function itemsOf(k){ return T.filter(x => tabOf(x) === k); }
/* the topics that count toward the external-part estimate */
const ecItems = () => T.filter(x => x.t === "a" && !isOff(x.id) && topicIn(x.id));

/* ---------- notes ---------- */
/* notesOf = every note of the topic, the tasks of its tests included; topicNotes = the topic's own notes */
const notesOf = id => state.notes[id] || [];
const findNote = (tid, nid) => notesOf(tid).find(n => n.id === nid);
/* a note that belongs to one of the topic's tests (if the test is gone, it is an ordinary note again) */
const isTask = (tid, n) => !!(n.test && findTest(tid, n.test));
const topicNotes = id => notesOf(id).filter(n => !isTask(id, n));

function sortedNotes(id){
  const dir = state.prefs.noteOrder === "old" ? 1 : -1;
  return [...topicNotes(id)].sort((a, b) => (a.c - b.c) * dir);
}
/* newest by creation, whatever the display order */
const latestNote = id => topicNotes(id).reduce((a, n) => (!a || n.c > a.c ? n : a), null);

function noteTitle(n){
  return n.title.trim() || plainText(n.body.split("\n").find(l => l.trim()) || "", 60) || "Bez názvu";
}

function addNote(tid, sub = "", test = ""){
  const now = Date.now();
  const n = {id:uid(), title:"", body:"", c:now, u:now, lv:0, sub, ...(test ? {test, res:""} : {})};
  (state.notes[tid] ||= []).push(n);
  touch(tid);
  return n;
}
function updateNote(tid, nid, patch){
  const n = findNote(tid, nid);
  if(!n) return;
  Object.assign(n, patch, {u:Date.now()});
  touch(tid);
}
function removeNote(tid, nid){
  const list = notesOf(tid);
  const i = list.findIndex(n => n.id === nid);
  if(i < 0) return null;
  const [n] = list.splice(i, 1);
  if(!list.length) delete state.notes[tid];
  bury(nid);
  return n;
}
function restoreNote(tid, n){
  delete state.del[n.id];
  n.u = Date.now();
  (state.notes[tid] ||= []).push(n);
}

const noteHaystack = id => notesOf(id).map(n => n.title + " " + n.body).concat(testsOf(id).map(x => x.n)).join(" ");

/* ---------- topic tests ----------
   A short test on one topic: when (d) and an optional name (n). Its tasks are notes of the topic with test = its id,
   written and edited like any note, plus a mark res; the score is counted from those marks (testScore). */
const TASK_RES = ["ok", "part", "bad"];
const TASK_PTS = {ok:1, part:0.5, bad:0};
const TEST_WEAK = 0.7;       /* a topic whose latest test is below this is "na zopakovanie" */
const testsOf = id => state.tests[id] || [];
const findTest = (tid, xid) => testsOf(tid).find(x => x.id === xid);
/* oldest first: by the day written, then by when it was entered */
const testsByDate = id => [...testsOf(id)].sort((a, b) => a.d.localeCompare(b.d) || a.c - b.c);
const latestTest = id => { const l = testsByDate(id); return l[l.length - 1] || null; };
/* the latest test that has a score */
const lastScored = id => testsByDate(id).filter(x => testPct(id, x) != null).pop() || null;
const testName = (tid, x) => x.n.trim() || `${testsByDate(tid).indexOf(x) + 1}. test`;
const testTasks = (tid, xid) => notesOf(tid).filter(n => n.test === xid).sort((a, b) => a.c - b.c);
/* {s, m, open}: every task is one point (✓ 1, ½ 0.5, ✗ 0), so m = the number of tasks and s = the sum of their marks
   (null until one is marked); open = tasks not marked yet. A score typed by hand (s, m on the test, first version)
   wins until it is dropped: hand = true. */
function testScore(tid, x){
  if(x.s != null) return {s:x.s, m:x.m, open:0, hand:true};
  const tasks = testTasks(tid, x.id), marked = tasks.filter(n => TASK_PTS[n.res] != null);
  return {s: marked.length ? marked.reduce((a, n) => a + TASK_PTS[n.res], 0) : null, m: tasks.length || null, open: tasks.length - marked.length, hand:false};
}
/* share of the maximum, 0–1; null while nothing is marked */
const testPct = (tid, x) => { const r = testScore(tid, x); return r.s != null && r.m ? Math.min(1, r.s / r.m) : null; };
/* a result on the colour scale of the levels: from 90 % 4, from 70 % 3, from 40 % 2, below 1, no score 0 */
const testGrade = p => p == null ? 0 : p >= 0.9 ? 4 : p >= TEST_WEAK ? 3 : p >= 0.4 ? 2 : 1;
const numTxt = v => String(Math.round(v * 100) / 100).replace(".", ",");
/* "8/10", "8 b." without a maximum (a hand-typed score), "—" without a score */
const scoreTxt = (tid, x) => { const r = testScore(tid, x); return r.s == null ? "—" : r.m ? `${numTxt(r.s)}/${numTxt(r.m)}` : `${numTxt(r.s)} b.`; };
const pctTxt = (tid, x) => { const p = testPct(tid, x); return p == null ? "" : `${Math.round(p * 100)} %`; };
const hasScore = (tid, x) => testScore(tid, x).s != null;
/* the topic's latest scored test is below TEST_WEAK */
const weakTopic = id => { const x = lastScored(id); return !!x && testPct(id, x) < TEST_WEAK; };
/* every test written on a day, as {t: topic id, x: test} */
function testsOnDay(d){
  const out = [];
  for(const t in state.tests) for(const x of state.tests[t]) if(x.d === d && BY_ID[t]) out.push({t, x});
  return out.sort((a, b) => a.x.c - b.x.c);
}
function addTest(tid, d = todayIso()){
  const now = Date.now();
  const x = {id:uid(), d, n:"", s:null, m:null, c:now, u:now};
  (state.tests[tid] ||= []).push(x);
  touch(tid);
  return x;
}
function updateTest(tid, xid, patch){
  const x = findTest(tid, xid);
  if(!x) return null;
  Object.assign(x, patch, {u:Date.now()});
  touch(tid);
  return x;
}
/* the test goes together with its tasks; returns both, for undo */
function removeTest(tid, xid){
  const list = testsOf(tid);
  const i = list.findIndex(x => x.id === xid);
  if(i < 0) return null;
  const tasks = testTasks(tid, xid);
  tasks.forEach(n => removeNote(tid, n.id));
  const [x] = list.splice(i, 1);
  if(!list.length) delete state.tests[tid];
  bury(xid);
  touch(tid);
  return {x, tasks};
}
function restoreTest(tid, {x, tasks}){
  delete state.del[x.id];
  x.u = Date.now();
  (state.tests[tid] ||= []).push(x);
  tasks.forEach(n => restoreNote(tid, n));
  touch(tid);
}
/* a task back among the topic's own notes (its text, day, subtopic and level stay); returns what it was, for undo */
function taskToNote(tid, nid){
  const n = findNote(tid, nid);
  if(!n || !n.test) return null;
  const was = {test:n.test, res:n.res || ""};
  delete n.test; delete n.res;
  n.u = Date.now();
  touch(tid);
  return was;
}
function noteToTask(tid, n, was){
  Object.assign(n, was, {u:Date.now()});
  touch(tid);
}
/* nothing typed yet: no name, no tasks (and no hand-typed score) */
const emptyTest = (tid, x) => x.s == null && !x.n.trim() && !testTasks(tid, x.id).length;
const subHaystack = id => subsOf(id).map(x => x.n).join(" ");

/* ---------- log ---------- */
const byLogDesc = (a, b) => b.d.localeCompare(a.d) || b.ts - a.ts;
const logFor = tid => state.log.filter(e => e.links.some(l => l.t === tid)).sort(byLogDesc);
const logForNote = (tid, nid) => state.log.filter(e => e.links.some(l => l.t === tid && l.n === nid));
const sameLink = (a, b) => a.t === b.t && (a.n || null) === (b.n || null);

function addLog(d, text, links){
  const now = Date.now();
  const e = {id:uid(), d, text, ts:now, u:now, links:links.map(l => ({...l}))};
  state.log.push(e);
  return e;
}
const findLog = id => state.log.find(e => e.id === id);
/* minutes studied by the diary (sessions from a zápis log) in the last n days, today included: {min, n} */
function logMinutes(days){
  const from = addDays(todayIso(), 1 - days);
  const es = state.log.filter(e => e.m && e.d >= from && e.d <= todayIso());
  return {min: es.reduce((a, e) => a + e.m, 0), n: es.length};
}
const minTxt = m => m >= 90 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}` : `${m} min`;
function updateLog(id, patch){
  const e = findLog(id);
  if(e) Object.assign(e, patch, {u:Date.now()});
  return e;
}
function removeLog(id){
  const i = state.log.findIndex(e => e.id === id);
  if(i < 0) return null;
  bury(id);
  return state.log.splice(i, 1)[0];
}
function restoreLog(e){
  delete state.del[e.id];
  e.u = Date.now();
  state.log.push(e);
}

/* ---------- recently opened ---------- */
function markRecent(id){
  state.recent = [id, ...state.recent.filter(x => x !== id)].slice(0, 8);
}
