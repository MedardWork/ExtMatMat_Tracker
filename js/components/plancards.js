/* ============================================================
   PLAN CARDS — on the overview today by the plan, next topics in the plan's order and the pace;
   in the calendar's "Stav plánu" the pace again, milestones and the plan's rules. The plan's tables come from js/planmodel.js,
   its status helpers from js/views/calendar.js (loaded later; these run only when the overview renders).
   ============================================================ */

/* today's maths blocks with their topics; before the plan starts, its first day */
function renderPlanToday(){
  const host = $("#planToday");
  if(!host) return;
  const t = todayIso();
  let d = t;
  if(PLAN_NONE) d = null;
  else if(!inPlan(d) || !PLAN_SLOTS[d].some(s => s.it || s.k === "math" || s.k === "test")){
    d = Object.keys(PLAN_SLOTS).sort().find(x => x > t && PLAN_SLOTS[x].some(s => s.it || s.k === "math" || s.k === "test")) || null;
  }
  let html = "";
  if(PLAN_NONE) html = `<h2>Študijný plán</h2><p>Zatiaľ nemáš plán. Vytvor si ho s AI v <a href="#/kalendar/s" data-act="plan-goto">Kalendár → Stav plánu</a>: appka z neho spraví kalendár s témami po dňoch a ukáže ti, či ideš podľa plánu.</p>`;
  else if(!d) html = `<h2>Dnes podľa plánu</h2><p class="muted">Plán skončil.</p>`;
  else {
    const slots = groupSlots(PLAN_SLOTS[d]).filter(s => s.it || ["math", "rev", "test", "dses"].includes(s.k));
    const ev = eventsOn(d), ph = phase2On(d);
    html = `<h2>${d === t ? "Dnes podľa plánu" : `Najbližšie podľa plánu · ${WEEKDAYS[dateOf(d).getDay()]} ${fmtD(d)}`}</h2>
      ${ev.map(e => `<div class="cal-ev ${e.k || ""}"><b>${esc(e.n)}</b>${e.note ? ` ${esc(e.note)}` : ""}</div>`).join("")}
      ${ph ? `<div class="cal-ph full">${esc(ph.w)}</div>` : ""}
      <ul class="pt-slots">${slots.map(s => `<li class="k-${s.k}-row"><span class="ag-t">${s.f}–${s.t}</span><i class="sw k-${s.k}"></i><div>${slotBody(s, d, false)}</div></li>`).join("")}</ul>`;
  }
  /* the last day you studied (the old "Pokračuj, kde si skončil") */
  const map = activityMap();
  const last = Object.keys(map).filter(x => x < t).sort().pop();
  if(last){
    const tops = dayTopics(last).filter(r => !(r.why.size === 1 && (r.why.has("plan") || r.why.has("rev"))));
    const dn = dayNote(last);
    html += `<a class="pt-last" href="${calHash("t", last, true)}"><span class="rl-when">Naposledy · ${fmtAgo(last)}</span>
      ${dn ? `<span class="rl-text">${inline(plainText(dn.text, 140))}</span>` : ""}
      ${tops.length ? `<span class="pt-tops">${tops.map(r => `<i class="dot l${lv(r.t)}"></i>${esc(shortName(BY_ID[r.t]))}${testsOf(r.t).filter(x => x.d === last && hasScore(r.t, x)).map(x => ` <span class="tt-badge ${testCls(r.t, x)}">test ${scoreTxt(r.t, x)}</span>`).join("")}`).join(" · ")}</span>` : ""}</a>`;
  }
  html += `<div class="resume-acts">
    ${PLAN_NONE ? `<a class="btn" href="#/kalendar/s" data-act="plan-goto">Vytvoriť plán</a>` : ""}
    <a class="btn${PLAN_NONE ? " ghost" : ""}" href="${calHash("t", t, true)}">✎ Poznámky k dnešku</a>
    ${PLAN_NONE ? "" : `<a class="btn ghost" href="${calHash("t", d || t, false)}">Týždeň v kalendári</a>`}
    <button class="btn ghost" data-act="ses-copy" title="Krátky stav (plán, tempo, úrovne) na začiatok sedenia s AI">Stav pre sedenie</button></div>
    <textarea id="sesOut" class="plan-out" readonly hidden></textarea>`;
  host.innerHTML = html;
}

