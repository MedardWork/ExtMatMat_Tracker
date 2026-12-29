/* ============================================================
   POKROK — everything the app records about studying, for a period you choose (#/pokrok)
   The numbers come from js/progress.js. The period and the switches are kept per device (navMem.prog):
   p = period (PROG_PERIODS), from / to = a custom one, cmp = compare with the period before, grp = buckets
   (auto | d | w | m), area = one block or Matematik A, metric = the series of the chart, tr = the plan's track,
   sort = the column the topic table is sorted by, dk = the level map also shows the Danish topics.
   ============================================================ */
const progUi = {asOf: null};   /* the level map's day (null = the period's last day); not kept */
const progO = () => {
  const m = navMem.prog;
  return {p: PROG_PERIODS.some(x => x[0] === m.p) ? m.p : "week", from: m.from || "", to: m.to || "", cmp: m.cmp !== false,
    grp: m.grp || "auto", area: PROG_AREA_OPTS.some(x => x[0] === m.area) ? m.area || "" : "", metric: PROG_METRICS[m.metric] ? m.metric : "min",
    tr: m.tr || "", sort: m.sort || "t", dk: !!m.dk};
};
const progSet = (k, v) => { navMem.prog[k] = v; navSave(); };

/* what the numbers are compared with, grouped by and narrowed to (phones: in a sheet) */
function progFilters(o, P){
  const opt = (list, cur) => list.map(([k, n]) => `<option value="${k}"${k === cur ? " selected" : ""}>${esc(n)}</option>`).join("");
  return `<div class="prog-row">
          ${P.pFrom ? `<label><span class="prog-lbl">Porovnať</span><select data-in="prog-sel" data-k="cmp">${opt([["1", "s predchádzajúcim obdobím"], ["0", "nič"]], o.cmp ? "1" : "0")}</select></label>` : ""}
          <label><span class="prog-lbl">Po</span><select data-in="prog-sel" data-k="grp">${opt([["auto", "automaticky"], ["d", "dňoch"], ["w", "týždňoch"], ["m", "mesiacoch"]], o.grp)}</select></label>
          <label><span class="prog-lbl">Oblasť</span><select data-in="prog-sel" data-k="area">${opt(PROG_AREA_OPTS, o.area)}</select></label>
          ${PLAN_TRACKS.length ? `<label><span class="prog-lbl">Skúška</span><select data-in="prog-sel" data-k="tr">${opt([["", "všetky"], ...["", ...PLAN_TRACKS].map(t => ["t:" + t, planTrackName(t)])], o.tr)}</select></label>` : ""}
          <span class="prog-scope"><span class="prog-lbl">Rozsah</span>${ecScopeSwitch("prog")}</span>
        </div>`;
}
/* phones: one part of the page at a time */
const PROG_PANES = [["suhrn", "Súhrn"], ["plan", "Plán"], ["temy", "Témy"], ["testy", "Testy"]];
function renderProgPhone(host){
  const o = progO(), P = progPeriod(o), E = progEvents(), pane = PROG_PANES.some(p => p[0] === navMem.prog.pane) ? navMem.prog.pane : "suhrn";
  const set = [o.area && PROG_AREA_OPTS.find(x => x[0] === o.area)[1], o.tr && "jedna skúška", o.grp !== "auto" && "po " + {d:"dňoch", w:"týždňoch", m:"mesiacoch"}[o.grp]].filter(Boolean);
  host.innerHTML = `<div class="page prog phone">
    <nav class="seg-tabs" aria-label="Časti pokroku">${PROG_PANES.map(([k, n]) => `<button data-act="prog-pane" data-k="${k}" aria-pressed="${k === pane}">${n}</button>`).join("")}</nav>
    <div class="prog-when">
      <label><select data-in="prog-per" aria-label="Obdobie">${PROG_PERIODS.map(([k, n]) => `<option value="${k}"${k === o.p ? " selected" : ""}>${n}</option>`).join("")}</select></label>
      <button class="filter-btn${set.length ? " on" : ""}" data-act="prog-more" aria-haspopup="dialog">${set.length ? esc(set.join(", ")) : "Filter"}</button>
    </div>
    ${o.p === "custom" ? `<div class="prog-when"><label class="prog-date">od <input type="date" data-in="prog-date" data-k="from" value="${P.from}"></label><label class="prog-date">do <input type="date" data-in="prog-date" data-k="to" value="${P.to}"></label></div>` : ""}
    <p class="prog-lab">${P.label}${P.pFrom && o.cmp ? ` · porovnané s ${fmtD(P.pFrom)} – ${fmtD(P.pTo)}` : ""}</p>
    ${pane === "suhrn" ? progTiles(o, P, E) + progChart(o, P, E) + progHeat(P, E)
      : pane === "plan" ? progBurn(o, P) + `<section class="card plan-pace" id="planPace"></section><section class="card" id="planForecast"></section>`
      : pane === "temy" ? progMap(o, P) + progLevels(o, P) + progTable(o, P, E)
      : progTests(o, P, E) + progSpeed(o, P, E) + progExamples(o, P, E)}
    ${pane === "suhrn" ? `<div class="lv-acts"><button class="btn ghost" data-act="prog-copy">Kopírovať pre AI</button><button class="btn ghost" data-act="prog-csv">Stiahnuť CSV</button></div>` : ""}
  </div>`;
  if(pane === "plan"){ renderPlanPace(); renderPlanForecast(); }
}
action("prog-pane", el => { progSet("pane", el.dataset.k); render(); scrollTo(0, 0); });
action("prog-more", () => openSheet(() => `<div class="prog">${progFilters(progO(), progPeriod(progO()))}</div>`, {title:"Čo sa ráta", cls:"fl", live:true}));
onInput("prog-per", el => { progSet("p", el.value); progUi.asOf = null; render(); });

