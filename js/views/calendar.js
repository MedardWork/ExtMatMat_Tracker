/* ============================================================
   KALENDÁR — the study plan (js/planmodel.js; "Stav plánu" here changes it) as a month / week calendar,
   and the study diary (notes per day and per topic) in the same place.
   Routes: #/kalendar[/m|t[/<iso>[/p]]]   m month, t week (the one containing <iso>);
                                          p = Poznámky (diary) instead of Témy (the plan)
           #/kalendar alone: the pane and view it was left on (navMem in js/core.js), the day last shown.
           #/dennik… (old links) land on the diary week of that entry.
   A topic's state is its level in the app (no separate ticks); a review counts as done once
   the diary has a note about its topic, or a scored topic test of it, from that week on; the plan's tests
   by the score typed into the day.
   Topic tests (js/state.js, written on the topic page) show on the day they were written, in both panes:
   their score in the month cells and day heads, in the diary next to their topic; "+ test" there starts one.
   Diary: state.log entries with k:"day" (note about a day) or k:"t" (note about one topic on a day,
   links[0].t); entries without k are old free entries and are shown on their day.
   ============================================================ */
const cal = {edit: null};    /* open note editor: "cn|day|<d>" · "cn|t|<d>|<topic>" · "cn|e|<entry id>" */

const addDays = (s, n) => { const d = dateOf(s); d.setDate(d.getDate() + n); return isoOf(d); };
const mondayOf = s => addDays(s, -((dateOf(s).getDay() + 6) % 7));
const calNum = x => (Math.round(x * 10) / 10).toString().replace(".", ",");
const skSed = n => { const r = Math.abs(n); return r === 1 ? "sedenie" : (r >= 2 && r <= 4 && Number.isInteger(r)) ? "sedenia" : "sedení"; };
const skBlocks = n => plural(n, "blok", "bloky", "blokov");
const WD_SHORT = ["Ne","Po","Ut","St","Št","Pi","So"];
const fmtD = s => { const d = dateOf(s); return `${d.getDate()}. ${d.getMonth()+1}.`; };
const fmtDW = s => `${WD_SHORT[dateOf(s).getDay()]} ${fmtD(s)}`;
const inPlan = s => s >= PLAN_START && s <= PLAN_END;
const planTestOn = s => PLAN_TESTS.find(t => t.d === s);
const planTestMax = id => (PLAN_TESTS.find(t => t.id === id) || {m:30}).m;
/* a track's name: the exam that names it (plan's exams), else the track itself; "" = the maturita */
const planTrackName = tr => { const e = PLAN_EXAMS.find(e => e.tr === tr); return e ? e.n : tr || "Maturita"; };
const isPlanTest = x => PLAN_TESTS.some(t => t.id === x.id);
const toMin = s => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };
const mdBold = s => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
const PLAN_DAY_LABEL = {prazdniny:"Prázdniny", volno:"Voľno", staze:"Stáž", test:"Test", precvic:"Bez testu", pred:"Pred maturitou"};
const calHash = (mode, d, notes) => `#/kalendar/${mode === "g" && !notes ? "m" : mode}/${d}${notes ? "/p" : ""}`;

/* the plan's tables (PLAN_SLOTS, PLAN_BY_DAY, PLAN_OVER …) come from compilePlan() in js/planmodel.js */
const planDaysOf = x => Object.keys(PLAN_BY_DAY).filter(d => PLAN_BY_DAY[d].some(p => p.it === x)).sort();

/* ---------- state of a plan item, from the app's own data ---------- */
/* 0 not started, 1 started, 2 done. A review (opak:<topic>) is done by a diary note about its topic, a scored
   test of it, or a note of its own (not a test's task) written in its week or later */
function planStatus(x){
  if(PLAN_REVIEW[x.id]) return reviewDates(x).length ? 2 : 0;
  if(isPlanTest(x)) return planScore(x.id) != null ? 2 : 0;
  const v = lv(x.id);
  return v >= 3 ? 2 : v >= 1 ? 1 : 0;
}
/* the days a review was done on: diary notes about its topic, scored tests of it, its own notes, from its week on */
function reviewDates(x){
  const w = PLAN_WEEKS.find(w => w.id === x.w), t = PLAN_REVIEW[x.id];
  return [
    ...state.log.filter(e => e.d >= w.from && e.links.some(l => l.t === t) && (e.text.trim() || !e.k)).map(e => e.d),
    ...testsOf(t).filter(y => y.d >= w.from && hasScore(t, y)).map(y => y.d),
    ...topicNotes(t).filter(n => isoOf(n.c) >= w.from && ((n.title || "").trim() || (n.body || "").trim())).map(n => isoOf(n.c))
  ];
}
const planScore = id => { const t = state.plan.tests[id]; return t && t.s != null ? t.s : null; };
const planTopicOf = x => PLAN_REVIEW[x.id] || (BY_ID[x.id] ? x.id : null);

/* when the plan wants an item finished: a test on its day; otherwise the last day the plan gives it, or,
   when part of it did not fit into its week (PLAN_OVER), the end of the next week, whose reserve the calendar
   sends the rest to (see the week head) */
function planEndOf(x){
  const test = PLAN_TESTS.find(p => p.id === x.id);
  if(test) return test.d;
  const days = planDaysOf(x);
  if(days.length && !(PLAN_OVER[x.w] || []).some(o => o.it === x)) return days[days.length - 1];
  const i = PLAN_WEEKS.findIndex(w => w.id === x.w);
  return (PLAN_WEEKS[i + 1] || {}).to || PLAN_END;
}
const planStartOf = x => planDaysOf(x)[0] || (PLAN_TESTS.find(p => p.id === x.id) || {}).d || PLAN_WEEKS.find(w => w.id === x.w).from;

/* pace. An item counts only when finished (a topic at "ide to" or better, a review noted, a test scored);
   "neviem" / "slabo" count nothing, and that rating says nothing about when you meant to study it.
   The plan wants an item finished once its end (planEndOf) is past: such items are expected (ex), and the
   unfinished ones are open (to finish first, in the plan's order). Items whose days are still running
   (today included) or still to come neither help nor hurt until you finish them: a finished one whose days
   have begun counts on both sides, one finished before its first day is a lead.
   With a track (string; "" = items without one, the maturita) only that track's items count. */
function planPace(tr){
  const t = todayIso();
  let ex = 0, done = 0;
  const open = [];
  for(const x of PLAN_ITEMS){
    if(!planItemIn(x) || (tr != null && x.tr !== tr)) continue;          /* out of the chosen scope (js/ec.js): neither helps nor hurts */
    const fin = planStatus(x) === 2;
    if(fin) done += x.s;
    if(planEndOf(x) < t){ ex += x.s; if(!fin) open.push(x); }
    else if(fin && planStartOf(x) <= t) ex += x.s;
  }
  return {ex, done, delta: done - ex, open};
}

/* ---------- measured pace: finish dates, rate, forecast, cut line ----------
   state.plan.doneAt[itemId] = {d, at}: the day the item was first finished. planSyncDone (render / refresh) sets it
   the first time planStatus gives 2 and clears it (d null) when the item drops below 2. The day comes from the data,
   not from when the app noticed (a zápis or a merge brings older work): a topic its latest subtopic rating, a review
   its first note / diary entry / test from its week on, a plan test its day; never later than today. */
