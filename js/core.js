/* ============================================================
   CORE — UI state, routing, delegated actions, toast
   Views register themselves in VIEWS; buttons say what they do
   with data-act="name" and inputs with data-in="name".
   Routes:  #/            overview
            #/temy/a|c|x  topic list for a tab (x = Nerelevantné; old #/temy/b links land on a)
            #/tema/<id>                one topic, on the tab it was left on (navMem.pane; none: Podtémy)
            #/tema/<id>/podtemy        …its subtopics (tab Podtémy)
            #/tema/<id>/teoria[/<sub>] the topic's theory, optionally scrolled to a subtopic
            #/tema/<id>/precvic        past tasks of the external part + the topic's tests
            #/tema/<id>/t/<testId>     …scrolled to one of its tests
            #/tema/<id>/poznamky       the topic's notes and today's diary line
            #/tema/<id>/n/<noteId>     …scrolled to a note (a test's task: Precvičovanie)
            #/nastroje[/<toolId>[/<i>]]   interactive tools, all of them or one (with its i-th prepared example)
            #/dennik[/<entryId>]       old diary links → the diary week in the calendar
            #/nastavenia  backup, import, shortcuts, sources (old #/info links land here)
            #/kalendar[/m|t|g[/<iso>[/p]]]  the study plan as a month or week calendar; p = the diary (g = its grid of days)
            #/kalendar/s  the state of the plan: scope, pace, milestones, the plan itself
            #/uc/<id>[/<sub>]   the theory as full-screen cards (phones, js/phone/learn.js; elsewhere the Teória tab)
            #/prijat[/<id>/<key>]  progress arriving from a computer (js/transfer.js); id and key leave the address at once
            #/cvic/<id>|mix     worked examples one by one (phones; elsewhere the Teória tab / Prehľad)
            #/kalendar    the pane and view it was left on (navMem.cal), the day last shown (calDay)
   Where things were left (navMem, below) and where the open topic was entered from (ui.from: its "←" and Esc
   go back there, with the scroll position) are kept by the router; see "where each part of the app was left".
   ============================================================ */

/* ---------- where each part of the app was left (2026-12-05) ----------
   Per device in localStorage (like the theme), not in the progress or its backups:
   cal  {pane, mode, notes}  the calendar's pane (Témy, Poznámky, Stav plánu) and view (Mesiac, Týždeň, Mriežka)
   list {tab, filter, showOut, sortPph, area}  the topic list (area: the block open on a phone)
   pane {topicId: "teoria" | "precvic" | "poznamky"}  the tab a topic was left on (Podtémy: no entry)
   sub  {topicId: subtopic key}  the subtopic last read in the topic's theory; Teória opens there
   tools ["kruh", …]  the tools opened last
   deck {topicId: "subtopic key:card", last: topicId}  the card last read in the full-screen theory (phones)
   The day the calendar showed is kept only while the app runs, and for 3 hours (calDay). */
const NAV_KEY = "maturita-nav";
const navMem = (() => {
  let m = null;
  try{ m = JSON.parse(localStorage.getItem(NAV_KEY)); }catch(e){}
  if(!m || typeof m !== "object") m = {};
  for(const k of ["cal", "list", "pane", "sub", "prog", "deck"]) if(!m[k] || typeof m[k] !== "object") m[k] = {};
  return m;
})();
let navTimer = null;
function navSave(){
  clearTimeout(navTimer);
  navTimer = setTimeout(() => { try{ localStorage.setItem(NAV_KEY, JSON.stringify(navMem)); }catch(e){} }, 300);
}
let calSeen = null;   /* {d, at}: the day the calendar last showed */
const calDay = () => calSeen && Date.now() - calSeen.at < 3 * 3600e3 ? calSeen.d : null;
const ui = {
  route: {view:"prehlad"},
  tab: ["a", "c", "x"].includes(navMem.list.tab) ? navMem.list.tab : "a",
  filter: typeof navMem.list.filter === "string" ? navMem.list.filter : "all",
  query: "",
  openDesc: new Set(),
  allDesc: false,
  seq: null,          /* topic ids for ‹ › in the topic view, snapshotted from the list */
  lastTopic: null,    /* highlighted in the list when coming back */
  editing: null,      /* {t, n} note open in the editor */
  testEdit: null,     /* {t, x} test whose score, day and name are open for typing */
  pendingTest: null,  /* {t, d}: open topic t with a new test written on day d (from the calendar) */
  pendingNew: null,   /* topic id that should open with a fresh note */
  pendingSub: null,   /* …filed under this subtopic (set from the theory tab) */
  collapsed: new Set(),
  showOut: !!navMem.list.showOut,   /* topic list: also topics out of the chosen scope (js/ec.js) */
  area: typeof navMem.list.area === "string" ? navMem.list.area : null,   /* phones: the one block the list shows */
  sortPph: !!navMem.list.sortPph,   /* topic list: by points per hour within a block */
  from: null,         /* {hash, label}: where the open topic was entered from (its "←" and Esc) */
  pastSub: null,      /* topic page, Úlohy z maturít: only the tasks of this subtopic */
  pastAll: false      /* … and all of them, not the newest few */
};

