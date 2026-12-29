/* The part of the written exam without aids (Danish Matematik A) */
(() => {
const cmp = (rule, g) => (P, h) => h.calc(R`f'(\va{${h.tn(P.x0)}}) \approx ${h.tn(h.der.m)} \qquad ${rule} = ${h.tn(g(P.x0))}`);

THEORY.c41 = {
  mins:70,
  brief:[
    R`The written exam takes 5 hours: 3 hours for part 1 with only the official formula booklet, then 2 hours for part 2 with all aids.`,
    R`Part 1 covers all core areas: algebra, functions, derivatives and integrals, the set types of differential equations, vectors in the plane and in space, triangles and simple probability. Descriptive statistics, estimation and tests do not come in writing.`,
    R`Know by heart the basic derivatives and integrals, the rules, the quadratic formula, the square formulas and the exact values of sine and cosine.`,
    R`Write what you find, the formula, the steps and a concluding sentence. Practise the whole mix in [[c45]].`
  ],
  subs:{

"How part 1 works":[
  R`The written exam lasts **5 hours**: part 1 (*delprøve 1*) takes 3 hours, part 2 (*delprøve 2*) 2 hours. You get both parts at the start, but other aids than the booklet may come out only when the time for part 1 is over and everybody has handed it in.`,
  {cards:[
    {t:"Allowed in part 1", d:"Pen, paper and the official formula booklet, clean and handed out by the school. No calculator, no CAS, no notes."},
    {t:"What comes", d:"Everything from the core content that can be done by hand: algebra, functions, derivatives, integrals, set-type differential equations, vectors in the plane and in space, triangles, simple probability."},
    {t:"What never comes in writing", d:"Descriptive statistics, estimating p and hypothesis tests. They can still come up at the oral exam."},
    {t:"How it is marked", d:"You start with full marks and lose points for what is wrong or missing. A slip carried on correctly is not punished again."}
  ]},
  {steps:[
    {t:"Say what you find", d:"One short line, such as “The tangent at P(3, f(3)):”. Do not copy the task."},
    {t:"Name the formula", d:"Write it with letters first, then put the numbers in."},
    {t:"Show the steps", d:"Enough lines that the reader can follow the reasoning without guessing."},
    {t:"Conclude", d:"One sentence that answers the question, with units if there are any."}
  ]},
  {ex:R`You have one week left and prepare for the **written** exam only. Which of these can you leave out?`,
   steps:[
     ["Binomial and normal probabilities, slope fields and planes in space are core content examined in writing.", ""],
     ["The guidance says that the written exam has no tasks in hypothesis testing.", ""]
   ],
   opts:[
     "The binomial test",
     "Binomial probabilities",
     "Reading a slope field",
     "The equation of a plane"
   ],
   res:"The binomial test (and estimating p and descriptive statistics). They belong to the oral exam."},
  {warn:R`Three hours for part 1 is 60 % of the exam time. If you practise only with CAS, you practise the smaller part.`}
],

"Differentiation by hand":[
  R`By hand you need the basic derivatives ($x^n$, $e^{kx}$, $\ln x$, $\sin x$, $\cos x$) and the rules: sum, constant factor, product and chain ([[c3]], [[c4]]). Typical tasks: differentiate, find the slope at a point, find the tangent.`,
  {def:"Basic derivatives to know by heart", tex:R`(x^n)' = nx^{n-1} \qquad (e^{kx})' = ke^{kx} \qquad (\ln x)' = \frac{1}{x} \qquad (\sin x)' = \cos x \qquad (\cos x)' = -\sin x`},
  {ex:R`Differentiate $f(x) = 2x^3 - \frac{4}{x} + 3\ln x$ and $g(x) = x\,e^{2x}$.`,
   steps:[
     [R`$-\frac{4}{x} = -4x^{-1}$.`, R`f'(x) = 6x^2 + \frac{4}{x^2} + \frac{3}{x}`],
     ["Product and chain rule.", R`g'(x) = e^{2x} + x \cdot 2e^{2x} = (1 + 2x)e^{2x}`]
   ],
   opts:[
     R`$f'(x) = 6x^2 + \frac{4}{x^2} + \frac{3}{x}$, $g'(x) = (1 + 2x)e^{2x}$`,
     R`$f'(x) = 6x^2 - \frac{4}{x^2} + \frac{3}{x}$, $g'(x) = 2xe^{2x}$`,
     R`$f'(x) = 6x^2 + \frac{4}{x^2} + 3$, $g'(x) = (1 + 2x)e^{2x}$`,
     R`$f'(x) = 6x^2 - 4\ln x + \frac{3}{x}$, $g'(x) = e^{2x} + 2x$`
   ],
   res:R`$f'(x) = 6x^2 + \frac{4}{x^2} + \frac{3}{x}$, $g'(x) = (1 + 2x)e^{2x}$.`},
  {tool:"derivacia", ask:R`Practise: $g(x) = x\,e^{2x}$. Check the hand result $(1 + 2x)e^{2x}$ against the slopes.`,
   take:R`the slopes match; at $x = -\frac{1}{2}$ the tangent is horizontal, where $1 + 2x = 0$.`,
   cfg:{typ:"dotycnica", en:true, f:"x*exp(2*x)", x0:{v:-.5}, view:[-3, 3, 1, -1], on:{der:true}, out:cmp(R`(1 + 2x_0)e^{2x_0}`, x => (1 + 2 * x) * Math.exp(2 * x))}},
  {ex:R`Find the tangent to $f(x) = x^2 - 4x + 1$ at $x_0 = 3$.`,
   steps:[
     ["Point.", R`f(3) = 9 - 12 + 1 = -2`],
     ["Slope.", R`f'(x) = 2x - 4,\quad f'(3) = 2`],
     ["Tangent.", R`y = 2(x - 3) - 2 = 2x - 8`]
   ],
   opts:[
     "$y = 2x - 8$",
     "$y = 2x - 2$",
     "$y = -2x + 4$",
     "$y = 2x + 8$"
   ],
   res:R`$y = 2x - 8$.`},
  {warn:R`Without CAS, a missed inner derivative is the most common loss: $(e^{2x})' = 2e^{2x}$, $\big((3x - 1)^4\big)' = 12(3x - 1)^3$.`}
],

"Equations by hand":[
  R`The equations in this part are built to be solved exactly: linear, quadratic (factorise or the formula), products equal to zero, simple exponential and logarithmic equations.`,
  {def:"Tools for equations", tex:R`ax^2 + bx + c = 0:\ x = \frac{-b \pm \sqrt{d}}{2a},\ d = b^2 - 4ac \qquad A \cdot B = 0 \iff A = 0 \vee B = 0 \qquad e^x = c \iff x = \ln c`},
  {ex:R`Solve $2x^2 - 8x + 6 = 0$ and $x\,(x - 3)\,e^x = 0$.`,
   steps:[
     ["Divide by 2 and factorise.", R`x^2 - 4x + 3 = (x - 1)(x - 3) = 0 \Rightarrow x = 1 \vee x = 3`],
     [R`Product: $e^x \neq 0$.`, R`x = 0 \vee x = 3`]
   ],
   ans:[1, 3, 0, 3], ord:true,
   res:"x = 1 or 3; x = 0 or 3."},
  {ex:R`Solve $3e^{2x} = 12$ and $\ln(x + 1) = 2$.`,
   steps:[
     ["Isolate and take ln.", R`e^{2x} = 4 \Rightarrow 2x = \ln 4 \Rightarrow x = \tfrac{1}{2}\ln 4 = \ln 2`],
     ["Exponentiate.", R`x + 1 = e^2 \Rightarrow x = e^2 - 1`]
   ],
   opts:[
     R`$x = \ln 2$; $x = e^2 - 1$`,
     R`$x = \ln 4$; $x = e^2 + 1$`,
     R`$x = \frac{\ln 4}{3}$; $x = e^2$`,
     R`$x = 2$; $x = \ln 2 - 1$`
   ],
   res:R`$x = \ln 2$; $x = e^2 - 1$ (leave exact answers without a calculator).`},
  {warn:R`Without a calculator, leave answers exact: $\ln 2$, $\sqrt{5}$, $e^2 - 1$. Do not try to give decimals unless the task asks and the numbers are easy.`}
],

"Simple integrals by hand":[
  R`By hand you integrate polynomials, $e^{kx}$, $\frac{1}{x}$, $\sin$ and $\cos$, and simple substitutions where the inner derivative is visible. Definite integrals and areas follow with $F(b) - F(a)$.`,
  {def:"Basic integrals to know by heart", tex:R`\int x^n\,dx = \frac{x^{n+1}}{n+1} + C \qquad \int e^{kx}\,dx = \frac{1}{k}e^{kx} + C \qquad \int \frac{1}{x}\,dx = \ln|x| + C`},
  {ex:R`Compute $\int_0^2 (3x^2 - 2x + 1)\,dx$ and $\int_0^1 e^{2x}\,dx$.`,
   steps:[
     ["Antiderivative.", R`\big[x^3 - x^2 + x\big]_0^2 = 8 - 4 + 2 = 6`],
     ["Exponential.", R`\left[\tfrac{1}{2}e^{2x}\right]_0^1 = \tfrac{1}{2}(e^2 - 1)`]
   ],
   opts:[
     R`$6$ and $\frac{1}{2}(e^2 - 1)$`,
     "$8$ and $e^2 - 1$",
     R`$6$ and $\frac{1}{2}e^2$`,
     "$10$ and $2(e^2 - 1)$"
   ],
   res:R`$6$ and $\frac{1}{2}(e^2 - 1)$.`},
  {ex:R`Find the area between $f(x) = 4 - x^2$ and the $x$-axis.`,
   steps:[
     ["Zeros.", R`x = \pm 2`],
     ["Integral (f ≥ 0 between them).", R`\int_{-2}^{2} (4 - x^2)\,dx = \left[4x - \tfrac{x^3}{3}\right]_{-2}^{2} = \tfrac{16}{3} + \tfrac{16}{3} = \tfrac{32}{3}`]
   ],
   res:R`$\frac{32}{3}$.`},
  {ex:R`Show that $F(x) = x\ln x - x$ is an antiderivative of $f(x) = \ln x$.`,
   steps:[
     ["Differentiate F (product rule).", R`F'(x) = 1 \cdot \ln x + x \cdot \tfrac{1}{x} - 1 = \ln x`]
   ],
   res:"F′ = f, so F is an antiderivative. Checking by differentiation is the typical „vis“ task here."},
  {warn:R`In $F(b) - F(a)$ put brackets around $F(a)$: with $a = -2$, $-\left(4 \cdot (-2) - \frac{(-2)^3}{3}\right) = -\left(-8 + \frac{8}{3}\right) = +\frac{16}{3}$.`}
],

"Algebra and functions by hand":[
  R`Many short tasks test algebra: simplify an expression, isolate a letter, find a function from two points or from its zeros. The numbers are kind, so a messy result is usually a sign of a slip.`,
  {def:"Square formulas and fractions", tex:R`(\va{a} + \vb{b})^2 = \va{a}^2 + 2\va{a}\vb{b} + \vb{b}^2 \qquad (\va{a} - \vb{b})^2 = \va{a}^2 - 2\va{a}\vb{b} + \vb{b}^2 \qquad (\va{a} + \vb{b})(\va{a} - \vb{b}) = \va{a}^2 - \vb{b}^2 \qquad \frac{\va{a}\vc{c}}{\vb{b}\vc{c}} = \frac{\va{a}}{\vb{b}}`},
  {ex:R`Simplify $(x + 3)^2 - x(x + 4) - 9$ and $\frac{x^2 - 16}{2x + 8}$.`,
   steps:[
     ["Expand and collect.", R`x^2 + 6x + 9 - x^2 - 4x - 9 = 2x`],
     ["Factorise above and below, then cancel.", R`\frac{(x + 4)(x - 4)}{2(x + 4)} = \frac{x - 4}{2}`]
   ],
   opts:[
     R`$2x$ and $\frac{x - 4}{2}$`,
     R`$10x$ and $\frac{x - 4}{2}$`,
     R`$2x$ and $\frac{x + 4}{2}$`,
     R`$2x$ and $\frac{x - 2}{2}$`
   ],
   res:R`$2x$ and $\frac{x - 4}{2}$ (for $x \neq -4$).`},
  {ex:R`Isolate $T$ in $S = k(T - u) + c$, where $k \neq 0$.`,
   steps:[
     ["Move c.", R`S - c = k(T - u)`],
     ["Divide by k and move u.", R`T = \frac{S - c}{k} + u`]
   ],
   opts:[
     R`$T = \frac{S - c}{k} + u$`,
     R`$T = \frac{S - c + u}{k}$`,
     R`$T = \frac{S}{k} - c + u$`,
     R`$T = k(S - c) + u$`
   ],
   res:R`$T = \frac{S - c}{k} + u$.`},
  {ex:R`The graph of $f(x) = b \cdot a^x$ passes through $(1, 6)$ and $(3, 54)$. Find $a$ and $b$.`,
   steps:[
     ["Growth factor from two points.", R`a = \sqrt[3 - 1]{\frac{54}{6}} = \sqrt{9} = 3`],
     ["Start value.", R`b = \frac{6}{3^1} = 2`]
   ],
   ans:[3, 2], ord:true,
   res:R`$a = 3$ and $b = 2$, so $f(x) = 2 \cdot 3^x$.`},
  {ex:R`A quadratic function has the zeros 1 and 5, and its graph passes through $(0, 10)$. Find its equation and its vertex.`,
   steps:[
     ["Factorised form with an unknown a.", R`f(x) = a(x - 1)(x - 5)`],
     [R`Use $f(0) = 10$.`, R`5a = 10 \iff a = 2`],
     ["The vertex lies halfway between the zeros.", R`x_T = 3 \qquad f(3) = 2 \cdot 2 \cdot (-2) = -8`]
   ],
   opts:[
     "$f(x) = 2x^2 - 12x + 10$, vertex $(3, -8)$",
     "$f(x) = x^2 - 6x + 10$, vertex $(3, 1)$",
     "$f(x) = 2x^2 - 12x + 10$, vertex $(3, 8)$",
     "$f(x) = 2x^2 + 12x + 10$, vertex $(-3, -8)$"
   ],
   res:"$f(x) = 2x^2 - 12x + 10$, vertex $(3, -8)$."},
  {tool:"graf", kind:"uloha", ask:R`The parabola $y = x^2 - 4x + 7$ and the line $y = 2x + q$. Change $q$ until the line only touches the parabola, then find the value by calculation.`,
   hint:R`$x^2 - 4x + 7 = 2x + q$ has exactly one solution when $d = 0$.`,
   take:R`$x^2 - 6x + 7 - q = 0$ has $d = 36 - 4(7 - q) = 8 + 4q$, which is 0 for $q = -2$: one common point means discriminant zero.`,
   goal:P => Math.abs(P.q + 2) < 1e-6,
   cfg:{view:[-2, 12, 8, -4], tick:1, fns:["x^2 - 4x + 7", "2x + q"], params:{q:{v:2, min:-5, max:4, step:.5, color:"b"}}}},
  {warn:R`You may cancel only **factors**, never terms: in $\frac{x^2 - 16}{2x + 8}$ nothing cancels until both are written as products.`}
],

"Geometry and vectors by hand":[
  R`Triangles, lines, circles, planes and spheres all come in part 1. Without a calculator the values of sine and cosine are either given in the task, found in a small table, or exact.`,
  {def:"Exact values", tex:R`\sin 30^\circ = \cos 60^\circ = \frac{1}{2} \qquad \sin 45^\circ = \cos 45^\circ = \frac{\sqrt{2}}{2} \qquad \sin 60^\circ = \cos 30^\circ = \frac{\sqrt{3}}{2}`,
   note:"The formula booklet also holds a table of trigonometric values. Practise with it, so that you can read it quickly."},
  {ex:R`In triangle $ABC$: $b = 5$, $c = 8$ and $\cos A = \frac{1}{2}$. Find $a$ and the area.`,
   steps:[
     ["Cosine rule.", R`a^2 = 5^2 + 8^2 - 2 \cdot 5 \cdot 8 \cdot \frac{1}{2} = 25 + 64 - 40 = 49`],
     [R`$A = 60^\circ$, so $\sin A = \frac{\sqrt{3}}{2}$.`, R`T = \frac{1}{2} \cdot 5 \cdot 8 \cdot \frac{\sqrt{3}}{2} = 10\sqrt{3}`]
   ],
   opts:[
     R`$a = 7$, area $10\sqrt{3}$`,
     R`$a = \sqrt{129}$, area $10\sqrt{3}$`,
     R`$a = 7$, area $20\sqrt{3}$`,
     R`$a = 7$, area $10$`
   ],
   res:R`$a = 7$ and the area is $10\sqrt{3}$.`},
  {ex:R`In a triangle $a = 6$, $\sin A = 0{,}5$ and $\sin B = 0{,}8$. Find $b$.`,
   steps:[
     ["Sine rule.", R`\frac{b}{\sin B} = \frac{a}{\sin A} \Rightarrow b = \frac{6 \cdot 0{,}8}{0{,}5} = 9{,}6`]
   ],
   ans:[9.6],
   res:R`$b = 9{,}6$.`},
  {ex:R`$\vec a = (t, 3)$ and $\vec b = (4, -2)$. For which $t$ are they perpendicular, and for which $t$ parallel?`,
   steps:[
     ["Perpendicular: dot product 0.", R`4t - 6 = 0 \iff t = 1{,}5`],
     ["Parallel: determinant 0.", R`-2t - 12 = 0 \iff t = -6`]
   ],
   ans:[1.5, -6], ord:true,
   res:R`Perpendicular for $t = 1{,}5$, parallel for $t = -6$.`},
  {ex:R`Find the equation of the line through $(2, -1)$ perpendicular to $3x - 4y + 5 = 0$.`,
   steps:[
     [R`The normal vector $(3, -4)$ of the given line is a direction vector of the new one; turn it to get a normal.`, R`\vec n = (4, 3)`],
     ["Line through the point.", R`4(x - 2) + 3(y + 1) = 0 \iff 4x + 3y - 5 = 0`]
   ],
   opts:[
     "$4x + 3y - 5 = 0$",
     "$3x - 4y - 10 = 0$",
     "$4x - 3y - 11 = 0$",
     "$4x + 3y + 5 = 0$"
   ],
   res:"$4x + 3y - 5 = 0$."},
  {ex:R`A circle has the equation $x^2 + y^2 - 6x + 2y - 15 = 0$. Find its centre and radius, and the tangent at $P(6, 3)$.`,
   steps:[
     ["Complete the squares.", R`(x - 3)^2 + (y + 1)^2 = 15 + 9 + 1 = 25`],
     [R`Normal vector of the tangent from the centre $C(3, -1)$.`, R`\overrightarrow{CP} = (3, 4)`],
     ["Tangent through P.", R`3(x - 6) + 4(y - 3) = 0 \iff 3x + 4y - 30 = 0`]
   ],
   opts:[
     "$C(3, -1)$, $r = 5$, tangent $3x + 4y - 30 = 0$",
     "$C(-3, 1)$, $r = 5$, tangent $9x + 2y - 60 = 0$",
     "$C(3, -1)$, $r = 25$, tangent $3x + 4y - 30 = 0$",
     "$C(3, -1)$, $r = 5$, tangent $4x - 3y - 15 = 0$"
   ],
   res:"$C(3, -1)$, $r = 5$, tangent $3x + 4y - 30 = 0$."},
  {ex:R`A plane passes through $P(1, 0, 2)$ and contains the directions $\vec u = (1, 1, 0)$ and $\vec v = (0, 1, 1)$. Find its equation.`,
   steps:[
     ["Normal vector as a cross product.", R`\vec u \times \vec v = (1 \cdot 1 - 0 \cdot 1,\ 0 \cdot 0 - 1 \cdot 1,\ 1 \cdot 1 - 1 \cdot 0) = (1, -1, 1)`],
     ["Plane through P.", R`(x - 1) - (y - 0) + (z - 2) = 0 \iff x - y + z - 3 = 0`]
   ],
   opts:[
     "$x - y + z - 3 = 0$",
     "$x + y + z - 3 = 0$",
     "$x - y + z + 3 = 0$",
     "$x + 2y + z - 3 = 0$"
   ],
   res:"$x - y + z - 3 = 0$."},
  {tool:"vektory3d", ask:R`The plane from the example. Turn the view and check that $P$ and both directions lie in it.`,
   take:R`the normal $(1, -1, 1)$ is perpendicular to both directions: $1 - 1 + 0 = 0$ and $0 - 1 + 1 = 0$. That is also the quickest check on paper.`,
   cfg:{typ:"rovina", en:true, smery:[[1, 1, 0], [0, 1, 1]], P:[1, 0, 2], free:["otoc", "sklon"]}},
  {warn:R`Check a cross product at once with two dot products: both must be 0. It takes ten seconds and catches the sign mistake in the middle coordinate.`}
],

"Differential equations and probability by hand":[
  R`In part 1 a differential equation is one of the set types, or you only need the slope at a point. For the set types copy the solution from the booklet and find the constant.`,
  {def:"The set types and their solutions", tex:R`y' = \vb{k}y:\ y = Ce^{\vb{k}x} \qquad y' = \vb{b} - \vd{a}y:\ y = \frac{\vb{b}}{\vd{a}} + Ce^{-\vd{a}x} \qquad y' = \vd{a}y(\vc{M} - y):\ y = \frac{\vc{M}}{1 + Ce^{-\vd{a}\vc{M}x}}`},
  {ex:R`A solution of $y' = xy - 2$ passes through $P(2, 3)$. Find the tangent to its graph at $P$.`,
   steps:[
     ["The equation gives the slope.", R`y' = 2 \cdot 3 - 2 = 4`],
     ["Tangent.", R`y = 4(x - 2) + 3 = 4x - 5`]
   ],
   opts:["$y = 4x - 5$", "$y = 4x + 3$", "$y = 3x - 3$", "$y = 4x - 10$"],
   res:"$y = 4x - 5$; there is no need to solve the equation."},
  {ex:R`Find the solution of $y' = 12 - 3y$ with $f(0) = 1$.`,
   steps:[
     [R`Type $y' = b - ay$ with $b = 12$, $a = 3$.`, R`y = 4 + Ce^{-3x}`],
     ["Initial value.", R`4 + C = 1 \iff C = -3`]
   ],
   opts:[
     R`$f(x) = 4 - 3e^{-3x}$`,
     R`$f(x) = 4 + 3e^{-3x}$`,
     R`$f(x) = 12 - 11e^{-3x}$`,
     R`$f(x) = 4 - 3e^{3x}$`
   ],
   res:R`$f(x) = 4 - 3e^{-3x}$.`},
  {ex:R`$y' = 0{,}01y(200 - y)$ and $y(0) = 40$. Find the constant $C$ in the solution, and the largest rate of growth.`,
   steps:[
     [R`$M = 200$. Put in $x = 0$.`, R`\frac{200}{1 + C} = 40 \iff 1 + C = 5 \iff C = 4`],
     [R`Growth is fastest at $y = \frac{M}{2} = 100$.`, R`y' = 0{,}01 \cdot 100 \cdot 100 = 100`]
   ],
   ans:[4, 100], ord:true,
   res:R`$C = 4$; the largest rate is 100 per unit of time.`},
  {tool:"smerpole", ask:R`$y' = 0{,}3\,y\,(4 - y)$: drag $A$ to different starting heights. Where is the solution steepest?`,
   take:R`halfway to the upper limit, at $y = 2$: the product $y(4 - y)$ is largest there. The same holds for every logistic equation.`,
   cfg:{f:"a*y*(M - y)", en:true, params:{a:{v:.3, min:0, max:1, step:.1, lock:true}, M:{v:4, min:0, max:6, step:1, lock:true}}, start:[0, .5], view:[-1, 6, 9, -1]}},
  {ex:R`Is $f(x) = x^2 + x$ a solution of $x \cdot y' = y + x^2$?`,
   steps:[
     ["Left side.", R`x(2x + 1) = 2x^2 + x`],
     ["Right side.", R`x^2 + x + x^2 = 2x^2 + x`]
   ],
   opts:["Yes", "No"],
   res:"Yes, both sides are 2x² + x for every x."},
  {ex:R`Three children are drawn at random from 5 boys and 4 girls. What is the probability that all three are boys?`,
   steps:[
     ["Favourable: 3 of the 5 boys.", R`K(5, 3) = \frac{5 \cdot 4}{2} = 10`],
     ["Possible: 3 of all 9.", R`K(9, 3) = \frac{9 \cdot 8 \cdot 7}{6} = 84`],
     ["Divide.", R`\frac{10}{84} = \frac{5}{42}`]
   ],
   ans:[0.11904761904],
   res:R`$\frac{5}{42}$.`},
  {ex:R`$X$ is binomially distributed with $n = 100$ and $p = 0{,}2$. Find the mean and the standard deviation.`,
   steps:[
     ["Mean.", R`\mu = 100 \cdot 0{,}2 = 20`],
     ["Standard deviation.", R`\sigma = \sqrt{100 \cdot 0{,}2 \cdot 0{,}8} = \sqrt{16} = 4`]
   ],
   ans:[20, 4], ord:true,
   res:R`$\mu = 20$, $\sigma = 4$.`},
  {warn:R`The booklet writes the types with its own letters. Before you copy a solution, bring your equation into exactly that form: $y' = 6 - 2y$ has $b = 6$, $a = 2$, while $y' = 2(6 - y)$ has $b = 12$, $a = 2$.`}
]

  }
};
})();