/* the next unfinished items in the plan's order */
function renderPlanNext(){
  const host = $("#next");
  if(!host) return;
  host.style.display = PLAN_NONE ? "none" : "";
  if(PLAN_NONE) return;
  const t = todayIso();
  const left = PLAN_ITEMS.filter(x => !isPlanTest(x) && planStatus(x) !== 2 && planItemIn(x));
  if(!left.length){ host.innerHTML = `<h2>Ďalej na rade podľa plánu</h2><p class="done">Všetky témy z plánu sú hotové. Teraz testy na čas.</p>`; return; }
  const list = left.slice(0, 5).map(x => {
    const days = planDaysOf(x), tid = planTopicOf(x), v = itemLevel(x);
    const from = days[0], to = days[days.length - 1], end = planEndOf(x);
    const late = end < t;
    const when = late ? `<b class="late">mešká</b>${from ? ` · podľa plánu ${from === to ? fmtDW(to) : `${fmtDW(from)} – ${fmtDW(to)}`}` : ` · malo byť do ${fmtDW(end)}`}`
      : !from ? `nezmestilo sa do blokov · dobehni do ${fmtDW(end)}` : from <= t ? `podľa plánu ${from === end ? "dnes" : `do ${fmtDW(end)}`}` : `podľa plánu ${fmtDW(from)}`;
    const what = itemKind(x) === "rev" ? "opakovanie · zapíš ho do poznámok k téme alebo si daj test" : LV[v].label;
    return {tid, li: `<li><a class="next-link" href="#/tema/${tid}" data-act="seq-next"><i class="dot l${v}"></i>${esc(x.n)}</a><em>${what} · ${calNum(x.s)} ${skSed(x.s)}${when ? " · " + when : ""}</em></li>`};
  });
  host.dataset.ids = list.map(x => x.tid).join(" ");
  host.innerHTML = `<h2>Ďalej na rade podľa plánu</h2><ol>${list.map(x => x.li).join("")}</ol>`;
}
/* ‹ › in the topic view then walks through these */
action("seq-next", () => { ui.seq = $("#next").dataset.ids.split(" "); ui.seqLabel = "z plánu"; });