const VIEWS = {};
const ACTIONS = {};
const INPUTS = {};
const action  = (name, fn) => { ACTIONS[name] = fn; };
const onInput = (name, fn) => { INPUTS[name] = fn; };

document.addEventListener("click", e => {
  const el = e.target.closest("[data-act]");
  if(!el || el.disabled) return;
  const fn = ACTIONS[el.dataset.act];
  if(fn){ fn(el, e); navKeep(); }
});
document.addEventListener("input", e => {
  const el = e.target.closest("[data-in]");
  if(el && INPUTS[el.dataset.in]) INPUTS[el.dataset.in](el, e);
});

/* ---------- routing ---------- */
function parseRoute(){
  const p = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
  switch(p[0]){
    case "temy":   return {view:"temy", tab:p[1] === "c" || p[1] === "x" ? p[1] : p[1] ? "a" : ui.tab};
    case "tema":   return BY_ID[p[1]] ? {view:"tema", id:p[1], note:p[2] === "n" ? p[3] || null : null, test:p[2] === "t" ? p[3] || null : null,
                                         tab:PANES.includes(p[2]) ? p[2] : !p[2] && PANES.includes(navMem.pane[p[1]]) && !(isPhone() && navMem.pane[p[1]] === "teoria") ? navMem.pane[p[1]] : null,
                                         sub:p[2] === "teoria" ? p[3] || null : null}
                                      : {view:"temy", tab:ui.tab};
    case "uc":     if(!BY_ID[p[1]]) return {view:"temy", tab:ui.tab};
                   return isPhone() && hasTheory(p[1]) ? {view:"uc", id:p[1], sub:p[2] || null}
                     : {view:"tema", id:p[1], note:null, test:null, tab:"teoria", sub:p[2] || null};
    case "cvic":   if(isPhone() && (p[1] === "mix" || hasTheory(p[1]))) return {view:"cvic", id:p[1]};
                   return BY_ID[p[1]] ? {view:"tema", id:p[1], note:null, test:null, tab:"teoria", sub:null} : {view:"prehlad"};
    case "nastroje": return {view:"nastroje", tool:TOOLS[p[1]] ? p[1] : null, preset:/^\d+$/.test(p[2] || "") ? Number(p[2]) : null};
    case "dennik": { const e = p[1] && p[1] !== "t" && state.log.find(x => x.id === p[1]);
                     return {view:"kalendar", mode:"t", d:e ? e.d : null, notes:true, entry:e ? e.id : null}; }
    case "info": case "nastavenia": return {view:"nastavenia"};
    case "pokrok": return {view:"pokrok"};
    case "prijat": recvTake(p[1], p[2]); return {view:"prijat"};
    case "kalendar":
      if(!p[1]){ const c = navMem.cal;
        return c.pane === "s" ? {view:"kalendar", pane:"s", mode:"m", d:null, notes:false}
          : {view:"kalendar", mode:c.mode === "t" ? "t" : c.mode === "g" && c.notes ? "g" : "m", d:null, notes:!!c.notes}; }
      return p[1] === "s" ? {view:"kalendar", pane:"s", mode:"m", d:null, notes:false}
      : {view:"kalendar", mode:p[1] === "t" ? "t" : p[1] === "g" && p.includes("p") ? "g" : "m", d:/^\d{4}-\d\d-\d\d$/.test(p[2] || "") ? p[2] : null, notes:p.includes("p")};
    default:       return {view:"prehlad"};
  }
}

const PANES = ["teoria", "precvic", "poznamky"];
const go = hash => { if(location.hash === hash) render(); else location.hash = hash; };
const scrollMem = {};
let navBack = false;   /* the next route change goes back somewhere: restore its scroll position */
/* the history of this window: one {hash, label} per entry (session storage, so it survives a reload); an entry's
   history state is {nav: its index here, from}. The arrows in the top bar (navStep) walk it. */
