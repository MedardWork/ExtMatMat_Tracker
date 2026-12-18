/* ============================================================
   PROGRESS — the numbers behind the Pokrok page (js/views/progress.js), for any period of days
   Everything is computed from data the app keeps anyway:
     sessions and minutes   state.log entries with k "s" (a zápis log) and m (minutes), from / to (time of day)
     finished plan items    state.plan.doneAt (planSyncDone), expected by planEndOf (js/views/calendar.js)
     worked examples        state.ex (u = when, r = mark)
     topic tests            state.tests (d, score from the tasks: testPct)
     Part C speed           state.ecRuns (timed past tasks) + test tasks marked ec (ecSpeed in js/ecspeed.js)
     notes                  topicNotes (c = created)
     levels over time       state.lvLog, kept here by lvLogSync: one entry per level a subtopic took, with its time.
                            It started from slvAt (the last change of each subtopic), so before state.prefs.histFrom a
                            subtopic shows its last known level from the day it was set and "nepozreté" before that.
   The estimate over time (estAt) is areaStats (js/components/gauge.js) with the levels of that moment.
   ============================================================ */

/* ---------- level history ---------- */
/* add an entry for every subtopic whose level differs from its last logged one (render / refresh call it,
   like planSyncDone), so levels set anywhere (a click, a zápis, a merge) are kept with the time slvAt gives */
function lvLogSync(){
  state.lvLog ||= [];
  const last = {};
  for(const x of state.lvLog) last[x.k] = x;
  let added = false;
  for(const k of new Set([...Object.keys(state.slv), ...Object.keys(state.slvAt)])){
    const v = state.slv[k] || 0, l = last[k];
    if(l ? l.v === v : !v) continue;
    const at = Math.max(state.slvAt[k] || Date.now(), l ? l.at + 1 : 0);
    state.lvLog.push({k, v, at});
    added = true;
  }
  if(!state.prefs.histFrom){ state.prefs.histFrom = todayIso(); added = true; }
  if(added){ state.lvLog.sort((a, b) => a.at - b.at); saveSoon(); }
}
/* the levels at the end of each day in days (sorted ISO strings): [{d, get(key) → level}] */
function lvAtDays(days){
  const log = state.lvLog || [], cur = {}, out = [];
  let i = 0;
  for(const d of days){
    const end = dateOf(d).getTime() + 86400000;
    while(i < log.length && log[i].at < end){ cur[log[i].k] = log[i].v; i++; }
    const snap = {...cur};
    out.push({d, get: k => snap[k] || 0});
  }
  return out;
}
/* a topic's level from a level getter: lv() (js/state.js) with other levels */
function lvWith(id, get){
  const subs = scopeSubs(id);
  let sum = 0, any = false, all4 = true;
  for(const x of subs){ const v = get(`${id}/${x.k}`); sum += v; if(v) any = true; if(v !== 4) all4 = false; }
  return !any ? 0 : all4 ? 4 : Math.min(3, Math.max(1, Math.round(sum / subs.length)));
}
/* the estimate (points of 30) from a level getter: renderGauge's total */
function estWith(get){
  let total = 0;
  for(const key in AREAS){
    let all = 0, got = 0;
    for(const x of T) if(x.t === "a" && x.area === key) for(const s of SUB_LIST[x.id]){
      const o = ecSub(x.id, s.k);
      if(!o) continue;
      all += o.pts;
      if(!isOff(x.id) && subIn(x.id, s.k)) got += o.pts * LV[get(`${x.id}/${s.k}`)].w;
    }
    total += got / (all || 1) * AREAS[key].w;
  }
  return total;
}

/* ---------- periods ---------- */
const PROG_PERIODS = [
  ["week", "Tento týždeň"], ["last", "Minulý týždeň"], ["d14", "14 dní"], ["d30", "30 dní"],
  ["month", "Tento mesiac"], ["all", "Od začiatku"], ["custom", "Vlastné"]
];
const daysIn = (a, b) => { const out = []; for(let d = a; d <= b; d = addDays(d, 1)) out.push(d); return out; };
/* the first day anything was recorded */
function progFirstDay(){
  let m = todayIso();
  const see = d => { if(d && d < m) m = d; };
  for(const e of state.log) see(e.d);
  for(const k in state.slvAt) see(isoOf(state.slvAt[k]));
  for(const k in state.ex || {}) see(isoOf(state.ex[k].u));
  for(const id in state.tests) for(const x of state.tests[id]) see(x.d);
  for(const k in state.ecRuns || {}) for(const x of state.ecRuns[k]) see(isoOf(x.at));
  for(const id in state.notes) for(const n of state.notes[id]) see(isoOf(n.c));
  return m;
}
/* {from, to, end, pFrom, pTo, label}: to = the period's last day, end = min(to, today) (what is counted);
   pFrom..pTo = the period it is compared with (as many days, one period earlier); null for "Od začiatku" */
