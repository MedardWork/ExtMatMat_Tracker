/* ============================================================
   PHONES — what CSS alone can't do (the layout is css/mobile.css, up to 760 px; the phone's own pages are js/phone/)
   isPhone()        the phone layout is on; for drawings that need other proportions
   top bar          slides away while reading down, comes back on the way up (body.bar-off); the sticky rows
                    under it (topic tabs, theory's subtopics, list filters) move up with it through --top
   swipe sideways   the next / previous day in the calendar's week, a month; the next block of topics in Témy
   ============================================================ */
const phoneMq = matchMedia("(max-width:760px)");
const isPhone = () => phoneMq.matches;
/* turned to landscape or a window made narrower: the other layout's pages (js/phone/) and charts */
phoneMq.addEventListener("change", () => { closeSheet(); ui.route = parseRoute(); render(); });

{
  let last = 0, run = 0, wait = false;
  const step = () => {
    wait = false;
    const y = Math.max(0, window.scrollY), d = y - last;
    last = y;
    if(!isPhone()){ document.body.classList.remove("bar-off"); return; }
    run = d * run > 0 ? run + d : d;   /* distance in one direction, so a trembling finger changes nothing */
    if(y < 80 || run < -24) document.body.classList.remove("bar-off");
    else if(run > 24) document.body.classList.add("bar-off");
  };
  window.addEventListener("scroll", () => { if(!wait){ wait = true; requestAnimationFrame(step); } }, {passive:true});
  window.addEventListener("hashchange", () => document.body.classList.remove("bar-off"));
}

{
  let t0 = null;
  document.addEventListener("touchstart", e => {
    const r = ui.route, p = e.touches[0];
    const inList = r.view === "temy" && $("#areaJump.one") && e.target.closest("#list");
    t0 = isPhone() && !sheet && e.touches.length === 1 && (inList || r.view === "kalendar" && r.pane !== "s" && r.mode !== "g" && e.target.closest(".cal-main"))
      && p.clientX > 24 && p.clientX < innerWidth - 24   /* the edges belong to the browser's own back / forward */
      && !e.target.closest("input, textarea, .editor") ? {x:p.clientX, y:p.clientY, at:Date.now()} : null;
  }, {passive:true});
  document.addEventListener("touchend", e => {
    if(!t0) return;
    const p = e.changedTouches[0], dx = p.clientX - t0.x, dy = p.clientY - t0.y, ok = Date.now() - t0.at < 700;
    t0 = null;
    if(!ok || Math.abs(dx) < 60 || Math.abs(dy) > Math.abs(dx) / 2) return;
    const r = ui.route, dir = dx < 0 ? 1 : -1;
    if(r.view === "temy") areaStep(dir);
    else if(r.mode === "t") calShowDay(addDays(calAnchor(r), dir)); else calNav(dir);
  }, {passive:true});
}