function planDoneDay(x){
  let d = null;
  if(PLAN_REVIEW[x.id]) d = reviewDates(x).sort()[0];
  else if(isPlanTest(x)) d = PLAN_TESTS.find(p => p.id === x.id).d;
  else { const at = Math.max(0, ...scopeSubs(x.id).map(s => state.slvAt[`${x.id}/${s.k}`] || 0)); d = at ? isoOf(at) : null; }
  const t = todayIso();
  return !d || d > t ? t : d;
}
const planDoneAt = id => { const x = state.plan.doneAt[id]; return x && x.d || null; };
function planSyncDone(){
  if(PLAN_NONE) return;
  const m = state.plan.doneAt, now = Date.now();
  let changed = false;
  for(const x of PLAN_ITEMS){
    const fin = planStatus(x) === 2, has = !!planDoneAt(x.id);
    if(fin && !has){ m[x.id] = {d:planDoneDay(x), at:now}; changed = true; }
    else if(!fin && has){ m[x.id] = {d:null, at:now}; changed = true; }
  }
  if(changed) saveSoon();
}

const PLAN_RATE_DAYS = 21;
/* the last day for a track's new material: the end of the last week holding one of its topics (else any item of it) */
function planTrackEnd(tr){
  const its = PLAN_ITEMS.filter(x => x.tr === tr && !isPlanTest(x));
  const top = its.filter(x => itemKind(x) === "top"), pick = top.length ? top : its;
  const ws = pick.map(x => PLAN_WEEKS.find(w => w.id === x.w).to).sort();
  return ws[ws.length - 1] || PLAN_END;
}
/* by when an item must be done for the forecast: a test on its day, anything else by its track's end */
const planDeadline = (x, ends) => isPlanTest(x) ? PLAN_TESTS.find(p => p.id === x.id).d : ends[x.tr];

/* walk the unfinished items in scope in the plan's order at a rate (sessions a week): the day each one would be
   finished, and those that would miss their deadline ("pod čiarou"; tests have a fixed day and are never cut) */
function planForecast(rate, ends){
  const t = todayIso(), items = [], cut = [], fin = {};
  let cum = 0;
  for(const x of PLAN_ITEMS){
    if(planStatus(x) === 2 || !planItemIn(x)) continue;
    cum += x.s;
    const at = rate > 0 ? addDays(t, Math.max(1, Math.ceil(cum / rate * 7)) - 1) : null;
    items.push({x, at});
    if(isPlanTest(x)) continue;
    if(!at || at > planDeadline(x, ends)) cut.push(x);
    if(at && (!fin[x.tr] || at > fin[x.tr])) fin[x.tr] = at;
  }
  return {rate, items, cut, fin};
}

/* everything about the measured pace in one object; also what "Stav pre sedenie" (the tutor's status) reads.
   rate: sessions of items finished in the last 21 days (fewer when the plan is younger, at least a week) per week,
   in total and per track (rates[""] = the maturita). need: the slowest rate at which the forecast meets every deadline
   (the largest "sessions up to an item in plan order ÷ weeks to its deadline"), in total and per track. min7 / min21 / minWeek: minutes
   from the diary (log entries with m, from the zápis), null when no entry has minutes. null before the plan starts. */
function planMeasured(){
  const t = todayIso();
  if(PLAN_NONE || t < PLAN_START) return null;
  const days = Math.max(7, Math.min(PLAN_RATE_DAYS, dayDiff(PLAN_START, t) + 1)), from = addDays(t, 1 - days), wk = days / 7;
  const tracks = ["", ...PLAN_TRACKS];
  const ends = Object.fromEntries(tracks.map(tr => [tr, planTrackEnd(tr)]));
  const recent = PLAN_ITEMS.filter(x => planStatus(x) === 2 && (planDoneAt(x.id) || "") >= from);
  const rateOf = tr => recent.filter(x => tr == null || x.tr === tr).reduce((a, x) => a + x.s, 0) / wk;
  const left = PLAN_ITEMS.filter(x => planStatus(x) !== 2 && planItemIn(x));
  /* the same walk as planForecast (plan order, tests take time but are never cut), so at a rate >= need nothing falls
     under the line and below it something does. Not by deadline first: the plan interleaves tracks, so a later exam's
     items take time before the maturita's last ones (a deadline-first sum said 9,3 while 9,5 still missed 21. 2.) */
  const needOf = tr => {
    let cum = 0, need = 0;
    for(const x of left){
      if(tr != null && x.tr !== tr) continue;
      cum += x.s;
      if(isPlanTest(x)) continue;
      const w = (dayDiff(t, planDeadline(x, ends)) + 1) / 7;
      need = Math.max(need, w > 0 ? cum / w : Infinity);
    }
    return need;
  };
  const hasMin = state.log.some(e => +e.m > 0);
  const minIn = n => state.log.filter(e => e.d > addDays(t, -n) && e.d <= t && +e.m > 0).reduce((a, e) => a + +e.m, 0);
  const rate = rateOf();
  return {from, days, rate, need:needOf(), ends,
    rates:Object.fromEntries(tracks.map(tr => [tr, rateOf(tr)])), needs:Object.fromEntries(tracks.map(tr => [tr, needOf(tr)])),
    left:left.reduce((a, x) => a + x.s, 0), recent,
    min7:hasMin ? minIn(7) : null, min21:hasMin ? minIn(days) : null, minWeek:hasMin ? minIn(days) / wk : null,
    fc:planForecast(rate, ends)};
}
const rateTxt = r => r === Infinity ? "∞" : calNum(r);
/* the measured pace as plain text, for the AI (planAiText) and the tutor's status; full adds the forecast by weeks */
function planMeasuredText(m = planMeasured(), full){
  if(!m) return "";
  const tr = PLAN_TRACKS.length ? ["", ...PLAN_TRACKS] : null;
  const per = (o, f) => tr ? ` (${tr.map(k => `${planTrackName(k)} ${f(o[k])}`).join(", ")})` : "";
  const L = [];
  L.push(`Namerané tempo: ${calNum(m.rate)} ${skSed(m.rate)} za týždeň (hotové položky za posledných ${m.days} dní, od ${fmtD(m.from)})${per(m.rates, calNum)}.`);
  if(m.minWeek != null) L.push(`Čas z denníka: ${m.min7} min za 7 dní, ${m.min21} min za ${m.days} dní (≈ ${Math.round(m.minWeek)} min za týždeň).`);
  L.push(`Potrebné tempo: ${rateTxt(m.need)} za týždeň, aby sa stihlo všetko v rozsahu (${calNum(m.left)} ${skSed(m.left)})${per(m.needs, rateTxt)}. Nové témy má plán hotové do: ${tr ? tr.map(k => `${planTrackName(k)} ${fmtD(m.ends[k])}`).join(", ") : fmtD(m.ends[""])}`);
  const fc = m.fc;
  if(!fc.rate) L.push("Predpoveď: za posledné týždne nie je nič hotové, nedá sa odhadnúť.");
  else {
    L.push(`Predpoveď pri tomto tempe: ${Object.keys(fc.fin).map(k => `${tr ? planTrackName(k) + ": " : ""}nové témy hotové okolo ${fmtD(fc.fin[k])} (termín ${fmtD(m.ends[k])})`).join(", ") || "všetko hotové"}.`);
    L.push(fc.cut.length ? `Pod čiarou (pri tomto tempe sa nestihne, ${calNum(fc.cut.reduce((a, x) => a + x.s, 0))} ${skSed(fc.cut.reduce((a, x) => a + x.s, 0))}): ${fc.cut.map(x => x.id).join(", ")}.` : "Pod čiarou: nič, pri tomto tempe sa stihne všetko.");
    if(full){
      const wk = new Map();
      for(const it of fc.items){ const k = mondayOf(it.at); wk.set(k, [...(wk.get(k) || []), it.x.id]); }
      L.push(`Predpoveď po týždňoch (pondelok: položky, ktoré by sa v ten týždeň dokončili): ${[...wk].map(([k, ids]) => `${fmtD(k)} ${ids.join(" ")}`).join("; ")}.`);
    }
  }
  return L.join("\n");
}