function progPeriod(o){
  const t = todayIso();
  let from, to, back;
  switch(o.p){
    case "last":  from = addDays(mondayOf(t), -7); to = addDays(from, 6); back = 7; break;
    case "d14":   from = addDays(t, -13); to = t; back = 14; break;
    case "d30":   from = addDays(t, -29); to = t; back = 30; break;
    case "month": { from = t.slice(0, 8) + "01"; const n = dateOf(from); n.setMonth(n.getMonth() + 1); to = addDays(isoOf(n.getTime()), -1);
                    const p = dateOf(from); p.setMonth(p.getMonth() - 1); back = dayDiff(isoOf(p.getTime()), from); break; }
    case "all":   from = progFirstDay(); to = t; back = 0; break;
    case "custom": from = /^\d{4}-\d\d-\d\d$/.test(o.from || "") ? o.from : addDays(t, -6);
                   to = /^\d{4}-\d\d-\d\d$/.test(o.to || "") && o.to >= from ? o.to : t; back = dayDiff(from, to) + 1; break;
    default:      from = mondayOf(t); to = addDays(from, 6); back = 7;
  }
  const end = to < t ? to : t < from ? from : t;
  const pFrom = back ? addDays(from, -back) : null, pTo = back ? addDays(end, -back) : null;
  const label = from === to ? fmtD(from) : `${fmtD(from)} – ${fmtD(to)} ${to.slice(0, 4)}`;
  return {from, to, end, pFrom, pTo, label, days: dayDiff(from, end) + 1};
}
/* buckets of a range: by day, ISO week (from Monday) or month; grp "auto" picks by length */
function progBuckets(from, to, grp){
  const n = dayDiff(from, to) + 1;
  const g = grp === "d" || grp === "w" || grp === "m" ? grp : n <= 31 ? "d" : n <= 140 ? "w" : "m";
  const out = [];
  for(let d = from; d <= to;){
    let e;
    if(g === "d") e = d;
    else if(g === "w") e = addDays(mondayOf(d), 6);
    else { const x = dateOf(d); x.setMonth(x.getMonth() + 1, 1); e = addDays(isoOf(x.getTime()), -1); }
    if(e > to) e = to;
    const lab = g === "d" ? [WD_SHORT[dateOf(d).getDay()], `${dateOf(d).getDate()}.`] : g === "w" ? ["týž.", fmtD(d)] : [MONTHS[dateOf(d).getMonth()].slice(0, 3), String(dateOf(d).getFullYear()).slice(2)];
    out.push({from:d, to:e, lab});
    d = addDays(e, 1);
  }
  return {g, list:out};
}

/* ---------- what happened, as flat lists with days ---------- */
const PROG_AREA_OPTS = [["", "všetky"], ...Object.keys(AREAS).map(k => [k, AREAS[k].name.split(",")[0]]), ["dk", "Matematik A"]];
const progInArea = (tid, area) => !area || !BY_ID[tid] ? !area : area === "dk" ? BY_ID[tid].t === "c" : BY_ID[tid].area === area;
const PROG_DIFF = {};
for(const t of EC_TESTS) t.t.forEach(([refs, d], i) => { PROG_DIFF[`${t.y}/${i + 1}`] = {d, t:refs.split(" ")[0].split(".")[0]}; });