VIEWS.pokrok = {
  title: () => "Pokrok",
  render(host){
    if(isPhone()){ renderProgPhone(host); return; }
    const o = progO(), P = progPeriod(o), E = progEvents();
    host.innerHTML = `<div class="page prog">
      <header class="page-head prog-head">
        <div>
          <h1>Pokrok</h1>
          <p class="sub">Všetko, čo appka o tvojom učení zbiera, za obdobie, ktoré si vyberieš: <b>${P.label}</b>${P.pFrom && o.cmp ? `, porovnané s ${fmtD(P.pFrom)} – ${fmtD(P.pTo)}` : ""}</p>
        </div>
        <div class="prog-acts">
          <button class="btn ghost small" data-act="prog-copy">Kopírovať pre AI</button>
          <button class="btn ghost small" data-act="prog-csv">Stiahnuť CSV</button>
        </div>
      </header>
      <section class="card prog-ctl">
        <div class="prog-row"><span class="prog-lbl">Obdobie</span>
          ${PROG_PERIODS.map(([k, n]) => `<button class="prog-chip${k === o.p ? " on" : ""}" data-act="prog-p" data-k="${k}">${n}</button>`).join("")}
          ${o.p === "custom" ? `<label class="prog-date">od <input type="date" data-in="prog-date" data-k="from" value="${P.from}"></label>
            <label class="prog-date">do <input type="date" data-in="prog-date" data-k="to" value="${P.to}"></label>` : ""}
        </div>
        ${progFilters(o, P)}
      </section>
      ${progTiles(o, P, E)}
      <div class="prog-two">
        ${progChart(o, P, E)}
        ${progHeat(P, E)}
      </div>
      ${progBurn(o, P)}
      ${progTable(o, P, E)}
      <div class="prog-two">
        ${progMap(o, P)}
        ${progSpeed(o, P, E)}
      </div>
      <div class="prog-two">
        ${progTests(o, P, E)}
        ${progExamples(o, P, E)}
      </div>
      <div class="prog-two">
        ${progLevels(o, P)}
        <section class="card prog-ai">${progH("Súhrn pre AI", "")}
          <pre class="prog-pre">${esc(progText(o))}</pre>
          <p class="prog-why">To isté ako krátky text, na vloženie tutorovi alebo do plánovania. CSV dá čísla obdobia po dňoch do tabuľky.</p>
          <div class="prog-acts"><button class="btn small" data-act="prog-copy">Kopírovať</button> <button class="btn ghost small" data-act="prog-csv">Stiahnuť CSV</button></div>
        </section>
      </div>
    </div>`;
  }
};

/* ---------- small writers ---------- */
const progH = (title, tag, extra = "") => `<div class="prog-sh"><h2>${title}</h2>${tag ? `<span class="prog-tag">${tag}</span>` : ""}${extra}</div>`;
/* with many columns only some get a label: every k-th, counted from the last */
const progThin = (n, i) => n <= 16 || (n - 1 - i) % Math.ceil(n / 12) === 0;
const progNum = v => (Math.round(v * 10) / 10).toString().replace(".", ",");
function progSpark(vals){
  const v = vals.map(x => x == null ? 0 : x), mx = Math.max(...v, 1), n = v.length;
  if(n < 2) return "";
  const pts = v.map((y, i) => `${(i * 64 / (n - 1)).toFixed(1)},${(18 - y / mx * 16).toFixed(1)}`).join(" ");
  return `<svg class="prog-spark" viewBox="0 0 64 20" aria-hidden="true"><polyline points="${pts}"/></svg>`;
}
/* "▲ 2" against the period before; better = 1 when more is better, -1 when less is */
function progDelta(v, w, fmt = progNum, better = 1){
  if(v == null || w == null) return "";
  const d = v - w;
  if(Math.abs(d) < 1e-9) return `<span class="prog-d">=</span>`;
  return `<span class="prog-d ${d * better > 0 ? "up" : "down"}">${d > 0 ? "▲" : "▼"} ${fmt(Math.abs(d))}</span>`;
}