let navStack = [], navCur = 0, navGoing = 0;
let navRestoring = false;   /* render() is drawing a page we came back to (theory: don't jump to the last subtopic) */

/* remember where things are (navMem) after a route change or a click */
function navKeep(){
  const before = JSON.stringify(navMem), r = ui.route;
  navMem.list = {tab:ui.tab, filter:ui.filter === "today" ? "all" : ui.filter, showOut:ui.showOut, sortPph:ui.sortPph, ...(ui.area ? {area:ui.area} : {})};
  if(r.view === "kalendar"){
    navMem.cal = {pane:r.pane === "s" ? "s" : "", mode:r.mode, notes:!!r.notes};
    if(r.d) calSeen = {d:r.d, at:Date.now()};
  }
  if(r.view === "tema"){ const p = topicPane(r); if(PANES.includes(p)) navMem.pane[r.id] = p; else delete navMem.pane[r.id]; }
  if(JSON.stringify(navMem) !== before) navSave();
}

/* what "←" on a topic page says for the page it was entered from (null: the topic list of its tab) */
function originOf(r, hash){
  switch(r.view){
    case "prehlad":    return {hash, label:"Prehľad"};
    case "temy":       return {hash, label:TAB_LABEL[r.tab] || "Témy"};
    case "kalendar":   return {hash, label:r.pane === "s" ? "Stav plánu" : r.notes ? "Poznámky" : "Kalendár"};
    case "nastroje":   return {hash, label:r.tool && TOOLS[r.tool] ? TOOLS[r.tool].name : "Nástroje"};
    case "nastavenia": return {hash, label:"Nastavenia"};
    case "pokrok":     return {hash, label:"Pokrok"};
    case "prijat":     return {hash, label:"Počítač a telefón"};
    case "uc":         return {hash, label:`Učenie · ${shortName(BY_ID[r.id])}`};
    case "cvic":       return {hash, label:"Precvičovanie"};
    default:           return null;
  }
}
/* where the open topic's "←" and Esc go */
function topicBack(id){
  return ui.from || {hash:`#/temy/${tabOf(BY_ID[id])}`, label:TAB_LABEL[tabOf(BY_ID[id])]};
}
/* back to an origin: to its own history entry when there is one, so that "forward" leads here again */
function backEntry(hash){
  for(let i = navCur - 1; i >= 0; i--) if(navStack[i].hash === hash) return i;
  return -1;
}
action("nav-back", (el, e) => {
  if(e.metaKey || e.ctrlKey || e.shiftKey) return;   /* opens in another tab or window */
  const i = backEntry(el.getAttribute("href"));
  if(i < 0){ navBack = true; return; }
  e.preventDefault();
  navGo(i);
});
function goBack(hash){
  const i = backEntry(hash);
  if(i >= 0) navGo(i); else { navBack = true; go(hash); }
}

/* ---------- one step back / forward: the arrows in the top bar ----------
   Exactly the pages in the order they were opened, the tabs of a topic included (the person, 2026-12-22). */
const PANE_LABEL = {teoria:"Teória", precvic:"Precvičovanie", poznamky:"Poznámky"};
function navEntry(r, hash){
  if(r.view === "tema"){
    const p = PANE_LABEL[topicPane(r)];
    return {hash, label:shortName(BY_ID[r.id]) + (p ? ` · ${p}` : "")};
  }
  const o = originOf(r, hash);
  return {hash, label:o ? o.label : "Prehľad"};
}
function navGo(i){
  if(Date.now() - navGoing < 500) return;   /* the step before has not arrived yet */
  navGoing = Date.now();
  history.go(i - navCur);
}
function navStep(dir){ if(navStack[navCur + dir]) navGo(navCur + dir); }
action("step-back", () => navStep(-1));
action("step-fwd", () => navStep(1));
function drawSteps(){
  try{ sessionStorage.setItem("maturita-steps", JSON.stringify(navStack)); }catch(e){}
  for(const [id, dir, word] of [["#stepBack", -1, "Späť"], ["#stepFwd", 1, "Dopredu"]]){
    const b = $(id), to = navStack[navCur + dir];
    b.disabled = !to;
    b.title = to ? `${word}: ${to.label}` : word;
    b.setAttribute("aria-label", b.title);
  }
}
/* the entry now shown: known (back / forward / reload) or a new one, which drops what was ahead */
function navArrive(from){
  const st = history.state;
  navGoing = 0;
  if(st && typeof st.nav === "number" && navStack[st.nav]) navCur = st.nav;
  else {
    navCur = navStack.length ? navCur + 1 : 0;
    navStack.length = navCur;
    navStack.push(navEntry(ui.route, location.hash || "#/"));
    history.replaceState({nav:navCur, from}, "");
  }
  drawSteps();
}
/* start of the app: after a reload the history goes on where it was */
function navStart(){
  const st = history.state;
  try{ navStack = JSON.parse(sessionStorage.getItem("maturita-steps")) || []; }catch(e){ navStack = []; }
  if(!(st && navStack[st.nav])){ navStack = []; history.replaceState(null, ""); }
  else if(ui.route.view === "tema") ui.from = st.from || null;
  navArrive(null);
}

