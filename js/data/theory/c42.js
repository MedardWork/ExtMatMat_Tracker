/* Proofs for the oral exam (Danish Matematik A) */
(() => {

THEORY.c42 = {
  mins:60,
  brief:[
    R`In the oral exam you present a topic, usually with a proof or derivation you have prepared.`,
    R`Typical proofs: a derivative from the definition, a differentiation rule, the tangent equation, the solution of $y' = ky$, the fundamental theorem, the volume of revolution, a distance or angle formula with vectors. The curriculum names the vertex formula, the sine and cosine rules, the area formula, $K(n, r)$ and the binomial formula.`,
    R`Learn the idea and the order of the steps, not a text by heart: be able to start from a blank board.`,
    R`The exam: about 30 minutes, after about 30 minutes of preparation. There are at least 14 different questions, published in advance, and at least one is about the supplementary material ([[c44]]).`,
    R`Present: what is to be proved, the assumptions, a drawing, the steps with reasons, and the conclusion.`
  ],
  subs:{

"Choosing and learning the proofs":[
  R`Choose proofs that cover your topics and that you can explain in your own words. A good proof for the oral exam has a clear key idea (a limit, a substitution, a geometric picture) and a manageable number of steps.`,
  {cards:[
    {t:"Calculus", d:"(x²)′ = 2x or (√x)′ from the definition; the product rule; the tangent equation; the fundamental theorem A′(x) = f(x)."},
    {t:"Differential equations", d:"y′ = ky has the solutions y = Ce^(kx); checking the logistic solution."},
    {t:"Vectors and geometry", d:"The distance from a point to a line; the angle formula with the dot product; the cosine rule."},
    {t:"Volumes", d:"V = π∫f(x)² dx from slices; the cone or sphere as a check."}
  ]},
  {steps:[
    {t:"Understand", d:"Write the proof out once with a reason for every step."},
    {t:"Skeleton", d:"Reduce it to 4–6 key lines you can reproduce: start, key idea, main steps, conclusion."},
    {t:"Rebuild", d:"Close the notes and rebuild the proof from the skeleton on paper."},
    {t:"Say it", d:"Explain it aloud (or to someone) as at the board, including why each step is allowed."}
  ]},
  {ex:R`Prove that $(x^2)' = 2x$ from the definition of the derivative.`,
   steps:[
     ["Definition.", R`f'(x) = \lim_{h \to 0} \frac{f(x + h) - f(x)}{h}`],
     ["Difference quotient.", R`\frac{(x + h)^2 - x^2}{h} = \frac{2xh + h^2}{h} = 2x + h \quad (h \neq 0)`],
     ["Limit.", R`\lim_{h \to 0} (2x + h) = 2x`]
   ],
   res:"(x²)′ = 2x. Key idea: expand, cancel h, then let h → 0."},
  {tool:"derivacia", ask:R`The picture behind the proof: the secant through $x$ and $x + h$ turns into the tangent as $h \to 0$.`,
   take:R`the slope of the secant is $2x + h$; it tends to $2x$, the slope of the tangent. A drawing like this helps at the board.`,
   cfg:{typ:"secna", en:true, f:"x^2", x0:{v:1}, view:[-2, 5, 3, -1], on:{dot:true}}},
  {warn:R`Do not skip the reason why you may cancel $h$: it is because $h \neq 0$ in the difference quotient; only afterwards do we let $h \to 0$.`}
],

"Proofs named in the curriculum":[
  R`The Matematik A curriculum (2024) names results that are normally proved in class, so expect them at the oral exam. Each proof below is short; learn its key idea first, then the steps.`,
  {cards:[
    {t:"Algebra and functions", d:"The vertex formula (topunktsformlen) of a parabola."},
    {t:"Trigonometry", d:"The sine rule, the cosine rule, the area formula T = ½ · b · c · sin A."},
    {t:"Calculus", d:"The rules (f + g)′, (f − g)′, (k · f)′ and (f · g)′ from the definition."},
    {t:"Probability", d:"K(n, r) = n! / (r! · (n − r)!) and the binomial formula P(X = r)."}
  ]},
  {def:"Vertex formula", tex:R`f(x) = \va{a}x^2 + \vb{b}x + \vc{c},\ \va{a} \neq 0 \qquad T = \left[\,-\frac{\vb{b}}{2\va{a}};\ -\frac{d}{4\va{a}}\,\right] \qquad d = \vb{b}^2 - 4\va{a}\vc{c}`},
  {ex:R`Prove the vertex formula for $f(x) = ax^2 + bx + c$, $a \neq 0$.`,
   steps:[
     ["Take a out of the x-terms.", R`f(x) = a\left(x^2 + \frac{b}{a}x\right) + c`],
     ["Complete the square.", R`x^2 + \frac{b}{a}x = \left(x + \frac{b}{2a}\right)^2 - \frac{b^2}{4a^2}`],
     ["Substitute and collect.", R`f(x) = a\left(x + \frac{b}{2a}\right)^2 - \frac{b^2 - 4ac}{4a}`],
     [R`The square is $\geq 0$ and is 0 only at $x = -\frac{b}{2a}$, so there $f$ has its least value ($a > 0$) or greatest value ($a < 0$).`, R`T = \left[\,-\frac{b}{2a};\ -\frac{d}{4a}\,\right]`]
   ],
   res:"The vertex is [−b/(2a); −d/(4a)]. Key idea: complete the square."},
  {tool:"graf", ask:R`$f(x) = ax^2 + bx + c$ with its vertex. Change $a$, $b$, $c$.`,
   take:R`the vertex always sits at $x = -\frac{b}{2a}$; changing $c$ moves the parabola straight up and down, so only the second coordinate changes.`,
   cfg:{view:[-6, 7, 6, -4], tick:1, fns:["a*x^2+b*x+c"],
     params:{a:{v:1, min:.5, max:2, step:.5, color:"a"}, b:{v:-2, min:-4, max:4, step:1, color:"b"}, c:{v:-1, min:-3, max:3, step:1, color:"c"}},
     show:[{pt:[P => -P.b / (2 * P.a), P => P.c - P.b * P.b / (4 * P.a)], color:"d", label:"T"}],
     out:(P, h) => h.calc(R`T = \left[\,${h.tn(-P.b / (2 * P.a))};\ ${h.tn(P.c - P.b * P.b / (4 * P.a))}\,\right]`)}},
  {ex:R`Prove the sine rule $\frac{a}{\sin A} = \frac{b}{\sin B}$ in a triangle $ABC$.`,
   steps:[
     [R`Draw the height $h$ from $C$ to the line $AB$.`, R`\text{two right triangles with the common side } h`],
     [R`In the triangle with the angle $A$ (if $A$ is obtuse, use $\sin(180^\circ - A) = \sin A$).`, R`h = b \sin A`],
     [R`In the triangle with the angle $B$.`, R`h = a \sin B`],
     ["Equate and divide by sin A · sin B.", R`b \sin A = a \sin B \Rightarrow \frac{a}{\sin A} = \frac{b}{\sin B}`]
   ],
   res:"The same height expressed twice. The height from A gives b / sin B = c / sin C the same way."},
  {ex:R`Prove the area formula $T = \frac{1}{2}\,b\,c\,\sin A$.`,
   steps:[
     [R`Base $c = |AB|$, height $h$ from $C$.`, R`T = \frac{1}{2}\,c\,h`],
     ["The height from the right triangle at A.", R`h = b \sin A`],
     ["Substitute.", R`T = \frac{1}{2}\,b\,c\,\sin A`]
   ],
   res:"T = ½ · b · c · sin A: two sides and the angle between them."},
  {ex:R`Prove the cosine rule $a^2 = b^2 + c^2 - 2bc\cos A$.`,
   steps:[
     ["Place the triangle in coordinates.", R`A = [0;\ 0] \qquad B = [c;\ 0] \qquad C = [b\cos A;\ b\sin A]`],
     ["a is the distance BC.", R`a^2 = (b\cos A - c)^2 + (b\sin A)^2`],
     ["Expand.", R`a^2 = b^2\cos^2 A - 2bc\cos A + c^2 + b^2\sin^2 A`],
     [R`$\cos^2 A + \sin^2 A = 1$.`, R`a^2 = b^2 + c^2 - 2bc\cos A`]
   ],
   res:"Key idea: coordinates of C from the angle A, then the distance formula."},
  {ex:R`Prove that the number of ways to choose $r$ of $n$ elements is $K(n, r) = \frac{n!}{r!\,(n - r)!}$.`,
   steps:[
     ["Ordered choices: n options for the first, n − 1 for the second, …", R`n(n - 1)\cdots(n - r + 1) = \frac{n!}{(n - r)!}`],
     ["Each unordered choice of r elements can be ordered in r! ways.", R`K(n, r) \cdot r! = \frac{n!}{(n - r)!}`],
     ["Divide by r!.", R`K(n, r) = \frac{n!}{r!\,(n - r)!}`]
   ],
   res:"Count the ordered choices in two ways."},
  {ex:R`Prove the binomial formula $P(X = r) = K(n, r)\,p^r(1 - p)^{n - r}$ for $n$ independent trials with success probability $p$.`,
   steps:[
     ["One given sequence with r successes and n − r failures (independent trials: multiply).", R`p^r(1 - p)^{n - r}`],
     ["Such sequences differ only in where the r successes stand.", R`K(n, r) \text{ sequences}`],
     ["They exclude each other, so their probabilities add.", R`P(X = r) = K(n, r)\,p^r(1 - p)^{n - r}`]
   ],
   res:"Probability of one sequence times the number of sequences."},
  {ex:R`Prove $(f + g)'(x) = f'(x) + g'(x)$ from the definition, and in the same way $(k \cdot f)' = k \cdot f'$.`,
   steps:[
     ["Difference quotient of f + g.", R`\frac{(f + g)(x + h) - (f + g)(x)}{h} = \frac{f(x + h) - f(x)}{h} + \frac{g(x + h) - g(x)}{h}`],
     ["Let h → 0: the limit of a sum is the sum of the limits.", R`(f + g)'(x) = f'(x) + g'(x)`],
     ["For k · f the constant k comes out of the quotient.", R`\frac{k f(x + h) - k f(x)}{h} = k \cdot \frac{f(x + h) - f(x)}{h} \to k f'(x)`]
   ],
   res:"Split the difference quotient, then take the limit. (f − g)′ is the same with a minus sign."},
  {warn:R`In the sine-rule and area proofs, say what happens when the angle is obtuse: the height falls outside the triangle, but $\sin(180^\circ - A) = \sin A$, so the formula still holds. Examiners like to ask exactly this.`}
],

"Proofs in calculus":[
  R`Most oral questions in Matematik A touch calculus. The guidance asks for proofs of the rules for $f + g$, $f - g$, $k \cdot f$ and $f \cdot g$; the chain rule and the monotonicity theorem may be used without proof. All derivative proofs follow the same three steps (*tretrinsreglen*).`,
  {steps:[
    {t:"Step 1: the difference", d:"Write f(x₀ + h) − f(x₀) and simplify."},
    {t:"Step 2: the quotient", d:"Divide by h and simplify until h no longer stands alone below."},
    {t:"Step 3: the limit", d:"Let h → 0. If the limit exists, it is f′(x₀)."}
  ]},
  {ex:R`Prove the product rule: if $f$ and $g$ are differentiable, then $(f \cdot g)' = f' \cdot g + f \cdot g'$.`,
   steps:[
     ["The difference.", R`f(x + h)g(x + h) - f(x)g(x)`],
     [R`Key idea: subtract and add $f(x)g(x + h)$.`, R`= \big(f(x + h) - f(x)\big)g(x + h) + f(x)\big(g(x + h) - g(x)\big)`],
     ["Divide by h.", R`\frac{f(x + h) - f(x)}{h} \cdot g(x + h) + f(x) \cdot \frac{g(x + h) - g(x)}{h}`],
     [R`Let $h \to 0$. Since $g$ is differentiable it is continuous, so $g(x + h) \to g(x)$.`, R`f'(x) \cdot g(x) + f(x) \cdot g'(x)`]
   ],
   res:"Key idea: add and subtract the mixed product. Say out loud where you use that g is continuous."},
  {ex:R`Prove that $\left(\frac{1}{x}\right)' = -\frac{1}{x^2}$ for $x \neq 0$.`,
   steps:[
     ["The difference, on a common denominator.", R`\frac{1}{x + h} - \frac{1}{x} = \frac{x - (x + h)}{x(x + h)} = \frac{-h}{x(x + h)}`],
     ["Divide by h.", R`\frac{-1}{x(x + h)}`],
     [R`Let $h \to 0$.`, R`-\frac{1}{x \cdot x} = -\frac{1}{x^2}`]
   ],
   res:"Key idea: a common denominator, so that h cancels."},
  {ex:R`Prove that $(\sqrt{x})' = \frac{1}{2\sqrt{x}}$ for $x > 0$.`,
   steps:[
     ["Difference quotient.", R`\frac{\sqrt{x + h} - \sqrt{x}}{h}`],
     [R`Multiply above and below by $\sqrt{x + h} + \sqrt{x}$.`, R`\frac{(x + h) - x}{h\left(\sqrt{x + h} + \sqrt{x}\right)} = \frac{1}{\sqrt{x + h} + \sqrt{x}}`],
     [R`Let $h \to 0$.`, R`\frac{1}{\sqrt{x} + \sqrt{x}} = \frac{1}{2\sqrt{x}}`]
   ],
   res:"Key idea: (a − b)(a + b) = a² − b² removes the roots."},
  {tool:"derivacia", ask:R`The picture for $\sqrt{x}$: the secant through $x_0$ and $x_0 + h$. Make $h$ small and compare its slope with $\frac{1}{2\sqrt{x_0}}$.`,
   take:R`at $x_0 = 1$ the slope of the secant tends to $\frac{1}{2}$, as the formula says. At $x_0 = 0$ the proof breaks down: the slopes grow without bound.`,
   cfg:{typ:"secna", en:true, f:"sqrt(x)", x0:{v:1}, view:[-1, 3, 5, -1]}},
  {ex:R`Let $f$ be continuous and $f \geq 0$, and let $A(x)$ be the area under the graph from $a$ to $x$. Prove that $A'(x) = f(x)$ (take $f$ increasing).`,
   steps:[
     [R`For $h > 0$ the strip between $x$ and $x + h$ has the area $A(x + h) - A(x)$. It lies between two rectangles.`, R`f(x) \cdot h \leq A(x + h) - A(x) \leq f(x + h) \cdot h`],
     ["Divide by h.", R`f(x) \leq \frac{A(x + h) - A(x)}{h} \leq f(x + h)`],
     [R`Let $h \to 0$: $f$ is continuous, so $f(x + h) \to f(x)$, and the quotient is squeezed between.`, R`A'(x) = f(x)`],
     [R`For $h < 0$ the same argument works with the inequalities turned round.`, ""]
   ],
   res:"Key idea: the strip is caught between a smaller and a larger rectangle. So the area function is an antiderivative of f."},
  {ex:R`Use the previous result to prove that the area from $a$ to $b$ is $F(b) - F(a)$ for every antiderivative $F$ of $f$.`,
   steps:[
     [R`$A$ and $F$ are both antiderivatives of $f$, so they differ by a constant.`, R`A(x) = F(x) + C`],
     [R`At $x = a$ the area is 0.`, R`0 = F(a) + C \iff C = -F(a)`],
     [R`Put in $x = b$.`, R`A(b) = F(b) - F(a)`]
   ],
   res:"Key idea: the constant is fixed by A(a) = 0."},
  {ex:R`Prove that the solutions of $y' = b - ay$ ($a \neq 0$) are $y = \frac{b}{a} + Ce^{-ax}$, using the theorem on $y' = ky$.`,
   steps:[
     [R`Put $z = y - \frac{b}{a}$. Then $z' = y'$.`, R`z' = b - ay = -a\left(y - \frac{b}{a}\right) = -a \cdot z`],
     [R`This is $z' = kz$ with $k = -a$.`, R`z = Ce^{-ax}`],
     ["Go back to y.", R`y = \frac{b}{a} + Ce^{-ax}`]
   ],
   res:"Key idea: measure y from its equilibrium b/a; the distance to it follows y′ = ky."},
  {warn:R`In step 3 do not write "put $h = 0$". The quotient is not defined for $h = 0$; it has a **limit** as $h \to 0$.`}
],

"Proofs in functions and vectors":[
  R`Shorter proofs suit questions about lines, exponential functions, quadratic equations and vectors. The formula for the slope from two points is named in the guidance as one to prove.`,
  {ex:R`Prove that the line $y = ax + b$ through $(x_1, y_1)$ and $(x_2, y_2)$, $x_1 \neq x_2$, has $a = \frac{y_2 - y_1}{x_2 - x_1}$ and $b = y_1 - ax_1$.`,
   steps:[
     ["Both points satisfy the equation.", R`y_2 = ax_2 + b \qquad y_1 = ax_1 + b`],
     ["Subtract: b disappears.", R`y_2 - y_1 = a(x_2 - x_1)`],
     [R`Divide by $x_2 - x_1 \neq 0$.`, R`a = \frac{y_2 - y_1}{x_2 - x_1}`],
     ["From the first point.", R`b = y_1 - ax_1`]
   ],
   res:"Key idea: subtract the two equations. The same idea with division instead gives the exponential case."},
  {ex:R`Prove that for $f(x) = b \cdot a^x$ through $(x_1, y_1)$ and $(x_2, y_2)$ the growth factor is $a = \left(\frac{y_2}{y_1}\right)^{\frac{1}{x_2 - x_1}}$.`,
   steps:[
     ["Both points satisfy the equation.", R`y_2 = b \cdot a^{x_2} \qquad y_1 = b \cdot a^{x_1}`],
     ["Divide: b disappears.", R`\frac{y_2}{y_1} = \frac{a^{x_2}}{a^{x_1}} = a^{x_2 - x_1}`],
     [R`Take the root of degree $x_2 - x_1$ (all numbers are positive).`, R`a = \left(\frac{y_2}{y_1}\right)^{\frac{1}{x_2 - x_1}}`]
   ],
   res:"Key idea: divide the two equations."},
  {ex:R`Prove that an increasing exponential function $f(x) = b \cdot a^x$ has the doubling time $T_2 = \frac{\ln 2}{\ln a}$.`,
   steps:[
     [R`$T_2$ is the step in $x$ that doubles the value.`, R`b \cdot a^{x + T_2} = 2 \cdot b \cdot a^x`],
     [R`Divide by $b \cdot a^x$: the $x$ disappears, so the doubling time is the same everywhere.`, R`a^{T_2} = 2`],
     ["Take ln.", R`T_2 \cdot \ln a = \ln 2 \iff T_2 = \frac{\ln 2}{\ln a}`]
   ],
   res:"The proof also shows why a doubling time exists at all: x cancels."},
  {ex:R`Prove the solution formula $x = \frac{-b \pm \sqrt{d}}{2a}$ of $ax^2 + bx + c = 0$, where $a \neq 0$ and $d = b^2 - 4ac \geq 0$.`,
   steps:[
     [R`Multiply by $4a$.`, R`4a^2x^2 + 4abx + 4ac = 0`],
     [R`Add $b^2 - 4ac$ to both sides.`, R`4a^2x^2 + 4abx + b^2 = b^2 - 4ac = d`],
     ["The left side is a square.", R`(2ax + b)^2 = d`],
     ["Take the root, both signs, and isolate x.", R`2ax + b = \pm\sqrt{d} \iff x = \frac{-b \pm \sqrt{d}}{2a}`]
   ],
   res:"The equation (2ax + b)² = d also shows the rest: no solution for d < 0, one for d = 0."},
  {ex:R`Prove the projection formula $\vec a_b = \frac{\vec a \cdot \vec b}{|\vec b|^2}\,\vec b$ for $\vec b \neq \vec 0$.`,
   steps:[
     [R`The projection lies along $\vec b$.`, R`\vec a_b = k\,\vec b`],
     [R`The rest $\vec a - k\vec b$ is perpendicular to $\vec b$.`, R`(\vec a - k\vec b) \cdot \vec b = 0`],
     [R`Expand and use $\vec b \cdot \vec b = |\vec b|^2$.`, R`\vec a \cdot \vec b - k|\vec b|^2 = 0 \iff k = \frac{\vec a \cdot \vec b}{|\vec b|^2}`]
   ],
   res:"Key idea: along b, and the rest perpendicular to b. Nothing in the proof depends on the number of coordinates, so it holds in space too."},
  {tool:"analyticka", ask:R`The two ideas of the proof in a picture: drag $\vec u$ and see the projection along $\vec v$ and the perpendicular rest.`,
   take:R`the shadow is always a multiple of $\vec v$, and the line from its end to the end of $\vec u$ is perpendicular to $\vec v$.`,
   cfg:{typ:"vektory", en:true, on:{priemet:true}}},
  {ex:R`Prove that the distance from $P(x_1, y_1)$ to the line $l: ax + by + c = 0$ is $\frac{|ax_1 + by_1 + c|}{\sqrt{a^2 + b^2}}$.`,
   steps:[
     [R`Take a point $Q(x_0, y_0)$ on $l$. The distance is the length of the projection of $\overrightarrow{QP}$ on the normal vector $\vec n = (a, b)$.`, R`d = \frac{|\overrightarrow{QP} \cdot \vec n|}{|\vec n|}`],
     ["Dot product.", R`\overrightarrow{QP} \cdot \vec n = a(x_1 - x_0) + b(y_1 - y_0) = ax_1 + by_1 - (ax_0 + by_0)`],
     [R`$Q$ lies on $l$.`, R`ax_0 + by_0 = -c`],
     ["Put together.", R`d = \frac{|ax_1 + by_1 + c|}{\sqrt{a^2 + b^2}}`]
   ],
   res:"Key idea: project on the normal vector. With one more coordinate the same proof gives the distance from a point to a plane."},
  {warn:R`Name the assumptions before you start: $x_1 \neq x_2$ for the slope, $a > 0$ and $b > 0$ for the exponential function, $\vec b \neq \vec 0$ for the projection. The guidance counts them as part of the theorem.`}
],

"Presenting a proof orally":[
  R`At the board, the examiner wants to hear that you understand, not to watch you copy. State the claim first, then lead through the steps and say **why** each holds. Use a drawing where it helps, and end by returning to the claim.`,
  {cards:[
    {t:"Before the day", d:"The questions are published in advance, so prepare one talk for each: a theorem, its proof, an example and a drawing."},
    {t:"Preparation, about 30 min", d:"Write the skeleton of the proof, the drawing and the first sentence. Not a full text."},
    {t:"Exam, about 30 min", d:"First your own presentation, then a conversation about the topic with the examiner."},
    {t:"„redegør for“, „bevis“, „udled“", d:"A full argument is expected."},
    {t:"„forklar“", d:"Explain what the result means or how it is used; no proof is needed."}
  ]},
  {steps:[
    {t:"Claim", d:"Say and write what you prove, with the assumptions (e.g. f differentiable, y > 0)."},
    {t:"Picture", d:"A quick sketch: secant and tangent, the strip under a graph, the slice of a solid."},
    {t:"Steps", d:"One idea per line, each with a short reason (definition, rule, earlier result)."},
    {t:"Conclusion", d:"Point back to the claim: “so the derivative is 2x, as stated”."},
    {t:"Questions", d:"Expect “why may you do that?” and “what if …?”. Answer briefly, using the right terms."}
  ]},
  {ex:R`Prove that every function $y = Ce^{kx}$ solves $y' = ky$, and that there are no other solutions.`,
   steps:[
     ["They are solutions.", R`(Ce^{kx})' = Cke^{kx} = k \cdot Ce^{kx}`],
     [R`Let $y$ be any solution and set $g(x) = y\,e^{-kx}$.`, R`g'(x) = y'e^{-kx} - ky\,e^{-kx} = (y' - ky)\,e^{-kx} = 0`],
     [R`$g' = 0$ everywhere, so $g$ is a constant $C$.`, R`y\,e^{-kx} = C \Rightarrow y = Ce^{kx}`]
   ],
   res:"All solutions are y = Ce^(kx). Key idea: multiply by e^(−kx) and use the product rule."},
  {ex:R`Prove the tangent equation $y = f'(x_0)(x - x_0) + f(x_0)$.`,
   steps:[
     [R`The tangent is a line with slope $a = f'(x_0)$.`, R`y = ax + b`],
     [R`It passes through $[x_0, f(x_0)]$.`, R`f(x_0) = a x_0 + b \Rightarrow b = f(x_0) - a x_0`],
     ["Substitute b.", R`y = ax + f(x_0) - ax_0 = f'(x_0)(x - x_0) + f(x_0)`]
   ],
   res:"The formula follows from 'slope' and 'point on the line'."},
  {warn:R`Do not read the proof from notes or rush: a short, clear proof with reasons is better than a long one recited. If you get stuck, say what you are trying to show next.`}
]

  }
};
})();
