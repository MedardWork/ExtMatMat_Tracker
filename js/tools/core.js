/* ============================================================
   TOOLS — the shared engine behind every interactive tool
   A tool is written once with defTool(id, {name, desc, area, presets, make(cfg, env)}) and shows up
     · on its own page under Nástroje (everything unlocked, pan and zoom), and
     · inside theory or a note, pre-filled, with only the values that matter there unlocked.
   make() returns a widget:
     params   {id: {v, min, max, step, lock, color, name, note, type:"check"}}   sliders / switches
              type:"pick", opts:["a", "b"]   one of several (v = its index); locked like a switch
              when:P => …                    the control is listed only while this holds
              row:"a", rowName, rowNote      on the tool's own page neighbours with the same row share one line
                                             of typed fields (a vector's coordinates) instead of three sliders
     points   {A:[x, y]}            draggable points — read them as P.Ax, P.Ay
     board    {bbox, tick, free, axes, axis, aspect}   → drawn with JSXGraph: draw(g, P, st)
     svg(P, st) + bind(el, st)      → or drawn as plain SVG, re-rendered on every change
     out(P, h, st)                  the text beside the picture
     picks    [{name, opts:["priamka", "parabola"], v:0, set(k, st) → cfg}]   on the tool's own page: a choice that
                                    rebuilds the tool from another config (a model, a kind of scene) and keeps the data
                                    a grip on the picture (SV.grip / g.pt(…, {grip:"k"})) is pulled instead of moving the slider: see GRIPS
                                    play:"once" on a slider: ▶ runs it to the end and stays there (steps of a construction)
     inputs / actions               text fields and buttons (full page, or once unlocked);
                                    an input may list keys:["∩", "∪"]: buttons that type the symbol;
                                    math:true = a formula: keys for √, ², | |…, "y =" in front is ignored, shown as 2x² and not 2*x^2
   Any element <figure class="tw" data-tool="…"> that appears inside #view is mounted automatically
   and cleaned up when it leaves the page.
   ============================================================ */
const TOOLS = {};
const TOOL_BLOCKS = {};      /* theory embeds by key — their config may hold functions, so it can't sit in an attribute */
const toolLive = new Set();
let TOOL_HANDOFF = null;     /* what "Otvoriť v Nástrojoch" carries over to the tool's own page */

function defTool(id, spec){ TOOLS[id] = Object.assign({id}, spec); }

/* ---------- numbers the Slovak way: decimal comma, real minus ---------- */
function fmtN(n, d = 2){
  if(typeof n !== "number" || !isFinite(n)) return "—";
  const p = 10 ** d;
  let r = Math.round(n * p) / p;
  if(r === 0) r = 0;
  return String(r).replace(".", ",").replace("-", "−");
}
const texN = (n, d) => fmtN(n, d).replace(",", "{,}").replace("−", "-");
const round2 = n => Math.round(n * 100) / 100;

/* ============================================================
   EXPRESSIONS — "a*(x-m)^2+n", "2x + 1", "sin(x)/x" → something that can be evaluated and printed
   Letters are separate variables (kx = k·x) unless they spell a function or a name passed in.
   ============================================================ */
const MATH_FN = {
  sin:Math.sin, cos:Math.cos, tg:Math.tan, tan:Math.tan, cotg:x => 1 / Math.tan(x),
  sqrt:Math.sqrt, odm:Math.sqrt, abs:Math.abs, ln:Math.log, log:Math.log10, exp:Math.exp
};
const MATH_TEX = {sin:"\\sin", cos:"\\cos", tg:"\\tg", tan:"\\tg", cotg:"\\cotg", ln:"\\ln", log:"\\log", exp:"\\exp"};
const exprCache = new Map();

function exprTokens(s, names){
  const known = [...names, ...Object.keys(MATH_FN), "pi"].sort((a, b) => b.length - a.length);
  s = s.replace(/[₀-₉]/g, c => "₀₁₂₃₄₅₆₇₈₉".indexOf(c)).replace(/π/g, "pi").replace(/²/g, "^2").replace(/³/g, "^3");
  const out = [];
  let i = 0;
  while(i < s.length){
    const c = s[i];
    if(/\s/.test(c)){ i++; continue; }
    if(/\d/.test(c)){
      const m = s.slice(i).match(/^\d+(?:[.,]\d+)?/);
      out.push({t:"n", v:Number(m[0].replace(",", "."))});
      i += m[0].length; continue;
    }
    if(/[a-zA-Z]/.test(c)){
      const k = known.find(n => s.startsWith(n, i));
      if(k){ out.push({t:MATH_FN[k] && !names.includes(k) ? "f" : "v", v:k}); i += k.length; continue; }
      const m = s.slice(i).match(/^[a-zA-Z]\d*/);
      out.push({t:"v", v:m[0]});
      i += m[0].length; continue;
    }
    if(c === "√"){ out.push({t:"f", v:"sqrt", bare:true}); i++; continue; }   /* √2 and √x need no bracket */
    if("+-−*·×/:^()|".includes(c)){
      out.push({t:"o", v:c === "−" ? "-" : c === "·" || c === "×" ? "*" : c === ":" ? "/" : c});
      i++; continue;
    }
    throw new Error(`Neznámy znak „${c}“`);
  }
  return out;
}

function exprParse(src, names){
  const tk = exprTokens(src, names);
  let p = 0, bars = 0;
  const eat = v => tk[p] && tk[p].t === "o" && tk[p].v === v ? (p++, true) : false;
  function sum(){
    let a = term();
    for(;;){
      if(eat("+")) a = {op:"+", a, b:term()};
      else if(eat("-")) a = {op:"-", a, b:term()};
      else return a;
    }
  }
  function term(){
    let a = unary();
    for(;;){
      const t = tk[p];
      if(eat("*")) a = {op:"*", a, b:unary()};
      else if(eat("/")) a = {op:"/", a, b:unary()};
      else if(t && (t.t !== "o" || t.v === "(" || (t.v === "|" && !bars))) a = {op:"*", a, b:power()};
      else return a;
    }
  }
  function unary(){
    if(eat("-")) return {op:"neg", a:unary()};
    if(eat("+")) return unary();
    return power();
  }
  function power(){
    const a = atom();
    return eat("^") ? {op:"^", a, b:unary()} : a;
  }
  function atom(){
    const t = tk[p++];
    if(!t) throw new Error("Výraz nie je dokončený");
    if(t.t === "n") return {num:t.v};
    if(t.t === "v") return {v:t.v};
    if(t.t === "f"){
      if(t.bare && !(tk[p] && tk[p].v === "(")) return {fn:t.v, a:atom()};
      if(!eat("(")) throw new Error(`Za ${t.v} patrí zátvorka`);
      const a = sum();
      if(!eat(")")) throw new Error("Chýba zátvorka )");
      return {fn:t.v, a};
    }
    if(t.v === "("){
      const a = sum();
      if(!eat(")")) throw new Error("Chýba zátvorka )");
      return a;
    }
    if(t.v === "|"){
      bars++;
      const a = sum();
      bars--;
      if(!eat("|")) throw new Error("Chýba druhá zvislá čiara |");
      return {fn:"abs", a};
    }
    throw new Error(`Nečakané „${t.v}“`);
  }
  const ast = sum();
  if(p < tk.length) throw new Error(`Nečakané „${tk[p].v}“`);
  return ast;
}

function exprEval(n, s){
  if("num" in n) return n.num;
  if("v" in n){
    const v = s[n.v];
    return v !== undefined ? Number(v) : n.v === "pi" ? Math.PI : n.v === "e" ? Math.E : NaN;
  }
  if(n.fn) return MATH_FN[n.fn](exprEval(n.a, s));
  const a = exprEval(n.a, s);
  if(n.op === "neg") return -a;
  const b = exprEval(n.b, s);
  switch(n.op){
    case "+": return a + b;
    case "-": return a - b;
    case "*": return a * b;
    case "/": return a / b;
    default:  return Math.pow(a, b);
  }
}
function exprVars(n, set = new Set()){
  if("v" in n) set.add(n.v);
  if(n.a) exprVars(n.a, set);
  if(n.b) exprVars(n.b, set);
  return set;
}

/* {ok, f(scope), vars, ast, err} — a number or a function passes straight through */
function mathExpr(src, names = []){
  if(typeof src === "number") return {ok:true, f:() => src, vars:[], ast:{num:src}};
  if(typeof src === "function") return {ok:true, f:src, vars:[], ast:null};
  const key = names.join(",") + "|" + src;
  if(exprCache.has(key)) return exprCache.get(key);
  let r;
  try{
    const ast = exprParse(String(src), names);
    r = {ok:true, ast, f:s => exprEval(ast, s), vars:[...exprVars(ast)]};
  }catch(e){
    r = {ok:false, ast:null, f:() => NaN, vars:[], err:e.message};
  }
  if(exprCache.size > 400) exprCache.clear();
  exprCache.set(key, r);
  return r;
}