function renderPlanPace(){
  const host = $("#planPace");
  if(!host) return;
  host.style.display = PLAN_NONE ? "none" : "";
  if(PLAN_NONE) return;
  const t = todayIso(), pc = planPace();
  let pace;
  /* what the plan already wanted finished and is not: topics and reviews to finish first, tests to score */
  const late = pc.open.filter(x => !isPlanTest(x)), tests = pc.open.filter(isPlanTest), behind = pc.delta <= -0.5;
  const link = x => { const tid = planTopicOf(x); return tid ? `<a href="#/tema/${tid}"><i class="dot l${itemLevel(x)}"></i>${esc(itemName(x))}</a>` : esc(itemName(x)); };
  const todo = [
    late.length ? `Najprv dotiahni, čo už malo byť hotové: ${late.slice(0, 3).map(link).join(", ")}${late.length > 3 ? ` a ešte ${late.length - 3}` : ""}.${behind ? " Využi na to rezervné bloky." : ""}` : "",
    tests.length ? `Zapíš do kalendára body za ${tests.length > 1 ? "testy" : "test"}: ${tests.map(x => `<a href="${calHash("t", planEndOf(x), false)}">${esc(x.n)}</a>`).join(", ")}.` : ""
  ].filter(Boolean).join(" ");
  if(t < PLAN_START) pace = `Plán začína ${WEEKDAYS[dateOf(PLAN_START).getDay()]} ${fmtD(PLAN_START)}`;
  else if(!behind && pc.delta < 0.5) pace = `Ideš <b>presne podľa plánu</b>${pc.ex ? `: ${calNum(pc.done)} z ${calNum(pc.ex)} sedení` : ""}.${todo ? " " + todo : ""}`;
  else if(!behind) pace = `<span class="ahead">Náskok ${calNum(pc.delta)} ${skSed(pc.delta)}.</span> Podľa plánu ${calNum(pc.ex)}, máš ${calNum(pc.done)}. ${todo || "Ber ďalšiu tému v poradí."}`;
  else pace = `<span class="behind">Sklz ${calNum(-pc.delta)} ${skSed(pc.delta)}.</span> Podľa plánu ${calNum(pc.ex)}, máš ${calNum(pc.done)}. ${todo || "Doťahuj v rezervných blokoch."}`;
  /* the maturita's tests are scored /30; tests with other points (another exam) are not averaged in */
  const scored = PLAN_TESTS.filter(x => x.m === 30 && planScore(x.id) != null);
  const avg = scored.length ? scored.reduce((a, x) => a + planScore(x.id), 0) / scored.length : null;
  /* a plan with tracks: pace per track as well (the maturita = items without a track) */
  const tracks = t < PLAN_START || !PLAN_TRACKS.length ? "" : `<ul class="pp-tr">${["", ...PLAN_TRACKS].map(tr => {
    const p = planPace(tr), all = PLAN_ITEMS.filter(x => x.tr === tr && planItemIn(x)).reduce((a, x) => a + x.s, 0) || 1;
    const st = Math.abs(p.delta) < 0.5 ? "presne" : p.delta > 0 ? `<span class="ahead">náskok ${calNum(p.delta)}</span>` : `<span class="behind">sklz ${calNum(-p.delta)}</span>`;
    return `<li><span class="pp-tn"><b>${esc(planTrackName(tr))}</b> ${st} · ${calNum(p.done)} z ${calNum(p.ex)}</span><span class="bar"><span class="bar-fill" style="width:${Math.min(100, p.done / all * 100)}%"></span><span class="tick" style="left:${Math.min(100, p.ex / all * 100)}%"></span></span></li>`;
  }).join("")}</ul>`;
  host.innerHTML = `<h2>Tempo podľa plánu</h2><p>${pace}</p>
    <div class="bar"><div class="bar-fill" style="width:${Math.min(100, pc.done / PLAN_TOTAL * 100)}%"></div><div class="tick" style="left:${Math.min(100, pc.ex / PLAN_TOTAL * 100)}%"></div></div>
    ${tracks}
    ${measuredLine()}
    ${avg != null ? `<p class="muted pp-hint">Testy: priemer <b>${calNum(avg)}/30</b> z ${scored.length}.</p>` : ""}
    ${ui.route.view === "kalendar" ? foldTxt("Červená čiarka: kde by si mal byť dnes.", "Téma sa ráta až od „ide to“ a hotová má byť po poslednom dni, ktorý jej dáva plán. Témy na dnes a ďalšie dni ti sklz nerobia; keď niektorú dokončíš vopred, máš náskok.", "muted pp-hint") : ""}`;
}

/* the measured pace (planMeasured in calendar.js) on Stav plánu: the rate against the pace needed, the forecast and
   the cut line. The slider tries another rate and the cut line follows it (cal.fcRate, null = the measured rate) */