/* ---------- 1. tiles ---------- */
function progTiles(o, P, E){
  const s = progStats(E, P.from, P.end, o.area), c = P.pFrom && o.cmp ? progStats(E, P.pFrom, P.pTo, o.area) : null;
  const B = progBuckets(P.from, P.end, o.grp).list.map(b => progStats(E, b.from, b.to, o.area));
  const ser = f => B.map(f);
  const lvs = lvAtDays([addDays(P.from, -1), P.end]);
  const est = estWith(lvs[1].get), est0 = estWith(lvs[0].get);
  const estB = lvAtDays(progBuckets(P.from, P.end, o.grp).list.map(b => b.to)).map(x => estWith(x.get));
  const last = s.papers[s.papers.length - 1];
  const tile = (label, value, delta, sub, spark, cls = "") => `<div class="prog-tile ${cls}"><span class="prog-lbl">${label}</span>
    <div class="prog-tv"><b>${value}</b>${delta}</div><div class="prog-ts"><span>${sub}</span>${spark}</div></div>`;
  const T1 = [
    tile("Sedenia", s.ses, c ? progDelta(s.ses, c.ses) : "", s.ses ? `najdlhšie ${progMinTxt(s.longest)}` : "zo zápisu sedení", progSpark(ser(x => x.ses))),
    tile("Čas učenia", s.hasMin ? progMinTxt(s.min) : "—", c && s.hasMin ? progDelta(s.min, c.min, progMinTxt) : "", s.ses && s.min ? `Ø ${Math.round(s.min / s.ses)} min na sedenie` : "minúty zo zápisu", progSpark(ser(x => x.min))),
    tile("Študijné dni", `${s.days} / ${P.days}`, c ? progDelta(s.days, c.days) : "", "dni s čímkoľvek zapísaným", progSpark(ser(x => x.days))),
    PLAN_NONE ? "" : tile("Hotové z plánu", s.done.length, c ? progDelta(s.done.length, c.done.length) : "", `${s.doneTop} ${plural(s.doneTop, "téma", "témy", "tém")}, ${s.doneRev} opak. · plán čakal ${s.exp}`, progSpark(ser(x => x.done.length)), s.done.length < s.exp ? "warn" : ""),
    tile("Príklady z teórie", s.ex, c ? progDelta(s.ex, c.ex) : "", s.ex ? `✓ ${s.exN.ok} · ½ ${s.exN.part} · ✗ ${s.exN.bad}` : "vyriešené príklady", progSpark(ser(x => x.ex))),
    tile("Testy z tém", s.tests.length, s.testAvg != null ? `<span class="prog-d">Ø ${progPct(s.testAvg)}</span>` : "", s.tests.length ? `najslabší ${(() => { const w = s.tests.reduce((a, x) => x.p < a.p ? x : a); return `${w.t} ${progPct(w.p)}`; })()}` : "žiadny v období", progSpark(ser(x => x.tests.length))),
    tile("Časť C", s.cMed != null ? `${minNum(s.cMed)} min` : "—", c ? progDelta(s.cMed, c.cMed, minNum, -1) : "", s.cN ? `medián · ${s.cAcc != null ? progPct(s.cAcc) + " správne · " : ""}${s.cN} ${plural(s.cN, "pokus", "pokusy", "pokusov")}` : `cieľ ${EC_TASK_MIN} min na úlohu`, progSpark(ser(x => x.cMed)), s.cMed > EC_TASK_MIN ? "warn" : ""),
    tile("Poznámky", s.notes, c ? progDelta(s.notes, c.notes) : "", s.notes ? `${s.noteTopics} ${plural(s.noteTopics, "téma", "témy", "tém")}` : "nové poznámky k témam", progSpark(ser(x => x.notes))),
    PLAN_NONE || !PLAN_TESTS.length ? "" : tile("Celé testy", last ? `${progNum(last.s)} / ${last.m}` : "—", "", last ? `${last.id}, ${fmtD(last.d)}` : "žiadny v období", ""),
    tile("Odhad testu", `${Math.round(est / 30 * 100)} %`, progDelta(est / 30 * 100, est0 / 30 * 100, v => `${Math.round(v)} p. b.`), `${progNum(est)} z 30 b. · zmena za obdobie`, progSpark(estB), "est")
  ];
  return `<section class="card">${progH("Súhrn obdobia", o.area ? PROG_AREA_OPTS.find(x => x[0] === o.area)[1] : "", c ? `<span class="prog-note">šípka = oproti ${fmtD(P.pFrom)} – ${fmtD(P.pTo)}</span>` : "")}
    <div class="prog-tiles">${T1.join("")}</div></section>`;
}

/* ---------- 2. the chart ---------- */
function progChart(o, P, E){
  const M = PROG_METRICS[o.metric];
  const cur = progBuckets(P.from, P.end, o.grp), prev = P.pFrom && o.cmp ? progBuckets(P.pFrom, P.pTo, cur.g) : {list:[]};
  const cols = [...prev.list.map(b => ({...b, old:true})), ...cur.list].map(b => {
    const s = progStats(E, b.from, b.to, o.area);
    return {...b, v:M.f(s), plan:M.plan ? M.plan(s) : null};
  });
  const max = Math.max(1e-9, ...cols.map(c => Math.max(c.v || 0, c.plan || 0)), M.line || 0) * 1.1;
  const fmt = v => v == null || v === 0 ? "" : o.metric === "c" ? minNum(v) : Math.round(v);
  const H = 150;
  const bars = cols.map((c, i) => `<div class="pc-col${c.old ? " old" : ""}" title="${fmtD(c.from)}${c.to !== c.from ? " – " + fmtD(c.to) : ""}: ${fmt(c.v) || 0}${c.plan != null ? `, plán ${c.plan}` : ""}">
      <span class="pc-v">${cols.length <= 16 ? fmt(c.v) : ""}</span>
      <div class="pc-bar-w" style="height:${H}px">${c.plan ? `<i class="pc-plan" style="height:${(c.plan / max * H).toFixed(1)}px"></i>` : ""}<i class="pc-bar" style="height:${((c.v || 0) / max * H).toFixed(1)}px"></i></div>
      <span class="pc-x">${progThin(cols.length, i) ? `${c.lab[0]}<br>${c.lab[1]}` : ""}</span></div>`).join("");
  const line = M.line ? `<div class="pc-line" style="bottom:${(M.line / max * H + 18).toFixed(1)}px"><span>${M.line} min</span></div>` : "";
  return `<section class="card prog-wide">${progH("Priebeh v čase", "")}
    <div class="prog-pills">${Object.keys(PROG_METRICS).filter(k => !(k === "done" && PLAN_NONE)).map(k => `<button class="prog-chip${k === o.metric ? " on" : ""}" data-act="prog-metric" data-k="${k}">${PROG_METRICS[k].n}</button>`).join("")}</div>
    <div class="pc">${line}${bars}</div>
    <p class="prog-why">${prev.list.length ? "Svetlé stĺpce = predchádzajúce obdobie, tmavé = vybrané. " : ""}${o.metric === "done" ? "Obrys = koľko položiek mal plán hotových v ten deň." : o.metric === "c" ? `Medián minút na úlohu; čiara = ${EC_TASK_MIN} min, čas na úlohu na skúške.` : o.metric === "min" || o.metric === "ses" ? "Sedenia a minúty prinášajú záznamy zápisu sedení." : ""}</p>
  </section>`;
}