/* ---------- printing: put the current values in, tidy up (1·x → x, + −2 → − 2), write TeX ---------- */
function exprFill(n, P, colors){
  if("num" in n) return n;
  if("v" in n) return n.v in P && typeof P[n.v] !== "undefined" && n.v !== "x" ? {num:Number(P[n.v]), col:colors[n.v]} : n;
  if(n.fn) return {fn:n.fn, a:exprFill(n.a, P, colors)};
  return n.op === "neg" ? {op:"neg", a:exprFill(n.a, P, colors)} : {op:n.op, a:exprFill(n.a, P, colors), b:exprFill(n.b, P, colors)};
}
function exprTidy(n){
  if("num" in n || "v" in n) return n;
  if(n.fn) return {fn:n.fn, a:exprTidy(n.a)};
  const a = exprTidy(n.a);
  const is = (x, v) => "num" in x && x.num === v;
  const negLead = x => x.op === "*" && "num" in x.a && x.a.num < 0;
  const flip = x => exprTidy({op:"*", a:{num:-x.a.num, col:x.a.col}, b:x.b});
  if(n.op === "neg"){
    if("num" in a) return {num:-a.num, col:a.col};
    return a.op === "neg" ? a.a : {op:"neg", a};
  }
  const b = exprTidy(n.b);
  switch(n.op){
    case "*":
      if(is(a, 0) || is(b, 0)) return {num:0};
      if(is(a, 1)) return b;
      if(is(b, 1)) return a;
      if(is(a, -1)) return exprTidy({op:"neg", a:b});
      if(a.op === "neg") return {op:"neg", a:exprTidy({op:"*", a:a.a, b})};   /* (−u)·v → −(u·v), so the sign leads */
      if(b.op === "neg") return {op:"neg", a:exprTidy({op:"*", a, b:b.a})};
      return {op:"*", a, b};
    case "+":
      if(is(b, 0)) return a;
      if(is(a, 0)) return b;
      if("num" in b && b.num < 0) return {op:"-", a, b:{num:-b.num, col:b.col}};
      if(b.op === "neg") return {op:"-", a, b:b.a};
      if(negLead(b)) return {op:"-", a, b:flip(b)};
      return {op:"+", a, b};
    case "-":
      if(is(b, 0)) return a;
      if(is(a, 0)) return exprTidy({op:"neg", a:b});
      if("num" in b && b.num < 0) return {op:"+", a, b:{num:-b.num, col:b.col}};
      if(b.op === "neg") return {op:"+", a, b:b.a};
      if(negLead(b)) return {op:"+", a, b:flip(b)};
      return {op:"-", a, b};
    case "/":
      if(is(b, 1)) return a;
      if(is(a, 0)) return {num:0};
      return {op:"/", a, b};
    default:
      if(is(b, 1)) return a;
      if(is(b, 0)) return {num:1};
      return {op:"^", a, b};
  }
}
function exprTex(n){
  const paint = (s, col) => col ? `\\v${col}{${s}}` : s;
  const par = s => `\\left(${s}\\right)`;
  const leadsWithNumber = x => "num" in x || x.op === "/" || ((x.op === "*" || x.op === "^") && leadsWithNumber(x.a));
  const loose = x => x.op === "+" || x.op === "-" || x.op === "neg" || ("num" in x && x.num < 0);
  if("num" in n) return paint(texN(n.num, 4), n.col);
  if("v" in n){
    if(n.v === "pi") return "\\pi";
    const m = n.v.match(/^([a-zA-Z])(.+)$/);
    return m ? `${m[1]}_{${m[2]}}` : n.v;
  }
  if(n.fn){
    const a = exprTex(n.a);
    if(n.fn === "sqrt" || n.fn === "odm") return `\\sqrt{${a}}`;
    if(n.fn === "abs") return `\\left|${a}\\right|`;
    return `${MATH_TEX[n.fn]}${"v" in n.a || ("num" in n.a && n.a.num >= 0) ? " " + a : par(a)}`;
  }
  if(n.op === "neg") return "-" + (n.a.op === "+" || n.a.op === "-" ? par(exprTex(n.a)) : exprTex(n.a));
  if(n.op === "+") return `${exprTex(n.a)} + ${exprTex(n.b)}`;
  if(n.op === "-") return `${exprTex(n.a)} - ${n.b.op === "+" || n.b.op === "-" ? par(exprTex(n.b)) : exprTex(n.b)}`;
  if(n.op === "/") return `\\dfrac{${exprTex(n.a)}}{${exprTex(n.b)}}`;
  if(n.op === "*"){
    const l = loose(n.a) && !("num" in n.a) ? par(exprTex(n.a)) : exprTex(n.a);
    const r = loose(n.b) ? par(exprTex(n.b)) : exprTex(n.b);
    return leadsWithNumber(n.b) && !loose(n.b) ? `${l} \\cdot ${r}` : l + r;
  }
  const base = "v" in n.a || ("num" in n.a && n.a.num >= 0) ? exprTex(n.a) : par(exprTex(n.a));
  return `${base}^{${exprTex(n.b)}}`;
}
/* TeX of an expression with parameter values filled in; colors = {param: "a"|"b"|"c"|"d"} */
function exprShow(src, P, colors = {}, names = []){
  const e = mathExpr(src, names);
  return e.ok && e.ast ? exprTex(exprTidy(exprFill(e.ast, P, colors))) : "";
}