function renderPlanForecast(){
  const host = $("#planForecast");
  if(!host) return;
  const m = PLAN_NONE ? null : planMeasured();
  host.style.display = m ? "" : "none";
  if(!m) return;
  const tr = PLAN_TRACKS.length ? ["", ...PLAN_TRACKS] : null;
  const top = Math.max(m.rate, isFinite(m.need) ? m.need : 0, 1) * 1.15;
  const bar = (r, n) => `<span class="bar"><span class="bar-fill${r + 0.05 < n ? " short" : ""}" style="width:${Math.min(100, r / top * 100)}%"></span>${isFinite(n) ? `<span class="tick" style="left:${Math.min(100, n / top * 100)}%"></span>` : ""}</span>`;
  const ok = m.rate + 0.05 >= m.need;
  const verdict = !m.left ? "Všetko v rozsahu je hotové."
    : !isFinite(m.need) ? `<span class="behind">Posledný týždeň nových tém už minul</span>, zostáva ${calNum(m.left)} ${skSed(m.left)}.`
    : ok ? `<span class="ahead">Stíhaš:</span> pri tomto tempe sa stihne všetko.`
    : `<span class="behind">Chýba ${calNum(m.need - m.rate)} ${skSed(m.need - m.rate)} za týždeň.</span>`;
  const tracks = tr ? `<ul class="pp-tr">${tr.map(k => `<li><span class="pp-tn"><b>${esc(planTrackName(k))}</b> ${calNum(m.rates[k])} · potrebné ${rateTxt(m.needs[k])} · do ${fmtD(m.ends[k])}</span>${bar(m.rates[k], m.needs[k])}</li>`).join("")}</ul>` : "";
  const mins = m.minWeek == null ? "" : `<p class="muted pp-hint">Čas z denníka: ${m.min7} min za 7 dní, ${m.min21} min za ${m.days} dní, teda ≈ <b>${calNum(m.minWeek / 60)} h</b> za týždeň.</p>`;
  const hi = Math.max(12, Math.ceil(Math.max(m.rate, isFinite(m.need) ? m.need : 0) * 1.4));
  const r0 = cal.fcRate != null ? Math.min(hi, cal.fcRate) : m.rate;
  host.innerHTML = `<h2>Skutočné tempo</h2>
    <p><b class="fc-big">${calNum(m.rate)}</b> ${skSed(m.rate)} za týždeň · potrebné <b class="fc-big">${rateTxt(m.need)}</b></p>
    ${bar(m.rate, m.need)}
    <p>${verdict}</p>
    ${tracks}${mins}
    <label class="fc-try">Čo ak tempo <input type="range" min="0.5" max="${hi}" step="0.5" value="${Math.max(0.5, Math.min(hi, Math.round(r0 * 2) / 2))}" data-in="fc-rate" aria-label="Tempo za týždeň"> <b id="fcRateV">${calNum(r0)}</b>/týž.</label>
    <div id="fcCut">${fcCutHtml(m, r0)}</div>
    ${foldTxt("Tempo = sedenia hotových položiek za posledných " + m.days + " dní, na týždeň.", `Položka je hotová od „ide to“ (opakovanie zapísané v poznámkach, test s bodmi) a ráta sa deň, keď sa to stalo. Potrebné tempo = najpomalšie tempo, pri ktorom predpoveď v poradí plánu stihne všetko v rozsahu (${calNum(m.left)} ${skSed(m.left)}) do posledného týždňa nových tém (${fmtD(m.ends[""])}); posuvník nastavený naň teda nič nepošle pod čiaru. Plán je zoradený podľa bodov za hodinu, takže pod čiarou sú témy, ktoré na teste dajú najmenej.`, "muted pp-hint")}`;
}
/* the forecast at a rate: when the new material would be done, and what falls under the line */
function fcCutHtml(m, rate){
  const fc = rate === m.rate ? m.fc : planForecast(rate, m.ends);
  if(!fc.rate) return fc.items.length ? `<p class="fc-head">Za posledných ${m.days} dní nie je nič hotové, takže sa nedá odhadnúť, čo stihneš. Skús tempo posuvníkom.</p>` : "";
  const link = x => { const tid = planTopicOf(x); const n = `<i class="dot l${itemLevel(x)}"></i>${esc(itemName(x))}`; return tid ? `<a href="#/tema/${tid}">${n}</a>` : n; };
  const pts = x => { const t = itemKind(x) === "top" && planTopicOf(x); return t ? ecTopicIn(t).pts : 0; };
  const fin = Object.keys(fc.fin).map(k => `${PLAN_TRACKS.length ? planTrackName(k) + " " : ""}nové témy hotové okolo <b>${fmtD(fc.fin[k])}</b>${fc.fin[k] > m.ends[k] ? ` <span class="behind">(termín ${fmtD(m.ends[k])})</span>` : ` (termín ${fmtD(m.ends[k])})`}`).join(", ");
  const li = x => `<li>${link(x)}<em>${calNum(x.s)} ${skSed(x.s)}${pts(x) >= 0.05 ? ` · ${calNum(pts(x))} b.` : ""}</em></li>`;
  const s = fc.cut.reduce((a, x) => a + x.s, 0), p = fc.cut.reduce((a, x) => a + pts(x), 0);
  const wk = new Map();
  for(const it of fc.items){ const k = mondayOf(it.at); wk.set(k, [...(wk.get(k) || []), it.x]); }
  return `${fin ? `<p class="fc-fin">Pri tempe ${calNum(rate)}: ${fin}.</p>` : ""}
    ${fc.cut.length ? `<p class="fc-head">Pri tempe ${calNum(rate)} za týždeň sa nestihne ${fc.cut.length} ${plural(fc.cut.length, "položka", "položky", "položiek")} (${calNum(s)} ${skSed(s)}${p >= 0.05 ? `, ≈ ${calNum(p)} b. z testu` : ""}):</p>
    <ul class="fc-cut">${fc.cut.slice(0, 8).map(li).join("")}</ul>${fc.cut.length > 8 ? `<details class="fc-more"><summary>a ešte ${fc.cut.length - 8}</summary><ul class="fc-cut">${fc.cut.slice(8).map(li).join("")}</ul></details>` : ""}`
    : fc.items.length ? `<p class="fc-head">Pri tempe ${calNum(rate)} za týždeň sa stihne všetko.</p>` : ""}
    ${wk.size ? `<details class="fc-wk"><summary>Predpoveď po týždňoch</summary><ul>${[...wk].map(([k, xs]) => `<li><b>${fmtD(k)}</b> ${xs.map(x => `<span class="${fc.cut.includes(x) ? "fc-out" : ""}">${esc(x.id)}</span>`).join(" ")}</li>`).join("")}</ul></details>` : ""}`;
}
onInput("fc-rate", el => {
  const r = +el.value, m = planMeasured();
  cal.fcRate = r;
  $("#fcRateV").textContent = calNum(r);
  if(m) $("#fcCut").innerHTML = fcCutHtml(m, r);
});