/* ---------- 3. when you study ---------- */
function progHeat(P, E){
  const ses = E.ses.filter(x => inRange(x.d, P.from, P.end) && /^\d\d?:\d\d$/.test(x.from) && /^\d\d?:\d\d$/.test(x.to));
  const head = progH("Kedy sa učím", "");
  if(!ses.length) return `<section class="card prog-side">${head}<p class="prog-empty">V tomto období nie je sedenie s časom od – do. Prinesie ho záznam zápisu sedení (log s „from“ a „to“).</p></section>`;
  const toM = s => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };
  const grid = Array.from({length:7}, () => new Array(24).fill(0));
  let h0 = 23, h1 = 0;
  for(const x of ses){
    const a = toM(x.from), b = Math.max(a, toM(x.to)), wd = (dateOf(x.d).getDay() + 6) % 7;
    for(let h = Math.floor(a / 60); h * 60 < b && h < 24; h++){ grid[wd][h] += Math.min(b, h * 60 + 60) - Math.max(a, h * 60); }
    h0 = Math.min(h0, Math.floor(a / 60)); h1 = Math.max(h1, Math.min(23, Math.ceil(b / 60) - 1));
  }
  h0 = Math.min(h0, 7); h1 = Math.max(h1, 21);
  const mx = Math.max(1, ...grid.flat()), hours = [];
  for(let h = h0; h <= h1; h++) hours.push(h);
  const lvl = v => !v ? 0 : Math.min(4, Math.ceil(v / mx * 4));
  const DN = ["Po", "Ut", "St", "Št", "Pi", "So", "Ne"];
  let best = null;
  grid.forEach((r, i) => r.forEach((v, h) => { if(!best || v > best.v) best = {v, i, h}; }));
  const len = ses.map(x => Math.max(0, toM(x.to) - toM(x.from)));
  return `<section class="card prog-side">${head}
    <div class="ph" style="--n:${hours.length}">
      <span></span>${hours.map(h => `<span class="ph-h">${h % 2 ? "" : h}</span>`).join("")}
      ${grid.map((r, i) => `<span class="ph-d">${DN[i]}</span>${hours.map(h => `<i class="ph-c h${lvl(r[h])}" title="${DN[i]} ${h}:00 – ${h + 1}:00: ${Math.round(r[h])} min"></i>`).join("")}`).join("")}
    </div>
    <div class="ph-leg">menej <i class="ph-c h1"></i><i class="ph-c h2"></i><i class="ph-c h3"></i><i class="ph-c h4"></i> viac minút</div>
    <p class="prog-why">Najviac: <b>${DN[best.i]} ${best.h}:00 – ${best.h + 1}:00</b>. ${ses.length} ${plural(ses.length, "sedenie", "sedenia", "sedení")}, priemerne ${Math.round(len.reduce((a, b) => a + b, 0) / len.length)} min, najdlhšie ${progMinTxt(Math.max(...len))}.</p>
  </section>`;
}