/* a formula as people write it, for a text field: "a*(x-m)^2+n" → "a(x − m)² + n"; left alone if that would read differently */
function exprPretty(src){
  const t = String(src).trim();
  const p = t.replace(/\s+/g, "").replace(/\^2(?![\d.,])/g, "²").replace(/\^3(?![\d.,])/g, "³").replace(/\bsqrt\(/g, "√(")
    .replace(/\bpi\b/g, "π")
    .replace(/([\da-zπ)²³])\*(?=[a-zπ(√])(?!(?:sin|cos|tg|tan|cotg|ln|log|exp|abs)\()/gi, /\/[^+-]*\*/.test(t) ? "$1·" : "$1").replace(/\*/g, "·").replace(/([^(^/·|])([+-])/g, (_, a, o) => `${a} ${o === "-" ? "−" : o} `);
  const a = mathExpr(t), b = mathExpr(p);
  return a.ok && b.ok && JSON.stringify(a.ast) === JSON.stringify(b.ast) ? p : t;
}
const exprTyped = s => String(s).trim().replace(/^(?:y′?|y'|[a-z]\(x\)|[a-z])\s*=\s*/i, "");   /* "y = 2x", "f(x) = 2x" → "2x" */
const MATH_KEYS = [["x", "x"], ["x²", "²"], ["xⁿ", "^"], ["√", "√("], ["| |", "|"], ["sin", "sin("], ["cos", "cos("], ["ln", "ln("], ["π", "π"], ["÷", "/"], ["(", "("], [")", ")"]];

/* "[0; {q}]" → "[0; 2,5]" — {expr} or {expr|decimals} */
function toolTpl(s, scope, names){
  return String(s).replace(/\{([^{}|]+)(?:\|(\d))?\}/g, (_, ex, d) => fmtN(mathExpr(ex, names).f(scope), d ? Number(d) : 2));
}

/* a value typed by hand: "2,5", "−1/3", "sqrt(2)", "pi/2" all work */
function toolParse(text){
  const t = String(text).trim();
  if(!t) return NaN;
  const v = mathExpr(t).f({});
  return isFinite(v) ? Math.round(v * 1e4) / 1e4 : NaN;
}

/* ---------- tools written into a note as "key: value" lines ---------- */
const toolNums = s => (String(s).match(/[-−]?\d+(?:[.,]\d+)?/g) || []).map(x => Number(x.replace("−", "-").replace(",", ".")));
const toolWords = s => norm(s).split(/[,;]+/).map(x => x.trim()).filter(Boolean);
const toolNum = n => String(round2(n));

/* ---------- counting: n! and n over k ---------- */
const fact = n => { let r = 1; for(let i = 2; i <= n; i++) r *= i; return r; };
const binom = (n, k) => { if(k < 0 || k > n) return 0; let r = 1; for(let i = 1; i <= Math.min(k, n - k); i++) r = r * (n - i + 1) / i; return Math.round(r); };

/* ---------- numeric: where a function crosses zero, and where it turns ---------- */
function findRoots(f, lo, hi, n = 480){
  const out = [], h = (hi - lo) / n;
  const add = x => { const r = Math.round(x * 1e7) / 1e7; if(!out.some(o => Math.abs(o - r) < 1e-4)) out.push(r); };
  let px = lo, py = f(lo);
  for(let i = 1; i <= n; i++){
    const x = lo + i * h, y = f(x);
    if(isFinite(py) && isFinite(y)){
      if(py === 0) add(px);
      else if(py * y < 0){
        if(Math.abs(y - py) > 1e6) { px = x; py = y; continue; }   /* a jump across an asymptote, not a root */
        let a = px, b = x, fa = py;
        for(let k = 0; k < 50; k++){ const m = (a + b) / 2, fm = f(m); if(fa * fm <= 0) b = m; else { a = m; fa = fm; } }
        add((a + b) / 2);
      }
    }
    px = x; py = y;
  }
  if(isFinite(py) && py === 0) add(px);
  /* a graph that only touches the axis never changes sign — look for those separately */
  findTurns(f, lo, hi, n).forEach(t => { if(Math.abs(t.y) < 1e-6) add(t.x); });
  return out.sort((a, b) => a - b);
}
function findTurns(f, lo, hi, n = 480){
  const out = [], h = (hi - lo) / n;
  for(let i = 1; i < n; i++){
    const x = lo + i * h, y0 = f(x - h), y1 = f(x), y2 = f(x + h);
    if(!isFinite(y0) || !isFinite(y1) || !isFinite(y2)) continue;
    const up = y1 >= y0 && y1 > y2, down = y1 <= y0 && y1 < y2;
    if(!up && !down) continue;
    let a = x - h, b = x + h;
    const s = up ? -1 : 1;
    for(let k = 0; k < 60; k++){
      const m1 = a + (b - a) / 3, m2 = b - (b - a) / 3;
      if(s * f(m1) < s * f(m2)) b = m2; else a = m1;
    }
    const tx = Math.round((a + b) / 2 * 1e6) / 1e6;
    if(!out.some(o => Math.abs(o.x - tx) < 1e-3)) out.push({x:tx, y:f(tx), max:up});
  }
  return out;
}

/* ============================================================
   JSXGraph — loaded only when the first board is needed (it is about 1 MB)
   ============================================================ */
let jxgWait = null;
function needJXG(){
  if(window.JXG) return Promise.resolve();
  return jxgWait ||= new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = "vendor/jsxgraph/jsxgraphcore.js";
    s.onload = () => window.JXG ? res() : rej(new Error("JSXGraph"));
    s.onerror = () => { jxgWait = null; rej(new Error("JSXGraph")); };
    document.head.appendChild(s);
  });
}

function toolColors(){
  const cs = getComputedStyle(document.documentElement);
  const c = n => cs.getPropertyValue(n).trim();
  return {ink:c("--ink"), soft:c("--ink-soft"), grid:c("--rule"), axis:c("--blank"), panel:c("--panel"),
          a:c("--va"), b:c("--vb"), c:c("--dk"), d:c("--vd"), ok:c("--l4"), warn:c("--l1")};
}

/* number | "expression" | function(P, st)  →  () => number */
function toolVal(v, st){
  if(typeof v === "number") return () => v;
  if(typeof v === "function") return () => v(st.P, st);
  const e = mathExpr(v, st.names);
  return () => e.f(st.P);
}

/* where a label sits relative to its point: pixels + anchors */
const LABEL_AT = {
  r:[11, 0, "left", "middle"], l:[-11, 0, "right", "middle"], t:[0, 12, "middle", "bottom"], b:[0, -12, "middle", "top"],
  tr:[9, 9, "left", "bottom"], tl:[-9, 9, "right", "bottom"], br:[9, -9, "left", "top"], bl:[-9, -9, "right", "top"]
};

/* drawing helpers handed to a widget's draw(): every coordinate may be a number, an expression or a function */
function toolG(b, C, st){
  const base = {highlight:false, fixed:true};
  const V = v => toolVal(v, st);
  const col = c => C[c] || c || C.ink;
  const when = o => o && o.if != null ? V(o.if) : null;
  /* what is left of a feature's options once our own keys are taken out is passed on to JSXGraph */
  const strip = o => { const r = Object.assign({}, o); ["if", "label", "at", "pt", "color", "labelColor", "w", "open", "grip"].forEach(k => delete r[k]); return r; };
  const g = {
    b, C, V, col, st,
    fn(f, color, o, dom){
      const F = typeof f === "function" ? x => f(x, st.P) : (e => x => { st.scope.x = x; return e.f(st.scope); })(mathExpr(f, st.names));
      /* a "curve" with x = t, not a "functiongraph": that one hands the text "x" to JSXGraph's own compiler, which needs eval,
         and the Content-Security-Policy of server/app.js (Docker, desktop app) forbids eval — the graph then stays empty */
      const args = dom ? [t => t, F, V(dom[0]), V(dom[1])] : [t => t, F];
      /* RDPsmoothing and the curve type are what "functiongraph" would have set: same picture, same number of points */
      const c = b.create("curve", args, Object.assign({}, base, {strokeColor:col(color), strokeWidth:2.6, RDPsmoothing:true}, o));
      c.visProp.curvetype = "functiongraph";
      return c;
    },
    hid(x, y){ return b.create("point", [V(x), V(y)], Object.assign({}, base, {visible:false, withLabel:false})); },
    pt(x, y, color, o = {}){
      const c = when(o), fx = V(x), fy = V(y);
      const X = c ? () => c() ? fx() : NaN : fx;
      const grip = o.grip && toolGripOn(st, o.grip);
      const p = b.create("point", [X, fy], Object.assign({}, base,
        {withLabel:false, size:4.5, fillColor:col(color), strokeColor:C.panel, strokeWidth:2, showInfobox:false},
        o.open ? {fillColor:C.panel, strokeColor:col(color), strokeWidth:2.2} : null, strip(o)));   /* open: a point that is left out */
      if(grip) st.grips.push({ids:o.grip, x:X, y:fy});
      if(o.label != null) g.txt(X, fy, o.label, o.labelColor || color, {at:o.at || "tr"});
      return p;
    },
    seg(p1, p2, color, o = {}){
      const c = when(o);
      const mk = p => Array.isArray(p) ? g.hid(c ? (f => () => c() ? f() : NaN)(V(p[0])) : p[0], p[1]) : p;
      return b.create("segment", [mk(p1), mk(p2)], Object.assign({}, base, {strokeColor:col(color), strokeWidth:2}, strip(o)));
    },
    line(p1, p2, color, o = {}){
      const mk = p => Array.isArray(p) ? g.hid(p[0], p[1]) : p;
      return b.create("line", [mk(p1), mk(p2)], Object.assign({}, base, {strokeColor:col(color), strokeWidth:1.4}, strip(o)));
    },
    /* a curve given by x(t), y(t) — for things that are not graphs of functions, and for mirrored graphs */
    curve(x, y, from, to, color, o = {}){
      const ex = mathExpr(x, [...st.names, "t"]), ey = mathExpr(y, [...st.names, "t"]);
      const at = (e, t) => { const s = Object.create(st.P); s.t = t; return e.f(s); };
      return b.create("curve", [t => at(ex, t), t => at(ey, t), V(from), V(to)],
        Object.assign({}, base, {strokeColor:col(color), strokeWidth:2.6}, strip(o)));
    },
    circle(cx, cy, r, color, o = {}){
      return b.create("circle", [g.hid(cx, cy), V(r)], Object.assign({}, base, {strokeColor:col(color), strokeWidth:2, fillColor:"none"}, strip(o)));
    },
    poly(pts, color, o = {}){
      return b.create("polygon", pts.map(p => Array.isArray(p) ? g.hid(p[0], p[1]) : p), Object.assign({}, base,
        {fillColor:col(color), fillOpacity:.16, withLines:false, vertices:{visible:false}}, strip(o)));
    },
    /* s: text, "template {expr}" or function(P) */
    txt(x, y, s, color, o = {}){
      const at = LABEL_AT[o.at] || [0, 0, o.anchorX || "left", o.anchorY || "middle"];
      const c = when(o), fx = V(x), fy = V(y);
      const S = typeof s === "function" ? () => s(st.P, st) : /\{/.test(s) ? () => toolTpl(s, st.P, st.names) : s;
      return b.create("text", [() => fx() + at[0] / b.unitX, () => fy() + at[1] / b.unitY, S], Object.assign({}, base, {
        strokeColor:col(color), fontSize:13, anchorX:at[2], anchorY:at[3],
        visible:c ? () => !!c() && isFinite(fx()) && isFinite(fy()) : () => isFinite(fx()) && isFinite(fy()),
        cssStyle:"font-weight:650;background:var(--panel);padding:0 4px;border-radius:3px;"}, strip(o)));
    }
  };
  return g;
}

/* ============================================================
   WIDGET — one mounted tool
   ============================================================ */
const TW_LOCK = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5"/><path d="M5.2 7V5a2.8 2.8 0 0 1 5.6 0v2"/></svg>';
const TW_HAND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/></svg>';
const TW_PLAY = '<svg viewBox="0 0 16 16" aria-hidden="true"><path class="p" d="M5 3.2v9.6L13 8z"/><path class="s" d="M4.5 3.5h2.4v9H4.5zM9.1 3.5h2.4v9H9.1z"/></svg>';
const TW_TAG = {skus:"Vyskúšaj", uloha:"Úloha", obr:"Obrázok"};

/* helpers handed to out(): h.p("text with $math$"), h.big(tex), h.calc(tex), h.pill("rastie", "up") */
const TW_H = {
  n:fmtN, tn:texN,
  m:s => inline(s),
  p:s => `<div>${inline(s)}</div>`,
  big:t => t ? `<div class="tw-big">${tex(t, false)}</div>` : "",
  calc:t => `<div class="tw-calc">${tex("\\displaystyle " + t, false)}</div>`,
  pill:(s, k) => `<div><span class="tw-pill ${k || ""}">${esc(s)}</span></div>`
};

/* the frame around a tool; mountTool() fills .tw-body. b = {tool, cfg, kind, ask, take, hint, goal} */
function toolFigure(b, key, cls = ""){
  TOOL_BLOCKS[key] = b;
  const kind = b.kind || "skus";
  return `<figure class="tw ${cls}${kind === "uloha" ? " tw-task" : ""}" data-tool="${esc(b.tool)}" data-tk="${esc(key)}">
    ${b.ask ? `<div class="tw-h"><span class="tw-tag">${TW_TAG[kind] || TW_TAG.skus}</span><p>${inline(b.ask)}</p></div>` : ""}
    <div class="tw-body"></div>
    ${b.take ? `<figcaption class="tw-take"><b>Čo si videl:</b> ${inline(b.take)}</figcaption>` : ""}
    ${b.hint ? `<details class="tw-hint"><summary>Nápoveď</summary><p>${inline(b.hint)}</p></details>` : ""}
  </figure>`;
}

function toolSig(st){
  let s = "";
  for(const k in st.P) s += k + "=" + st.P[k] + ";";
  return s + (st.data ? JSON.stringify(st.data) : "");
}

function toolDefaults(st){
  const w = st.w, old = st.P || {};
  if(st.jp) for(const n in st.jp) delete st.jp[n];
  st.jp = {};
  st.P = {};
  for(const id in w.params){
    const p = w.params[id];
    st.P[id] = st.keep && id in old && typeof old[id] === typeof p.v ? old[id] : p.v;
  }
  st.pts = {};
  for(const n in (w.points || {})){
    st.pts[n] = w.points[n].slice(0, 2);
    /* P.Ax / P.Ay follow the live point once the board exists */
    ["x", "y"].forEach((ax, i) => Object.defineProperty(st.P, n + ax, {
      enumerable:true, configurable:true,
      get:() => st.jp[n] ? (i ? st.jp[n].Y() : st.jp[n].X()) : st.pts[n][i]
    }));
  }
  st.lim = {};   /* slider ranges widened by typed values */
  st.names = [...Object.keys(w.params), ...Object.keys(w.points || {}).flatMap(n => [n + "x", n + "y"])];
  st.scope = Object.create(st.P);
  st.memo = {};
  if(w.init) w.init(st);
}

/* derived values, recomputed only when a parameter or a point has moved */
function toolDerive(st, key, fn){
  const sig = toolSig(st);
  const m = st.memo[key];
  if(m && m.sig === sig) return m.v;
  const v = fn(st.P, st);
  st.memo[key] = {sig, v};
  return v;
}

function toolBoard(st){
  const w = st.w, bd = w.board, C = toolColors();
  if(st.board){
    for(const n in st.jp) st.pts[n] = [st.jp[n].X(), st.jp[n].Y()];
    if(st.env.full) st.view = st.board.getBoundingBox();
    st.jp = {};
    JXG.JSXGraph.freeBoard(st.board);
    st.board = null;
  }
  st.boardEl.innerHTML = "";
  st.grips = [];
  const full = st.env.full, thumb = st.env.thumb;
  const tk = Array.isArray(bd.tick) ? bd.tick : [bd.tick || 1, bd.tick || 1];   /* [x, y] when the axes are scaled apart */
  const axis = (name, vert) => { const t = tk[vert ? 1 : 0]; return {
    strokeColor:C.axis, strokeWidth:1.4, highlight:false, fixed:true, name:thumb ? "" : name, withLabel:!thumb,
    label:{position:"rt", offset:vert ? [12, -12] : [name.length > 1 ? -22 : -14, 14], strokeColor:C.soft, fontSize:13, highlight:false, cssStyle:"font-weight:600"},
    ticks:Object.assign({majorHeight:-1, minorHeight:-1, strokeColor:C.grid, strokeOpacity:1, minorStrokeColor:C.grid, highlight:false, drawZero:false,
      drawLabels:!thumb, label:{strokeColor:C.soft, fontSize:11, highlight:false}},
      full ? {insertTicks:true, minorTicks:0} : {insertTicks:false, ticksDistance:t, minorTicks:t > 1 && t < 5 ? t - 1 : 0})
  }; };
  const b = JXG.JSXGraph.initBoard(st.boardEl, {
    boundingbox:st.view || bd.bbox, keepAspectRatio:!bd.free, axis:bd.axis !== false,
    showNavigation:!!full, showCopyright:false, showInfobox:false,
    pan:{enabled:!!full, needShift:false, needTwoFingers:false}, zoom:{enabled:!!full, wheel:true, needShift:true, pinch:true},
    keyboard:{enabled:!!w.points && !thumb, panShift:false, panCtrl:false}, resize:{enabled:true, throttle:60},
    defaultAxes:{x:axis(bd.axes ? bd.axes[0] : "x", false), y:axis(bd.axes ? bd.axes[1] : "y", true)}
  });
  /* only boards with something to drag or pan may capture touches — the rest let the page scroll */
  if(!w.points && !full) st.boardEl.style.touchAction = "pan-y";
  st.board = b;
  const g = toolG(b, C, st);
  /* draggable points come first so that everything drawn from P.Ax… follows them within the same update */
  for(const n in (w.points || {})){
    const o = w.points[n][2] || {};
    const locked = thumb || (o.fixed && !st.open);
    st.jp[n] = b.create("point", st.pts[n].slice(), {
      name:o.name || n, size:locked ? 4 : 6, fixed:locked, fillColor:C[o.color] || C.a, strokeColor:C.panel, strokeWidth:2, showInfobox:false,
      snapToGrid:true, snapSizeX:w.snap || 1, snapSizeY:w.snap || 1, highlight:!locked, highlightFillColor:C[o.color] || C.a, highlightStrokeColor:C.ink,
      withLabel:o.label !== false && !thumb, label:{strokeColor:C.ink, fontSize:14, offset:o.offset || [-16, 13], cssStyle:"font-weight:700", highlight:false}
    });
  }
  w.draw(g, st.P, st);
  b.on("update", () => { if(toolSig(st) !== st.shown) toolOut(st); });
  b.update();
}

function toolSvg(st){
  st.boardEl.innerHTML = st.w.svg(st.P, st);
}

/* the typed fields follow whatever was dragged — except the one being typed into */
function toolSync(st){
  if(!st.ctl) return;
  const busy = document.activeElement;
  $$("[data-px]", st.ctl).forEach(el => { if(el !== busy) el.value = fmtN(st.P[el.dataset.px + (el.dataset.ax === "1" ? "y" : "x")], 4); });
  $$("[data-wi]", st.inputsEl).forEach(el => {
    const x = (st.w.inputs || [])[Number(el.dataset.wi)];
    if(x && x.read && el !== busy) el.value = x.read(st);
  });
}

function toolOut(st){
  st.shown = toolSig(st);
  toolSync(st);
  if(st.outEl){
    st.outEl.innerHTML = st.w.out ? st.w.out(st.P, st.h, st) : "";
    /* on a phone the result stands above the controls: it may grow, but not shrink, or they would jump under the finger */
    if(st.env.full && isPhone()){
      const now = st.outEl.scrollHeight;
      if(!st.outMin){ st.outMin = now; st.outEl.parentNode.classList.toggle("long", now > 210); }
      else if(now > st.outMin) st.outMin = now;
      st.outEl.style.minHeight = st.outMin + "px";
    }
  }
  const goal = st.blk.goal;
  if(goal){
    const done = !!(typeof goal === "function" ? goal(st.P, st) : mathExpr(goal, st.names).f(st.P));
    st.root.classList.toggle("done", done);
    const tag = $(".tw-tag", st.root);
    if(tag) tag.textContent = done ? "✓ Hotovo" : TW_TAG.uloha;
  }
}

function toolUpdate(st){
  if(st.board) st.board.update();
  else if(st.w.svg && st.ready) toolSvg(st);
  toolOut(st);
}

const TW_COLOR = {a:"va", b:"vb", c:"vc", d:"vd"};
function toolCtl(st){
  const w = st.w;
  let h = "";
  /* what can be pulled: the tool's own words, or a general line when the picture has grips */
  const hint = w.hint || (st.env.full && toolHasGrips(st) ? "Farebné body v obrázku sa dajú **ťahať**." : null);
  if(hint) h += `<div class="tw-drag">${TW_HAND}<span>${inline(hint)}</span></div>`;
  if(st.env.full && w.picks) w.picks.forEach((pk, i) => {
    h += `<div class="tw-pm pick" role="group" aria-label="${esc(pk.name || "")}">${pk.name ? `<span class="tw-pn plain">${esc(pk.name)}</span>` : ""}<div class="tw-seg${pk.opts.length > 5 ? " many" : ""}">${pk.opts.map((o, k) =>
      `<button type="button" id="tw-${st.n}-cp${i}-${k}" data-cp="${i}" data-v="${k}" aria-pressed="${pk.v === k}"${pk.v === k ? ' class="on"' : ""}>${esc(o)}</button>`).join("")}</div></div>`;
  });
  st.playable = false;
  const rows = st.env.full || st.root.classList.contains("tw-note"), ids = Object.keys(w.params);
  const numField = (id, p, fid) => `<input type="text" inputmode="decimal" class="tw-num" id="${fid}-n" data-pn="${id}" value="${fmtN(st.P[id], 4)}" autocomplete="off" aria-label="Hodnota ${esc(p.name || id)}, môžeš ju prepísať" title="Klikni a napíš vlastnú hodnotu; šípky ↑ ↓ ju menia po krokoch">`;
  for(let i = 0; i < ids.length; i++){
    const id = ids[i], p = w.params[id], locked = p.lock && !st.open;
    if(p.when && !p.when(st.P, st)) continue;
    const cls = p.color ? " c-" + p.color : "";
    const name = `<span class="tw-pn${p.color && TW_COLOR[p.color] ? " " + TW_COLOR[p.color] : ""}${p.type === "check" || p.plain ? " plain" : ""}">${esc(p.name || id)}${p.note ? `<small>${esc(p.note)}</small>` : ""}</span>`;
    const fid = `tw-${st.n}-${id}`;
    if(p.type === "check"){
      if(locked) continue;
      h += `<label class="tw-pm check${cls}" for="${fid}"><input type="checkbox" id="${fid}" data-p="${id}"${st.P[id] ? " checked" : ""}>${name}</label>`;
    } else if(p.type === "pick"){
      if(locked) continue;
      h += `<div class="tw-pm pick" role="group" aria-label="${esc(p.name || id)}">${p.name ? `<span class="tw-pn plain">${esc(p.name)}</span>` : ""}<div class="tw-seg${p.opts.length > 5 ? " many" : ""}">${p.opts.map((o, k) =>
        `<button type="button" id="${fid}-k${k}" data-pk="${id}" data-v="${k}" aria-pressed="${st.P[id] === k}"${st.P[id] === k ? ' class="on"' : ""}>${esc(o)}</button>`).join("")}</div></div>`;
    } else if(p.row && rows && !locked){
      /* a vector or a point in space: its coordinates side by side, typed */
      let cells = "";
      for(; i < ids.length && w.params[ids[i]].row === p.row; i++) cells += numField(ids[i], w.params[ids[i]], `tw-${st.n}-${ids[i]}`);
      i--;
      h += `<div class="tw-pm vec${cls}"><span class="tw-pn${p.color && TW_COLOR[p.color] ? " " + TW_COLOR[p.color] : ""}">${esc(p.rowName || p.row)}${p.rowNote ? `<small>${esc(p.rowNote)}</small>` : ""}</span><span class="tw-vec">${cells}</span></div>`;
    } else if(locked){
      if(p.hide) continue;
      h += `<div class="tw-pm lock${cls}" title="V tejto ukážke zamknuté">${name}${TW_LOCK}<output>${fmtN(st.P[id])}</output></div>`;
    } else {
      const lim = st.lim[id] || p;
      const steps = ((lim.max - lim.min) / (p.step || 1)), play = !st.blk.goal && p.play !== false && steps >= 3;
      const by = (d, t) => `<button type="button" class="tw-by" tabindex="-1" data-by="${d}" data-bp="${id}" aria-label="${esc(p.name || id)}: ${d < 0 ? "o krok menej" : "o krok viac"}">${t}</button>`;
      h += `<div class="tw-pm tw-sl${cls}"><label class="tw-pl" for="${fid}">${name}</label>
        <span class="tw-step">${by(-1, "−")}${numField(id, p, fid)}${by(1, "+")}</span>
        ${play ? `<button type="button" class="tw-play" id="${fid}-go" data-play="${id}" aria-label="Prehrať: ${esc(p.name || id)}" title="Prehrať: hodnota sa mení sama">${TW_PLAY}</button>` : ""}<input type="range" id="${fid}" data-p="${id}" min="${lim.min}" max="${lim.max}" step="${p.step || 1}" value="${st.P[id]}"></div>`;
    }
  }
  /* draggable points can be placed by typing their coordinates too */
  if(!st.env.thumb) for(const n in (w.points || {})){
    const o = w.points[n][2] || {};
    if(o.fixed && !st.open) continue;
    const f = ax => `<label><input type="text" inputmode="decimal" class="tw-num" id="tw-${st.n}-${n}${ax}" data-px="${n}" data-ax="${ax}" value="${fmtN(st.P[n + (ax ? "y" : "x")], 4)}" autocomplete="off" aria-label="Bod ${esc(o.name || n)}, súradnica ${ax ? "y" : "x"}"></label>`;
    h += `<div class="tw-pm xy"><span class="tw-pn plain"><b>${esc(o.name || n)}</b></span><i>[</i>${f(0)}<i>;</i>${f(1)}<i>]</i></div>`;
  }
  if(w.actions && (st.open || w.actionsAlways)) h += `<div class="tw-acts">${w.actions.map((a, i) => `<button type="button" class="btn ghost small" data-wa="${i}">${esc(a.label)}</button>`).join("")}</div>`;
  st.ctl.innerHTML = h;
}

/* the list of controls again (a switch or a choice may show or hide others) without losing the focus */
function toolCtlRedraw(st){
  const a = document.activeElement, id = a && st.ctl.contains(a) ? a.id : null;
  toolCtl(st);
  const e = id && document.getElementById(id);
  if(e) e.focus();
}
const toolHasWhen = st => Object.values(st.w.params).some(p => p.when);

function toolInputs(st){
  const ins = st.env.full && st.w.inputs || [];
  st.inputsEl.innerHTML = ins.map((x, i) =>
    `<label class="tw-in${x.wide ? " wide" : ""}"><span>${inline(x.label)}</span><input type="text" data-wi="${i}" id="tw-${st.n}-in${i}" value="${esc(x.read ? x.read(st) : x.math ? exprPretty(x.value) : x.value)}"${x.ph ? ` placeholder="${esc(x.ph)}"` : ""} spellcheck="false" autocomplete="off" autocapitalize="off"></label>`
    + (x.keys || x.math ? `<div class="tw-keys${x.math ? " soft" : ""}" role="group" aria-label="Vložiť znak">${(x.keys || MATH_KEYS).map(k => Array.isArray(k) ? k : [k, k]).map(k =>
      `<button type="button" tabindex="${x.math ? -1 : 0}" data-wk="${i}" data-k="${esc(k[1])}">${esc(k[0])}</button>`).join("")}</div>` : "")
    + `<div class="tw-err" data-we="${i}">${x.error ? esc(x.error) : ""}</div>`).join("");
}

function toolFoot(st){
  const w = st.w;
  let anyLock = false;
  for(const id in w.params) if(w.params[id].lock) anyLock = true;
  for(const n in (w.points || {})) if((w.points[n][2] || {}).fixed) anyLock = true;
  if(w.actions && !w.actionsAlways) anyLock = true;
  st.foot.innerHTML = `<button type="button" data-wf="reset">↺ Pôvodné hodnoty</button>`
    + (anyLock && !st.env.full ? `<button type="button" data-wf="open">${st.open ? "Zamknúť späť" : "Odomknúť všetko"}</button>` : "")
    + (!st.env.full && !st.tool.embedOnly ? `<button type="button" data-wf="tools" title="Otvoriť tento nástroj samostatne, so všetkým odomknutým">Otvoriť v Nástrojoch ↗</button>` : "");
}

async function toolStart(st){
  const w = st.w;
  st.boardEl.className = w.board ? "jxgbox" : "tw-svg";
  st.root.classList.toggle("tw-pin", !!(st.env.full && (w.board || w.aspect)));   /* a picture stays in view while its controls scroll */
  st.boardEl.style.aspectRatio = (w.board ? w.board.aspect : w.aspect) || "";
  { const ar = (w.board ? w.board.aspect : w.aspect) || ""; if(ar) st.boardEl.style.setProperty("--ar", ar); else st.boardEl.style.removeProperty("--ar"); }
  if(w.board){
    try{ await needJXG(); }
    catch(e){ st.boardEl.innerHTML = `<div class="tw-fail">Graf sa nepodarilo načítať.</div>`; return; }
    if(!st.root.isConnected || st.dead) return;
    toolBoard(st);
    if(st.env.full && !w.hint && st.grips.length) toolCtlRedraw(st);
  } else {
    st.ready = true;
    toolSvg(st);
    if(w.bind && !st.bound){ st.bound = true; w.bind(st.boardEl, st); }
  }
  toolOut(st);
}

/* build the widget again from a changed config (a new function typed in, another preset) */
function toolRemake(st, cfg, keepValues){
  playStop(st);
  st.cfg = cfg;
  st.outMin = 0;
  if(st.outEl) st.outEl.style.minHeight = "";
  st.w = st.tool.make(cfg, st.env);
  st.keep = !!keepValues;
  st.view = cfg.view && !keepValues ? null : st.view;
  toolDefaults(st);
  st.keep = false;
  if(!st.env.thumb){ toolCtl(st); toolFoot(st); }
  if(st.board && !st.w.board){ JXG.JSXGraph.freeBoard(st.board); st.board = null; }
  st.ready = false; st.bound = false;
  toolStart(st);
}

let toolSeq = 0;
function mountTool(el){
  el.dataset.on = "1";
  const blk = el.dataset.tk ? TOOL_BLOCKS[el.dataset.tk] : {tool:el.dataset.tool, cfg:JSON.parse(el.dataset.cfg || "{}")};
  const body = $(".tw-body", el);
  const tool = blk && TOOLS[blk.tool];
  if(!tool || !body){
    if(body) body.innerHTML = `<div class="tw-fail">Nástroj „${esc(el.dataset.tool)}“ nepoznám.</div>`;
    return;
  }
  const env = {full:el.classList.contains("tw-full"), thumb:el.classList.contains("tw-thumb")};
  const st = {n:++toolSeq, root:el, tool, blk, env, cfg:blk.cfg || {}, open:env.full, board:null, jp:{}, h:Object.create(TW_H)};
  st.cfg0 = st.cfg;   /* what "Pôvodné hodnoty" goes back to after a function was typed in or another choice made */
  try{ st.w = tool.make(st.cfg, env); }
  catch(e){ body.innerHTML = `<div class="tw-fail">Túto ukážku sa nepodarilo pripraviť.</div>`; console.error(e); return; }
  body.innerHTML = env.thumb ? `<div class="tw-board"><div></div></div>`
    : `<div class="tw-board"><div></div></div>
       <div class="tw-side"><div class="tw-inputs"></div><div class="tw-ctl"></div><div class="tw-out" aria-live="polite"></div><div class="tw-foot"></div></div>`;
  st.boardEl = $(".tw-board > div", body);
  st.boardEl.setAttribute("role", "img");
  st.boardEl.setAttribute("aria-label", tool.name);
  st.inputsEl = $(".tw-inputs", body); st.ctl = $(".tw-ctl", body); st.outEl = $(".tw-out", body); st.foot = $(".tw-foot", body);
  toolDefaults(st);
  if(blk.values) for(const k in blk.values) if(k in st.w.params) st.P[k] = blk.values[k];
  if(!env.thumb){
    toolInputs(st); toolCtl(st); toolFoot(st);
    const applyInput = debounce(inp => {
      if(!inp.isConnected) return;   /* the fields were written anew meanwhile (reset) */
      const x = st.w.inputs[Number(inp.dataset.wi)];
      const r = x.apply(x.math ? exprTyped(inp.value) : inp.value, st);
      const err = $(`[data-we="${inp.dataset.wi}"]`, st.inputsEl);
      if(r && r.error){ err.textContent = r.error; return; }
      err.textContent = "";
      if(r) toolRemake(st, r, true);
    }, 320);
    body.addEventListener("input", e => {
      const t = e.target;
      if(t.dataset.wi != null){ applyInput(t); return; }
      const id = t.dataset.p;
      if(!id) return;
      playStop(st);
      st.P[id] = t.type === "checkbox" ? t.checked : round2(Number(t.value));
      const o = document.getElementById(t.id + "-n");
      if(o) o.value = fmtN(st.P[id], 4);
      if(t.type === "checkbox" && toolHasWhen(st)) toolCtlRedraw(st);
      toolUpdate(st);
    });
    /* a value typed into a slider's number or a point's coordinate; on its own page the range grows to fit */
    const roomy = env.full || el.classList.contains("tw-note");
    const commit = t => {
      if(t.dataset.pn){
        const id = t.dataset.pn, p = st.w.params[id];
        let v = toolParse(t.value);
        if(isNaN(v)){ t.value = fmtN(st.P[id], 4); return; }
        const lim = st.lim[id] || (st.lim[id] = {min:p.min, max:p.max});
        if(roomy){ lim.min = Math.min(lim.min, v); lim.max = Math.max(lim.max, v); }
        else v = Math.max(lim.min, Math.min(lim.max, v));
        st.P[id] = v;
        t.value = fmtN(v, 4);
        const r = document.getElementById(t.id.slice(0, -2));
        if(r){ r.min = lim.min; r.max = lim.max; r.value = v; }
        toolUpdate(st);
      } else if(t.dataset.px){
        const n = t.dataset.px, ax = t.dataset.ax === "1" ? 1 : 0;
        let v = toolParse(t.value);
        if(isNaN(v)){ toolSync(st); return; }
        const bb = st.w.board && st.w.board.bbox;
        if(!roomy && bb) v = ax ? Math.max(bb[3], Math.min(bb[1], v)) : Math.max(bb[0], Math.min(bb[2], v));
        const xy = [st.P[n + "x"], st.P[n + "y"]];
        xy[ax] = v;
        if(st.jp[n]){
          /* typed coordinates are taken as they are, not pulled to the grid the way a drag is */
          st.jp[n].setAttribute({snapToGrid:false});
          st.jp[n].setPosition(JXG.COORDS_BY_USER, xy);
          st.board.update();
          st.jp[n].setAttribute({snapToGrid:true});
        } else st.pts[n] = xy;
        t.value = fmtN(v, 4);
        toolOut(st);
      }
    };
    body.addEventListener("change", e => { if(e.target.classList.contains("tw-num")){ playStop(st); commit(e.target); } });
    /* − and +: one step, and on and on while held */
    let hold = null;
    const byStep = b => {
      const id = b.dataset.bp, p = st.w.params[id], lim = st.lim[id] || p, s = p.step || 1;
      const v = Math.max(lim.min, Math.min(lim.max, Math.round((st.P[id] + s * Number(b.dataset.by)) * 1e4) / 1e4));
      if(v === st.P[id]) return;
      st.P[id] = v;
      toolCtlSync(st); toolUpdate(st);
    };
    const letGo = () => { clearTimeout(hold); hold = null; };
    body.addEventListener("pointerdown", e => {
      const b = e.target.closest("[data-by]");
      if(!e.target.closest("[data-play]")) playStop(st);
      if(!b || e.button) return;
      const again = ms => { hold = setTimeout(() => { if(!b.isConnected) return; b.dataset.held = "1"; byStep(b); again(70); }, ms); };
      again(380);
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach(n => body.addEventListener(n, letGo));
    body.addEventListener("contextmenu", e => { if(e.target.closest("[data-by]")) e.preventDefault(); });   /* a long press must not open a menu */
    body.addEventListener("keydown", e => {
      const t = e.target;
      if(!t.classList.contains("tw-num")) return;
      if(e.key === "Enter"){ e.preventDefault(); commit(t); t.select(); }
      else if(e.key === "ArrowUp" || e.key === "ArrowDown"){
        /* a step up or down, ten steps with Shift */
        const p = t.dataset.pn ? st.w.params[t.dataset.pn] : null, cur = toolParse(t.value);
        if(isNaN(cur)) return;
        e.preventDefault();
        const step = (p ? p.step || 1 : st.w.snap || 1) * (e.shiftKey ? 10 : 1) * (e.key === "ArrowUp" ? 1 : -1);
        t.value = String(Math.round((cur + step) * 1e4) / 1e4);
        commit(t); t.select();
      }
    });
    body.addEventListener("focusin", e => { if(e.target.classList.contains("tw-num")) e.target.select(); });
    body.addEventListener("mousedown", e => { if(e.target.closest("[data-wk]")) e.preventDefault(); });   /* a symbol key must not take the focus from its field */
    body.addEventListener("click", e => {
      const by = e.target.closest("[data-by]");
      if(by){ letGo(); if(by.dataset.held) delete by.dataset.held; else byStep(by); return; }
      const pl = e.target.closest("[data-play]");
      if(pl){ const on = st.play && st.play.id === pl.dataset.play; playStop(st); if(!on) playStart(st, pl.dataset.play); return; }
      const act = e.target.closest("[data-wa]");
      if(act){ st.w.actions[Number(act.dataset.wa)].run(st); if(toolHasWhen(st)) toolCtlRedraw(st); toolUpdate(st); return; }
      const cp = e.target.closest("[data-cp]");
      if(cp){
        const c = st.w.picks[Number(cp.dataset.cp)].set(Number(cp.dataset.v), st);
        if(c){ toolRemake(st, c, true); toolInputs(st); const b = document.getElementById(cp.id); if(b) b.focus(); }
        return;
      }
      const pick = e.target.closest("[data-pk]");
      if(pick){ st.P[pick.dataset.pk] = Number(pick.dataset.v); toolCtlRedraw(st); toolUpdate(st); return; }
      const key = e.target.closest("[data-wk]");
      if(key){
        /* at the caret while the field has the focus, at the end otherwise */
        const inp = $(`[data-wi="${key.dataset.wk}"]`, st.inputsEl), on = document.activeElement === inp, at = on ? inp.selectionStart : inp.value.length;
        inp.setRangeText(key.dataset.k, at, on ? inp.selectionEnd : at, "end");
        inp.focus(); applyInput(inp);
        return;
      }
      const btn = e.target.closest("[data-wf]");
      if(!btn) return;
      if(btn.dataset.wf === "tools"){
        const values = {};
        for(const k in st.w.params) values[k] = st.P[k];
        TOOL_HANDOFF = {tool:tool.id, cfg:st.cfg, values, data:st.data ? JSON.parse(JSON.stringify(st.data)) : null, from:location.hash};
        go(`#/nastroje/${tool.id}`);
        return;
      }
      playStop(st);
      if(btn.dataset.wf === "open") st.open = !st.open;
      st.view = null;
      /* a typed-in function, equation or data, or another choice (picks) replaced the config: reset brings the first one back */
      if(btn.dataset.wf === "reset" && st.cfg !== st.cfg0){ toolRemake(st, st.cfg0); toolInputs(st); return; }
      toolDefaults(st);
      toolCtl(st); toolFoot(st);
      if(st.board) toolBoard(st);
      toolUpdate(st);
    });
  }
  toolLive.add(st);
  if(!env.thumb) bindGrips(st);
  toolStart(st);
}

function toolDestroy(st){
  st.dead = true;
  playStop(st);
  toolLive.delete(st);
  if(st.board && window.JXG){ try{ JXG.JSXGraph.freeBoard(st.board); }catch(e){} st.board = null; }
}

/* ============================================================
   GRIPS — on a phone a value is changed by pulling the thing it belongs to, not only by its slider, which the picture hides there.
   On a computer the slider is right beside the picture and extra points are only in the way (the person, 2027-01-02): none there,
   unless the tool says grips:true, because the points are part of its picture anyway (the point of contact in derivacia).
   They look like any other point: no halo, no pulsing. A picture where a point would sit at no particular place gets none (uhly).
   A tool only says where the grip sits: SV.grip(st, "a", x, y, "ca") inside svg(), or g.pt(x, y, "a", {grip:"k"}) in draw().
   Which value the pointer asks for is found by trying: the picture is computed for other values of that slider and the one whose
   grip lands nearest to the pointer wins. So there is nothing to invert by hand, and it works along lines, arcs and curves alike.
   "b,gama" = one grip for two values (a corner). A locked or hidden value has no grip.
   A picture that rescales itself to fit must keep its scale while being pulled: let it go through toolHold(st, "u", u).
   Pulling past the edge of such a picture lets it rescale and goes on growing step by step.
   ============================================================ */
const toolGripOn = (st, ids) => (isPhone() || !!st.tool.grips) && toolFree(st, ids);
/* the values may be changed here: not locked, not hidden, not a miniature */
const toolFree = (st, ids) => !st.env.thumb && ids.split(",").every(id => { const p = st.w.params[id]; return p && !(p.lock && !st.open) && !(p.when && !p.when(st.P, st)); });
const toolHold = (st, key, v) => st.hold ? key in st.hold ? st.hold[key] : st.hold[key] = v : v;
function toolHasGrips(st){
  if(st.w.svg) try{ return /data-grip=/.test(st.w.svg(st.P, st)); }catch(e){ return false; }
  return !!(st.grips && st.grips.length);   /* a board: known once it is drawn, toolStart lists the controls again then */
}
/* where a grip would be for the values now in st.P: [x, y] in the picture's units, or null */
function gripAt(st, ids){
  if(st.board){
    const g = (st.grips || []).find(g => g.ids === ids), b = st.board;
    if(!g) return null;
    const x = b.origin.scrCoords[1] + g.x() * b.unitX, y = b.origin.scrCoords[2] - g.y() * b.unitY;
    return isFinite(x) && isFinite(y) ? [x, y] : null;
  }
  const s = st.w.svg(st.P, st), i = s.indexOf(`data-grip="${ids}"`), m = i < 0 ? null : s.slice(i, i + 120).match(/data-at="(\S+) (\S+)"/);
  return m ? [Number(m[1]), Number(m[2])] : null;
}
/* the values (multiples of the step) whose grip is nearest to q */
function gripSolve(st, ids, q){
  const dims = ids.split(",").map(id => { const p = st.w.params[id], l = st.lim[id] || p, s = p.step || 1; return {id, min:l.min, max:l.max, s, n:Math.max(1, Math.round((l.max - l.min) / s))}; });
  const keep = dims.map(d => st.P[d.id]), seen = new Map();
  const val = (d, k) => Math.round(Math.min(d.max, d.min + k * d.s) * 1e4) / 1e4;
  const dist = ks => {
    const key = ks.join(",");
    if(!seen.has(key)){
      dims.forEach((d, i) => { st.P[d.id] = val(d, ks[i]); });
      const p = gripAt(st, ids);
      seen.set(key, p ? Math.hypot(p[0] - q[0], p[1] - q[1]) : Infinity);
    }
    return seen.get(key);
  };
  let cur = dims.map((d, i) => Math.max(0, Math.min(d.n, Math.round((keep[i] - d.min) / d.s)))), best = dist(cur);
  const from = cur.slice(), take = ks => { if(ks.some((k, i) => k < 0 || k > dims[i].n)) return false; const v = dist(ks); if(v < best - 1e-6){ best = v; cur = ks; return true; } return false; };
  if(dims.length === 1) for(let i = 0; i <= 12; i++) take([Math.round(dims[0].n * i / 12)]);   /* an arc comes back to where it began: look all round first */
  const dirs = dims.length === 1 ? [[1], [-1]] : [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
  for(let f = 4; ; f *= 2){
    const size = dims.map(d => Math.max(1, Math.round(d.n / f)));
    for(let go = true, k = 0; go && k < 40; k++) go = dirs.some(v => take(cur.map((c, i) => c + v[i] * size[i])));
    if(size.every(x => x === 1)) break;
  }
  dims.forEach((d, i) => { st.P[d.id] = keep[i]; });
  return {dims, from, to:cur, val};
}
function bindGrips(st){
  const box = st.boardEl.parentNode, touch = e => e.pointerType !== "mouse";
  /* the pointer in the picture's units (a board: pixels from its corner) */
  const where = e => { if(!st.board) return svgPoint(st.boardEl, e); const r = st.boardEl.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const find = e => {
    if(!st.board){
      const t = e.target.closest && e.target.closest("[data-grip], [data-drag]");
      if(t) return t.dataset.grip || null;
      /* a line or a label drawn over the grip does not hide it */
      const q = st.w.svg && $("svg", st.boardEl) ? where(e) : null;
      const near = q && $$("[data-grip]", st.boardEl).find(g => { const [x, y] = g.dataset.at.split(" ").map(Number); return Math.hypot(x - q[0], y - q[1]) < 18; });
      return near ? near.dataset.grip : null;
    }
    if(e.target.closest && e.target.closest(".JXG_navigation")) return null;
    const q = where(e), b = st.board;
    let hit = null, near = touch(e) ? 26 : 15;
    (st.grips || []).forEach(g => { const p = gripAt(st, g.ids); if(!p) return; const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if(d < near){ near = d; hit = g.ids; } });
    /* a draggable point of the board that is nearer keeps its own drag */
    if(hit) for(const n in st.jp){ const c = st.jp[n].coords.scrCoords; if(Math.hypot(c[1] - q[0], c[2] - q[1]) < near) return null; }
    return hit;
  };
  let id = null, q = null, off = [0, 0], frame = 0, push = 0;
  const inner = () => { const s = st.board ? null : $("svg", st.boardEl), v = s && s.viewBox.baseVal; return v ? [v.x + 12, v.y + 12, v.x + v.width - 12, v.y + v.height - 12] : null; };
  const step = () => {
    frame = 0;
    if(id == null) return;
    const scaled = Object.keys(st.hold || {}).length > 0, r = inner();
    const out = scaled && r && (q[0] < r[0] || q[1] < r[1] || q[0] > r[2] || q[1] > r[3]);
    if(out) st.hold = {};   /* pushing at the edge: fit the picture again, then one step further */
    const s = gripSolve(st, id, [q[0] - off[0], q[1] - off[1]]);
    let moved = false;
    s.dims.forEach((d, i) => {
      let k = s.to[i];
      if(out){ const m = Math.max(1, Math.round(d.n / 40)); k = s.from[i] + Math.max(-m, Math.min(m, k - s.from[i])); }
      if(k === s.from[i]) return;
      st.P[d.id] = s.val(d, k); moved = true;
    });
    if(moved){ toolCtlSync(st); toolUpdate(st); }
    clearTimeout(push);
    if(out) push = setTimeout(step, 110);
  };
  box.addEventListener("pointerdown", e => {
    if(e.button) return;
    const hit = find(e);
    if(!hit) return;
    e.preventDefault(); e.stopPropagation();
    playStop(st);
    if(document.activeElement && document.activeElement.matches("input")) document.activeElement.blur();
    id = hit; q = where(e); st.hold = {};
    const p = gripAt(st, id);   /* computed first with the hold on: this is the scale that stays */
    off = p ? [q[0] - p[0], q[1] - p[1]] : [0, 0];
    try{ box.setPointerCapture(e.pointerId); }catch(err){}
    box.classList.add("gripping");
  }, true);
  box.addEventListener("pointermove", e => {
    if(id == null){ if(st.board && !touch(e)) box.classList.toggle("can-grip", !!find(e)); return; }
    e.stopPropagation();
    q = where(e) || q;
    if(!frame) frame = requestAnimationFrame(step);
  }, true);
  const end = e => {
    if(id == null) return;
    e.stopPropagation();
    if(frame){ cancelAnimationFrame(frame); step(); }
    id = null; clearTimeout(push);
    box.classList.remove("gripping");
    st.hold = null;
    toolUpdate(st);
  };
  box.addEventListener("pointerup", end, true);
  box.addEventListener("pointercancel", end, true);
  box.addEventListener("touchstart", e => { if(id != null && e.cancelable) e.preventDefault(); }, {passive:false, capture:true});
}

/* ============================================================
   PLAY — ▶ at a slider: the value runs up, down and back to where it was, so both hands are free to watch
   ============================================================ */
function playStart(st, id){
  const p = st.w.params[id], l = st.lim[id] || p, s = p.step || 1, n = Math.round((l.max - l.min) / s), once = p.play === "once";
  const at = k => Math.round(Math.min(l.max, l.min + k * s) * 1e4) / 1e4, v0 = st.P[id], k0 = Math.round((v0 - l.min) / s);
  /* few steps: slow enough to count them; many: the whole range in about four seconds */
  const ms = once ? 1100 : Math.max(4200 / n, n <= 15 ? 420 : 0), t0 = performance.now(), from = once && k0 >= n ? 0 : k0;
  const path = k => once ? Math.min(n, from + k) : k <= n - from ? from + k : k <= 2 * n - from ? 2 * n - from - k : Math.min(from, k - 2 * n + from);
  const len = once ? n - from : 2 * n;
  st.play = {id, raf:0};
  st.root.classList.add("playing");
  const b = document.getElementById(`tw-${st.n}-${id}-go`);
  if(b) b.classList.add("on");
  const tick = t => {
    if(!st.play || st.dead) return;
    const k = Math.min(len, Math.floor((t - t0) / ms)), v = k >= len && !once ? v0 : at(path(k));
    if(v !== st.P[id]){ st.P[id] = v; toolCtlSync(st); toolUpdate(st); }
    if(k >= len){ playStop(st); return; }
    st.play.raf = requestAnimationFrame(tick);
  };
  if(once && from !== k0){ st.P[id] = at(0); toolCtlSync(st); toolUpdate(st); }
  st.play.raf = requestAnimationFrame(tick);
}
function playStop(st){
  if(!st.play) return;
  cancelAnimationFrame(st.play.raf);
  st.play = null;
  st.root.classList.remove("playing");
  if(st.ctl) $$(".tw-play.on", st.ctl).forEach(b => b.classList.remove("on"));
}

/* ============================================================
   PLAIN-SVG KIT — what the tools drawn without a board share
   toolParams(defs, cfg, env)   lays the config over a tool's default sliders and switches:
       cfg.<id>      a number / true / false, or {v, min, max, step, lock, hide, name, note}
       cfg.free      ["n"]  only these sliders stay unlocked        cfg.lock  ["a"]  these are locked
       cfg.hide      ["k"]  locked and not listed at all
       cfg.on        {sum:true}  switches set from the start        cfg.toggles ["sum"]  switches the reader may flip
   SV.*                         short writers for SVG elements; classes: s (stroke) f (fill) bg (pale fill) t (text)
                                plus a colour ca cb cc cd cok cno csoft cgrid — see "plain-SVG kit" in css/theory.css
   SV.grip(st, "a", x, y, "ca") a handle that changes the slider a when pulled (see GRIPS above)
   svgPoint(el, e)              a click or pointer event → [x, y] in viewBox units
   svgDrag(el, st, move)        elements carrying data-drag="id" can be pulled: move(id, x, y, st) in viewBox units
   toolTextIn / toolTextOut     "key: value" lines of a note ↔ config, for tools whose state is their sliders
   ============================================================ */
const toolOver = (def, o) => o == null ? def : Object.assign(def, typeof o === "object" ? o : {v:o});
function toolParams(defs, cfg, env){
  const out = {}, has = (list, id) => !!list && list.includes(id);
  for(const id in defs){
    if(!defs[id]) continue;
    const p = toolOver(Object.assign({}, defs[id]), cfg[id]);
    if(p.type === "check"){
      if(cfg.on && id in cfg.on) p.v = !!cfg.on[id];
      p.lock = !(env.full || cfg.note || has(cfg.toggles, id));
    } else if(p.type === "pick"){
      p.v = Math.max(0, Math.min(p.opts.length - 1, Math.round(Number(p.v)) || 0));
      p.lock = !(env.full || cfg.note || has(cfg.toggles, id));
    } else {
      if(cfg.free) p.lock = !cfg.free.includes(id);
      if(has(cfg.lock, id)) p.lock = true;
      if(has(cfg.hide, id)){ p.lock = true; p.hide = true; }
    }
    out[id] = p;
  }
  return out;
}

const SV = {
  n:x => String(Math.round(x * 10) / 10),
  line:(x1, y1, x2, y2, c, at = "") => `<line class="${c}" x1="${SV.n(x1)}" y1="${SV.n(y1)}" x2="${SV.n(x2)}" y2="${SV.n(y2)}"${at}/>`,
  circle:(x, y, r, c, at = "") => `<circle class="${c}" cx="${SV.n(x)}" cy="${SV.n(y)}" r="${SV.n(r)}"${at}/>`,
  rect:(x, y, w, h, c, at = "") => `<rect class="${c}" x="${SV.n(x)}" y="${SV.n(y)}" width="${SV.n(Math.max(0, w))}" height="${SV.n(Math.max(0, h))}"${at}/>`,
  path:(d, c, at = "") => `<path class="${c}" d="${d}"${at}/>`,
  /* "M x y L x y …" through points; a point that is not finite lifts the pen */
  d(pts, close){
    let d = "", pen = false;
    pts.forEach(p => {
      if(!p || !isFinite(p[0]) || !isFinite(p[1])){ pen = false; return; }
      d += (pen ? "L" : "M") + SV.n(p[0]) + " " + SV.n(p[1]);
      pen = true;
    });
    return d + (close ? "Z" : "");
  },
  poly:(pts, c, at = "") => SV.path(SV.d(pts, true), c, at),
  /* "c_a" writes the a as a subscript */
  text:(x, y, s, c = "", at = "") => `<text class="t ${c}" x="${SV.n(x)}" y="${SV.n(y)}"${at}>${esc(String(s)).replace(/_(\w)/g, '<tspan dy="3.5" font-size="78%">$1</tspan><tspan dy="-3.5">\u200B</tspan>')}</text>`,
  /* an arc of a circle from angle a0 to a1 (degrees, anticlockwise, y pointing up) */
  arc(cx, cy, r, a0, a1){
    const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / 6)), pts = [];
    for(let i = 0; i <= n; i++){
      const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180;
      pts.push([cx + r * Math.cos(a), cy - r * Math.sin(a)]);
    }
    return SV.d(pts);
  },
  /* an arrow head at (x, y) pointing along (dx, dy) */
  head(x, y, dx, dy, c, size = 8){
    const l = Math.hypot(dx, dy) || 1, ux = dx / l * size, uy = dy / l * size;
    return SV.poly([[x, y], [x - ux - uy * .45, y - uy + ux * .45], [x - ux + uy * .45, y - uy - ux * .45]], c);
  },
  /* something to pull: see GRIPS; drawn only while its value may be changed */
  grip:(st, ids, x, y, c = "") => toolGripOn(st, ids) && isFinite(x) && isFinite(y)
    ? `<g class="grip" data-grip="${ids}" data-at="${x.toFixed(3)} ${y.toFixed(3)}"><circle class="hit" cx="${SV.n(x)}" cy="${SV.n(y)}" r="24"/><circle class="h ${c}" cx="${SV.n(x)}" cy="${SV.n(y)}" r="6"/></g>` : "",
  wrap:(W, H, body, cls = "") => `<svg viewBox="0 0 ${W} ${H}" class="sv ${cls}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`
};

/* fit the rectangle box = [x0, y0, x1, y1] of a plane with y pointing up into W×H; returns pixel mappers:
   f.p([x, y]) → [px, py], f.X(x), f.Y(y), f.u (pixels per unit), f.inv(px, py) → [x, y] */
function svFit(W, H, box, pad = 24){
  const u = Math.min((W - 2 * pad) / (box[2] - box[0]), (H - 2 * pad) / (box[3] - box[1]));
  const ox = (W - (box[2] - box[0]) * u) / 2 - box[0] * u, oy = (H + (box[3] - box[1]) * u) / 2 + box[1] * u;
  return {u, X:x => ox + x * u, Y:y => oy - y * u, p:q => [ox + q[0] * u, oy - q[1] * u], inv:(px, py) => [(px - ox) / u, (oy - py) / u]};
}
/* small things every geometry picture needs, on points already in pixels */
const SG = {
  seg:(p, q, c) => SV.line(p[0], p[1], q[0], q[1], c),
  dot:(p, c, r = 4) => SV.circle(p[0], p[1], r, c),
  /* a label pushed away from `from` (a pixel point, e.g. the centre of the figure) */
  label(p, s, c, from, d = 14){
    const v = from ? [p[0] - from[0], p[1] - from[1]] : [0, -1], l = Math.hypot(v[0], v[1]) || 1;
    return SV.text(p[0] + v[0] / l * d, p[1] + v[1] / l * d + 5, s, `mid ${c}`);
  },
  mid:(p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2],
  /* the little square of a right angle at p between the directions towards a and b */
  right(p, a, b, c = "s csoft w1", s = 11){
    const un = q => { const v = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l * s, v[1] / l * s]; };
    const u = un(a), v = un(b);
    return SV.path(SV.d([[p[0] + u[0], p[1] + u[1]], [p[0] + u[0] + v[0], p[1] + u[1] + v[1]], [p[0] + v[0], p[1] + v[1]]]), c);
  },
  /* the arc of the angle at p from the direction towards a to the direction towards b (the shorter way) */
  angle(p, a, b, r, c){
    const dir = q => Math.atan2(p[1] - q[1], q[0] - p[0]) * 180 / Math.PI;
    let a0 = dir(a), a1 = dir(b);
    if(a1 - a0 > 180) a1 -= 360; else if(a1 - a0 < -180) a1 += 360;
    return SV.path(SV.arc(p[0], p[1], r, a0, a1), c);
  },
  /* a point r pixels from p inside the angle a-p-b: where its label goes */
  inAngle(p, a, b, r){
    const un = q => { const v = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
    const u = un(a), v = un(b), w = [u[0] + v[0], u[1] + v[1]], l = Math.hypot(w[0], w[1]) || 1;
    return [p[0] + w[0] / l * r, p[1] + w[1] / l * r];
  }
};

/* vectors in space, for the tools that draw solids */
const V3 = {
  add:(p, q) => [p[0] + q[0], p[1] + q[1], p[2] + q[2]],
  sub:(p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]],
  mul:(p, k) => [p[0] * k, p[1] * k, p[2] * k],
  dot:(p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2],
  cross:(p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]],
  len:p => Math.hypot(p[0], p[1], p[2])
};
/* a convex solid {v:[[x, y, z]…], f:[[i, j, k…]…]} (corners of a face anticlockwise seen from outside)
   → its edges {a, b, on}: on = can be seen when looking along the direction d */
function solidEdges(sol, d){
  const E = new Map();
  sol.f.forEach(f => {
    const n = V3.cross(V3.sub(sol.v[f[1]], sol.v[f[0]]), V3.sub(sol.v[f[2]], sol.v[f[1]])), see = V3.dot(n, d) < -1e-9;
    f.forEach((i, j) => {
      const k = f[(j + 1) % f.length], key = Math.min(i, k) + "," + Math.max(i, k);
      const e = E.get(key) || {a:Math.min(i, k), b:Math.max(i, k), on:false};
      e.on = e.on || see;
      E.set(key, e);
    });
  });
  return [...E.values()];
}

/* the sliders and switches follow values changed from the picture */
function toolCtlSync(st){
  if(!st.ctl) return;
  $$("[data-p]", st.ctl).forEach(el => {
    const v = st.P[el.dataset.p];
    if(el.type === "checkbox") el.checked = !!v; else el.value = v;
  });
  $$("[data-pn]", st.ctl).forEach(el => { if(el !== document.activeElement) el.value = fmtN(st.P[el.dataset.pn], 4); });
}

/* where a pointer event landed, in the picture's own (viewBox) units */
function svgPoint(el, e){
  const svg = $("svg", el), m = svg && svg.getScreenCTM();
  if(!m) return null;
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
  return [p.x, p.y];
}
function svgDrag(el, st, move){
  let active = null;
  const fire = e => {
    const p = svgPoint(el, e);
    if(!p || move(active, p[0], p[1], st) === false) return;
    toolCtlSync(st);
    toolUpdate(st);
  };
  el.addEventListener("pointerdown", e => {
    const d = e.target.closest("[data-drag]");
    if(!d) return;
    active = d.dataset.drag;
    if(document.activeElement && document.activeElement.matches("input")) document.activeElement.blur();
    el.setPointerCapture(e.pointerId);
    el.classList.add("dragging");
    e.preventDefault();
    fire(e);
  });
  el.addEventListener("pointermove", e => { if(active != null) fire(e); });
  const end = () => { active = null; el.classList.remove("dragging"); };
  el.addEventListener("pointerup", end);
  el.addEventListener("pointercancel", end);
  el.addEventListener("touchstart", e => { if(e.target.closest("[data-drag]")) e.preventDefault(); }, {passive:false});
}

/* a note's lines → config: numbers become slider values, áno/nie switches, typ the scene; a tool lists
   the keys it wants as text (a formula) in textKeys */
function toolTextIn(kv){
  const cfg = {note:true, on:{}}, text = this.textKeys || [];
  kv.forEach(([k, v]) => {
    const key = norm(k).trim(), val = String(v).trim(), n = toolNums(val);
    if(!key || !val) return;
    if(key === "typ" || text.includes(key)) cfg[key] = key === "typ" ? norm(val) : val;
    else if(/^(ano|nie)$/.test(norm(val))) cfg.on[key] = norm(val) === "ano";
    else if(n.length) cfg[key] = n[0];
  });
  return cfg;
}
function toolTextOut(st){
  const out = [];
  if(st.cfg.typ) out.push(`typ: ${st.cfg.typ}`);
  (st.tool.textKeys || []).forEach(k => { if(st.cfg[k] != null) out.push(`${k}: ${st.cfg[k]}`); });
  for(const id in st.w.params){
    const p = st.w.params[id];
    out.push(`${id}: ${p.type === "check" ? (st.P[id] ? "áno" : "nie") : toolNum(st.P[id])}`);   /* a choice is saved as its index */
  }
  return out.join("\n");
}

/* ---------- mount whatever appears in the page, drop whatever left it ---------- */
(() => {
  let queued = false;
  const scan = () => {
    queued = false;
    for(const st of [...toolLive]) if(!st.root.isConnected) toolDestroy(st);
    $$(".tw[data-tool]:not([data-on])").forEach(mountTool);
  };
  new MutationObserver(() => { if(!queued){ queued = true; requestAnimationFrame(scan); } })
    .observe(document.getElementById("view"), {childList:true, subtree:true});

  /* colours are read when a board is drawn, so draw again when the theme flips */
  const repaint = () => toolLive.forEach(st => { if(st.board){ toolBoard(st); toolOut(st); } });
  try{ matchMedia("(prefers-color-scheme: dark)").addEventListener("change", repaint); }catch(e){}
  new MutationObserver(repaint).observe(document.documentElement, {attributes:true, attributeFilter:["data-theme"]});
})();