/* ---------- review queue: where a review pays the most points (Stav plánu, Stav pre sedenie, planAiText) ----------
   priority = EČ points per test (ecTopicIn, current scope) × weakness; weakness = 1 − the share of the topic's last
   scored test, or 1 − the level's weight (LV[lv].w) when it has none. A topic is a candidate when it is in scope, has
   points, is at level 1 or more and was studied: a scored test, or its new-topic item in the plan has begun, or (not
   ahead in the plan) level "slabo" or more; a level alone says nothing, people rate topics long before they study them.
   It must still be weak (last test below TEST_WEAK, or no test and below "perfektne"), and the plan must not hold a
   review of it: an open one starting within REVIEW_DAYS (or late), or one written in the last REVIEW_DAYS. */
const REVIEW_DAYS = 14;
function reviewQueue(){
  const t = todayIso(), lo = addDays(t, -REVIEW_DAYS), hi = addDays(t, REVIEW_DAYS);
  const rev = new Set(), begun = new Set(), ahead = new Set();
  if(!PLAN_NONE) for(const x of PLAN_ITEMS){
    const tid = planTopicOf(x), k = itemKind(x);
    if(!tid) continue;
    if(k === "rev"){
      const ds = reviewDates(x);
      if(ds.some(d => d >= lo) || (!ds.length && planStartOf(x) <= hi)) rev.add(tid);
    } else if(k === "top") (planStartOf(x) <= t ? begun : ahead).add(tid);
  }
  const out = [];
  for(const x of T){
    const id = x.id;
    if(isOff(id) || !topicIn(id) || rev.has(id)) continue;
    const pts = ecTopicIn(id).pts, v = lv(id), y = lastScored(id);
    if(pts < 0.005 || v < 1) continue;
    if(!y && !begun.has(id) && (v < 2 || ahead.has(id))) continue;
    const p = y ? testPct(id, y) : null;
    if(y ? p >= TEST_WEAK : v >= 4) continue;
    const weak = y ? 1 - p : 1 - LV[v].w;
    out.push({id, pts, weak, pri:pts * weak, v, test:y, why:y ? `test ${pctTxt(id, y)} z ${fmtD(y.d)}` : `úroveň ${LV[v].label}`});
  }
  return out.sort((a, b) => b.pri - a.pri || b.pts - a.pts);
}
/* the queue as text: for planAiText "a41 Pravdepodobnosť: 0,6 b./test × slabosť 0,56 (test 44 % …) = 0,33",
   short (Stav pre sedenie, which keeps near 1,500 characters) "a41 0,6 × 0,56 (test 44 % …)" */
function reviewQueueText(n = 5, short){
  const q = reviewQueue().slice(0, n);
  return q.map(o => short ? `${o.id} ${ecNum(o.pts, 2)} × ${ecNum(o.weak, 2)} (${o.why})`
    : `${o.id} ${shortName(BY_ID[o.id])}: ${ecNum(o.pts, 2)} b./test × slabosť ${ecNum(o.weak, 2)} (${o.why}) = ${ecNum(o.pri, 2)}`).join("; ");
}

function eventsOn(d){ return PLAN_EVENTS.filter(e => e.d === d || (e.to && d > e.d && d <= e.to)); }
function phase2On(d){ return PLAN_PHASE2.find(p => p.d === d || (p.to && d > p.d && d <= p.to)); }

/* ---------- small pieces ---------- */
const itemKind = x => PLAN_REVIEW[x.id] ? "rev" : isPlanTest(x) ? "test" : "top";
function itemLevel(x){ const t = planTopicOf(x); return t && itemKind(x) === "top" ? lv(t) : planStatus(x) === 2 ? 4 : 0; }
function itemName(x, full){ const t = planTopicOf(x); return !full && t && itemKind(x) === "top" ? shortName(BY_ID[t]) : x.n; }
/* an item as a chip in a month cell */
function itemChip(p){
  const x = p.it, s = planStatus(x), tid = planTopicOf(x), v = itemLevel(x);
  const title = `${x.n} · ${p.blocks} ${skBlocks(p.blocks)}${p.first ? "" : " (pokračovanie)"}${itemKind(x) === "top" ? ` · ${LV[v].label}` : ""}${planItemIn(x) ? "" : " · mimo rozsahu"}`;
  const inner = `<i class="dot l${v}"></i><span class="ci-n">${!p.first ? "↳ " : ""}${esc(itemName(x))}</span>`;
  const cls = `ci ck-${itemKind(x)} s${s}${p.first ? "" : " cont"}${planItemIn(x) ? "" : " ec-out"}`;
  return tid ? `<a class="${cls}" href="#/tema/${tid}" title="${esc(title)}">${inner}</a>` : `<span class="${cls}" title="${esc(title)}">${inner}</span>`;
}
function scoreInput(test){
  const v = planScore(test.id);
  return `<span class="sc-in"><input type="number" min="0" max="${test.m}" inputmode="numeric" data-in="cal-score" data-id="${test.id}" value="${v == null ? "" : v}" aria-label="Body za ${esc(test.n)}"> / ${test.m}</span>`;
}

/* ============================================================
   TÉMY — month
   ============================================================ */
function monthGrid(anchor, cell){
  const d0 = dateOf(anchor), mon = d0.getMonth();
  let d = mondayOf(isoOf(new Date(d0.getFullYear(), mon, 1)));
  const t = todayIso();
  let cells = "";
  do {
    for(let k = 0; k < 7; k++, d = addDays(d, 1)) cells += cell(d, {out: dateOf(d).getMonth() !== mon, today: d === t, week: k === 0});
  } while(dateOf(d).getMonth() === mon);
  return `<div class="cal-month">${["Po","Ut","St","Št","Pi","So","Ne"].map(x => `<div class="cal-wd">${x}</div>`).join("")}${cells}</div>`;
}
function cellHead(d){
  const dd = dateOf(d);
  return `<div class="cal-dn">${dd.getDate()}${dd.getDate() === 1 ? `<small>${MONTHS[dd.getMonth()].slice(0, 3)}</small>` : ""}</div>`;
}
function planCell(d, o){
  const cls = ["cal-cell", o.out ? "out" : "", o.today ? "today" : "", inPlan(d) ? "p-" + planDayType(d) : "off"].join(" ");
  let body = "";
  if(inPlan(d)){
    const type = planDayType(d);
    if(PLAN_DAY_LABEL[type]) body += `<span class="cal-tag t-${type}">${PLAN_DAY_LABEL[type]}</span>`;
    else if(planTestOn(d) && PLAN_DAYS[type].s.some(x => x[2] === "test")) body += `<span class="cal-tag t-test">${PLAN_DAY_LABEL.test}</span>`;
    body += eventsOn(d).filter(e => e.d === d || o.week).map(e => `<div class="cal-ev ${e.k || ""}" title="${esc(e.n + (e.note ? ": " + e.note : ""))}">${esc(e.n)}</div>`).join("");
    const test = planTestOn(d), ph = phase2On(d);
    if(test){
      const sc = planScore(test.id);
      body += `<span class="ci ck-test s${sc != null ? 2 : 0}" title="${esc(ph ? ph.w : test.n)}"><i class="dot ${sc != null ? "l4" : "l0"}"></i><span class="ci-n">${esc(test.n)}${sc != null ? ` · ${sc}/${test.m}` : ""}</span></span>`;
    } else if(ph) body += `<div class="cal-ph" title="${esc(ph.w)}">${esc(ph.w)}</div>`;
    body += (PLAN_BY_DAY[d] || []).filter(p => !isPlanTest(p.it)).map(itemChip).join("");
  }
  body += testsOnDay(d).map(r => testChip(r.t, r.x)).join("");
  return `<div class="${cls}" data-act="cal-open" data-d="${d}" role="button" tabindex="0" aria-label="${esc(WEEKDAYS[dateOf(d).getDay()] + " " + fmtD(d))}">${cellHead(d)}${body}</div>`;
}

