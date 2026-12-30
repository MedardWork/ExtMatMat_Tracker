/* ============================================================
   PHONE SHELL — the frame of the phone app (up to 760 px, isPhone() in js/mobile.js)
   bottom bar     Dnes · Témy · Učiť sa · Kalendár · Pokrok; "Učiť sa" opens the sheet with everything one does with a
                  free quarter of an hour. Nástroje, Nastavenia and the theme are behind ☰ in the top bar.
   sheet          openSheet(draw, {cls, live}): a panel sliding up from the bottom. draw() returns its HTML; a live sheet
                  is drawn again by refresh(). Closes by ×, a tap beside it, a pull down, Esc or a change of page.
   phoneNow()     what to study now: the running or next maths block of the plan, else the next plan item, else the last topic
   timer bar      the running stopwatch of a past task (js/ecspeed.js), on every page
   Home is js/phone/home.js, the full-screen theory and practice js/phone/learn.js, styles css/phone.css.
   ============================================================ */

/* ---------- top bar, timer bar: after every render / refresh ---------- */
function phoneChrome(){
  const el = $("#barTitle"), r = ui.route;
  if(!el) return;
  const o = originOf(r, "");
  el.textContent = r.view === "tema" ? areaName(BY_ID[r.id]) : r.view === "prehlad" ? "Dnes" : r.view === "kalendar" ? "Kalendár" : r.view === "temy" ? "Témy" : o ? o.label : "";
  timerBar();
}
function timerBar(){
  const el = $("#ecTimerBar");
  if(!el) return;
  el.hidden = !ecTimer;
  document.body.classList.toggle("has-timer", !!ecTimer);
  if(!ecTimer){ el.innerHTML = ""; return; }
  const [y, q] = ecTimer.k.split("/"), url = ecTaskUrl(+y, +q);
  el.innerHTML = `<span class="ect-clock">${clockTxt((Date.now() - ecTimer.at0) / 1000)}</span>
    ${url ? `<a href="${esc(url)}" target="_blank" rel="noopener">${y} · úloha ${q} ↗</a>` : `<span>${y} · úloha ${q}</span>`}
    <span class="ect-res" role="group" aria-label="Ako dopadla úloha">${TASK_RES.map(r =>
      `<button class="tr-${r}" data-act="ecr-stop" data-r="${r}" aria-label="${TASK_MARK[r][1]}: zastaviť a zapísať">${TASK_MARK[r][0]}</button>`).join("")}</span>
    <button class="ect-no" data-act="ecr-cancel" aria-label="Zrušiť stopky bez zápisu">×</button>`;
}

/* ---------- the sheet ---------- */
let sheet = null;   /* {draw, live, back} while open */