function render(){
  ensurePlan();
  planSyncDone();
  lvLogSync();
  const r = ui.route;
  const v = VIEWS[r.view];
  $$(".appbar [data-nav]").forEach(a => a.toggleAttribute("aria-current", a.dataset.nav === r.view || (r.view === "tema" && a.dataset.nav === "temy")));
  document.body.dataset.view = r.view;
  document.title = (v.title ? v.title(r) + " · " : "") + "Maturita z matematiky";
  v.render($("#view"));
  navKeep();
  renderMiniClock();
  phoneChrome();
}

/* re-draw whatever is on screen after a data change; views may do it more surgically */
function refresh(what){
  ensurePlan();
  planSyncDone();
  lvLogSync();
  const v = VIEWS[ui.route.view];
  if(v.refresh) v.refresh(what); else v.render($("#view"));
  renderMiniClock();
  phoneChrome();
  sheetRefresh();
}

window.addEventListener("hashchange", e => {
  const oldHash = new URL(e.oldURL).hash || "#/";
  scrollMem[oldHash] = window.scrollY;
  const prev = ui.route;
  if(prev.view === "tema" && ui.editing) finishEditing(true);
  ui.route = parseRoute();
  if(prev.view === "tema" && ui.testEdit && ui.route.view !== "tema") finishTest(true);   /* another topic: its render closes it */
  /* an entry seen before (browser back / forward) carries where its topic was entered from */
  const st = history.state, seen = !!st && typeof st.nav === "number";
  if(ui.route.view === "tema"){
    if(seen) ui.from = st.from || null;
    else if(prev.view !== "tema" && !(prev.view === "nastroje" && prev.tool && tp.from && tp.from.startsWith("#/tema/"))){
      ui.from = originOf(prev, oldHash);
      /* from the plan: ‹ › walk the topics in the plan's order */
      if(prev.view === "kalendar" && !prev.notes && prev.pane !== "s"){
        const ids = [...new Set(PLAN_ITEMS.map(x => x.id).filter(i => BY_ID[i]))];
        if(ids.includes(ui.route.id)){ ui.seq = ids; ui.seqLabel = "z plánu"; }
      }
    }
  }
  navArrive(ui.route.view === "tema" ? ui.from : null);
  const restore = seen || navBack;
  navBack = false;
  closePalette();
  closeSheet();
  navRestoring = restore;
  render();
  navRestoring = false;
  const key = location.hash || "#/";
  if((restore || ui.route.view === "temy") && scrollMem[key] != null){
    const y = scrollMem[key];
    window.scrollTo(0, y);
    setTimeout(() => window.scrollTo(0, y), 0);   /* after pages that scroll themselves (theory) and late heights */
  }
  else if(!(ui.route.view === "tema" && (ui.route.note || ui.route.test || ui.testEdit || ui.editing)) && !(ui.route.view === "kalendar" && ui.route.entry)) window.scrollTo(0, 0);
});

/* ---------- another tab (or window) saved ---------- */
let remotePending = false;
window.addEventListener("storage", e => {
  if(e.key !== KEY || !e.newValue) return;
  let incoming;
  try{ incoming = migrate(JSON.parse(e.newValue)); }catch(err){ return; }
  takeRemote(incoming);
});
/* fold another copy into ours and redraw if anything changed */
function takeRemote(incoming){
  const before = JSON.stringify(state);
  state = mergeStates(state, incoming);
  if(JSON.stringify(state) === before) return;
  if(ui.editing && !findNote(ui.editing.t, ui.editing.n)) ui.editing = null;
  if(ui.testEdit && !findTest(ui.testEdit.t, ui.testEdit.x)) ui.testEdit = null;
  if(cal.edit && cal.edit.startsWith("cn|e|") && !findLog(cal.edit.split("|")[2])) cal.edit = null;
  /* don't yank the text box out from under someone typing — redraw once they leave it */
  if(isTyping()) remotePending = true; else refresh("remote");
}
function isTyping(){
  const a = document.activeElement;
  return !!(a && a.closest && a.closest("#view") && a.matches("input, textarea"));
}
document.addEventListener("focusout", () => setTimeout(() => {
  if(remotePending && !isTyping()){ remotePending = false; refresh("remote"); }
}, 0));