/* ============================================================
   TÉMY — week, hour by hour
   ============================================================ */
const PX = 52;    /* pixels an hour; the grid shows the plan's hours, PLAN_HOURS (7:00–23:00 without a plan) */

function weekHead(m, notes){
  const days = [0,1,2,3,4,5,6].map(k => addDays(m, k));
  const ws = PLAN_WEEKS.filter(w => days.some(d => d >= w.from && d <= w.to));
  let out = "";
  for(const w of ws){
    const items = PLAN_ITEMS.filter(x => x.w === w.id);
    const P = items.reduce((a, x) => a + x.s, 0);
    const sum = w.phase ? `Fáza testov` : `<b>${items.filter(x => planStatus(x) === 2).length}/${items.length}</b> hotových · plán ${calNum(P)} z kapacity ${calNum(w.cap)} sedení`;
    const over = PLAN_OVER[w.id] ? `<li class="warn">Nezmestí sa do blokov ani rezervy: ${PLAN_OVER[w.id].map(o => `${esc(itemName(o.it))} (${o.blocks} ${skBlocks(o.blocks)})`).join(", ")}. Dobehni to v rezerve ďalšieho týždňa.</li>` : "";
    out += `<div class="cal-weekhead"><span>${ws.length > 1 ? `${fmtD(w.from)} – ${fmtD(w.to)}: ` : ""}${sum}</span>
      ${!notes && (w.notes && w.notes.length || over) ? `<ul class="wnotes">${(w.notes || []).map(n => `<li>${esc(n)}</li>`).join("")}${over}</ul>` : ""}</div>`;
  }
  return out;
}

function slotLabel(s, d){
  const phaseWeek = PLAN_ITEMS.some(x => x.w === (PLAN_WEEKS.find(w => d >= w.from && d <= w.to) || {}).id);
  if(s.k === "math" && !s.it && !s.tr && phaseWeek && !planTestOn(d)) return "Rezerva: ďalšia téma v poradí";
  return s.l;
}
/* consecutive blocks of the same item become one row (breaks between them are left out) */
function groupSlots(slots){
  const out = [];
  for(const s of slots){
    if(s.k === "break") continue;
    const p = out[out.length - 1];
    if(p && s.it && p.it === s.it && p.k === s.k) Object.assign(p, {t:s.t, n2:s.n});
    else out.push({...s, n2:s.n});
  }
  return out;
}
function slotBody(s, d, compact){
  if(s.it && itemKind(s.it) !== "test"){
    const x = s.it, v = itemLevel(x), tid = planTopicOf(x);
    const which = compact ? `${s.n}/${s.of}` : s.n2 > s.n ? `bloky ${s.n}–${s.n2} z ${s.of}` : `blok ${s.n} z ${s.of}`;
    const lt = !compact && s.n2 >= s.of && itemKind(x) === "top" ? lastScored(tid) : null;
    const end = compact || s.n2 < s.of || itemKind(x) !== "top" ? "" : lt ? ` · test ${scoreTxt(tid, lt)}` : " · na konci krátky test";
    const out = planItemIn(x) ? "" : " ec-out";
    return `<a class="sl-it s${planStatus(x)}${out}" href="#/tema/${tid}" title="${esc(x.n)} · ${LV[v].label} · blok ${s.n} z ${s.of}${out ? " · mimo rozsahu" : ""}">
      <i class="dot l${v}"></i><span class="sl-n">${esc(compact ? itemName(x) : x.n)}</span>
      <span class="sl-meta">${out ? "mimo rozsahu · " : ""}${itemKind(x) === "rev" ? "opakovanie · " : ""}${which}${s.k === "flex" ? " · v rezerve" : ""}${end}</span></a>`;
  }
  const test = s.k === "test" && planTestOn(d);
  if(test) return `<span class="sl-n">${esc(test.n)}${test.day === "test" ? ` · NÚCEM ${test.y}` : test.y ? ` · ${esc(test.y)}` : ""}</span>${scoreInput(test)}`;
  return `<span class="sl-n">${esc(slotLabel(s, d))}</span>`;
}

function dayHeader(d){
  const type = planDayType(d), dd = dateOf(d);
  const ev = eventsOn(d), ph = phase2On(d);
  return `<div class="wk-dh${d === todayIso() ? " today" : ""}">
    <b>${WD_SHORT[dd.getDay()]} ${fmtD(d)}</b><span>${esc(PLAN_DAY_LABEL[type] || planTestOn(d) ? PLAN_DAYS[type].n : WEEKDAYS[dd.getDay()].replace(/^./, c => c.toUpperCase()))}</span>
    ${ev.map(e => `<div class="cal-ev ${e.k || ""}" title="${esc(e.n + (e.note ? ": " + e.note : ""))}">${esc(e.n)}</div>`).join("")}
    ${ph && !planTestOn(d) ? `<div class="cal-ph" title="${esc(ph.w)}">${esc(ph.w)}</div>` : ""}
    ${dayTestLines(d)}
  </div>`;
}

/* phones: the week as seven days to tap, the chosen one is shown below (css/mobile.css hides the others).
   Dots = the day's topics in their level colours (map: the diary's topics), a square = a topic test */
function dayStrip(anchor, map){
  const m = mondayOf(anchor), t = todayIso();
  return `<div class="ds" role="group" aria-label="Dni týždňa">${[0,1,2,3,4,5,6].map(k => {
    const d = addDays(m, k);
    const lvs = map ? (d <= t && map[d] ? dayTopics(d).map(r => lv(r.t)) : []) : (PLAN_BY_DAY[d] || []).map(p => itemLevel(p.it));
    const marks = lvs.slice(0, 4).map(v => `<i class="dot l${v}"></i>`).join("") + (testsOnDay(d).length || planTestOn(d) ? `<i class="ds-t"></i>` : "");
    return `<button data-act="cal-day" data-d="${d}" class="${d === t ? "today" : ""}${!map && !inPlan(d) ? " off" : ""}" aria-pressed="${d === anchor}"
      aria-label="${WEEKDAYS[dateOf(d).getDay()]} ${fmtD(d)}"><span>${WD_SHORT[dateOf(d).getDay()]}</span><b>${dateOf(d).getDate()}</b><em>${marks}</em></button>`;
  }).join("")}</div>`;
}
/* show another day in place: the history entry follows it, it does not grow by one per tap */
function calShowDay(d){
  const r = ui.route;
  if(cal.edit) closeNote();
  history.replaceState(history.state, "", calHash(r.mode, d, r.notes));
  ui.route = parseRoute();
  navStack[navCur] = navEntry(ui.route, location.hash);
  navKeep(); drawSteps(); rerenderCal();
}
action("cal-day", el => calShowDay(el.dataset.d));