/* the review queue (reviewQueue in calendar.js) on Stav plánu: the five topics where a review pays the most points */
function renderReviewQueue(){
  const host = $("#reviewQueue");
  if(!host) return;
  const all = reviewQueue(), q = all.slice(0, 5), top = q.length ? q[0].pri : 1;
  const li = o => `<li><a href="#/tema/${o.id}/precvic"><i class="dot l${o.v}"></i>${esc(shortName(BY_ID[o.id]))}</a>
      <span class="rq-why">${ecNum(o.pts, 2)} b./test · ${esc(o.why)}</span>
      <span class="bar"><span class="bar-fill" style="width:${Math.max(4, o.pri / top * 100)}%"></span></span></li>`;
  host.innerHTML = `<h2>Na zopakovanie podľa bodov</h2>
    ${q.length ? `<ol class="rq-list">${q.map(li).join("")}</ol>${all.length > 5 ? `<p class="muted pp-hint">a ďalších ${all.length - 5} s menšou váhou</p>` : ""}`
      : `<p class="muted">Nič: každá prebratá téma v rozsahu je buď v pláne na opakovanie, alebo ide dobre.</p>`}
    ${foldTxt("Body z testu × slabosť: hore je opakovanie, ktoré dá najviac bodov.", `Body = koľko bodov priemerného testu EČ dáva téma v tvojom rozsahu. Slabosť = 1 − výsledok posledného testu z témy, a bez testu podľa úrovne (neviem 1, slabo 0,67, ide to 0,33). Sú tu len prebraté témy pod ${Math.round(TEST_WEAK * 100)} % (alebo pod „perfektne“, keď test nemajú), ktoré nemajú opakovanie v pláne na najbližších ${REVIEW_DAYS} dní ani zapísané za posledných ${REVIEW_DAYS}. Na opakovanie ich pridá AI pri úprave plánu (Skopírovať pre AI ich obsahuje).`, "muted pp-hint")}`;
}