function openSheet(draw, opts = {}){
  const root = $("#sheet"), was = sheet;
  sheet = {draw, live:!!opts.live, back:was ? was.back : document.activeElement, onClose:opts.onClose};
  root.innerHTML = `<div class="sheet ${opts.cls || ""}" role="dialog" aria-modal="true" aria-label="${esc(opts.title || "")}" tabindex="-1">
    <div class="sheet-grab" aria-hidden="true"></div>
    <div class="sheet-top"><h2>${esc(opts.title || "")}</h2><button class="sheet-x" data-act="sheet-close" aria-label="Zavrieť">×</button></div>
    <div class="sheet-body">${draw()}</div></div>`;
  root.hidden = false;
  document.body.classList.add("sheet-open");
  $(".sheet", root).focus({preventScroll:true});
}
function closeSheet(){
  if(!sheet) return;
  const s = sheet, root = $("#sheet");
  sheet = null;
  if(s.onClose) s.onClose();
  root.hidden = true;
  root.innerHTML = "";
  document.body.classList.remove("sheet-open");
  if(s.back && s.back.isConnected && s.back.focus) s.back.focus({preventScroll:true});
}
function sheetRefresh(){
  if(!sheet || !sheet.live) return;
  const b = $("#sheet .sheet-body");
  if(b) b.innerHTML = sheet.draw();
}
action("sheet-close", closeSheet);
document.addEventListener("keydown", e => {
  if(e.key === "Escape" && sheet && !pal){ e.preventDefault(); e.stopPropagation(); closeSheet(); }
}, true);
if($("#sheet")){   /* not there in dev/logic-check.js */
  const root = $("#sheet");
  root.addEventListener("mousedown", e => { if(e.target.closest(".qn-keys button")) e.preventDefault(); });   /* a symbol key leaves the phone's keyboard up */
  root.addEventListener("click", e => { if(e.target === root) closeSheet(); });
  /* pull down to close: from the handle and title anywhere, from the body only when it is scrolled to its top */
  let g = null;
  root.addEventListener("touchstart", e => {
    const p = e.touches[0], sh = $(".sheet", root), body = e.target.closest(".sheet-body");
    g = sh && e.touches.length === 1 && (!body || body.scrollTop <= 0) && !e.target.closest("textarea, input, select") ? {y:p.clientY, x:p.clientX, sh, d:0, on:!body} : null;
  }, {passive:true});
  root.addEventListener("touchmove", e => {
    if(!g) return;
    const d = e.touches[0].clientY - g.y, dx = Math.abs(e.touches[0].clientX - g.x);
    if(!g.on){ if(d < -4 || dx > Math.abs(d)){ g = null; return; } if(d > 12) g.on = true; else return; }
    g.d = Math.max(0, d);
    g.sh.style.transition = "none";
    g.sh.style.transform = `translateY(${g.d}px)`;
    e.preventDefault();
  }, {passive:false});
  root.addEventListener("touchend", () => {
    if(!g) return;
    const {sh, d} = g;
    g = null;
    if(d > 90){ closeSheet(); return; }
    sh.style.transition = ""; sh.style.transform = "";
  });
}