function weekGrid(anchor){
  const m = mondayOf(anchor), t = todayIso();
  const days = [0,1,2,3,4,5,6].map(k => addDays(m, k));
  const [H0, H1] = PLAN_HOURS, hours = [];
  for(let h = H0; h <= H1; h += 1) hours.push(`<span style="top:${(h - H0) * PX}px">${h}:00</span>`);
  const H = (H1 - H0) * PX;
  let heads = `<div class="wk-corner"></div>`, cols = `<div class="wk-hours" style="height:${H}px">${hours.join("")}</div>`, agenda = "";
  for(const d of days){
    if(!inPlan(d)){
      agenda += `<section class="ag-day off${d === anchor ? " sel" : ""}"><p class="muted">${d < PLAN_START ? "Pred začiatkom plánu." : "Po skončení plánu."}</p></section>`;
      heads += `<div class="wk-dh off"><b>${fmtDW(d)}</b><span>${d < PLAN_START ? "pred plánom" : PLAN_END > PLAN_EXAM ? "po pláne" : "po maturite"}</span>${dayTestLines(d)}</div>`;
      cols += `<div class="wk-col off" style="height:${H}px"></div>`;
      continue;
    }
    heads += dayHeader(d);
    let sl = "";
    for(const s of PLAN_SLOTS[d]){
      if(s.k === "break") continue;
      const top = (toMin(s.f) - H0 * 60) * PX / 60, h = (toMin(s.t) - toMin(s.f)) * PX / 60;
      sl += `<div class="sl k-${s.k}${s.it ? " has" : ""}${h < 34 ? " thin" : ""}" style="top:${top}px;height:${h - 2}px" title="${s.f}–${s.t} ${esc(s.it ? s.it.n : slotLabel(s, d))}">
        <span class="sl-t">${s.f}</span>${slotBody(s, d, true)}</div>`;
    }
    if(d === t){
      const now = new Date(), mins = now.getHours() * 60 + now.getMinutes();
      if(mins > H0 * 60 && mins < H1 * 60) sl += `<i class="wk-now" style="top:${(mins - H0 * 60) * PX / 60}px"></i>`;
    }
    cols += `<div class="wk-col${d === t ? " today" : ""}" style="height:${H}px">${sl}</div>`;
    const nowT = d === t ? new Date().toTimeString().slice(0, 5) : "";
    agenda += `<section class="ag-day${d === t ? " today" : ""}${d === anchor ? " sel" : ""}">${dayHeader(d)}<ul>${groupSlots(PLAN_SLOTS[d]).map(s =>
      `<li class="ag k-${s.k}${s.it ? " has" : ""}${nowT && nowT >= s.f && nowT < s.t ? " now" : ""}"><span class="ag-t">${s.f}–${s.t}</span><i class="sw k-${s.k}"></i><div>${slotBody(s, d, false)}</div></li>`).join("")}</ul></section>`;
  }
  return `${dayStrip(anchor)}
    ${weekHead(m)}
    <div class="wk"><div class="wk-grid">${heads}${cols}</div></div>
    <div class="wk-agenda">${agenda}</div>`;
}

/* ============================================================
   POZNÁMKY — the diary
   ============================================================ */
const newestFirst = (a, b) => b.u - a.u;
const dayNotes = d => state.log.filter(e => e.d === d);
const dayNote = d => dayNotes(d).filter(e => e.k === "day").sort(newestFirst)[0];
const topicNote = (d, t) => dayNotes(d).filter(e => e.k === "t" && e.links[0] && e.links[0].t === t).sort(newestFirst)[0];

/* write the day's / a topic's note for a day; an emptied note disappears */
function setNote(kind, d, t, text){
  let e = kind === "day" ? dayNote(d) : topicNote(d, t);
  if(!text.trim()){ if(e && kind === "day") removeLog(e.id); else if(e) updateLog(e.id, {text:""}); return e; }
  if(e) return updateLog(e.id, {text});
  e = addLog(d, text, t ? [{t}] : []);
  e.k = kind;
  return e;
}
/* topic notes left empty when their editor closes are dropped */
function dropEmpty(){
  for(const e of [...state.log]) if(e.k === "t" && !e.text.trim()) removeLog(e.id);
}

/* topics of a day: planned for it, rated or noted that day, or with a diary note */
function dayTopics(d){
  const out = [];
  const add = (t, why) => {
    if(!BY_ID[t]) return;
    let r = out.find(x => x.t === t);
    if(!r) out.push(r = {t, why:new Set(), notes:[]});
    r.why.add(why);
    return r;
  };
  for(const p of PLAN_BY_DAY[d] || []){ const t = planTopicOf(p.it); if(t) add(t, PLAN_REVIEW[p.it.id] ? "rev" : "plan"); }
  for(const key in state.slvAt) if(isoOf(state.slvAt[key]) === d) add(key.split("/")[0], "lv");
  for(const t in state.notes) for(const n of state.notes[t]) if(!isTask(t, n) && (isoOf(n.c) === d || isoOf(n.u) === d)) add(t, "note").notes.push(n);
  for(const e of dayNotes(d)) if(e.k === "t" && e.links[0]) add(e.links[0].t, "log");
  for(const e of dayNotes(d)) if(e.k === "s") e.links.forEach(l => add(l.t, "ses"));
  for(const r of testsOnDay(d)) add(r.t, "test");
  return out;
}

/* how much happened on each day (diary, new notes, rated topics) */
function activityMap(){
  const map = {};
  const add = (d, n = 1) => { map[d] = (map[d] || 0) + n; };
  state.log.forEach(e => { if(e.text.trim() || !e.k) add(e.d); });
  for(const id in state.notes) state.notes[id].forEach(n => add(isoOf(n.c)));
  const rated = {};
  for(const key in state.slvAt) (rated[isoOf(state.slvAt[key])] ||= new Set()).add(key.split("/")[0]);
  for(const d in rated) add(d, rated[d].size);
  for(const t in state.tests) state.tests[t].forEach(x => add(x.d));
  return map;
}
const heat = n => !n ? 0 : n === 1 ? 1 : n <= 3 ? 2 : n <= 6 ? 3 : 4;

/* the diary as a grid of days (Poznámky → Mriežka): a column per week, 17 weeks back and on to the exam;
   the darker a day, the more happened that day. A day opens its week. */
