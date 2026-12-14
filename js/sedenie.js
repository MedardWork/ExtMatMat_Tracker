/* ============================================================
   STAV PRE SEDENIE — a short status text (about 1,500 characters, Slovak) the person pastes at the start of a study
   session with an AI tutor, who cannot see the app. planAiText (js/planmodel.js) is the long text for changing the plan;
   this one only says where things stand: this week's plan items, the next ones in the plan's order, open reviews,
   the pace with the measured rate, forecast and cut line (planMeasuredText), minutes studied (zápis logs), weak topic tests,
   EČ-form speed (js/ecspeed.js), the top 5 of the review queue (reviewQueueText) and the level of every topic in scope.
   Buttons: "Stav pre sedenie" in Stav plánu (plan card) and on Prehľad (Dnes podľa plánu), action "ses-copy".
   ============================================================ */
function sessionStatusText(){
  ensurePlan();
  const t = todayIso(), L = [];
  const ver = typeof server !== "undefined" && server.version ? server.version : "web";
  L.push(`STAV Z APPKY · ${WEEKDAYS[dateOf(t).getDay()]} ${fmtD(t)} ${t.slice(0, 4)} · verzia ${ver} · zápis: log ✓, min ✓`);
  const nm = x => `${x.id}${itemKind(x) === "top" ? ` ${shortName(BY_ID[x.id])}` : ""}`;
  if(PLAN_NONE) L.push("Plán: zatiaľ žiadny.");
  else {
    /* this week (or the next one, between weeks and before the start) */
    const w = PLAN_WEEKS.find(x => x.from <= t && t <= x.to) || PLAN_WEEKS.find(x => x.from > t);
    const its = w ? PLAN_ITEMS.filter(x => x.w === w.id) : [];
    if(w) L.push(`Týždeň ${fmtD(w.from)} – ${fmtD(w.to)}: ${its.map(x => `${x.id} ${planItemSt(x)}`).join("; ") || "nič"}`);
    const next = PLAN_ITEMS.filter(x => !isPlanTest(x) && planStatus(x) !== 2 && planItemIn(x) && !its.includes(x)).slice(0, 5);
    if(next.length) L.push(`Ďalej v poradí plánu: ${next.map(x => `${nm(x)}`).join("; ")}`);
    const rev = its.filter(x => itemKind(x) === "rev" && planStatus(x) !== 2);
    L.push(`Otvorené opakovania tento týždeň: ${rev.map(x => planTopicOf(x)).join(", ") || "žiadne"}`);
    /* pace: finished sessions against the plan (planPace), per track too */
    const paceOf = pc => `hotové ${calNum(pc.done)} z ${calNum(pc.ex)} ${skSed(pc.ex)} podľa plánu, ` +
      (Math.abs(pc.delta) < 0.5 ? "presne podľa plánu" : pc.delta > 0 ? `náskok ${calNum(pc.delta)}` : `sklz ${calNum(-pc.delta)}`);
    if(t < PLAN_START) L.push(`Tempo: plán začína ${fmtD(PLAN_START)}`);
    else {
      const pc = planPace();
      L.push(`Tempo: ${paceOf(pc)}${pc.open.length ? `; mešká: ${pc.open.slice(0, 8).map(x => x.id).join(", ")}${pc.open.length > 8 ? ` a ${pc.open.length - 8} ${plural(pc.open.length - 8, "ďalšia", "ďalšie", "ďalších")}` : ""}` : ""}`);
      if(PLAN_TRACKS.length) for(const tr of ["", ...PLAN_TRACKS]) L.push(`  ${planTrackName(tr)}: ${paceOf(planPace(tr))}`);
    }
    /* measured rate, minutes, needed pace, forecast and cut line (planMeasured in js/views/calendar.js) */
    const mt = planMeasuredText();
    if(mt) L.push(mt.trim());
  }
  if(PLAN_NONE || !planMeasured() || planMeasured().minWeek == null){
    const m7 = logMinutes(7), m21 = logMinutes(21);
    L.push(`Čas z denníka: ${m7.min} min za 7 dní, ${m21.min} min za 21 dní${m21.n ? "" : " (zatiaľ žiadny záznam s minútami)"}.`);
  }
  const on = x => !(state.rel[x.id] && state.rel[x.id].off) && topicIn(x.id);
  const weak = T.filter(x => on(x) && weakTopic(x.id)).map(x => { const y = lastScored(x.id); return `${x.id} ${pctTxt(x.id, y)} (${fmtD(y.d)})`; });
  L.push(`Testy z tém pod ${Math.round(TEST_WEAK * 100)} %: ${weak.join(", ") || "žiadne"}`);
  const sp = ecSpeed(null);
  L.push(`EČ úlohy na čas: ${ecSpeedNone(sp) ? "zatiaľ nič merané" : ecSpeedText(sp)}`);
  /* where a review pays the most: EČ points per test × weakness (reviewQueue in js/views/calendar.js) */
  const rq = reviewQueueText(5, true);
  L.push(`Na zopakovanie podľa bodov (body EČ za test × slabosť): ${rq || "nič"}`);
  /* levels of every topic in scope, grouped: shorter than "a5:3 a7:3 …" and as easy to read */
  const by = [4, 3, 2, 1, 0].map(v => [v, T.filter(x => on(x) && lv(x.id) === v).map(x => x.id)]).filter(([, ids]) => ids.length);
  const sc = ecScope();
  L.push(`Úrovne tém (${sc === "min" ? "rozsah Nutné minimum" : sc === "ec" ? "rozsah Externá časť" : "všetky témy"}; 4 perfektne, 3 ide to, 2 slabo, 1 neviem, 0 nepozreté):`);
  L.push(by.map(([v, ids]) => `${v}: ${ids.join(" ")}`).join("\n"));
  return L.join("\n") + "\n";
}

action("ses-copy", () => copyOr(sessionStatusText(), "Stav pre sedenie je v schránke. Vlož ho na začiatku sedenia do chatu s AI."));
