/* ============================================================
   TOOL: statistika — values as dots on a number line; drag one and watch mean, median and mode
   Drawn as plain SVG (no board needed), so it also shows how a tool without JSXGraph looks.
   cfg:
     data     [2, 3, 3, 5, 9]          the values
     dataFn   (P) => [...]             or computed from sliders (then the dots can't be dragged)
     min, max, step                    the number line
     on       {mean:true, median:true, mode:false, var:false}    what is marked from the start (var = variance and standard deviation)
     toggles  ["median"]               marks the reader may switch here
     drag     false | [4]              which dots may be dragged (default: all)
     edit     true                     buttons to add / remove a value
     params, out(P, h, st)             h.stat = {n, sum, mean, median, modes, sorted, mid, var, sd, dev:[x − mean…]}
   ============================================================ */
const STAT_MARKS = [["mean", "Aritmetický priemer", "a"], ["median", "Medián", "b"], ["mode", "Modus", "d"], ["var", "Rozptyl a smerodajná odchýlka", "c"]];

function statOf(data){
  const sorted = data.slice().sort((x, y) => x - y), n = sorted.length;
  const sum = sorted.reduce((s, v) => s + v, 0);
  const mid = n ? (n % 2 ? [(n - 1) / 2] : [n / 2 - 1, n / 2]) : [];
  const count = {};
  sorted.forEach(v => { count[v] = (count[v] || 0) + 1; });
  const top = Math.max(0, ...Object.values(count));
  /* when every value appears equally often, no value stands out — there is no mode */
  const modes = top > 1 && Object.values(count).some(c => c < top) || (top > 1 && Object.keys(count).length === 1)
    ? Object.keys(count).filter(v => count[v] === top).map(Number).sort((x, y) => x - y) : [];
  const mean = n ? sum / n : NaN, dev = data.map(v => v - mean), vr = n ? dev.reduce((s, d) => s + d * d, 0) / n : NaN;
  return {n, sum, sorted, mid, count, top, modes, dev, var:vr, sd:Math.sqrt(vr),
          mean,
          median:n ? mid.reduce((s, i) => s + sorted[i], 0) / mid.length : NaN};
}