/* ---------- toast with optional undo ---------- */
let toastTimer = null, toastUndo = null;
function toast(msg, undo){
  const t = $("#toast");
  toastUndo = undo || null;
  t.innerHTML = `<span>${esc(msg)}</span>${undo ? `<button data-act="toast-undo">Späť</button>` : ""}`;
  t.hidden = false;
  t.classList.remove("show"); void t.offsetWidth; t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, undo ? 7000 : 2800);
}
function hideToast(){ const t = $("#toast"); t.classList.remove("show"); t.hidden = true; toastUndo = null; }
action("toast-undo", () => { const u = toastUndo; hideToast(); if(u) u(); });

/* briefly highlight an element that navigation just landed on */
function flashEl(el){
  if(!el) return;
  el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash");
}

/* ---------- level buttons, shared by every view ---------- */
/* a topic's button sets all its subtopics at once — undoable when they differed */
action("lv", el => {
  const id = el.dataset.id, v = Number(el.dataset.v);
  if(allSubsAt(id, v)){ $$(".row.open").forEach(r => r.classList.remove("open")); return; }
  const before = setLevel(id, v);
  save();
  refresh("level");
  if(new Set(Object.values(before)).size > 1)
    toast(`Všetky podtémy (${Object.keys(before).length}) nastavené na „${LV[v].label}“.`, () => {
      restoreLevels(id, before); save(); refresh("level");
    });
});
/* move a topic to / from Nerelevantné */
action("rel", el => {
  const id = el.dataset.id, off = !isOff(id);
  const x = BY_ID[id];
  setOff(id, off);
  save();
  refresh("rel");
  toast(off ? `„${shortName(x)}“ presunuté do Nerelevantné — nepočíta sa do odhadu.` : `„${shortName(x)}“ vrátené ${TAB_INTO[x.t]}.`, () => {
    setOff(id, !off); save(); refresh("rel");
  });
});
action("slv", el => {
  const id = el.dataset.id, k = el.dataset.k, v = Number(el.dataset.v);
  ui.subSel = k;
  if(subLv(id, k) === v) return;
  setSubLevel(id, k, v);
  save();
  refresh("level");
});

/* ---------- shared bits of markup ---------- */
const LV_CLASS = v => `l${v}`;

function levelSeg(id){
  const v = lv(id);
  const x = BY_ID[id];
  return `<div class="seg" role="group" aria-label="Úroveň: ${esc(x.n)}">${LV.map(l =>
    `<button class="b${l.k}" data-act="lv" data-id="${id}" data-v="${l.k}" aria-pressed="${v === l.k}" title="${l.desc} — nastaví všetky podtémy">${l.label}</button>`
  ).join("")}</div>`;
}
function subSeg(tid, k, name){
  const v = subLv(tid, k);
  return `<div class="seg" role="group" aria-label="Úroveň: ${esc(name)}">${LV.map(l =>
    `<button class="b${l.k}" data-act="slv" data-id="${tid}" data-k="${k}" data-v="${l.k}" aria-pressed="${v === l.k}" title="${l.desc} (kláves ${l.k})">${l.label}</button>`
  ).join("")}</div>`;
}
/* one small cell per subtopic, coloured by its level */
function subMeter(id){
  const subs = subsOf(id);
  return `<span class="submeter">${subs.map(x => {
    const v = subLv(id, x.k);
    return `<i class="l${v}" title="${esc(x.n)}: ${LV[v].label}"></i>`;
  }).join("")}</span>`;
}

/* a topic (and optionally one of its notes) as a clickable chip */
function linkChip(link, opts = {}){
  const x = BY_ID[link.t];
  if(!x) return "";
  const n = link.n ? findNote(link.t, link.n) : null;
  const href = `#/tema/${link.t}${n ? "/n/" + n.id : ""}`;
  const rm = opts.remove ? `<button class="chip-x" data-act="${opts.remove}" data-t="${link.t}" data-n="${link.n || ""}" ${opts.data || ""} aria-label="Odobrať">×</button>` : "";
  return `<span class="chip ${LV_CLASS(lv(link.t))}"><a href="${href}" title="${esc(x.n)}"><i class="dot l${lv(link.t)}"></i>${esc(shortName(x))}${n ? `<span class="chip-note">✎ ${esc(noteTitle(n))}</span>` : ""}</a>${rm}</span>`;
}