/* everything with a day, once per render (the page reads it many times) */
function progEvents(){
  const E = {ses:[], min:[], ex:[], tests:[], runs:[], notes:[], done:[], papers:[], act:[], lvch:[]};
  for(const e of state.log){
    const links = (e.links || []).map(l => l.t).filter(t => BY_ID[t]);
    if(e.k === "s") E.ses.push({d:e.d, m:+e.m || 0, from:e.from || "", to:e.to || "", topics:links});
    else if(+e.m > 0) E.min.push({d:e.d, m:+e.m, topics:links});
    if(e.k === "s" || (e.text || "").trim()) E.act.push({d:e.d, topics:links});
  }
  for(const k in state.ex || {}){ const x = state.ex[k]; if(x.r) E.ex.push({d:isoOf(x.u), t:k.split("/")[0], r:x.r}); }
  for(const id in state.tests) for(const x of state.tests[id]){ const p = testPct(id, x); if(p != null) E.tests.push({d:x.d, t:id, x, p}); }
  for(const k in state.ecRuns || {}) state.ecRuns[k].forEach((x, i) => {
    const info = PROG_DIFF[k] || {};
    E.runs.push({d:isoOf(x.at), at:x.at, min:x.s / 60, r:x.r, first:i === 0, t:x.t || info.t || "", diff:info.d || 0, k});
  });
  for(const id in state.notes) for(const n of notesOf(id)){
    if(n.ec && (n.min || n.res)) E.runs.push({d:isoOf(n.c), at:n.c, min:n.min || null, r:n.res || "", first:true, t:id, diff:0, note:true});
    if(!isTask(id, n)) E.notes.push({d:isoOf(n.c), t:id});
  }
  if(!PLAN_NONE){
    for(const x of PLAN_ITEMS){
      const d = planDoneAt(x.id);
      if(d && planStatus(x) === 2) E.done.push({d, x, kind:itemKind(x), t:planTopicOf(x)});
    }
    for(const p of PLAN_TESTS){ const s = planScore(p.id); if(s != null) E.papers.push({d:p.d, id:p.id, s, m:planTestMax(p.id)}); }
  }
  for(const x of state.lvLog || []) E.lvch.push({d:isoOf(x.at), t:x.k.split("/")[0], k:x.k, v:x.v});
  return E;
}
const inRange = (d, a, b) => d >= a && d <= b;
const median = a => { const s = a.filter(v => v != null).sort((x, y) => x - y); return !s.length ? null : s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };

/* the numbers of one range [a, b] */
function progStats(E, a, b, area){
  const ina = t => progInArea(t, area), r = x => inRange(x.d, a, b);
  const ses = E.ses.filter(r), mins = ses.reduce((s, x) => s + x.m, 0) + E.min.filter(r).reduce((s, x) => s + x.m, 0);
  const ex = E.ex.filter(x => r(x) && ina(x.t)), exN = {ok:0, part:0, bad:0};
  ex.forEach(x => exN[x.r]++);
  const tests = E.tests.filter(x => r(x) && ina(x.t));
  const runs = E.runs.filter(x => r(x) && (!area || ina(x.t)));
  const firsts = runs.filter(x => x.first && x.r);
  const notes = E.notes.filter(x => r(x) && ina(x.t));
  const done = E.done.filter(x => r(x) && (!area || (x.t && ina(x.t))));
  const papers = E.papers.filter(r);
  const days = new Set([...ses, ...E.min.filter(r), ...E.act.filter(r), ...E.ex.filter(r), ...E.tests.filter(r), ...E.runs.filter(r),
    ...E.notes.filter(r), ...E.lvch.filter(r)].map(x => x.d));
  const exp = PLAN_NONE ? [] : PLAN_ITEMS.filter(x => planItemIn(x) && !isPlanTest(x) && inRange(planEndOf(x), a, b) && (!area || (planTopicOf(x) && ina(planTopicOf(x)))));
  return {
    ses: ses.length, min: mins, hasMin: ses.some(x => x.m) || E.min.some(r), days: days.size,
    longest: Math.max(0, ...ses.map(x => x.m)),
    ex: ex.length, exN, exOk: ex.length ? (exN.ok + exN.part / 2) / ex.length : null,
    tests, testAvg: tests.length ? tests.reduce((s, x) => s + x.p, 0) / tests.length : null,
    runs, cMed: median(runs.map(x => x.min)), cAcc: firsts.length ? firsts.reduce((s, x) => s + TASK_PTS[x.r], 0) / firsts.length : null, cN: runs.length,
    notes: notes.length, noteTopics: new Set(notes.map(x => x.t)).size,
    done, doneTop: done.filter(x => x.kind === "top").length, doneRev: done.filter(x => x.kind === "rev").length,
    exp: exp.length, papers
  };
}
/* one number per bucket for the chart and the sparklines */
const PROG_METRICS = {
  ses:   {n:"Sedenia",          f:s => s.ses},
  min:   {n:"Minúty",           f:s => s.min},
  done:  {n:"Hotové položky",   f:s => s.done.length, plan:s => s.exp},
  ex:    {n:"Príklady",         f:s => s.ex},
  c:     {n:"Časť C (min/úloha)", f:s => s.cMed, line:EC_TASK_MIN},
  notes: {n:"Poznámky",         f:s => s.notes}
};