/* ---------- 4. the plan against what was done ---------- */
function progBurn(o, P){
  const head = progH("Plán a skutočnosť", "sedenia položiek plánu, spolu od začiatku");
  if(PLAN_NONE) return `<section class="card">${head}<p class="prog-empty">Bez plánu sa nemá s čím porovnať. <a href="#/kalendar/s">Vytvoriť plán s AI</a></p></section>`;
  const tr = o.tr.startsWith("t:") ? o.tr.slice(2) : null, t = todayIso();
  const its = PLAN_ITEMS.filter(x => planItemIn(x) && (tr == null || x.tr === tr));
  const total = its.reduce((a, x) => a + x.s, 0) || 1;
  const m = planMeasured();
  const fcIt = m ? m.fc.items.filter(it => its.includes(it.x) && it.at) : [];
  const a = PLAN_START, b = [PLAN_END, ...fcIt.map(it => it.at)].sort().pop();
  const W = isPhone() ? 380 : 700, H = 230, L = isPhone() ? 36 : 40, R = W - 10, Tp = 12, B = 200, span = Math.max(1, dayDiff(a, b));
  const X = d => L + (R - L) * dayDiff(a, d) / span, Y = v => B - (B - Tp) * v / total;
  const step = list => { let cum = 0; const pts = [[X(a), Y(0)]]; for(const [d, s] of list.sort((p, q) => p[0].localeCompare(q[0]))){ pts.push([X(d), Y(cum)]); cum += s; pts.push([X(d), Y(cum)]); } return {pts, cum}; };
  const plan = step(its.map(x => [planEndOf(x), x.s]));
  plan.pts.push([X(b), plan.pts[plan.pts.length - 1][1]]);
  const doneL = its.filter(x => planStatus(x) === 2 && planDoneAt(x.id)).map(x => [planDoneAt(x.id), x.s]);
  const done = step(doneL); done.pts.push([X(t), done.pts[done.pts.length - 1][1]]);
  let fc = done.cum; const fcPts = [[X(t), Y(fc)]];
  for(const it of fcIt){ fc += it.x.s; fcPts.push([X(it.at), Y(fc)]); }
  const pl = pts => pts.map(p => p.map(v => v.toFixed(1)).join(",")).join(" ");
  const pc = planPace(tr == null ? undefined : tr);
  const cut = m ? m.fc.cut.filter(x => its.includes(x)).reduce((s, x) => s + x.s, 0) : 0;
  const months = [];
  for(let d = a.slice(0, 8) + "01"; d <= b; ){ if(d >= a) months.push(d); const x = dateOf(d); x.setMonth(x.getMonth() + 1, 1); d = isoOf(x.getTime()); }
  const band = P.from <= b && P.end >= a ? `<rect class="pb-band" x="${X(P.from < a ? a : P.from).toFixed(1)}" y="${Tp}" width="${Math.max(2, X(P.end > b ? b : P.end) - X(P.from < a ? a : P.from) + (R - L) / span).toFixed(1)}" height="${B - Tp}"/>` : "";
  const svg = `<svg class="pb" viewBox="0 0 ${W} ${H}" role="img" aria-label="Plán a hotové položky v čase">
    <rect class="pb-bg" x="${L}" y="${Tp}" width="${R - L}" height="${B - Tp}"/>${band}
    ${[0.5, 1].map(f => `<line class="pb-grid" x1="${L}" x2="${R}" y1="${Y(total * f).toFixed(1)}" y2="${Y(total * f).toFixed(1)}"/><text class="pb-t" x="${L - 5}" y="${(Y(total * f) + 4).toFixed(1)}" text-anchor="end">${Math.round(total * f)}</text>`).join("")}
    <text class="pb-t" x="${L - 5}" y="${B + 4}" text-anchor="end">0</text>
    ${months.map(d => `<line class="pb-grid" x1="${X(d).toFixed(1)}" x2="${X(d).toFixed(1)}" y1="${B}" y2="${B + 4}"/><text class="pb-t" x="${X(d).toFixed(1)}" y="${B + 16}" text-anchor="middle">${MONTHS[dateOf(d).getMonth()].slice(0, 3)}</text>`).join("")}
    <polyline class="pb-plan" points="${pl(plan.pts)}"/>
    ${fcPts.length > 1 ? `<polyline class="pb-fc" points="${pl(fcPts)}"/>` : ""}
    <polyline class="pb-done" points="${pl(done.pts)}"/>
    ${t >= a && t <= b ? `<line class="pb-today" x1="${X(t).toFixed(1)}" x2="${X(t).toFixed(1)}" y1="${Tp}" y2="${B}"/><text class="pb-t today" x="${(X(t) + 4).toFixed(1)}" y="${Tp + 12}">dnes</text>` : ""}
    ${PLAN_EXAMS.filter(e => e.d >= a && e.d <= b).map(e => `<line class="pb-exam" x1="${X(e.d).toFixed(1)}" x2="${X(e.d).toFixed(1)}" y1="${Tp}" y2="${B}"/><text class="pb-t" x="${(X(e.d) - 4).toFixed(1)}" y="${B - 6}" text-anchor="end">${esc(e.n)}</text>`).join("")}
  </svg>`;
  const verdict = Math.abs(pc.delta) < 0.5 ? "Presne podľa plánu." : pc.delta > 0 ? `Náskok <b>${calNum(pc.delta)} ${skSed(pc.delta)}</b>.` : `Sklz <b>${calNum(-pc.delta)} ${skSed(-pc.delta)}</b>.`;
  return `<section class="card">${head}
    <div class="pb-wrap"><div class="pb-fig">${svg}</div>
    <div class="pb-side">
      <div><i class="pb-k plan"></i> plán: kedy mala byť položka hotová</div>
      <div><i class="pb-k done"></i> skutočne hotové</div>
      <div><i class="pb-k fc"></i> odhad pri tempe za posledných ${m ? m.days : PLAN_RATE_DAYS} dní</div>
      <div><i class="pb-k band"></i> vybrané obdobie</div>
      <p class="pb-v ${pc.delta < -0.5 || cut ? "late" : ""}">${verdict} ${m ? `Tempo ${calNum(m.rate)} ${skSed(m.rate)} za týždeň, treba ${rateTxt(m.need)}.` : ""} ${cut ? `Pri tomto tempe ostane <b>${calNum(cut)} ${skSed(cut)} pod čiarou</b>.` : m && m.rate ? "Pri tomto tempe sa stihne všetko." : ""}</p>
    </div></div>
  </section>`;
}