/* ---------- icons and rows shared by the sheets and the home page ---------- */
const PH_ICON = {
  book:`<path d="M12 6.5C10 5 7 4.500 4 5v13c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500z"/><path d="M12 6.500V19.500"/>`,
  pen:`<path d="M4 20l1-4.500L16 4.500a2 2 0 0 1 3 0l.5.500a2 2 0 0 1 0 3L8.500 19z"/><path d="M14 6.500l3.500 3.500"/>`,
  check:`<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 12.500l3 3 5-6.500"/>`,
  clock:`<circle cx="12" cy="13" r="7.500"/><path d="M12 9v4l2.500 2M10 2.500h4"/>`,
  mix:`<path d="M4 7h3c5 0 5 10 10 10h3M4 17h3c5 0 5-10 10-10h3M17.500 4.500L20 7l-2.500 2.500M17.500 14.500L20 17l-2.500 2.500"/>`,
  find:`<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>`,
  tools:`<path d="M4 20V5M4 20h16"/><path d="M6 17c3-9 5-9 7-2s4 3 6-9"/>`,
  gear:`<circle cx="12" cy="12" r="3.200"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M5.600 18.400l2.100-2.100M16.300 7.700l2.100-2.100"/>`,
  moon:`<path d="M20 14.500A8 8 0 0 1 9.500 4a8 8 0 1 0 10.500 10.500z"/>`,
  plan:`<rect x="4" y="5" width="16" height="15" rx="1.500"/><path d="M4 9.500h16M9 3v4M15 3v4M8 14l2.500 2.500L16 12"/>`,
  sync:`<path d="M4 9V4.500h4.500M15.500 4.500H20V9M20 15v4.500h-4.500M8.500 19.500H4V15"/><path d="M8 12h8"/>`,
  copy:`<rect x="8" y="8" width="12" height="12" rx="1.500"/><path d="M16 8V4.500H4.500V16H8"/>`,
  day:`<path d="M6 3.500h9l4 4V20.500H6z"/><path d="M9 11h7M9 14.500h7M9 7.500h3"/>`
};
const phIcon = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${PH_ICON[k]}</svg>`;
/* attrs = "href=…" (a link) or data-act … (a button) */
function phRow(icon, name, sub, attrs, cls = ""){
  const tag = /^href=/.test(attrs) ? "a" : "button";
  return `<${tag} class="ph-row ${cls}" ${attrs}><i>${phIcon(icon)}</i><span><b>${name}</b>${sub ? `<em>${sub}</em>` : ""}</span></${tag}>`;
}

/* ---------- what to study now ---------- */
const hmMin = s => { const [h, m] = String(s).split(":").map(Number); return h * 60 + (m || 0); };
/* a day's rows of the plan that are maths: blocks with a topic, reviews, tests, reserves */
const mathSlots = d => PLAN_NONE || !PLAN_SLOTS[d] ? [] : groupSlots(PLAN_SLOTS[d]).filter(s => s.it || ["math", "rev", "test"].includes(s.k));
/* {id, item, slot, d, kind: "now" | "next" | "left" | "plan" | "last"}; id = null when the block holds no topic (a full test) */
function phoneNow(){
  const t = todayIso(), n = new Date(), m = n.getHours() * 60 + n.getMinutes();
  const nextItem = () => PLAN_NONE ? null : PLAN_ITEMS.find(x => !isPlanTest(x) && planStatus(x) !== 2 && planItemIn(x) && planTopicOf(x)) || null;
  const of = (slot, d, kind) => {
    const item = slot.it || (slot.k === "test" ? null : nextItem());
    return {id:item ? planTopicOf(item) : null, item, slot, d, kind};
  };
  const today = mathSlots(t), cur = today.find(s => hmMin(s.t) > m);
  if(cur) return of(cur, t, hmMin(cur.f) <= m ? "now" : "next");
  const left = today.find(s => s.it && !isPlanTest(s.it) && planStatus(s.it) !== 2);
  if(left) return of(left, t, "left");
  if(!PLAN_NONE) for(let i = 1; i < 15; i++){ const d = addDays(t, i), s = mathSlots(d)[0]; if(s) return of(s, d, "plan"); }
  const it = nextItem();
  if(it) return {id:planTopicOf(it), item:it, slot:null, d:null, kind:"plan"};
  const last = navMem.deck.last || (state.recent || [])[0];
  return {id:BY_ID[last] ? last : T.find(x => hasTheory(x.id) && lv(x.id) < 3 && topicIn(x.id) && !isOff(x.id))?.id || "a1", item:null, slot:null, d:null, kind:"last"};
}
/* where the theory of a topic goes on: {k: subtopic key, n: its name, i, of, started} */
function learnAt(id){
  const subs = subsOf(id).filter(x => !x.own), left = String(navMem.deck[id] || "").split(":")[0] || navMem.sub[id];
  let i = subs.findIndex(x => x.k === left);
  const started = i >= 0;
  if(i < 0) i = Math.max(0, subs.findIndex(x => subIn(id, x.k) && subLv(id, x.k) < 3));
  return {k:subs[i].k, n:subs[i].n, i, of:subs.length, started};
}
/* a past task worth trying now: of a topic already studied, not tried yet, the newest years first; null = none left */
let pastPick = null;
function pickPast(){
  const list = [];
  for(const x of T) if(x.t === "a" && !isOff(x.id) && lv(x.id) >= 2) for(const p of ecTasksOf(x.id))
    if(p.main === x.id && ecTaskUrl(p.y, p.q) && !ecRunsOf(ecRunKey(p.y, p.q)).length && (!pastPick || pastPick.k !== ecRunKey(p.y, p.q))) list.push({id:x.id, p, k:ecRunKey(p.y, p.q)});
  if(!list.length) return null;
  list.sort((a, b) => b.p.y - a.p.y);
  return list[Math.floor(Math.random() * Math.min(12, list.length))];
}

/* ---------- "Učiť sa" ---------- */
action("learn-open", () => { pastPick = pickPast(); openSheet(learnSheet, {title:"Čo ideš robiť?", cls:"learn", live:true}); });
function learnSheet(){
  const w = phoneNow(), last = navMem.deck.last, ids = [];
  const add = id => { if(id && BY_ID[id] && hasTheory(id) && !ids.includes(id)) ids.push(id); };
  add(w.id); add(last);
  const learn = ids.slice(0, 2).map((id, n) => {
    const a = learnAt(id);
    return phRow("book", esc(shortName(BY_ID[id])), `${a.started ? "pokračovať" : "začať"}: ${esc(a.n)} (${a.i + 1}/${a.of})`, `href="#/uc/${id}/${a.k}"`, n ? "" : "main");
  }).join("");
  const p = pastPick;
  return `<div class="ph-rows">
    ${learn}
    ${ids[0] ? phRow("check", "Precvičiť túto tému", `príklady: ${esc(shortName(BY_ID[ids[0]]))}`, `href="#/cvic/${ids[0]}"`) : ""}
    ${phRow("mix", "Miešaná desiatka", "príklady z tém, ktoré treba zopakovať", `href="#/cvic/mix"`)}
    ${p ? phRow("clock", "Úloha z maturity na čas", `${p.p.y} · úloha ${p.p.q} · ${esc(shortName(BY_ID[p.id]))} · otvorí test a spustí stopky`,
      `href="${esc(ecTaskUrl(p.p.y, p.p.q))}" target="_blank" rel="noopener" data-act="past-timed" data-k="${p.k}" data-id="${p.id}"`) : ""}
    ${phRow("pen", "Napísať poznámku", w.id ? `k téme ${esc(shortName(BY_ID[w.id]))} alebo k inej` : "k ľubovoľnej téme", `data-act="note-quick"${w.id ? ` data-id="${w.id}"` : ""}`)}
    ${phRow("find", "Vybrať inú tému", "hľadanie v témach a poznámkach", `data-act="sheet-find"`)}
  </div>`;
}
action("past-timed", el => {
  ecTimer = {k:el.dataset.k, t:el.dataset.id, at0:Date.now()};
  ecTimerSave();
  setTimeout(closeSheet);   /* after the click: a link taken out of the page would not open */
});
action("sheet-find", () => { closeSheet(); openPalette(); });

/* ---------- ☰ ---------- */
action("menu-open", () => openSheet(() => {
  const dark = currentTheme() === "dark";
  return `<div class="ph-rows">
    ${phRow("tools", "Nástroje", "grafy, trojuholník, kružnica, kocka a ďalšie", `href="#/nastroje"`)}
    ${phRow("plan", "Stav plánu", "rozsah, tempo, predpoveď, míľniky, zmena plánu", `href="#/kalendar/s"`)}
    ${phRow("day", "Poznámky po dňoch", "denník: čo si v ktorý deň robil", `href="${calHash("t", todayIso(), true)}"`)}
    ${phRow("copy", "Stav pre sedenie", "skopíruje krátky stav pre AI", `data-act="menu-ses"`)}
    ${canSync() ? phRow("sync", "Zosúladiť s počítačom", "naskenovať kód z počítača", `data-act="scan-open"`) : ""}
    ${phRow("moon", dark ? "Svetlý vzhľad" : "Tmavý vzhľad", "", `data-act="theme"`)}
    ${phRow("gear", "Nastavenia", "záloha, vloženie postupu, zdroje", `href="#/nastavenia"`)}
  </div>`;
}, {title:"Viac", live:true}));
action("menu-ses", async () => {
  const txt = sessionStatusText();
  try{ await navigator.clipboard.writeText(txt); closeSheet(); toast("Stav pre sedenie je v schránke."); }
  catch(e){ openSheet(() => `<textarea class="ses-out" readonly rows="14">${esc(txt)}</textarea>`, {title:"Skopíruj tento text"}); const t = $(".ses-out"); t.focus(); t.select(); }
});

/* ---------- levels of one topic: the whole topic at once, or each subtopic; what it is about; leave it out ---------- */
action("lv-sheet", el => openLevelSheet(el.dataset.id));
function openLevelSheet(id){
  openSheet(() => {
    const x = BY_ID[id], d = DESC[id], subs = subsOf(id);
    return `<div class="lv-all">${levelSeg(id)}</div>
      ${d ? `<details class="lv-desc"><summary>O čom to je</summary><p>${esc(d[0])}</p><p><b>Typická úloha:</b> ${esc(d[1])}</p></details>` : ""}
      <h3>Podľa podtém</h3>
      <div class="lv-subs">${subs.map(s => `<div class="lv-sub${subIn(id, s.k) ? "" : " ec-out"}"><span>${esc(s.n)}</span>${subSeg(id, s.k, s.n)}</div>`).join("")}</div>
      <div class="lv-acts">
        <button class="btn ghost" data-act="note-quick" data-id="${id}">+ Poznámka</button>
        <button class="btn ghost" data-act="rel" data-id="${id}">${isOff(id) ? "↩ Vrátiť medzi témy" : "⊘ Nebude na teste"}</button>
      </div>`;
  }, {title:shortName(BY_ID[id]), cls:"levels", live:true});
}

/* ---------- a quick note: topic, subtopic, text; saved as an ordinary note of the topic ---------- */
let qn = null;   /* {id, sub, title, body} */
action("note-quick", el => openQuickNote(el.dataset.id || "", el.dataset.sub || ""));
function openQuickNote(id, sub = ""){
  qn = {id, sub, title:"", body:"", ...(qn && qn.id === id && (qn.title || qn.body) ? {title:qn.title, body:qn.body} : {})};
  openSheet(quickNoteHtml, {title:"Nová poznámka", cls:"qnote"});
  const ta = $("#qnBody");
  if(ta && id) ta.focus();
}
function quickNoteHtml(){
  const x = BY_ID[qn.id];
  return `<button class="qn-topic" data-act="qn-topic">${x ? `<i class="dot l${lv(qn.id)}"></i>${esc(shortName(x))}` : "Vyber tému"}<span>zmeniť</span></button>
    ${x ? `<select data-in="qn-sub" aria-label="Podtéma"><option value="">k celej téme</option>${subsOf(qn.id).map(s => `<option value="${s.k}"${s.k === qn.sub ? " selected" : ""}>${esc(s.n)}</option>`).join("")}</select>` : ""}
    <input type="text" data-in="qn-title" value="${esc(qn.title)}" placeholder="Nadpis (nepovinný)" aria-label="Nadpis" maxlength="160">
    <textarea id="qnBody" data-in="qn-body" rows="6" placeholder="Čo si chceš zapamätať? Vzorce píš medzi $…$" aria-label="Text poznámky">${esc(qn.body)}</textarea>
    <div class="qn-keys" aria-label="Vložiť">${["$", "^", "√", "≤", "≥", "≠", "·", "→"].map(c => `<button data-act="qn-key" data-c="${esc(c)}">${c}</button>`).join("")}</div>
    <button class="btn qn-save" data-act="qn-save"${x ? "" : " disabled"}>Uložiť poznámku</button>`;
}
onInput("qn-sub", el => { qn.sub = el.value; });
onInput("qn-title", el => { qn.title = el.value; });
onInput("qn-body", el => { qn.body = el.value; });
action("qn-key", el => {
  const ta = $("#qnBody"), c = el.dataset.c;
  if(!ta) return;
  ta.setRangeText(c, ta.selectionStart, ta.selectionEnd, "end");
  qn.body = ta.value;
  ta.focus();
});
action("qn-topic", () => {
  const keep = qn;
  openPalette({pick:true, notes:false, title:"Poznámka k téme", onPick:l => { qn = {...keep, id:l.t, sub:keep.id === l.t ? keep.sub : ""}; openSheet(quickNoteHtml, {title:"Nová poznámka", cls:"qnote"}); }});
});
action("qn-save", () => {
  if(!qn || !BY_ID[qn.id]) return;
  const {id, sub, title, body} = qn;
  if(!title.trim() && !body.trim()){ toast("Najprv niečo napíš."); return; }
  const n = addNote(id, sub);
  updateNote(id, n.id, {title:title.trim(), body:body.trim()});
  save();
  qn = null;
  closeSheet();
  refresh("note");
  toast(`Poznámka uložená k téme ${shortName(BY_ID[id])}.`, () => { removeNote(id, n.id); save(); refresh("note"); });
});
