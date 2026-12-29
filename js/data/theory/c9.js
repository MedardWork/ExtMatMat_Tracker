/* Area under a curve, fundamental theorem of calculus (Danish Matematik A) */
(() => {
const L = v => ({v, lock:true});
const I = st => st.h && st.h.int;

THEORY.c9 = {
  mins:25,
  brief:[
    R`The area under a graph is approximated by rectangles; with more and thinner rectangles the sum approaches $\int_a^b f(x)\,dx$.`,
    R`$f \geq 0$ on $[a, b]$: area $= \int_a^b f(x)\,dx$. $f \leq 0$: area $= -\int_a^b f(x)\,dx$. If $f$ changes sign, split at its zeros.`,
    R`Area function $A(x) = \int_a^x f(t)\,dt$ has $A'(x) = f(x)$: it is an antiderivative of $f$.`,
    R`Hence $\int_a^b f(x)\,dx = F(b) - F(a)$ for any antiderivative $F$ (the fundamental theorem).`
  ],
  subs:{

"Area under a curve":[
  R`How large is the region between the graph of $f \geq 0$, the $x$-axis and the lines $x = a$, $x = b$? Cut it into $n$ thin strips and replace each by a rectangle. The sum of the rectangles approximates the area, and as $n$ grows the sums approach a limit: the **definite integral**.`,
  {def:"Area as a limit of sums", tex:R`\int_{\va{a}}^{\vb{b}} f(x)\,dx = \lim_{\vd{n} \to \infty} \sum_{i=1}^{\vd{n}} f(x_i)\,\Delta x \qquad \Delta x = \frac{\vb{b} - \va{a}}{\vd{n}}`},
  {tool:"integral", ask:R`$f(x) = \frac{x^2}{4} + 1$ on $[0, 4]$, rectangles with the left endpoint as height. Increase $n$.`,
   take:R`the left sums are too small for a rising function, but the gap shrinks as $n$ grows; the limit is $\frac{28}{3} \approx 9{,}33$.`,
   cfg:{typ:"sucty", en:true}},
  {tool:"integral", kind:"uloha", ask:R`Now the height is taken in the **middle** of each strip. Find the smallest $n$ for which the sum differs from the integral by less than 0,1.`,
   hint:"The midpoint sum is much better than the left one: try small n.",
   take:R`$n = 4$ is enough (error about 0,08), while the left sum needs 80 strips to get below 0,1.`,
   goal:(P, st) => !!I(st) && Math.abs(I(st).S - I(st).I) < .1,
   cfg:{typ:"sucty", en:true, druh:"stred", n:{v:1}}},
  {ex:R`Find the area between the graph of $f(x) = x^2 + 1$, the $x$-axis and the lines $x = 0$, $x = 2$.`,
   steps:[
     [R`$f > 0$, so the area is the integral.`, R`\int_0^2 (x^2 + 1)\,dx = \left[\frac{x^3}{3} + x\right]_0^2`],
     ["Evaluate.", R`\frac{8}{3} + 2 = \frac{14}{3} \approx 4{,}67`]
   ],
   res:R`$\frac{14}{3} \approx 4{,}67$.`},
  {ex:R`Find the area enclosed by $f(x) = x^2 - 2x$ and the $x$-axis on $[0, 3]$.`,
   steps:[
     [R`Zeros: $x = 0$ and $x = 2$. Below the axis on $[0, 2]$, above on $[2, 3]$. $F(x) = \frac{x^3}{3} - x^2$.`, R`F(0) = 0,\ F(2) = -\tfrac{4}{3},\ F(3) = 0`],
     [R`On $[0, 2]$.`, R`\int_0^2 f\,dx = -\tfrac{4}{3} \Rightarrow \text{area } \tfrac{4}{3}`],
     [R`On $[2, 3]$.`, R`\int_2^3 f\,dx = 0 - \left(-\tfrac{4}{3}\right) = \tfrac{4}{3}`],
     ["Total area.", R`\tfrac{4}{3} + \tfrac{4}{3} = \tfrac{8}{3}`]
   ],
   ans:[2.66666667],
   res:R`The area is $\frac{8}{3}$, although $\int_0^3 f(x)\,dx = 0$.`},
  {tool:"integral", ask:R`The example: $f(x) = x^2 - 2x$ from 0 to 3. Compare the integral with the area.`,
   take:R`the integral counts the part below the axis with a minus sign; for the area, split at the zero $x = 2$.`,
   cfg:{typ:"plocha", en:true, F:"x^3/3 - x^2", a:L(0), b:L(3)}},
  {ex:R`Areas can be given instead of a formula. Between $x = -1$ and $x = 2$ the graph of $f$ and the $x$-axis enclose a region of area 5 **above** the axis, between $x = 2$ and $x = 6$ one of area 8 **below** it. Find $\int_{-1}^{6} f(x)\,dx$.`,
   steps:[
     ["Above the axis the integral is the area, below it is minus the area.", R`\int_{-1}^{2} f\,dx = 5 \qquad \int_{2}^{6} f\,dx = -8`],
     ["Add.", R`5 + (-8) = -3`]
   ],
   ans:[-3],
   res:R`$-3$. The total area would be 13.`},
  {ex:R`$f(x) = 2x + 4$. Find $k > 0$ so that the area between the graph, the $x$-axis and the lines $x = 0$ and $x = k$ is 21.`,
   steps:[
     ["The area as a function of k.", R`\int_0^k (2x + 4)\,dx = \left[x^2 + 4x\right]_0^k = k^2 + 4k`],
     ["Set it equal to 21.", R`k^2 + 4k - 21 = 0 \iff (k + 7)(k - 3) = 0`],
     [R`Only $k > 0$ counts.`, R`k = 3`]
   ],
   ans:[3],
   res:R`$k = 3$.`},
  {warn:R`An area is never negative. If $f$ changes sign on $[a, b]$, find its zeros and integrate each piece separately, taking absolute values.`}
],

"Fundamental theorem of calculus":[
  R`Fix $a$ and let the right end vary: the area from $a$ to $x$ is a function $A(x)$, the **area function**. When $x$ moves a little ($\Delta x$), the area grows by a thin strip of height about $f(x)$, so $\frac{\Delta A}{\Delta x} \approx f(x)$. In the limit $A'(x) = f(x)$: the area function is an antiderivative of $f$.`,
  {def:"Fundamental theorem of calculus", tex:R`A(x) = \int_{\va{a}}^{x} f(t)\,dt \Rightarrow A'(x) = f(x) \qquad \int_{\va{a}}^{\vb{b}} f(x)\,dx = F(\vb{b}) - F(\va{a})`,
   note:"A and any antiderivative F differ by a constant, and A(a) = 0. That gives the second formula."},
  {tool:"integral", ask:R`$f(x) = \frac{x}{2} + 1$ from $a = 0$. Switch on the area function and move $b$.`,
   take:R`the curve $A(x)$ rises fastest where $f$ is high: its slope is always $f(x)$. Here $A(x) = \frac{x^2}{4} + x$.`,
   cfg:{typ:"plocha", en:true, f:"x/2 + 1", a:L(0), b:{v:3}, view:[-1, 7, 6, -1], on:{funkcia:true}}},
  {ex:R`Find the area function $A(x) = \int_0^x \left(\frac{t}{2} + 1\right)dt$ and check that $A' = f$.`,
   steps:[
     ["Antiderivative.", R`\left[\frac{t^2}{4} + t\right]_0^x = \frac{x^2}{4} + x`],
     ["Derivative.", R`A'(x) = \frac{x}{2} + 1 = f(x)`]
   ],
   opts:[
     R`$A(x) = \frac{x^2}{4} + x$`,
     R`$A(x) = \frac{x^2}{2} + x$`,
     R`$A(x) = \frac{1}{2}$`,
     R`$A(x) = \frac{x^2}{4} + x + 1$`
   ],
   res:R`$A(x) = \frac{x^2}{4} + x$.`},
  {tool:"integral", kind:"uloha", ask:R`Same function. Move $b$ so that the area from 0 to $b$ is exactly 3.`,
   hint:"A(b) = b²/4 + b = 3 gives b² + 4b − 12 = 0.",
   take:R`$b = 2$: $\frac{4}{4} + 2 = 3$.`,
   goal:P => P.b === 2,
   cfg:{typ:"plocha", en:true, f:"x/2 + 1", F:"x^2/4 + x", a:L(0), b:{v:3}, view:[-1, 7, 6, -1], on:{funkcia:true}}},
  {ex:R`Find $\frac{d}{dx} \int_1^x \sqrt{t}\,dt$.`,
   steps:[
     ["Fundamental theorem: the derivative of the area function is the integrand.", R`\frac{d}{dx} \int_1^x \sqrt{t}\,dt = \sqrt{x}`]
   ],
   opts:[
     R`$\sqrt{x}$`,
     R`$\frac{2}{3}x\sqrt{x}$`,
     R`$\frac{1}{2\sqrt{x}}$`,
     R`$\sqrt{x} - 1$`
   ],
   res:R`$\sqrt{x}$ (no integration needed).`},
  {ex:R`$F$ is an antiderivative of $f$, and $f(x) \geq 0$. A table gives $F(1) = 2$, $F(4) = 9$, $f(1) = 3$ and $f(4) = 1$. Find the area under the graph of $f$ from $x = 1$ to $x = 4$.`,
   steps:[
     ["Only the values of F are needed.", R`\int_1^4 f(x)\,dx = F(4) - F(1) = 9 - 2 = 7`]
   ],
   ans:[7],
   res:"The area is 7. The values of f are in the table to tempt you."},
  {ex:R`The **mean value** of $f$ on $[a, b]$ is $\frac{1}{b - a}\int_a^b f(x)\,dx$. Find it for $f(x) = 3x^2$ on $[0, 4]$.`,
   steps:[
     ["Integral.", R`\int_0^4 3x^2\,dx = \left[x^3\right]_0^4 = 64`],
     ["Divide by the length of the interval.", R`\frac{64}{4} = 16`]
   ],
   ans:[16],
   res:R`16: a rectangle of height 16 over $[0, 4]$ has the same area as the region under the graph.`},
  {warn:R`In $\int_a^x f(t)\,dt$ the letter $t$ is only a dummy variable; the result is a function of $x$. Do not mix the two inside one formula.`}
]

  }
};
})();