/* ---------- 5. topics of the period ---------- */
const PROG_SORT = {
  t:   [(a, b) => a.t.localeCompare(b.t, "sk", {numeric:true}), "Téma"],
  min: [(a, b) => b.min - a.min, "Čas"],
  ex:  [(a, b) => b.exN - a.exN, "Príklady ✓ / ½ / ✗"],
  test:[(a, b) => (a.test ? a.test.p : 9) - (b.test ? b.test.p : 9), "Test z témy"],
  c:   [(a, b) => (b.cMed || 0) - (a.cMed || 0), "Časť C"],
  lv:  [(a, b) => (b.lv - b.lv0) - (a.lv - a.lv0) || b.lv - a.lv, "Úroveň"]
};
function progTable(o, P, E){
  const list = progTopics(E, P.from, P.end, o.area).sort((PROG_SORT[o.sort] || PROG_SORT.t)[0]);
  const head = progH(`Témy v tomto období <span class="count">${list.length}</span>`, "", `<span class="prog-note">klik na stĺpec zoradí · klik na tému ju otvorí</span>`);
  if(!list.length) return `<section class="card">${head}<p class="prog-empty">V tomto období nie je pri žiadnej téme nič zapísané.</p></section>`;
  const dots = v => `<span class="pt-dots l${v}">${"●".repeat(Math.max(0, v))}${"○".repeat(4 - Math.max(0, v))}</span>`;
  const th = k => `<th scope="col"><button class="pt-sort${o.sort === k ? " on" : ""}" data-act="prog-sort" data-k="${k}">${PROG_SORT[k][1]}${o.sort === k ? " ▾" : ""}</button></th>`;
  const rows = list.map(x => {
    const [pt, pc] = progPlanTxt(x, P.from, P.end);
    return `<tr>
      <th scope="row"><a href="#/tema/${x.t}">${x.t} ${esc(shortName(BY_ID[x.t]))}</a></th>
      <td data-l="Čas"${x.min ? "" : ` class="nil"`}>${x.min ? progMinTxt(x.min) : "—"}</td>
      <td data-l="Príklady"${x.exN ? "" : ` class="nil"`}>${x.exN ? `<span class="m-ok">${x.ex.ok}</span> / <span class="m-part">${x.ex.part}</span> / <span class="m-bad">${x.ex.bad}</span>` : "—"}</td>
      <td data-l="Test"${x.test ? "" : ` class="nil"`}>${x.test ? `<a class="tt-badge ${testCls(x.t, x.test.x)}" href="${testHref(x.t, x.test.x)}">${progPct(x.test.p)}</a>` : `<span class="muted">—</span>`}</td>
      <td data-l="Časť C"${x.cMed != null ? "" : ` class="nil"`}>${x.cMed != null ? `<span class="${x.cMed > EC_TASK_MIN ? "m-bad" : ""}">${minNum(x.cMed)} min</span>` : "—"}</td>
      <td>${dots(x.lv)} ${LV[x.lv].label}${x.lv > x.lv0 ? ` <span class="m-ok" title="z „${LV[x.lv0].label}“">↑</span>` : x.lv < x.lv0 ? ` <span class="m-bad" title="z „${LV[x.lv0].label}“">↓</span>` : ""}</td>
      <td data-l="Plán" class="${pc}">${pt}</td></tr>`;
  }).join("");
  const sum = (f) => list.reduce((a, x) => a + f(x), 0);
  const tst = list.filter(x => x.test);
  return `<section class="card">${head}
    <div class="pt-wrap"><table class="pt">
      <thead><tr>${th("t")}${th("min")}${th("ex")}${th("test")}${th("c")}${th("lv")}<th scope="col">Plán</th></tr></thead>
      <tbody>${rows}</tbody>
      <tfoot><tr><th scope="row">Spolu ${list.length} ${plural(list.length, "téma", "témy", "tém")}</th>
        <td>${progMinTxt(sum(x => x.min))}</td><td>${sum(x => x.ex.ok)} / ${sum(x => x.ex.part)} / ${sum(x => x.ex.bad)}</td>
        <td>${tst.length ? `Ø ${progPct(tst.reduce((a, x) => a + x.test.p, 0) / tst.length)}` : "—"}</td><td></td>
        <td>${list.filter(x => x.lv > x.lv0).length}× ↑</td><td>${list.filter(x => x.done.some(d => d.kind === "top")).length} hotové</td></tr></tfoot>
    </table></div>
  </section>`;
}

/* ---------- 6. the level map ---------- */
function progMap(o, P){
  const first = (state.lvLog || [])[0], start = first ? isoOf(first.at) : todayIso(), t = todayIso();
  const days = daysIn(start < t ? start : t, t);
  const asOf = progUi.asOf && progUi.asOf >= days[0] && progUi.asOf <= t ? progUi.asOf : P.end;
  const [g0, g1] = lvAtDays([addDays(P.from, -1), asOf]);
  const keys = o.area ? (o.area === "dk" ? Object.keys(DK_AREAS) : [o.area]) : [...Object.keys(AREAS), ...(o.dk ? Object.keys(DK_AREAS) : [])];
  let changed = 0;
  const rows = keys.map(k => {
    const its = T.filter(x => x.area === k && !isOff(x.id));
    if(!its.length) return "";
    return `<div class="pm-row"><span class="pm-a">${esc((AREAS[k] || DK_AREAS[k]).name.split(",")[0])}</span><div class="pm-sqs">${its.map(x => {
      const v = lvWith(x.id, g1.get), v0 = lvWith(x.id, g0.get), ch = v !== v0 && asOf >= P.from;
      if(ch) changed++;
      return `<a class="pm-sq l${v}${ch ? " ch" : ""}${topicIn(x.id) ? "" : " out"}" href="#/tema/${x.id}" title="${x.id} ${esc(shortName(x))}: ${LV[v].label}${ch ? ` (pred obdobím ${LV[v0].label})` : ""}"></a>`;
    }).join("")}</div></div>`;
  }).join("");
  const hf = state.prefs.histFrom;
  return `<section class="card prog-wide">${progH("Mapa úrovní", "", `<label class="pm-dk"><input type="checkbox" data-in="prog-dk"${o.dk ? " checked" : ""}> aj Matematik A</label>`)}
    ${rows}
    <div class="pm-leg">${LV.map((l, i) => `<span><i class="pm-sq l${i}"></i>${l.label}</span>`).join("")}<span><i class="pm-sq l0 ch"></i>zmenené v období</span></div>
    <label class="pm-slide"><span>Stav k <b>${fmtD(asOf)} ${asOf.slice(0, 4)}</b></span>
      <input type="range" min="0" max="${days.length - 1}" value="${Math.max(0, days.indexOf(asOf))}" data-in="prog-asof" aria-label="Deň, ku ktorému mapa ukazuje úrovne"></label>
    <p class="prog-why">Štvorček = téma, farba = úroveň k zvolenému dňu, rámik = úroveň sa v období zmenila (${changed}). Bledé sú mimo rozsahu učenia.${hf && days[0] < hf ? ` Pred ${fmtD(hf)} appka ukladala len poslednú zmenu každej podtémy, takže skoršie dni sú len približné.` : ""}</p>
  </section>`;
}