/* one line for the pace card: the measured rate against the rate needed (the whole card is on Stav plánu) */
function measuredLine(){
  const m = planMeasured();
  if(!m || !m.left) return "";
  const ok = m.rate + 0.05 >= m.need;
  return `<p class="pp-meas">Skutočné tempo <b>${calNum(m.rate)}</b> za týždeň, potrebné <b class="${ok ? "ahead" : "behind"}">${rateTxt(m.need)}</b>${!ok && m.fc.cut.length ? ` · pod čiarou ${m.fc.cut.length} ${plural(m.fc.cut.length, "položka", "položky", "položiek")}` : ""}${ui.route.view === "kalendar" ? "" : ` · <a href="#/kalendar/s">predpoveď</a>`}</p>`;
}

function renderMilestones(){
  const host = $("#milestones");
  if(!host) return;
  host.style.display = PLAN_NONE ? "none" : "";
  if(PLAN_NONE) return;
  const t = todayIso();
  /* a milestone's ids are week items or tests */
  const idDone = i => { const x = PLAN_ITEMS.find(x => x.id === i); return x ? planStatus(x) === 2 : planScore(i) != null; };
  const done = m => m.ids ? m.ids.every(idDone) : false;
  const now = PLAN_MILESTONES.find(m => m.d >= t && !done(m));
  host.innerHTML = `<h2>Míľniky</h2><ul class="ms">${PLAN_MILESTONES.map(m => {
    let s;
    if(m.ids){
      const left = m.ids.filter(i => !idDone(i)).length, tests = m.ids.every(i => !PLAN_ITEMS.some(x => x.id === i));
      s = left ? `ešte ${left} z ${m.ids.length}${tests ? " testov" : ""}` : "splnené";
    }
    else { const n = dayDiff(t, m.d); s = n > 0 ? `o ${n} ${skDays(n)}` : n === 0 ? "dnes" : "hotovo"; }
    const ok = done(m), late = !ok && !m.exam && t > m.d;
    return `<li class="${ok ? "ok" : late ? "late" : ""}${m === now ? " now" : ""}"><a class="d" href="${calHash("t", m.d, false)}">${fmtD(m.d)}</a><span class="t">${esc(m.t)}</span><span class="s">${late ? "mešká · " : ""}${s}</span></li>`;
  }).join("")}</ul>`;
}

function planRulesHtml(){
  ensurePlan();
  if(PLAN_NONE) return "";
  return `<details class="card plan-rules"><summary>Pravidlá plánu</summary>${PLAN_RULES.map(([h, ps]) => `<h3>${esc(h)}</h3><ul>${ps.map(p => `<li>${mdBold(p)}</li>`).join("")}</ul>`).join("")}
    <p class="muted">Plán sa mení v karte <a href="#/kalendar/s" data-act="plan-goto">Plán</a>: skopíruješ ho pre AI a jej odpoveď vložíš späť.</p></details>`;
}