/* ---------- topics of a period, for the table ---------- */
function progTopics(E, a, b, area){
  const R = {}, r = x => inRange(x.d, a, b);
  const get = t => R[t] ||= {t, min:0, ex:{ok:0, part:0, bad:0}, test:null, runs:[], notes:0, done:[], ch:false, any:false};
  for(const x of E.ses.filter(r)) for(const t of x.topics){ const o = get(t); o.min += x.m / x.topics.length; o.any = true; }
  for(const x of E.min.filter(r)) for(const t of x.topics){ get(t).min += x.m / x.topics.length; get(t).any = true; }
  for(const x of E.act.filter(r)) for(const t of x.topics) get(t).any = true;
  for(const x of E.ex.filter(r)){ const o = get(x.t); o.ex[x.r]++; o.any = true; }
  for(const x of E.tests.filter(r)){ const o = get(x.t); if(!o.test || x.d >= o.test.d) o.test = x; o.any = true; }
  for(const x of E.runs.filter(r)) if(x.t){ const o = get(x.t); o.runs.push(x); o.any = true; }
  for(const x of E.notes.filter(r)){ get(x.t).notes++; get(x.t).any = true; }
  for(const x of E.done.filter(r)) if(x.t){ get(x.t).done.push(x); get(x.t).any = true; }
  for(const x of E.lvch.filter(r)){ get(x.t).ch = true; get(x.t).any = true; }
  const [l0] = lvAtDays([addDays(a, -1)]);
  return Object.values(R).filter(o => o.any && BY_ID[o.t] && progInArea(o.t, area)).map(o => {
    o.lv = lv(o.t); o.lv0 = lvWith(o.t, l0.get);
    o.cMed = median(o.runs.map(x => x.min));
    o.exN = o.ex.ok + o.ex.part + o.ex.bad;
    return o;
  });
}
/* where a topic stands in the plan, as short text + class */
function progPlanTxt(o, a, b){
  if(PLAN_NONE) return ["", ""];
  const d = o.done.find(x => x.kind === "top"), rv = o.done.find(x => x.kind === "rev");
  if(d){
    const end = planEndOf(d.x), st = planStartOf(d.x);
    return [`hotové ${fmtD(d.d)} · ${d.d < st ? "vopred" : d.d <= end ? "načas" : `neskoro o ${dayDiff(end, d.d)} d.`}`, d.d <= end ? "ok" : "late"];
  }
  if(rv) return [`opakovanie hotové ${fmtD(rv.d)}`, "ok"];
  const x = PLAN_ITEMS.find(y => y.id === o.t);
  if(!x) return ["mimo plánu", "muted"];
  if(planStatus(x) === 2){ const dd = planDoneAt(x.id); return [`hotové ${dd ? fmtD(dd) : ""}`, "ok"]; }
  const end = planEndOf(x), t = todayIso();
  if(end < t) return [`mešká ${dayDiff(end, t)} ${plural(dayDiff(end, t), "deň", "dni", "dní")}`, "late"];
  const st = planStartOf(x);
  return [st > t ? `na rade ${fmtD(st)}` : `beží do ${fmtD(end)}`, "muted"];
}

