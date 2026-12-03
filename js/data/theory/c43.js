/* Piecewise functions, gaffelforskrift (Danish Matematik A) */
(() => {
const L = v => ({v, lock:true});
const f1 = x => x < 2 ? x * x - 1 : 5 - x;

THEORY.c43 = {
  mins:30,
  brief:[
    R`A piecewise function (gaffelforskrift) uses different expressions on different intervals of $x$.`,
    R`To evaluate $f(a)$: find the interval that contains $a$, then use only that piece.`,
    R`When solving $f(x) = k$, solve each piece and keep only the solutions inside that piece's interval.`,
    R`At a breakpoint: filled dot = included, open dot = not included. Same height from both sides = continuous.`
  ],
  subs:{

"Reading a piecewise rule":[
  R`A taxi fare, a phone plan or a tax often follows one rule up to some value and another rule after it. Such a function is written with a brace, one line per piece, each with its interval. Every $x$ belongs to exactly one piece, so the inequality signs at the breakpoints matter.`,
  {def:"Piecewise function", tex:R`f(x) = \begin{cases} \va{g(x)}, & x < \vd{m} \\ \vb{h(x)}, & x \geq \vd{m} \end{cases}`,
   note:"m is the breakpoint. Here it belongs to the second piece (≥), so f(m) = h(m)."},
  {tool:"graf", ask:R`$f(x) = x^2 - 1$ for $x < 2$, and $f(x) = 5 - x$ for $x \geq 2$. Move $\va{a}$ and watch which piece gives $f(a)$.`,
   take:R`left of 2 the parabola counts, from 2 on (2 included) the line. Here both pieces give 3 at $x = 2$, so they happen to join.`,
   cfg:{view:[-4, 9, 6, -3], tick:1,
     fns:[{f:"x^2-1", dom:[-4, 2]}, {f:"5-x", color:"b", dom:[2, 6]}],
     params:{a:{v:-1, min:-3, max:5, step:.5, color:"a"}},
     show:[{pt:[2, 3], color:"b"}, {vline:"a", color:"a"}, {pt:[P => P.a, P => f1(P.a)], color:"a", label:"f(a)", at:"r"}],
     out:(P, h) => h.calc(R`f(${h.tn(P.a)}) = ${P.a < 2 ? R`${P.a < 0 ? R`(${h.tn(P.a)})` : h.tn(P.a)}^2 - 1` : R`5 - ${h.tn(P.a)}`} = ${h.tn(f1(P.a))}`)}},
  {ex:R`$f(x) = x^2 - 1$ for $x < 2$ and $f(x) = 5 - x$ for $x \geq 2$. Find $f(-3)$, $f(2)$ and $f(4)$.`,
   steps:[
     ["−3 < 2: first piece.", R`f(-3) = 9 - 1 = 8`],
     ["2 ≥ 2: second piece.", R`f(2) = 5 - 2 = 3`],
     ["4 ≥ 2: second piece.", R`f(4) = 5 - 4 = 1`]
   ],
   ans:[8, 3, 1], ord:true,
   res:"f(−3) = 8, f(2) = 3, f(4) = 1."},
  {ex:R`For the same $f$, solve $f(x) = 3$.`,
   steps:[
     ["First piece, x < 2.", R`x^2 - 1 = 3 \Rightarrow x = \pm 2;\ \text{only } x = -2 \text{ satisfies } x < 2`],
     ["Second piece, x ≥ 2.", R`5 - x = 3 \Rightarrow x = 2;\ 2 \geq 2 \text{ holds}`]
   ],
   ans:[-2, 2],
   res:"x = −2 or x = 2."},
  {tool:"graf", kind:"uloha", ask:R`The same $f$. Move $\va{a}$ to a value with $f(a) = 0$ (there are two).`,
   hint:"Only the parabola reaches 0 here: x² − 1 = 0, and check x < 2.",
   goal:P => P.a === -1 || P.a === 1,
   cfg:{view:[-4, 9, 6, -3], tick:1,
     fns:[{f:"x^2-1", dom:[-4, 2]}, {f:"5-x", color:"b", dom:[2, 6]}],
     params:{a:{v:3, min:-3, max:5, step:.5, color:"a"}},
     show:[{pt:[2, 3], color:"b"}, {pt:[P => P.a, P => f1(P.a)], color:"a", label:"f(a)", at:"r"}],
     out:(P, h) => h.calc(R`f(${h.tn(P.a)}) = ${h.tn(f1(P.a))}`)}},
  {warn:R`A solution of one piece counts only inside that piece's interval. From $x^2 - 1 = 3$ the root $x = 2$ is rejected, because the parabola is used only for $x < 2$.`}
],

"Graphs and continuity":[
  R`To draw a piecewise function, draw each piece **only over its own interval**. At a breakpoint mark the end that belongs to the piece with a filled dot and the other with an open dot. If both pieces arrive at the same height, the graph has no jump there: the function is **continuous** at that point ([[c1]]).`,
  {def:"Continuity at a breakpoint", tex:R`\lim_{x \to \vd{m}^-} f(x) = f(\vd{m}) \qquad \lim_{x \to \vd{m}^+} f(x) = f(\vd{m})`,
   note:"Both must hold for f to be continuous at m. For pieces given by ordinary formulas: put x = m into both pieces; the two values must agree."},
  {tool:"graf", kind:"obr", ask:R`The absolute value as a piecewise function: $|x| = -x$ for $x < 0$ and $|x| = x$ for $x \geq 0$.`,
   take:R`the two pieces meet at $[0;\ 0]$, so $|x|$ is continuous; but the slopes $-1$ and $1$ differ, so the graph has a corner and no tangent there ([[c2]]).`,
   cfg:{view:[-4, 4, 4, -1], tick:1, fns:[{f:"-x", dom:[-4, 0]}, {f:"x", color:"b", dom:[0, 4]}], show:[{pt:[0, 0], color:"b"}]}},
  {ex:R`$f(x) = ax + 1$ for $x \leq 2$ and $f(x) = x^2 - a$ for $x > 2$. Find $a$ so that $f$ is continuous.`,
   steps:[
     ["Both pieces at x = 2.", R`2a + 1 \quad\text{and}\quad 4 - a`],
     ["Set them equal.", R`2a + 1 = 4 - a \Rightarrow a = 1`]
   ],
   ans:[1],
   res:"a = 1: both pieces give 3 at x = 2."},
  {tool:"graf", kind:"uloha", ask:R`$f(x) = x + 1$ for $x < 1$ and $f(x) = k - x$ for $x \geq 1$. Set $\vb{k}$ so that the graph has no jump.`,
   hint:"The left piece arrives at height 2 at x = 1.",
   goal:P => P.k === 3,
   cfg:{view:[-3, 5, 5, -2], tick:1,
     fns:[{f:"x+1", dom:[-3, 1]}, {f:"k-x", color:"b", dom:[1, 5]}],
     params:{k:{v:1, min:-1, max:5, step:.5, color:"b"}},
     show:[{pt:[1, 2], open:true, color:"a", if:P => P.k !== 3}, {pt:[1, P => P.k - 1], color:"b"}],
     out:(P, h) => h.calc(R`\text{jump at } x = 1:\ (k - 1) - 2 = ${h.tn(P.k - 3)}`)}},
  {ex:R`Is $f(x) = x^2$ for $x < 1$, $f(x) = 2x - 1$ for $x \geq 1$ continuous at 1? Does the graph have a corner there?`,
   steps:[
     ["Values at 1.", R`1^2 = 1 \qquad 2 \cdot 1 - 1 = 1`],
     ["Slopes at 1.", R`(x^2)' = 2x = 2 \qquad (2x - 1)' = 2`]
   ],
   opts:[
     "Continuous, and smooth (the same slope 2 from both sides)",
     "Continuous, but with a corner",
     "Not continuous: the graph jumps at 1"
   ],
   res:"Continuous and without a corner: the line is the tangent of the parabola at x = 1."},
  {warn:R`Do not draw a piece beyond its interval, and do not join the pieces with a vertical line at a jump: a function has one value per $x$. In CAS, write the pieces with the piecewise template or with "if", and check which piece gets the breakpoint.`}
],

"Piecewise models":[
  R`Prices and taxes are typical piecewise models: a fixed amount up to some limit, then a price per extra unit; a tax rate that changes at an income limit. Write one expression per range and check that the pieces join where the real price does.`,
  {def:"Fixed amount, then a price per extra unit", tex:R`P(x) = \begin{cases} \vb{b}, & 0 \leq x \leq \vd{m} \\ \vb{b} + \va{k}\,(x - \vd{m}), & x > \vd{m} \end{cases}`,
   note:"b is the fixed amount, m how much it covers, k the price of each unit above m. The pieces meet at [m; b]."},
  {tool:"graf", ask:R`A taxi: 40 kr covers the first 2 km, then $\va{k}$ kr per km. Change $\va{k}$.`,
   take:R`the price is flat up to 2 km and then rises with slope $k$; the two pieces meet at $[2;\ 40]$, so the price never jumps.`,
   cfg:{view:[-1, 220, 12, -20], tick:[2, 20], free:true, aspect:"2",
     fns:[{f:"40", dom:[0, 2]}, {f:"40+k*(x-2)", color:"b", dom:[2, 12]}],
     params:{k:{v:12, min:5, max:20, step:1, color:"a"}}, show:[{pt:[2, 40], color:"b"}]}},
  {ex:R`A phone plan costs 99 kr a month and includes 10 GB; each extra GB costs 15 kr. Write the monthly cost $P(x)$ for $x$ GB, find $P(14)$, and how many GB you used if you paid 189 kr.`,
   steps:[
     ["The rule.", R`P(x) = 99 \text{ for } 0 \leq x \leq 10, \qquad P(x) = 99 + 15(x - 10) \text{ for } x > 10`],
     ["14 GB.", R`P(14) = 99 + 15 \cdot 4 = 159`],
     ["189 kr is above 99, so the second piece.", R`99 + 15(x - 10) = 189 \Rightarrow x = 16`]
   ],
   ans:[159, 16], ord:true,
   res:"P(14) = 159 kr; 189 kr means 16 GB."},
  {ex:R`A simplified income tax: nothing on the first 50 000 kr, 37 % of the part between 50 000 and 500 000, and 52 % of the part above 500 000. Find the tax on 300 000 kr and on 700 000 kr.`,
   steps:[
     ["300 000: only the middle band.", R`0{,}37 \cdot (300\,000 - 50\,000) = 92\,500`],
     ["700 000: the whole middle band.", R`0{,}37 \cdot 450\,000 = 166\,500`],
     ["Plus the top band.", R`0{,}52 \cdot 200\,000 = 104\,000;\quad 166\,500 + 104\,000 = 270\,500`]
   ],
   ans:[92500, 270500], ord:true,
   res:"92 500 kr and 270 500 kr."},
  {tool:"graf", kind:"uloha", ask:R`The taxi again (40 kr for the first 2 km). Set the price per km $\va{k}$ so that a 10 km trip costs 136 kr.`,
   hint:"40 + 8k = 136.",
   goal:P => P.k === 12,
   cfg:{view:[-1, 220, 12, -20], tick:[2, 20], free:true, aspect:"2",
     fns:[{f:"40", dom:[0, 2]}, {f:"40+k*(x-2)", color:"b", dom:[2, 12]}],
     params:{k:{v:8, min:5, max:20, step:1, color:"a"}},
     show:[{pt:[2, 40], color:"b"}, {target:[10, 136], fn:1, label:"[10; 136]"}]}},
  {warn:R`In a tax with bands, each rate applies only to the **part** of the income inside its band. 52 % of all 700 000 kr (364 000 kr) is wrong: the first 500 000 kr are taxed as before.`}
]

  }
};
})();
