/* ============================================================
   DNES — the overview on phones: what to study now as one card with its two buttons, the day as a bar, what else the
   day holds, topics worth reviewing as cards to push sideways, then the estimate, the pace and the tests.
   The same numbers as the wide overview (js/views/overview.js) and its cards (js/components/).
   ============================================================ */
function renderHome(host){
  const t = todayIso(), w = phoneNow(), d = w.d || t, days = daysTo(EXAM.d);
  host.innerHTML = `<div class="page home">
    <header class="hm-h"><h1>${WEEKDAYS[dateOf(t).getDay()]} ${dateOf(t).getDate()}. ${dateOf(t).getMonth() + 1}.</h1>${days > 0 ? `<span><b>${days}</b> ${skDays(days)} do EČ</span>` : ""}</header>
    ${store === "server" && isEmptyState() ? `<a class="card hm-first" href="#/nastavenia" data-act="open-import">Prvé spustenie: ak máš postup z iného zariadenia, vlož ho tu.</a>` : ""}
    ${homeHero(w)}
    ${homeDay(d, w)}
    ${homeReview()}
    <section class="gauge">
      <h2 class="gauge-h">Odhad bodov</h2>
      <div class="blocks" id="blocks"></div>
      <div class="readout"><div class="score" id="score">0<span> / 30</span></div><div id="verdict"></div></div>
      <div class="bar"><div class="bar-fill" id="barFill" style="width:0%"></div>${GAUGE_MARKS.map(m => `<div class="tick" style="left:${m}%"></div>`).join("")}</div>
      <div class="tick-labels"><span>0</span>${GAUGE_MARKS.map(m => `<span class="tl" style="left:${m}%">${Math.round(m)} %</span>`).join("")}<span>30</span></div>
      <div class="dist" id="dist"></div>
      <div class="dist-legend" id="distLegend"></div>
    </section>
    <section class="card plan-pace" id="planPace"></section>
    <section class="card tests-card" id="testsCard"></section>
    <div class="clock" id="clockEc"></div>
  </div>`;
  renderGauge(); renderPlanPace(); renderTestsCard(); renderClock();
}

/* the current block: when, topic, level by subtopic, and the way in */
function homeHero(w){
  const s = w.slot, t = todayIso();
  const day = w.d === t ? "dnes" : w.d === addDays(t, 1) ? "zajtra" : w.d ? `${WEEKDAYS[dateOf(w.d).getDay()]} ${fmtD(w.d)}` : "";
  const m = s ? hmMin(s.f) - (new Date().getHours() * 60 + new Date().getMinutes()) : 0;
  const when = w.kind === "now" ? `<b class="live">Práve teraz</b> do ${s.t}`
    : w.kind === "next" ? `<b>${m < 60 ? `O ${m} min` : `Dnes o ${s.f}`}</b> do ${s.t}`
    : w.kind === "left" ? `<b>Dnes ešte ostáva</b> malo byť ${s.f} – ${s.t}`
    : s ? `<b>${day.replace(/^./, c => c.toUpperCase())} o ${s.f}</b> do ${s.t}` : w.kind === "plan" ? "<b>Ďalej na rade</b> podľa plánu" : "<b>Naposledy otvorené</b>";
  if(!w.id){
    const n = w.item ? w.item.n : s ? slotLabel(s, w.d) : "Test";
    return `<section class="hero"><div class="hero-w">${when}</div><h2>${esc(n)}</h2>
      <div class="hero-a"><a class="btn" href="${calHash("t", w.d || t, false)}">Otvoriť deň</a></div></section>`;
  }
  const id = w.id, x = BY_ID[id], v = lv(id), a = hasTheory(id) ? learnAt(id) : null, rev = w.item && itemKind(w.item) === "rev";
  const blk = s && s.it ? s.n2 > s.n ? ` · bloky ${s.n}–${s.n2} z ${s.of}` : s.of > 1 ? ` · blok ${s.n} z ${s.of}` : "" : s ? " · rezerva" : "";
  const learn = a ? `<a class="btn hero-go${rev ? " ghost" : ""}" href="#/uc/${id}/${a.k}"><b>${a.started ? "Pokračovať" : "Začať"}</b><span>${a.i + 1}/${a.of} ${esc(a.n)}</span></a>` : "";
  const prac = a ? `<a class="btn hero-go${rev ? "" : " ghost"}" href="#/cvic/${id}"><b>Precvičiť</b><span>${exDoneOf(id) ? `${exDoneOf(id)} ${plural(exDoneOf(id), "príklad", "príklady", "príkladov")} hotových` : "riešené príklady"}</span></a>` : "";
  return `<section class="hero s${v}">
    <div class="hero-w">${when}</div>
    <a class="hero-t" href="#/tema/${id}"><h2>${esc(shortName(x))}</h2><span>${rev ? "opakovanie · " : ""}${esc(areaName(x))}${blk}</span></a>
    <button class="hero-l" data-act="lv-sheet" data-id="${id}"><span class="lv-pill l${v}">${LV[v].label}</span>${subMeter(id)}<em>${ratedSubs(id)}/${subsOf(id).length}</em></button>
    <div class="hero-a">${rev ? prac + learn : learn + prac}</div>
  </section>`;
}