defTool("statistika", {
  name:"Priemer, medián, modus",
  area:"Štatistika",
  desc:"Hodnoty ako bodky na číselnej osi. Potiahni jednu a sleduj, čo sa pohne a čo zostane.",
  topics:["b40", "b41"],
  presets:[
    {name:"Malý súbor", cfg:{data:[2, 3, 3, 4, 5, 6, 8]}, tip:"Ťahaj bodky alebo napíš vlastné hodnoty. Priemer je ťažisko, medián prostredná hodnota, modus najčastejšia."},
    {name:"Odľahlá hodnota", cfg:{data:[3, 4, 4, 5, 5, 6, 19], max:20}, tip:"Odtiahni poslednú bodku ešte ďalej. Priemer sa posúva za ňou, medián zostáva na mieste."},
    {name:"Známky v triede", cfg:{data:[1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 4, 5], min:1, max:5}, tip:"Pri známkach má zmysel aj modus: najčastejšia známka. Pridaj pár pätiek a sleduj priemer."},
    {name:"Párny počet", cfg:{data:[1, 3, 4, 8, 9, 10]}, tip:"Pri párnom počte hodnôt je medián priemer dvoch prostredných a nemusí byť hodnotou zo súboru."},
    {name:"Rozptyl: hodnoty pri sebe", cfg:{data:[4, 5, 5, 6, 6, 6, 7, 7, 8], on:{mean:true, var:true}}, tip:"Rozptyl meria, ako ďaleko sú hodnoty od priemeru. Tu sú blízko, rozptyl je malý."},
    {name:"Rozptyl: hodnoty ďaleko", cfg:{data:[1, 2, 3, 5, 6, 7, 9, 10, 11], on:{mean:true, var:true}, max:12}, tip:"Rovnaký priemer ako v predošlej ukážke, ale hodnoty sú rozhádzané: rozptyl aj smerodajná odchýlka sú väčšie."}
  ],

  /* data: 2 3 3 4 5 / os: 0 10 / ukaz: priemer, median, modus */
  fromText(kv){
    const cfg = {on:{}, toggles:STAT_MARKS.map(m => m[0]), edit:true};
    let shown = false;
    kv.forEach(([k, v]) => {
      const key = norm(k);
      if(key === "data"){ const n = toolNums(v); if(n.length) cfg.data = n.slice(0, 40); }
      else if(key === "os"){ const n = toolNums(v); if(n.length > 1 && n[0] < n[1]){ cfg.min = n[0]; cfg.max = n[1]; } }
      else if(key === "ukaz"){ shown = true; toolWords(v).forEach(w => {
        if(/priemer/.test(w)) cfg.on.mean = true; else if(/median/.test(w)) cfg.on.median = true; else if(/modus/.test(w)) cfg.on.mode = true; else if(/rozptyl|odchylk/.test(w)) cfg.on.var = true;
      }); }
    });
    if(!shown) cfg.on = {mean:true, median:true};
    if(cfg.data){
      if(cfg.min == null || Math.min(...cfg.data) < cfg.min) cfg.min = Math.min(0, Math.floor(Math.min(...cfg.data)));
      if(cfg.max == null || Math.max(...cfg.data) > cfg.max) cfg.max = Math.max(10, Math.ceil(Math.max(...cfg.data)));
    }
    return cfg;
  },
  toText(st){
    const c = st.cfg, out = [`data: ${(st.data || []).map(toolNum).join(" ")}`, `os: ${c.min != null ? c.min : 0} ${c.max != null ? c.max : 10}`];
    const show = [["mean", "priemer"], ["median", "medián"], ["mode", "modus"], ["var", "rozptyl"]].filter(x => st.P[x[0]]).map(x => x[1]);
    if(show.length) out.push(`ukaz: ${show.join(", ")}`);
    return out.join("\n");
  },

  make(cfg, env){
    const lo = cfg.min != null ? cfg.min : 0, hi = cfg.max != null ? cfg.max : 10, step = cfg.step || 1;
    const on = cfg.on || {mean:true, median:true, mode:env.full};
    const free = env.full ? STAT_MARKS.map(m => m[0]) : cfg.toggles || [];
    const params = Object.assign({}, cfg.params);
    STAT_MARKS.forEach(([id, name, color]) => { params[id] = {type:"check", v:!!on[id], name, color, lock:!free.includes(id)}; });
    const computed = typeof cfg.dataFn === "function";
    const canDrag = (i, st) => !computed && !env.thumb && (st.open || cfg.drag === undefined || cfg.drag === true || (Array.isArray(cfg.drag) && cfg.drag.includes(i)));
    const values = (P, st) => computed ? cfg.dataFn(P, st) : st.data;
    const W = 520, H = 272, L = 30, Rt = 30, AX = 184;
    const some = Array.isArray(cfg.drag);   /* only some dots move here — make them stand out */
    const sx = v => L + (v - lo) / (hi - lo) * (W - L - Rt);

    return {
      params, aspect:`${W}/${H}`,
      hint:computed ? null : cfg.drag === false ? null : Array.isArray(cfg.drag) ? "Zvýraznená bodka sa dá ťahať." : cfg.edit || env.full ? "Bodky **ťahaj** po osi. **Klikni** nad os a pridáš hodnotu, bodku vytiahni hore z obrázka a zmizne." : "Bodky sa dajú ťahať po osi.",
      init(st){ st.data = computed ? null : (cfg.data || [2, 3, 3, 4, 5, 6, 8]).slice(); },
      actions:computed ? null : [
        {label:"+ Pridať hodnotu", run(st){ if(st.data.length < 40) st.data.push(Math.round((lo + hi) / 2 / step) * step); }},
        {label:"− Odobrať poslednú", run(st){ if(st.data.length > 1) st.data.pop(); }}
      ],
      actionsAlways:!!cfg.edit || env.full,
      /* on its own page the values can simply be typed */
      inputs:computed ? null : [{
        label:"Hodnoty (oddelené medzerou)", wide:true, value:"",
        read:st => (st.data || []).map(v => fmtN(v, 4)).join(" "),
        apply(text){
          const parts = /[\s;]/.test(text.trim()) ? text.split(/[\s;]+/) : text.split(",");
          const data = parts.map(t => toolParse(t.replace(/,$/, ""))).filter(v => !isNaN(v)).slice(0, 40);
          if(!data.length) return {error:"Napíš aspoň jednu hodnotu, napríklad 2 3 3 5"};
          /* the axis stretches to hold whatever was typed */
          return Object.assign({}, cfg, {data, min:Math.min(lo, Math.floor(Math.min(...data))), max:Math.max(hi, Math.ceil(Math.max(...data)))});
        }
      }],

      svg(P, st){
        const data = values(P, st), s = statOf(data);
        /* stack equal values; shrink the dots if a stack would not fit */
        const tallest = Math.max(1, s.top);
        const r = Math.max(4, Math.min(13, (sx(lo + step) - sx(lo)) * .46, (AX - 38) / (tallest * 2.1)));
        const seen = {};
        const dots = data.map((v, i) => {
          const k = seen[v] = (seen[v] || 0) + 1;
          const drag = canDrag(i, st), mode = P.mode && s.modes.includes(v);
          return `<circle cx="${sx(v).toFixed(1)}" cy="${(AX - 7 - r - (k - 1) * r * 2.1).toFixed(1)}" r="${r.toFixed(1)}" data-i="${i}"
            class="st-dot${drag ? " drag" : ""}${drag && some && !st.open ? " hot" : ""}${mode ? " mode" : ""}"${drag ? ` tabindex="0" role="slider" aria-valuenow="${v}" aria-valuemin="${lo}" aria-valuemax="${hi}" aria-label="Hodnota ${fmtN(v)}"` : ""}/>`;
        }).join("");
        let ticks = "";
        const every = (hi - lo) / step > 24 ? Math.ceil((hi - lo) / step / 12) * step : step;
        for(let v = lo; v <= hi + 1e-9; v += step){
          const major = Math.abs((v - lo) / every - Math.round((v - lo) / every)) < 1e-9;
          ticks += `<line x1="${sx(v)}" y1="${AX}" x2="${sx(v)}" y2="${AX + (major ? 7 : 4)}" class="st-tick"/>`
            + (major ? `<text x="${sx(v)}" y="${AX + 21}" class="st-num">${fmtN(v)}</text>` : "");
        }
        let marks = "";
        if(P.median && s.n){
          const x = sx(s.median);
          marks += `<line x1="${x}" y1="26" x2="${x}" y2="${AX}" class="st-med"/><text x="${x}" y="17" class="st-lab b">medián ${fmtN(s.median)}</text>`;
        }
        if(P.mean && s.n){
          const x = sx(s.mean);
          marks += `<path d="M${x} ${AX + 28} l11 17 h-22 z" class="st-mean"/><text x="${x}" y="${AX + 62}" class="st-lab a">priemer ${fmtN(s.mean)}</text>`;
        }
        if(P.var && s.n){
          const seen2 = {};
          data.forEach(v => { const k = seen2[v] = (seen2[v] || 0) + 1, y = (AX - 7 - r - (k - 1) * r * 2.1).toFixed(1); marks += `<line x1="${sx(s.mean).toFixed(1)}" y1="${y}" x2="${sx(v).toFixed(1)}" y2="${y}" class="st-dev"/>`; });
          const a = sx(Math.max(lo, s.mean - s.sd)), b = sx(Math.min(hi, s.mean + s.sd));
          marks += `<line x1="${sx(s.mean)}" y1="30" x2="${sx(s.mean)}" y2="${AX}" class="st-dev"/><rect x="${a.toFixed(1)}" y="${AX - 5}" width="${(b - a).toFixed(1)}" height="10" rx="3" class="st-var"/>`
            + `<text x="${((a + b) / 2).toFixed(1)}" y="${H - 6}" class="st-lab c">x̄ ± s, s = ${fmtN(s.sd)}</text>`;
        }
        if(P.mode && s.modes.length) s.modes.forEach(v => {
          marks += `<text x="${sx(v)}" y="${(AX - 12 - s.count[v] * r * 2.1).toFixed(1)}" class="st-lab d">modus</text>`;
        });
        return `<svg viewBox="0 0 ${W} ${H}" class="st-svg" xmlns="http://www.w3.org/2000/svg">
          ${marks}<line x1="${L - 14}" y1="${AX}" x2="${W - Rt + 14}" y2="${AX}" class="st-axis"/>${ticks}${dots}</svg>`;
      },

      bind(el, st){
        let active = null, moved = false;
        const valueAt = e => {
          const box = $("svg", el).getBoundingClientRect();
          const x = (e.clientX - box.left) / box.width * W;
          const v = lo + (x - L) / (W - L - Rt) * (hi - lo);
          return Math.max(lo, Math.min(hi, Math.round(v / step) * step));
        };
        const edit = () => !!st.data && !!(cfg.edit || st.env.full);
        let out = false;
        const set = (i, v) => {
          v = round2(v);
          if(st.data[i] === v) return;
          st.data[i] = v;
          toolUpdate(st);
        };
        el.addEventListener("pointerdown", e => {
          const d = e.target.closest(".st-dot.drag");
          if(!d) return;
          active = Number(d.dataset.i); moved = true;
          /* leave the data field, so it can follow the dot being dragged */
          if(document.activeElement && document.activeElement.matches("input")) document.activeElement.blur();
          el.setPointerCapture(e.pointerId);
          el.classList.add("dragging");
          e.preventDefault();
        });
        el.addEventListener("pointermove", e => {
          if(active == null) return;
          set(active, valueAt(e));
          out = edit() && st.data.length > 1 && e.clientY < $("svg", el).getBoundingClientRect().top + 6;
          const dot = $(`.st-dot[data-i="${active}"]`, el);
          if(dot) dot.classList.toggle("gone", out);
        });
        const end = e => {
          if(active != null && out && e.type === "pointerup"){ st.data.splice(active, 1); toolUpdate(st); }
          active = null; out = false; el.classList.remove("dragging");
        };
        /* a click beside the dots, above the axis: one more value there */
        el.addEventListener("click", e => {
          if(moved){ moved = false; return; }
          if(!edit() || st.data.length >= 40 || e.target.closest(".st-dot")) return;
          const p = svgPoint(el, e);
          if(!p || p[1] < 20 || p[1] > AX + 24) return;
          st.data.push(round2(valueAt(e)));
          toolUpdate(st);
        });
        el.addEventListener("pointerup", end);
        el.addEventListener("pointercancel", end);
        /* a finger on a dot drags it instead of scrolling the page */
        el.addEventListener("touchstart", e => { if(e.target.closest(".st-dot.drag")) e.preventDefault(); }, {passive:false});
        el.addEventListener("keydown", e => {
          const d = e.target.closest && e.target.closest(".st-dot.drag");
          if(!d || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
          e.preventDefault();
          const i = Number(d.dataset.i), dir = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : -1;
          set(i, Math.max(lo, Math.min(hi, st.data[i] + dir * step)));
          const again = $(`.st-dot[data-i="${i}"]`, el);
          if(again) again.focus();
        });
      },

      out(P, h, st){
        const data = values(P, st), s = statOf(data);
        h.stat = s;
        if(cfg.out) return cfg.out(P, h, st);
        const row = s.sorted.map((v, i) => s.mid.includes(i) && P.median ? `<b class="vb">${fmtN(v)}</b>` : fmtN(v)).join(", ");
        let o = `<div>Zoradené (${s.n}): ${row}</div>`;
        if(P.mean) o += h.calc(`\\va{\\bar{x}} = \\dfrac{${texN(s.sum)}}{${s.n}} = \\va{${texN(s.mean)}}`);
        if(P.median) o += h.p(`Medián: $\\vb{${texN(s.median)}}$${s.n % 2 ? " (prostredná hodnota)" : " (priemer dvoch prostredných)"}`);
        if(P.mode) o += h.p(s.modes.length ? `Modus: $\\vd{${s.modes.map(v => texN(v)).join(";\\ ")}}$ (vyskytuje sa ${s.top}-krát)` : "Modus: žiadna hodnota sa nevyskytuje častejšie než ostatné.");
        if(P.var && s.n){
          const sq = s.dev.reduce((a, d) => a + d * d, 0), eq = v => Math.abs(v * 100 - Math.round(v * 100)) < 1e-9 ? "=" : "\\doteq";
          if(s.n <= 10) o += h.p(`Odchýlky od priemeru: ${s.dev.map(d => `$${texN(d)}$`).join(", ")}`);
          o += h.calc(`\\vc{s^2} = \\dfrac{\\sum (x_i - \\bar{x})^2}{n} = \\dfrac{${texN(sq)}}{${s.n}} ${eq(s.var)} \\vc{${texN(s.var)}}`)
            + h.calc(`\\vc{s} = \\sqrt{${texN(s.var)}} ${eq(s.sd)} \\vc{${texN(s.sd)}}`);
        }
        return o;
      }
    };
  }
});