function notesGrid(map){
  const t = todayIso(), start = mondayOf(addDays(t, -7 * 17));
  const last = !PLAN_NONE && PLAN_END > t ? PLAN_END : t;
  const weeks = Math.min(60, Math.floor(dayDiff(start, last) / 7) + 1);
  let cols = "", months = "", lastMonth = -1;
  for(let w = 0; w < weeks; w++){
    let cells = "";
    for(let i = 0; i < 7; i++){
      const d = addDays(start, w * 7 + i), n = map[d] || 0;
      const cls = ["hm-cell", d > t ? "future" : "k" + heat(n), d === t ? "today" : "", !PLAN_NONE && (d === PLAN_EXAM || PLAN_EXAMS.some(e => e.d === d)) ? "exam" : "", d <= t && dayNotes(d).some(e => e.text.trim()) ? "hm-note" : ""].filter(Boolean).join(" ");
      const tip = `${WEEKDAYS[dateOf(d).getDay()]} ${fmtIso(d)}${d > t ? (cls.includes("exam") ? " · " + (d === PLAN_EXAM ? "maturita" : PLAN_EXAMS.filter(e => e.d === d).map(e => e.n).join(", ")) : "") : ` · ${n ? n + " " + plural(n, "aktivita", "aktivity", "aktivít") : "nič"}`}`;
      cells += d > t ? `<i class="${cls}" title="${tip}"></i>` : `<i class="${cls}" data-act="cal-open" data-d="${d}" role="button" tabindex="0" title="${tip}"></i>`;
    }
    const sun = addDays(start, w * 7 + 6), m = dateOf(sun).getMonth();
    months += `<span>${m !== lastMonth && dateOf(sun).getDate() <= 7 ? MONTHS[m].slice(0, 3) : ""}</span>`;
    lastMonth = m;
    cols += `<div class="hm-col">${cells}</div>`;
  }
  return `<div class="card hm-card"><div class="hm-scroll"><div class="hm">
      <div class="hm-days"><span>Po</span><span></span><span>St</span><span></span><span>Pi</span><span></span><span>Ne</span></div>
      <div><div class="hm-months">${months}</div><div class="hm-grid">${cols}</div></div>
    </div></div>
    <div class="hm-legend">menej <i class="hm-cell k0"></i><i class="hm-cell k1"></i><i class="hm-cell k2"></i><i class="hm-cell k3"></i><i class="hm-cell k4"></i> viac · poznámky, hodnotenia a testy v ten deň
      <span class="hm-l2"><i class="hm-cell k2 hm-note"></i> deň s poznámkou</span>${PLAN_NONE ? "" : `<span class="hm-l2"><i class="hm-cell future exam"></i> maturita</span>`}</div>
    <p class="muted hm-hint">Klik na deň otvorí jeho týždeň s poznámkami. Rovnaké dni po týždňoch alebo mesiacoch: prepínač Mesiac / Týždeň.</p></div>`;
}

/* the calendar's "Stav plánu": scope and whether it fits, pace, milestones, the plan itself (copy for an AI,
   paste back, history; the card is planCardHtml in js/views/info.js) and its rules */
function stavHtml(){
  return `<div class="ov-grid st-grid">
    <div class="ov-main">
      <section class="card ec-card" id="scopeCard"></section>
      ${planCardHtml()}
    </div>
    <div class="ov-side">
      <section class="card plan-pace" id="planPace"></section>
      <section class="card plan-fc" id="planForecast"></section>
      <section class="card rev-q" id="reviewQueue"></section>
      <section class="card" id="milestones"></section>
      ${planRulesHtml()}
    </div></div>`;
}

function noteField(key, text, placeholder){
  if(cal.edit === key){
    EDITORS[key] = {
      onChange: t => { writeNote(key, t); saveSoon(); },
      onDone: () => closeNote(),
      onEsc: () => closeNote()
    };
    return editorHtml(key, text, {rows:3, placeholder, foot:"Ukladá sa samo · Esc alebo Ctrl+Enter zavrie"});
  }
  return text.trim()
    ? `<div class="cn-text md" data-act="cn-edit" data-k="${esc(key)}" title="Klikni a uprav">${md(text)}</div>`
    : `<button class="cn-add" data-act="cn-edit" data-k="${esc(key)}">${esc(placeholder)}</button>`;
}
function writeNote(key, text){
  const [, kind, a, b] = key.split("|");
  if(kind === "e"){ updateLog(a, {text}); return; }
  setNote(kind, a, b, text);
}
function closeNote(){
  cal.edit = null;
  dropEmpty();
  save();
  rerenderCal();
}

function notesStats(map){
  const today = todayIso();
  let streak = 0, cur = map[today] ? today : addDays(today, -1);
  while(map[cur]){ streak++; cur = addDays(cur, -1); }
  let active30 = 0;
  for(let i = 0; i < 30; i++) if(map[addDays(today, -i)]) active30++;
  const n = state.log.filter(e => e.text.trim()).length;
  return `<div class="hm-stats">
    <div><b>${streak}</b><span>${plural(streak, "deň", "dni", "dní")} v rade</span></div>
    <div><b>${active30}</b><span>z posledných 30 dní</span></div>
    <div><b>${n}</b><span>${plural(n, "poznámka", "poznámky", "poznámok")} v denníku</span></div>
  </div>`;
}

function notesCell(map){
  return (d, o) => {
    const t = todayIso(), n = map[d] || 0;
    const cls = ["cal-cell", "nt", o.out ? "out" : "", o.today ? "today" : "", d > t ? "future" : ""].join(" ");
    let body = "";
    if(d <= t){
      const dn = dayNote(d), tops = dayTopics(d).filter(r => !(r.why.size === 1 && (r.why.has("plan") || r.why.has("rev"))));
      if(dn) body += `<div class="nt-day">${esc(plainText(dn.text, 70))}</div>`;
      if(tops.length) body += `<div class="nt-dots">${tops.map(r => `<i class="dot l${lv(r.t)}" title="${esc(BY_ID[r.t].n)}"></i>`).join("")}</div>`;
      const cnt = dayNotes(d).filter(e => e.text.trim()).length, mins = dayNotes(d).reduce((a, e) => a + (e.m || 0), 0);
      if(cnt || mins) body += `<span class="nt-cnt">${cnt ? `✎ ${cnt}` : ""}${cnt && mins ? " · " : ""}${mins ? `${minTxt(mins)}` : ""}</span>`;
      const tests = testsOnDay(d);
      if(tests.length) body += `<div class="nt-tests">${tests.map(r => testBadge(r.t, r.x)).join("")}</div>`;
    }
    return `<div class="${cls}" data-act="cal-open" data-d="${d}" role="button" tabindex="0" title="${fmtIso(d)} · ${n ? n + " " + plural(n, "aktivita", "aktivity", "aktivít") : "nič"}">${cellHead(d)}${body}</div>`;
  };
}

