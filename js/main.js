/* ============================================================
   BOOT — runs last, after every other script has loaded
   ============================================================ */

/* ---------- theme: follows the system until you pick one ---------- */
const THEME_KEY = "maturita-theme";
function currentTheme(){
  return document.documentElement.dataset.theme
    || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
}
action("theme", () => {
  const next = currentTheme() === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  try{ localStorage.setItem(THEME_KEY, next); }catch(e){}
});

/* ---------- keys that work everywhere ---------- */
document.addEventListener("keydown", e => {
  if(pal) return;
  const mod = e.ctrlKey || e.metaKey;
  if(mod && e.key.toLowerCase() === "k"){ e.preventDefault(); openPalette(); return; }
  if(mod || e.altKey) return;
  if(e.target.closest && e.target.closest("input, textarea, select, [contenteditable]")) return;
  if(e.key === "/"){ e.preventDefault(); openPalette(); return; }
  const v = VIEWS[ui.route.view];
  if(v.key) v.key(e);
});

/* ---------- back / forward in the desktop app, which has no browser buttons ----------
   Cmd+[ / Cmd+], Alt+← / Alt+→ and the mouse's side buttons, as in a browser (where it does this itself) */
if(location.protocol === "app:"){
  document.addEventListener("keydown", e => {
    if(pal || e.target.closest && e.target.closest("input, textarea, select, [contenteditable]")) return;
    const back = (e.metaKey && e.key === "[") || (e.altKey && e.key === "ArrowLeft");
    const fwd = (e.metaKey && e.key === "]") || (e.altKey && e.key === "ArrowRight");
    if(back || fwd){ e.preventDefault(); e.stopImmediatePropagation(); back ? history.back() : history.forward(); }
  }, true);
  document.addEventListener("mouseup", e => {
    if(e.button === 3){ e.preventDefault(); history.back(); }
    else if(e.button === 4){ e.preventDefault(); history.forward(); }
  });
}

/* ---------- go ---------- */
load().then(() => {
  ui.route = parseRoute();
  history.replaceState({nav:0, from:null}, "");
  render();
});
setInterval(() => { renderMiniClock(); if(ui.route.view === "prehlad") renderClock(); }, 60*60*1000);