/* ---------- 7. Part C speed ---------- */
function progSpeed(o, P, E){
  const runs = E.runs.filter(x => inRange(x.d, P.from, P.end) && (!o.area || progInArea(x.t, o.area)));
  const head = progH("Rýchlosť časti C", "");
  if(!runs.length) return `<section class="card prog-side">${head}<p class="prog-empty">V tomto období nie je žiadna úloha na čas. „Riešim“ pri úlohe z maturít spustí stopky.</p></section>`;
  const a = dateOf(P.from).getTime(), b = dateOf(P.end).getTime() + 86400000;
  const timed = runs.filter(x => x.min != null), top = Math.max(EC_TASK_MIN * 2 + 2, ...timed.map(x => Math.min(20, x.min)));
  const y = m => (1 - Math.min(m, top) / top) * 100;
  const dots = timed.map(x => `<i class="ps-dot r-${x.r || "no"}" style="left:${(2 + 96 * (x.at - a) / (b - a)).toFixed(1)}%;top:${y(x.min).toFixed(1)}%" title="${fmtDW(x.d)}: ${clockTxt(x.min * 60)}${x.r ? " " + TASK_MARK[x.r][0] : ""}${x.t ? ` · ${x.t}` : ""}${x.diff ? ` · obťažnosť ${x.diff}` : ""}"></i>`).join("");
  const byD = [1, 2, 3].map(d => {
    const rs = runs.filter(x => x.diff === d), f = rs.filter(x => x.first && x.r), med = median(rs.map(x => x.min));
    return `<div class="ps-d"><span class="prog-lbl">${["", "ľahké", "stredné", "ťažké"][d]}</span><b>${med != null ? minNum(med) + " min" : "—"}</b>${f.length ? ` · ${progPct(f.reduce((s, x) => s + TASK_PTS[x.r], 0) / f.length)}` : ""}<small>${rs.length} ${plural(rs.length, "pokus", "pokusy", "pokusov")}</small></div>`;
  }).join("");
  return `<section class="card prog-side">${head}
    <div class="ps"><span class="ps-y top">${top}</span><span class="ps-y bot">0</span>
      <div class="ps-5" style="top:${y(EC_TASK_MIN).toFixed(1)}%"><span>${EC_TASK_MIN} min na úlohu</span></div>${dots}</div>
    <div class="ps-x"><span>${fmtD(P.from)}</span><span>${fmtD(P.end)}</span></div>
    <div class="ps-leg"><span><i class="ps-dot r-ok"></i>✓</span><span><i class="ps-dot r-part"></i>½</span><span><i class="ps-dot r-bad"></i>✗</span></div>
    <div class="ps-ds">${byD}</div>
    <p class="prog-why">Bodka = jeden pokus. Obťažnosť je z mapy minulých testov; úlohy testov označené EČ ju nemajú.</p>
  </section>`;
}