/* the day as a bar (maths in level colours, the rest grey, now = a line) and its other maths rows */
function homeDay(d, w){
  if(PLAN_NONE) return `<a class="card hm-first" href="#/kalendar/s">Zatiaľ nemáš plán. Vytvor si ho s AI a appka ti tu ukáže, čo je dnes na rade.</a>`;
  const all = PLAN_SLOTS[d];
  if(!all || !all.length) return "";
  const t = todayIso(), a = hmMin(all[0].f), b = Math.max(...all.map(s => hmMin(s.t))), span = Math.max(1, b - a), pos = m => ((m - a) / span * 100).toFixed(2);
  const now = new Date().getHours() * 60 + new Date().getMinutes();
  const bar = all.filter(s => s.k !== "break").map(s => {
    const math = s.it || ["math", "rev", "test"].includes(s.k);
    return `<i class="${math ? s.it ? `m l${itemLevel(s.it)}` : "m free" : ""}" style="left:${pos(hmMin(s.f))}%;width:${((hmMin(s.t) - hmMin(s.f)) / span * 100).toFixed(2)}%"></i>`;
  }).join("");
  /* the other maths of the day, one row per item with all its times */
  const rows = [];
  for(const s of mathSlots(d)){
    if(w.d === d && w.slot && (s.f === w.slot.f || s.it && s.it === w.slot.it)) continue;
    const same = s.it && rows.find(r => r.it === s.it);
    if(same){ same.t = s.t; same.at.push(s.f); } else rows.push({...s, at:[s.f]});
  }
  const ev = eventsOn(d);
  return `<section class="hm-day">
    <a class="hm-bar" href="${calHash("t", d, false)}" aria-label="Deň v kalendári"><span>${bar}${d === t && now >= a && now <= b ? `<u style="left:${pos(now)}%"></u>` : ""}</span><em><b>${all[0].f}</b><b>${d === t ? "dnes" : fmtDW(d)}</b><b>${all[all.length - 1].t}</b></em></a>
    ${ev.map(e => `<div class="cal-ev ${e.k || ""}"><b>${esc(e.n)}</b></div>`).join("")}
    ${rows.length ? `<ul class="hm-rows">${rows.map(s => {
      const x = s.it, tid = x && planTopicOf(x), st = x ? planStatus(x) : 0;
      return `<li class="${d === t && hmMin(s.t) <= now ? "past" : ""}"><a href="${tid ? `#/tema/${tid}` : calHash("t", d, false)}"><span>${s.at.join("<br>")}</span><i class="dot l${x ? itemLevel(x) : 0}"></i><b>${esc(x ? itemName(x) : slotLabel(s, d))}</b><em>${x && itemKind(x) === "rev" ? "opakovanie" : ""}${st === 2 ? " ✓" : ""}</em></a></li>`;
    }).join("")}</ul>` : ""}
  </section>`;
}

/* late items first, then the review queue; a tap goes straight to a practice round */
function homeReview(){
  const late = PLAN_NONE ? [] : planPace().open.filter(x => !isPlanTest(x) && planTopicOf(x)).slice(0, 4), q = reviewQueue().filter(o => hasTheory(o.id));
  const seen = new Set(), cards = [];
  for(const x of late){ const id = planTopicOf(x); if(seen.has(id)) continue; seen.add(id);
    cards.push(`<a class="rv late" href="#/tema/${id}"><em>mešká od ${fmtD(planEndOf(x))}</em><b>${esc(shortName(BY_ID[id]))}</b><span><i class="dot l${lv(id)}"></i>${itemKind(x) === "rev" ? "opakovanie" : LV[lv(id)].label}</span></a>`); }
  for(const o of q.slice(0, 6)){ if(seen.has(o.id)) continue; seen.add(o.id);
    cards.push(`<a class="rv" href="#/cvic/${o.id}"><em>${ecNum(o.pts, 2)} b. na test</em><b>${esc(shortName(BY_ID[o.id]))}</b><span><i class="dot l${o.v}"></i>${esc(o.why)}</span></a>`); }
  return `<section class="hm-rv"><h2>Na zopakovanie</h2><div class="rv-row">
    <a class="rv mix" href="#/cvic/mix"><em>10 príkladov</em><b>Miešaná desiatka</b><span>${phIcon("mix")} naraz z viacerých tém</span></a>${cards.join("")}</div></section>`;
}