function notesWeek(anchor, map){
  const m = mondayOf(anchor), t = todayIso();
  let html = dayStrip(anchor, map);
  for(let k = 0; k < 7; k++){
    const d = addDays(m, k), dd = dateOf(d);
    const head = `<header class="cn-head"><b>${WEEKDAYS[dd.getDay()].replace(/^./, c => c.toUpperCase())} ${fmtD(d)}</b>
      ${d === t ? `<em>dnes</em>` : ""}${eventsOn(d).map(e => `<span class="cal-ev ${e.k || ""}">${esc(e.n)}</span>`).join("")}</header>`;
    if(d > t){
      const plan = (PLAN_BY_DAY[d] || []).filter(p => planTopicOf(p.it));
      html += `<section class="card cn-day future${d === anchor ? " sel" : ""}">${head}${plan.length ? `<p class="muted cn-plan">Podľa plánu: ${plan.map(p => `<a href="#/tema/${planTopicOf(p.it)}">${esc(itemName(p.it))}</a>`).join(", ")}</p>` : `<p class="muted cn-plan">Ešte nenastal.</p>`}</section>`;
      continue;
    }
    const dn = dayNote(d), tops = dayTopics(d);
    const sessions = dayNotes(d).filter(e => e.k === "s").sort((a, b) => (a.from || "").localeCompare(b.from || "") || a.ts - b.ts);
    const legacy = dayNotes(d).filter(e => !e.k || (e.k === "day" && e !== dn) || (e.k === "t" && e !== topicNote(d, e.links[0] && e.links[0].t)));
    const rows = tops.map(r => {
      const tn = topicNote(d, r.t), v = lv(r.t);
      const tags = [];
      if(r.why.has("plan")) tags.push("podľa plánu");
      if(r.why.has("rev")) tags.push("opakovanie podľa plánu");
      if(r.why.has("lv")) tags.push(`ohodnotené: ${LV[v].label}`);
      if(r.why.has("ses")) tags.push("na sedení");
      const tests = testsOf(r.t).filter(x => x.d === d).sort((a, b) => a.c - b.c).map(x => {
        const p = pctTxt(r.t, x);
        return `<a class="cn-test ${testCls(r.t, x)}" href="${testHref(r.t, x)}" title="${esc(testTitle(r.t, x))}">${esc(testName(r.t, x))} <b>${scoreTxt(r.t, x)}</b>${p ? ` · ${p}` : ""}</a>`;
      }).join("");
      const notes = r.notes.map(n => `<a class="cn-tnote" href="#/tema/${r.t}/n/${n.id}">✎ ${esc(noteTitle(n))}</a>`).join("");
      return `<div class="cn-topic" ${tn ? `id="cn-${tn.id}"` : ""}>
        <div class="cn-th"><a href="#/tema/${r.t}"><i class="dot l${v}"></i>${esc(BY_ID[r.t].n)}</a>${tags.map(x => `<span class="cn-tag">${x}</span>`).join("")}
          <button class="cn-tadd" data-act="cal-test-new" data-t="${r.t}" data-d="${d}" title="Zapísať test z tejto témy v tento deň">+ test</button></div>
        ${tests ? `<div class="cn-tests">${tests}</div>` : ""}
        ${notes ? `<div class="cn-tnotes">${notes}</div>` : ""}
        ${noteField(`cn|t|${d}|${r.t}`, tn ? tn.text : "", "+ poznámka k téme v tento deň")}
      </div>`;
    }).join("");
    const old = legacy.map(e => `<div class="cn-old" id="cn-${e.id}">
      ${noteField(`cn|e|${e.id}`, e.text, "+ text záznamu")}
      ${e.links.length ? `<div class="chips">${e.links.map(l => linkChip(l)).join("")}</div>` : ""}
      <button class="cn-del" data-act="cn-del" data-id="${e.id}" title="Zmazať záznam">×</button></div>`).join("");
    const ses = sessions.map(e => `<div class="cn-old cn-ses" id="cn-${e.id}">
      <div class="cn-sh"><b>Sedenie${e.from && e.to ? ` ${e.from}–${e.to}` : ""}</b>${e.m ? ` · ${minTxt(e.m)}` : ""}</div>
      ${noteField(`cn|e|${e.id}`, e.text, "+ text záznamu")}
      ${e.links.length ? `<div class="chips">${e.links.map(l => linkChip(l)).join("")}</div>` : ""}
      <button class="cn-del" data-act="cn-del" data-id="${e.id}" title="Zmazať záznam">×</button></div>`).join("");
    html += `<section class="card cn-day${d === t ? " today" : ""}${d === anchor ? " sel" : ""}" ${dn ? `id="cn-${dn.id}"` : ""}>${head}
      <div class="cn-dnote"><span class="cn-label">Deň</span>${noteField(`cn|day|${d}`, dn ? dn.text : "", "+ poznámka k celému dňu")}</div>
      ${ses ? `<div class="cn-olds"><span class="cn-label">${sessions.length > 1 ? "Sedenia" : "Sedenie"}</span>${ses}</div>` : ""}
      ${rows ? `<div class="cn-topics">${rows}</div>` : `<p class="muted cn-plan">V tento deň nie je nič v pláne ani ohodnotené.</p>`}
      ${old ? `<div class="cn-olds"><span class="cn-label">Záznamy</span>${old}</div>` : ""}
      <div class="cn-adds"><button class="chip add" data-act="cn-topic" data-d="${d}">+ Pridať tému</button>
        <button class="chip add" data-act="cal-test-pick" data-d="${d}">+ Test z témy</button></div>
    </section>`;
  }
  return html;
}

/* ============================================================
   VIEW
   ============================================================ */
function calAnchor(r){
  const t = todayIso();
  return r.d || calDay() || (r.notes || PLAN_NONE || inPlan(t) ? t : t < PLAN_START ? PLAN_START : PLAN_END);
}
function calTitle(r, a){
  if(r.mode === "t"){ const m = mondayOf(a), s = addDays(m, 6); return `${fmtD(m)} – ${fmtD(s)} <span class="cal-yr">${dateOf(s).getFullYear()}</span>`; }
  return monthOf(a).replace(/^./, c => c.toUpperCase());
}

VIEWS.kalendar = {
  title: r => r.pane === "s" ? "Stav plánu" : r.notes ? "Poznámky" : "Kalendár",
  render(host){
    const r = ui.route, a = calAnchor(r), stav = r.pane === "s", grid = r.notes && r.mode === "g";
    const map = r.notes ? activityMap() : null;
    const main = stav ? stavHtml() : r.notes
      ? (r.mode === "t" ? notesWeek(a, map) : grid ? notesGrid(map) : monthGrid(a, notesCell(map)) + `<div class="cal-legend"><span>bodky: témy, ktoré si v ten deň bral, farba je ich úroveň</span><span>✎ počet poznámok</span></div>`)
      : PLAN_NONE ? planNoneHtml()
      : (r.mode === "t" ? weekGrid(a) : monthGrid(a, planCell) + `<div class="cal-legend"><span><i class="dot l0"></i>nepozreté</span><span><i class="dot l1"></i>neviem</span><span><i class="dot l2"></i>slabo</span><span><i class="dot l3"></i>ide to</span><span><i class="dot l4"></i>perfektne</span><span>↳ pokračovanie témy</span></div>`);
    host.innerHTML = `<div class="page cal${r.notes ? " notes" : ""}${stav ? " stav" : ""}">
      <header class="page-head"><h1>Kalendár</h1>
        <p class="sub">${stav
          ? "Stav celého plánu: či sa rozsah učenia zmestí do plánu, tempo, míľniky a samotný plán."
          : r.notes
          ? "Denník po dňoch: poznámka k celému dňu a ku každej téme, ktorú si v ten deň bral."
          : PLAN_NONE ? `Zatiaľ bez plánu. Vytvoríš si ho s AI v <a href="#/kalendar/s" data-act="plan-goto">Kalendár → Stav plánu</a>, poznámky k dňom môžeš písať aj bez neho.`
          : `${planSpan()} Stav témy je jej úroveň v appke, klik na tému ju otvorí. <a href="#/kalendar/s" data-act="plan-goto">Zmeniť plán</a>`}</p></header>
      <div class="cal-bar">
        ${stav || grid ? `<div class="cal-navb"><h2>${stav ? "Stav plánu" : "Denník po dňoch"}</h2></div>` : `<div class="cal-navb">
          <button class="btn ghost small" data-act="cal-nav" data-dir="-1" aria-label="Predošlý">‹</button>
          <button class="btn ghost small${r.mode === "t" ? a === todayIso() ? " here" : "" : monthOf(a) === monthOf(todayIso()) ? " here" : ""}" data-act="cal-today">Dnes</button>
          <button class="btn ghost small" data-act="cal-nav" data-dir="1" aria-label="Ďalší">›</button>
          <h2>${calTitle(r, a)}</h2>
        </div>`}
        <div class="cal-segs">
          <div class="seg cal-mode" role="group" aria-label="Čo zobraziť">
            <button data-act="cal-pane" data-p="" aria-pressed="${!r.notes && !stav}">Témy</button>
            <button data-act="cal-pane" data-p="p" aria-pressed="${!!r.notes}">Poznámky</button>
            <button data-act="cal-pane" data-p="s" aria-pressed="${stav}">Stav plánu</button>
          </div>
          ${stav ? "" : `<div class="seg cal-mode" role="group" aria-label="Zobrazenie">
            <button data-act="cal-mode" data-m="m" aria-pressed="${r.mode === "m"}">Mesiac</button>
            <button data-act="cal-mode" data-m="t" aria-pressed="${r.mode === "t"}">Týždeň</button>
            ${r.notes ? `<button data-act="cal-mode" data-m="g" aria-pressed="${grid}" title="Všetky dni ako mriežka">Mriežka</button>` : ""}
          </div>`}
        </div>
      </div>
      ${r.notes ? notesStats(map) : ""}
      <div class="cal-main">${main}</div>
    </div>`;
    if(stav){
      renderScopeCard(); renderPlanPace(); renderPlanForecast(); renderReviewQueue(); renderMilestones();
      if(ui.openPlan != null){ const t = ui.openPlan; ui.openPlan = null; openPlanBox(t); }
      /* from "Zmeniť plán" and the like; after the route's own scroll to the top */
      if(ui.showPlan){ ui.showPlan = false; setTimeout(() => { const c = $("#planCard"); if(c) c.scrollIntoView({block:"start"}); }, 0); }
    }
    mountEditors(host);
    if(cal.edit){ const ta = $(`.editor[data-key="${CSS.escape(cal.edit)}"] .ed-in`, host); if(ta){ ta.focus({preventScroll:true}); ta.setSelectionRange(ta.value.length, ta.value.length); } }
    if(r.entry){ const el = $(`#cn-${CSS.escape(r.entry)}`); if(el){ el.scrollIntoView({block:"center"}); flashEl(el); } r.entry = null; }
    else if(r.mode === "t" && !r.notes && !r.scrolled){ const g = $(".wk", host); if(g) g.scrollTop = 0; }
  },
  refresh(what){ if(what === "remote" && cal.edit) return; rerenderCal(); },
  key(e){
    const r = ui.route, fixed = r.pane === "s" || r.mode === "g";
    if(e.key === "ArrowLeft" || e.key === "ArrowRight"){ if(fixed) return; e.preventDefault(); calNav(e.key === "ArrowLeft" ? -1 : 1); }
    else if(e.key === "t" || e.key === "m") go(calHash(e.key, calAnchor(r), r.notes));
    else if(e.key === "g") go(calHash("g", calAnchor(r), true));
    else if(e.key === "p") go(calHash(r.mode, calAnchor(r), !r.notes));
    else if(e.key === "s") go("#/kalendar/s");
  }
};
function rerenderCal(){
  if(ui.route.view !== "kalendar") return;
  const y = window.scrollY;
  VIEWS.kalendar.render($("#view"));
  window.scrollTo(0, y);
}