/* ---------- text for an AI, CSV ---------- */
const progMinTxt = m => m >= 60 ? `${Math.floor(m / 60)} h ${String(Math.round(m % 60)).padStart(2, "0")} min` : `${Math.round(m)} min`;
const progPct = p => p == null ? "—" : `${Math.round(p * 100)} %`;
function progText(o){
  const P = progPeriod(o), E = progEvents(), s = progStats(E, P.from, P.end, o.area), c = P.pFrom ? progStats(E, P.pFrom, P.pTo, o.area) : null;
  const dif = (v, w, f = x => x) => c && w != null && v != null ? ` (${v - w >= 0 ? "+" : "−"}${f(Math.abs(v - w))})` : "";
  const L = [`POKROK ${P.label}${c ? ` (porovnanie: ${fmtD(P.pFrom)} – ${fmtD(P.pTo)})` : ""}${o.area ? ` · oblasť ${PROG_AREA_OPTS.find(x => x[0] === o.area)[1]}` : ""}`];
  L.push(`Sedenia ${s.ses}${dif(s.ses, c && c.ses)}, čas ${progMinTxt(s.min)}${dif(s.min, c && c.min, progMinTxt)}, študijné dni ${s.days} z ${P.days}`);
  if(!PLAN_NONE) L.push(`Hotové položky plánu: ${s.done.map(x => x.x.id).join(", ") || "žiadne"} (plán čakal ${s.exp})`);
  if(s.ex) L.push(`Príklady z teórie ${s.ex}: ✓ ${s.exN.ok}, ½ ${s.exN.part}, ✗ ${s.exN.bad}`);
  if(s.tests.length) L.push(`Testy z tém: ${s.tests.map(x => `${x.t} ${progPct(x.p)}`).join(", ")}`);
  if(s.cN) L.push(`Časť C: ${s.cN} ${plural(s.cN, "pokus", "pokusy", "pokusov")}${s.cMed != null ? `, medián ${minNum(s.cMed)} min (cieľ ${EC_TASK_MIN})` : ""}${s.cAcc != null ? `, ${progPct(s.cAcc)} správne` : ""}`);
  if(s.papers.length) L.push(`Celé testy: ${s.papers.map(x => `${x.id} ${x.s}/${x.m}`).join(", ")}`);
  const tp = progTopics(E, P.from, P.end, o.area);
  const weak = tp.filter(x => (x.test && x.test.p < TEST_WEAK) || (x.cMed && x.cMed > EC_TASK_MIN)).map(x => `${x.t}${x.test ? ` test ${progPct(x.test.p)}` : ""}${x.cMed ? ` ${minNum(x.cMed)} min/úloha` : ""}`);
  if(weak.length) L.push(`Slabšie: ${weak.slice(0, 8).join("; ")}${weak.length > 8 ? ` a ${weak.length - 8} ďalších` : ""}`);
  const up = tp.filter(x => x.lv > x.lv0).map(x => `${x.t} ${LV[x.lv0].label} → ${LV[x.lv].label}`);
  if(up.length) L.push(`Úroveň vyššie: ${up.slice(0, 10).join("; ")}${up.length > 10 ? ` a ${up.length - 10} ďalších` : ""}`);
  const [e0, e1] = lvAtDays([addDays(P.from, -1), P.end]).map(x => estWith(x.get));
  L.push(`Odhad testu: ${Math.round(e1 / 30 * 100)} % (${e1 >= e0 ? "+" : "−"}${Math.abs(Math.round((e1 - e0) / 30 * 100))} p. b. za obdobie)`);
  if(!PLAN_NONE && todayIso() >= PLAN_START){ const pc = planPace(); L.push(`Tempo: ${Math.abs(pc.delta) < 0.5 ? "podľa plánu" : pc.delta > 0 ? `náskok ${calNum(pc.delta)} ${skSed(pc.delta)}` : `sklz ${calNum(-pc.delta)} ${skSed(-pc.delta)}`}`); }
  return L.join("\n") + "\n";
}
function progCsv(o){
  const P = progPeriod(o), E = progEvents();
  const head = ["den", "sedenia", "minuty", "studijny_den", "priklady_ok", "priklady_cast", "priklady_zle", "testy_z_tem", "testy_priemer_pct",
    "cast_c_pokusy", "cast_c_median_min", "poznamky", "hotove_polozky", "plan_cakal", "odhad_bodov"];
  const lvs = lvAtDays(daysIn(P.from, P.end));
  const rows = lvs.map(({d, get}) => {
    const s = progStats(E, d, d, o.area);
    return [d, s.ses, Math.round(s.min), s.days, s.exN.ok, s.exN.part, s.exN.bad, s.tests.length, s.testAvg == null ? "" : Math.round(s.testAvg * 100),
      s.cN, s.cMed == null ? "" : s.cMed.toFixed(1), s.notes, s.done.map(x => x.x.id).join(" "), s.exp, estWith(get).toFixed(1)];
  });
  return [head, ...rows].map(r => r.map(v => /[",;\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v).join(",")).join("\n") + "\n";
}
function downloadCsv(text, name){
  const blob = new Blob(["\ufeff" + text], {type:"text/csv"});
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