/* ---------- 8. tests ---------- */
function progTests(o, P, E){
  const tests = E.tests.filter(x => inRange(x.d, P.from, P.end) && progInArea(x.t, o.area)), papers = E.papers.filter(x => inRange(x.d, P.from, P.end));
  const head = progH("Testy", "z tém a celé testy");
  if(!tests.length && !papers.length) return `<section class="card prog-wide">${head}<p class="prog-empty">V tomto období nie je žiadny test.</p></section>`;
  const n = Math.max(1, dayDiff(P.from, P.end)), X = d => 3 + 94 * dayDiff(P.from, d) / n;
  const pp = papers.map(x => [X(x.d), 100 - x.s / x.m * 100]);
  const bub = tests.map(x => `<a class="pt-b ${testCls(x.t, x.x)}" href="${testHref(x.t, x.x)}" style="left:${X(x.d).toFixed(1)}%;top:${(100 - x.p * 100).toFixed(1)}%" title="${fmtD(x.d)} ${x.t} ${esc(shortName(BY_ID[x.t]))}: ${progPct(x.p)}">${x.t} ${Math.round(x.p * 100)}</a>`).join("");
  return `<section class="card prog-wide">${head}
    <div class="pt-ch">
      ${GAUGE_MARKS.map(m => `<div class="pt-m" style="top:${(100 - m).toFixed(1)}%"><span>${Math.round(m)} %</span></div>`).join("")}
      ${pp.length > 1 ? `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pp.map(p => p.map(v => v.toFixed(1)).join(",")).join(" ")}" vector-effect="non-scaling-stroke"/></svg>` : ""}
      ${papers.map((x, i) => `<i class="pt-sq" style="left:${pp[i][0].toFixed(1)}%;top:${pp[i][1].toFixed(1)}%" title="${x.id} ${fmtD(x.d)}: ${progNum(x.s)} / ${x.m}"></i>`).join("")}
      ${bub}
      <span class="ps-y top">100</span><span class="ps-y bot">0 %</span>
    </div>
    <div class="ps-x"><span>${fmtD(P.from)}</span><span>${fmtD(P.end)}</span></div>
    <p class="prog-why">Bublinky = testy z tém (klik otvorí test). ${papers.length ? "Štvorce = celé testy z plánu, v % z bodov." : ""}</p>
  </section>`;
}

/* ---------- 9. worked examples ---------- */
function progExamples(o, P, E){
  const ex = E.ex.filter(x => inRange(x.d, P.from, P.end) && progInArea(x.t, o.area));
  const head = progH("Príklady z teórie", "");
  if(!ex.length) return `<section class="card prog-side">${head}<p class="prog-empty">V tomto období nie je vyriešený žiadny príklad z teórie.</p></section>`;
  const keys = [...Object.keys(AREAS), "dk"];
  const rows = keys.map(k => {
    const xs = ex.filter(x => progInArea(x.t, k));
    if(!xs.length) return "";
    const c = {ok:0, part:0, bad:0}; xs.forEach(x => c[x.r]++);
    const w = v => (v / xs.length * 100).toFixed(1);
    return `<div class="pe-r"><div class="pe-h"><span>${esc(PROG_AREA_OPTS.find(x => x[0] === k)[1])}</span><span class="muted">${xs.length} · ✓ ${progPct((c.ok + c.part / 2) / xs.length)}</span></div>
      <div class="pe-bar"><i class="m-ok" style="width:${w(c.ok)}%"></i><i class="m-part" style="width:${w(c.part)}%"></i><i class="m-bad" style="width:${w(c.bad)}%"></i></div></div>`;
  }).join("");
  const bad = {};
  ex.filter(x => x.r === "bad").forEach(x => bad[x.t] = (bad[x.t] || 0) + 1);
  const worst = Object.entries(bad).sort((a, b) => b[1] - a[1]).slice(0, 5);
  return `<section class="card prog-side">${head}${rows}
    ${worst.length ? `<p class="pe-worst"><span class="prog-lbl">Najviac ✗:</span> ${worst.map(([t, n]) => `<a href="#/tema/${t}/teoria">${t} ${esc(shortName(BY_ID[t]))}</a> ${n}×`).join(", ")}</p>` : ""}
    <p class="prog-why">Pás = podiel ✓ / ½ / ✗ medzi príkladmi vyriešenými v období; percento počíta ½ ako pol.</p>
  </section>`;
}

/* ---------- 10. levels and the estimate over time ---------- */
function progLevels(o, P){
  const bs = progBuckets(P.from, P.end, o.grp).list;
  const its = T.filter(x => x.t === "a" && !isOff(x.id) && topicIn(x.id) && progInArea(x.id, o.area === "dk" ? "" : o.area));
  const snaps = lvAtDays(bs.map(b => b.to));
  const cols = snaps.map((s, i) => {
    const n = [0, 0, 0, 0, 0]; its.forEach(x => n[lvWith(x.id, s.get)]++);
    const all = its.length || 1, est = estWith(s.get);
    return `<div class="pl-col" title="${fmtD(bs[i].to)}: ${n.map((c, v) => `${LV[v].label} ${c}`).join(", ")} · odhad ${Math.round(est / 30 * 100)} %">
      <span class="pl-v">${progThin(snaps.length, i) ? Math.round(est / 30 * 100) : ""}</span>
      <div class="pl-bar">${[0, 1, 2, 3, 4].map(v => `<i class="l${v}" style="height:${(n[v] / all * 100).toFixed(1)}%"></i>`).join("")}</div>
      <span class="pc-x">${progThin(snaps.length, i) ? `${bs[i].lab[0]}<br>${bs[i].lab[1]}` : ""}</span></div>`;
  }).join("");
  const hf = state.prefs.histFrom;
  return `<section class="card prog-wide">${progH("Vývoj úrovní a odhadu", "")}
    <div class="pl">${cols}</div>
    <p class="prog-why">Stĺpec = koľko tém (${its.length}) bolo na ktorej úrovni na konci dňa / týždňa; číslo nad ním = odhad testu v %.${hf && P.from < hf ? ` Zmeny úrovní sa ukladajú od ${fmtD(hf)}; skôr je vidieť len poslednú zmenu každej podtémy.` : ""}</p>
  </section>`;
}

/* ---------- actions ---------- */
action("prog-p", el => { progSet("p", el.dataset.k); progUi.asOf = null; render(); });
action("prog-metric", el => { progSet("metric", el.dataset.k); render(); });
action("prog-sort", el => { progSet("sort", el.dataset.k); render(); });
action("prog-copy", () => copyOr(progText(progO()), "Súhrn obdobia je v schránke."));
action("prog-csv", () => { const P = progPeriod(progO()); downloadCsv(progCsv(progO()), `maturita-pokrok-${P.from}-${P.end}.csv`); });
onInput("prog-sel", el => { const k = el.dataset.k; progSet(k, k === "cmp" ? el.value === "1" : el.value); render(); });
onInput("prog-date", el => { if(/^\d{4}-\d\d-\d\d$/.test(el.value)){ const P = progPeriod(progO()); progSet("from", P.from); progSet("to", P.to); progSet(el.dataset.k, el.value); render(); } });
onInput("prog-dk", el => { progSet("dk", el.checked); render(); });
onInput("prog-asof", el => {
  const first = (state.lvLog || [])[0], t = todayIso(), start = first ? isoOf(first.at) : t;
  progUi.asOf = addDays(start < t ? start : t, +el.value);
  const y = scrollY; render(); scrollTo(0, y);
  const r = $(`[data-in="prog-asof"]`); if(r) r.focus();
});