function calNav(dir){
  const r = ui.route, a = calAnchor(r);
  let n;
  if(r.mode === "t") n = addDays(a, 7 * dir);
  else { const d = dateOf(a); n = isoOf(new Date(d.getFullYear(), d.getMonth() + dir, 1)); }
  go(calHash(r.mode, n, r.notes));
}
action("cal-nav", el => calNav(+el.dataset.dir));
/* no plan yet (the public app starts like this) */
function planNoneHtml(){
  return `<section class="card plan-none"><h2>Zatiaľ nemáš študijný plán</h2>
    ${foldTxt("Plán si vytvoríš s AI (Claude, ChatGPT…).", `<p>V <a href="#/kalendar/s">Stave plánu</a> klikni na <b>Vytvoriť plán s AI</b> a skopírovaný text vlož do chatu. AI sa ťa opýta, kedy maturuješ, ako vyzerá tvoj týždeň a koľko času máš na matiku. Potom ti pošle plán. Celú jej odpoveď vlož tam cez <b>Vložiť plán</b>.</p>
    <p>Appka potom rozloží témy do blokov v dňoch a ukáže ich tu, na prehľade uvidíš tempo. Poznámky k dňom môžeš písať aj bez plánu.</p>`)}
    <a class="btn" href="#/kalendar/s" data-act="plan-goto">Vytvoriť plán</a></section>`;
}
/* "témy od … do …, potom testy" for the subtitle */
function planSpan(){
  const last = [...PLAN_WEEKS].reverse().find(w => PLAN_ITEMS.some(x => x.w === w.id && !isPlanTest(x)));
  const firstTest = PLAN_TESTS.filter(t => !PLAN_ITEMS.some(x => x.id === t.id)).map(t => t.d).sort()[0];
  return `Plán do maturity (${fmtD(PLAN_EXAM)}): témy od ${fmtD(PLAN_START)}${last ? ` do ${fmtD(last.to)}` : ""}${firstTest ? `, od ${fmtD(firstTest)} testy z minulých rokov` : ""}${PLAN_END > PLAN_EXAM ? `; plán pokračuje do ${fmtD(PLAN_END)}${PLAN_EXAMS.filter(e => e.d > PLAN_EXAM).length ? ` (${PLAN_EXAMS.filter(e => e.d > PLAN_EXAM).map(e => `${e.n} ${fmtD(e.d)}`).join(", ")})` : ""}` : ""}.`;
}
action("plan-goto", () => { ui.showPlan = true; });
action("cal-today", () => go(calHash(ui.route.mode, todayIso(), ui.route.notes)));
action("cal-mode", el => go(calHash(el.dataset.m, calAnchor(ui.route), ui.route.notes)));
action("cal-pane", el => go(el.dataset.p === "s" ? "#/kalendar/s" : calHash(ui.route.mode, calAnchor(ui.route), el.dataset.p === "p")));
action("cal-open", (el, e) => {
  if(e.target.closest("a, input")) return;
  go(calHash("t", el.dataset.d, ui.route.notes));
});
document.addEventListener("keydown", e => {
  if((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches(".cal-cell")){ e.preventDefault(); e.target.click(); }
});
action("cn-edit", (el, e) => {
  if(e.target.closest("a, input[type=checkbox]")) return;
  if(cal.edit) dropEmpty();
  cal.edit = el.dataset.k;
  save();
  rerenderCal();
});
action("cn-del", el => {
  const e = removeLog(el.dataset.id);
  if(!e) return;
  save(); rerenderCal();
  toast("Záznam zmazaný.", () => { restoreLog(e); save(); rerenderCal(); });
});
/* a new test on a topic, written on day d: the topic page opens with its fields */
function calTestNew(t, d){
  ui.pendingTest = {t, d};
  go(`#/tema/${t}/precvic`);
}
action("cal-test-new", el => calTestNew(el.dataset.t, el.dataset.d));
action("cal-test-pick", el => {
  const d = el.dataset.d;
  openPalette({pick:true, notes:false, title:`Test z ktorej témy? (${fmtDW(d)})`, onPick: link => calTestNew(link.t, d)});
});
action("cn-topic", el => {
  const d = el.dataset.d;
  openPalette({pick:true, title:"Pridať tému k dňu", onPick: link => {
    if(!topicNote(d, link.t)){ const e = addLog(d, "", [{t:link.t}]); e.k = "t"; }
    cal.edit = `cn|t|${d}|${link.t}`;
    rerenderCal();
  }});
});
onInput("cal-score", el => {
  const v = el.value.trim();
  state.plan.tests[el.dataset.id] = {s: v === "" ? null : Math.max(0, Math.min(planTestMax(el.dataset.id), Math.round(+v))), at:Date.now()};
  saveSoon();
});
