/* Practice for part 1 of the written exam: own tasks worded in Danish, solutions in English (Danish Matematik A) */
(() => {
const NO = () => "";
const L = v => ({v, lock:true});

THEORY.c45 = {
  mins:90,
  brief:[
    R`The tasks here are worded in Danish, as in the exam, and are meant to be solved with pen, paper and the formula booklet only.`,
    R`They follow the types in the ministry's sample tasks for the 2024 curriculum, but texts and numbers are our own.`,
    R`Read the task word first: „bestem“ = find, „beregn“ = calculate, „afgør, om“ = decide whether, „gør rede for, at“ = show with reasons, „aflæs“ = read off.`,
    R`Write each solution out as you would in the exam: what you find, the formula, the steps, the conclusion.`
  ],
  subs:{

"Short questions (opgave 1)":[
  R`Part 1 opens with short questions with one step each. They give quick points, so aim at about two minutes per question and no booklet.`,
  {map:[
    ["Bestem …", "find, by any method, with the steps shown", R`f(2) = \dots`],
    ["Afgør, om …", "decide whether: the answer is yes or no, with a reason", R`\vec a \cdot \vec b = 0\,?`],
    ["Reducér …", "simplify", R`(a + b)^2 - a^2`],
    ["Isolér …", "make this letter the subject", R`T = \dots`]
  ]},
  {ex:R`**Løs ligningen** $5x - 7 = 2x + 8$.`,
   steps:[["Collect x on one side.", R`3x = 15 \iff x = 5`]],
   ans:[5], res:"x = 5."},
  {ex:R`**Reducér udtrykket** $(a - 3)^2 + 6a$.`,
   steps:[["Expand and collect.", R`a^2 - 6a + 9 + 6a = a^2 + 9`]],
   opts:["$a^2 + 9$", "$a^2 - 9$", "$a^2 + 12a + 9$", "$a^2 + 6a - 9$"],
   res:"$a^2 + 9$."},
  {ex:R`En vare koster 400 kr. Prisen stiger først med 10 % og falder derefter med 10 %. **Bestem varens nye pris.**`,
   steps:[["Multiply by both growth factors.", R`400 \cdot 1{,}10 \cdot 0{,}90 = 440 \cdot 0{,}90 = 396`]],
   ans:[396], res:"396 kr. The two changes do not cancel, because the second one is taken of 440."},
  {ex:R`Der er givet to vektorer $\vec a = (2, 5)$ og $\vec b = (4, -1)$. **Bestem** $\vec a \cdot \vec b$ **og** $\det(\vec a, \vec b)$.`,
   steps:[
     ["Dot product.", R`2 \cdot 4 + 5 \cdot (-1) = 3`],
     ["Determinant.", R`2 \cdot (-1) - 5 \cdot 4 = -22`]
   ],
   ans:[3, -22], ord:true, res:R`$\vec a \cdot \vec b = 3$ and $\det(\vec a, \vec b) = -22$.`},
  {ex:R`En kugle har ligningen $(x - 2)^2 + y^2 + (z + 5)^2 = 49$. **Bestem kuglens centrum og radius.**`,
   steps:[["Compare with the standard form; the signs flip and the radius is the square root.", R`C(2, 0, -5) \qquad r = \sqrt{49} = 7`]],
   opts:["$C(2, 0, -5)$, $r = 7$", "$C(-2, 0, 5)$, $r = 7$", "$C(2, 1, -5)$, $r = 7$", "$C(2, 0, -5)$, $r = 49$"],
   res:"$C(2, 0, -5)$ and $r = 7$."},
  {ex:R`Antallet af følgere på en profil kan beskrives ved $N(t) = 850 \cdot 1{,}12^t$, hvor $t$ er antal måneder efter januar 2026. **Forklar betydningen af tallene 850 og 1,12.**`,
   steps:[
     [R`850 is the value at $t = 0$.`, R`N(0) = 850`],
     ["1,12 is the growth factor.", R`r = 1{,}12 - 1 = 12\,\%`]
   ],
   opts:[
     "In January 2026 there were 850 followers, and the number grows by 12 % per month",
     "In January 2026 there were 850 followers, and the number grows by 1,12 per month",
     "The number grows by 850 per month from a start of 1,12",
     "In January 2026 there were 850 followers, and the number grows by 112 % per month"
   ],
   res:"In January 2026 the profile had 850 followers, and the number grows by 12 % per month."},
  {ex:R`Figuren viser grafen for en harmonisk svingning. **Aflæs amplituden, ligevægtsværdien og perioden.**`,
   fig:{tool:"graf", cfg:{view:[-1, 7, 9, -2], tick:1, fns:[{f:"3sin(pi/2*x) + 2", lhs:"y"}], show:[{hline:2, color:"soft"}], out:NO}},
   steps:[
     ["Largest value 5, smallest value −1.", R`A = \frac{5 - (-1)}{2} = 3 \qquad d = \frac{5 + (-1)}{2} = 2`],
     ["From one top to the next: x = 1 and x = 5.", R`T = 4`]
   ],
   ans:[3, 2, 4], ord:true, res:R`Amplitude $A = 3$, middle value $d = 2$, period $T = 4$.`},
  {ex:R`**Bestem** $K(7, 2)$.`,
   steps:[["Two factors above, 2! below.", R`\frac{7 \cdot 6}{2} = 21`]],
   ans:[21], res:"21."},
  {warn:R`„Forklar betydningen“ wants a sentence about the situation with units and time, not "850 is $b$ and 1,12 is $a$".`}
],

"Functions and derivatives":[
  R`These tasks take two to four steps. Most of them combine a derivative with something else: a tangent, a sign chart, a condition on a letter.`,
  {ex:R`En funktion er givet ved $f(x) = x^3 - 6x^2 + 9x + 1$. **Bestem monotoniforholdene for** $f$.`,
   steps:[
     ["Derivative, factorised.", R`f'(x) = 3x^2 - 12x + 9 = 3(x - 1)(x - 3)`],
     ["Zeros.", R`x = 1 \vee x = 3`],
     ["Signs, one test value in each interval.", R`f'(0) = 9 > 0 \qquad f'(2) = -3 < 0 \qquad f'(4) = 9 > 0`]
   ],
   opts:[
     R`Increasing in $]-\infty;\ 1]$ and $[3;\ \infty[$, decreasing in $[1;\ 3]$`,
     R`Decreasing in $]-\infty;\ 1]$ and $[3;\ \infty[$, increasing in $[1;\ 3]$`,
     R`Increasing in $]-\infty;\ 3]$, decreasing in $[3;\ \infty[$`,
     R`Increasing everywhere`
   ],
   res:R`$f$ is increasing in $]-\infty;\ 1]$ and in $[3;\ \infty[$, and decreasing in $[1;\ 3]$.`},
  {ex:R`Funktionen $f$ er givet ved $f(x) = x^2 \ln x$, $x > 0$. **Bestem en ligning for tangenten til grafen for** $f$ **i punktet** $P(1, f(1))$.`,
   steps:[
     ["Point.", R`f(1) = 1 \cdot \ln 1 = 0`],
     ["Product rule.", R`f'(x) = 2x \ln x + x \qquad f'(1) = 1`],
     ["Tangent.", R`y = 1 \cdot (x - 1) + 0 = x - 1`]
   ],
   opts:["$y = x - 1$", "$y = 2x - 2$", "$y = x$", "$y = 3x - 3$"],
   res:"$y = x - 1$."},
  {ex:R`Grafen for $f(x) = x^2 + bx + 9$ har netop ét punkt fælles med førsteaksen. **Bestem de mulige værdier af** $b$.`,
   steps:[
     ["One zero: the discriminant is 0.", R`d = b^2 - 4 \cdot 1 \cdot 9 = 0`],
     ["Both signs.", R`b^2 = 36 \iff b = 6 \vee b = -6`]
   ],
   ans:[6, -6], res:R`$b = 6$ and $b = -6$.`},
  {ex:R`Figuren viser grafen for den **afledede** funktion $f'$. **Bestem det** $x$**, hvor** $f$ **har lokalt maksimum.**`,
   fig:{tool:"graf", cfg:{view:[-4, 4, 5, -5], tick:1, fns:[{f:"(x + 2)(x - 3)/2", lhs:"y"}], show:[{pt:[-2, 0], color:"c"}, {pt:[3, 0], color:"c"}], out:NO}},
   steps:[
     [R`$f$ can have extrema only where $f' = 0$.`, R`x = -2 \vee x = 3`],
     [R`At a maximum $f'$ goes from plus to minus: that happens at $-2$.`, R`f' > 0 \text{ before } -2,\ f' < 0 \text{ after}`]
   ],
   ans:[-2], res:R`$x = -2$. At $x = 3$ the sign goes from minus to plus: a local minimum.`},
  {ex:R`En funktion har $f(4) = 6$ og $f'(4) = -3$. **Bestem skæringspunktet mellem førsteaksen og tangenten i** $(4, f(4))$**, og forklar, hvad det har med Newtons metode at gøre.** (Answer with the $x$-coordinate.)`,
   steps:[
     ["Tangent.", R`y = -3(x - 4) + 6 = -3x + 18`],
     ["Zero of the tangent.", R`-3x + 18 = 0 \iff x = 6`],
     ["The same number from Newton's formula.", R`4 - \frac{6}{-3} = 6`]
   ],
   ans:[6], res:R`$(6, 0)$. With $x_0 = 4$ this is $x_1$ in Newton's method.`},
  {ex:R`En funktion er givet ved $f(x) = 2x + 1$ for $x < 3$ og $f(x) = x^2 - k$ for $x \geq 3$. **Bestem** $k$**, så** $f$ **er kontinuert.**`,
   steps:[
     ["Both pieces must give the same value at 3.", R`2 \cdot 3 + 1 = 9 - k`],
     ["Solve.", R`k = 2`]
   ],
   ans:[2], res:R`$k = 2$.`},
  {ex:R`Et rektangulært areal til høns indhegnes med 24 m hegn på tre sider; den fjerde side er en mur. Siden vinkelret på muren kaldes $x$. **Gør rede for, at arealet er** $A(x) = 24x - 2x^2$**, og bestem det størst mulige areal.**`,
   steps:[
     [R`Two sides of length $x$, so $24 - 2x$ is left for the side along the wall.`, R`A(x) = x(24 - 2x) = 24x - 2x^2`],
     ["Stationary point.", R`A'(x) = 24 - 4x = 0 \iff x = 6`],
     [R`$A' > 0$ before 6 and $A' < 0$ after: maximum.`, R`A(6) = 6 \cdot 12 = 72`]
   ],
   ans:[72], res:R`The largest area is $72\ \text{m}^2$, for $x = 6$ m.`},
  {warn:R`In a task on monotonicity the sign chart is the argument. The zeros of $f'$ alone, without signs, do not earn full marks.`}
],

"Integrals and differential equations":[
  R`Here the exam likes to hide the formula: areas are given, or a table, or only the graph. Ask first what the integral means, then compute.`,
  {ex:R`**Beregn** $\int_1^3 (6x^2 - 4x)\,dx$.`,
   steps:[
     ["Antiderivative.", R`\left[2x^3 - 2x^2\right]_1^3`],
     ["Limits.", R`(54 - 18) - (2 - 2) = 36`]
   ],
   ans:[36], res:"36."},
  {ex:R`**Bestem den stamfunktion til** $f(x) = 4x^3 - \frac{2}{x}$, $x > 0$**, hvis graf går gennem** $P(1, 5)$.`,
   steps:[
     ["All antiderivatives.", R`F(x) = x^4 - 2\ln x + C`],
     ["Put in the point.", R`1 - 0 + C = 5 \iff C = 4`]
   ],
   opts:[
     R`$F(x) = x^4 - 2\ln x + 4$`,
     R`$F(x) = x^4 - 2\ln x + 5$`,
     R`$F(x) = 12x^2 + \frac{2}{x^2} - 9$`,
     R`$F(x) = x^4 + \frac{2}{x^2} + 2$`
   ],
   res:R`$F(x) = x^4 - 2\ln x + 4$.`},
  {ex:R`**Bestem** $\int 6x^2 \cdot e^{x^3}\,dx$.`,
   steps:[
     [R`Substitution $t = x^3$, $dt = 3x^2\,dx$.`, R`\int 2e^t\,dt = 2e^t + C`],
     ["Back to x.", R`2e^{x^3} + C`]
   ],
   opts:[R`$2e^{x^3} + C$`, R`$6e^{x^3} + C$`, R`$2x^3e^{x^3} + C$`, R`$\frac{1}{3}e^{x^3} + C$`],
   res:R`$2e^{x^3} + C$.`},
  {ex:R`Graferne for $f(x) = x^2 - 2x$ og $g(x) = x + 4$ afgrænser et område $M$. **Bestem førstekoordinaterne til skæringspunkterne og beregn arealet af** $M$. (Answer with the area.)`,
   steps:[
     ["Intersections.", R`x^2 - 3x - 4 = 0 \iff x = -1 \vee x = 4`],
     [R`Between them $g$ is on top, e.g. at 0.`, R`\int_{-1}^{4} (4 + 3x - x^2)\,dx = \left[4x + \tfrac{3}{2}x^2 - \tfrac{1}{3}x^3\right]_{-1}^{4}`],
     ["Limits.", R`\left(16 + 24 - \tfrac{64}{3}\right) - \left(-4 + \tfrac{3}{2} + \tfrac{1}{3}\right) = \tfrac{56}{3} + \tfrac{13}{6} = \tfrac{125}{6}`]
   ],
   ans:[20.8333333333],
   res:R`$x = -1$ and $x = 4$; the area is $\frac{125}{6}$.`},
  {tool:"integral", ask:R`The region $M$ from the task. Check which graph is on top and compare the area.`,
   take:R`the line lies above the parabola between $-1$ and $4$, and the area is about 20,83, that is $\frac{125}{6}$.`,
   cfg:{typ:"medzi", en:true, f:"x + 4", g:"x^2 - 2*x", view:[-3, 10, 6, -2]}},
  {ex:R`Området under grafen for $f(x) = \frac{k}{\sqrt{x}}$, $k > 0$, mellem $x = 1$ og $x = e$ drejes $360^\circ$ om førsteaksen. Omdrejningslegemet har rumfanget $9\pi$. **Bestem** $k$.`,
   steps:[
     ["Volume formula.", R`V = \pi\int_1^e \frac{k^2}{x}\,dx = \pi k^2\left[\ln x\right]_1^e = \pi k^2`],
     ["Solve.", R`k^2 = 9 \iff k = 3`]
   ],
   ans:[3], res:R`$k = 3$ (since $k > 0$).`},
  {ex:R`Funktionen $f$ er løsning til $y' = 2x \cdot y - 5$, og grafen går gennem $P(1, 4)$. **Bestem en ligning for tangenten i** $P$.`,
   steps:[
     ["Slope from the equation.", R`y' = 2 \cdot 1 \cdot 4 - 5 = 3`],
     ["Tangent.", R`y = 3(x - 1) + 4 = 3x + 1`]
   ],
   opts:["$y = 3x + 1$", "$y = 3x + 4$", "$y = 8x - 4$", "$y = 3x - 11$"],
   res:"$y = 3x + 1$."},
  {ex:R`Vandmængden $V$ (målt i liter) i en tank opfylder $\frac{dV}{dt} = 30 - 0{,}5V$, hvor $t$ er tiden i minutter. **Bestem væksthastigheden, når der er 100 liter i tanken, og den mængde, som tanken nærmer sig i det lange løb.**`,
   steps:[
     [R`Put in $V = 100$.`, R`\frac{dV}{dt} = 30 - 50 = -20`],
     ["Equilibrium.", R`30 - 0{,}5V = 0 \iff V = 60`]
   ],
   ans:[-20, 60], ord:true,
   res:"−20 litres per minute (the volume falls); in the long run the tank approaches 60 litres."},
  {ex:R`Væksthastigheden for en population er proportional med produktet af populationens størrelse $N$ og $800 - N$. Proportionalitetskonstanten er 0,0004. **Opstil en differentialligning, der beskriver udviklingen.**`,
   steps:[["Rate of growth = constant · product.", R`N' = 0{,}0004 \cdot N \cdot (800 - N)`]],
   opts:[
     R`$N' = 0{,}0004\,N(800 - N)$`,
     R`$N = 0{,}0004\,N'(800 - N)$`,
     R`$N' = 0{,}0004\,N + (800 - N)$`,
     R`$N' = 800 - 0{,}0004\,N$`
   ],
   res:R`$N' = 0{,}0004\,N(800 - N)$, a logistic equation with the upper limit 800.`},
  {warn:R`„Bestem væksthastigheden, når …“ is answered by the differential equation itself. You do not need the solution, and finding it first wastes time.`}
],

"Vectors, space and triangles":[
  R`Geometry gives safe points in part 1, because every task type has a fixed first step. Say which vector you use and why.`,
  {cards:[
    {t:"Line from two points", d:"Direction vector between the points; turn it for a normal vector."},
    {t:"Plane from three points", d:"Two vectors in the plane, then the cross product."},
    {t:"Tangent, tangent plane", d:"The normal vector goes from the centre to the point of contact."},
    {t:"Area of a triangle", d:"Half the determinant in the plane, half the length of the cross product in space."}
  ]},
  {ex:R`En trekant $ABC$ har hjørnerne $A(1, 2)$, $B(5, 4)$ og $C(2, 6)$. **Bestem arealet af trekanten.**`,
   steps:[
     ["Vectors from A.", R`\overrightarrow{AB} = (4, 2) \qquad \overrightarrow{AC} = (1, 4)`],
     ["Half the determinant.", R`\frac{1}{2}|4 \cdot 4 - 2 \cdot 1| = \frac{14}{2} = 7`]
   ],
   ans:[7], res:"The area is 7."},
  {ex:R`Linjen $l$ har parameterfremstillingen $(x, y) = (1, 3) + t(2, -1)$, og linjen $m$ har ligningen $x - y = 4$. **Bestem koordinatsættet til skæringspunktet mellem** $l$ **og** $m$.`,
   steps:[
     [R`Put $l$ into the equation of $m$.`, R`(1 + 2t) - (3 - t) = 4 \iff 3t = 6 \iff t = 2`],
     ["Point.", R`(1 + 4,\ 3 - 2) = (5, 1)`]
   ],
   ans:[5, 1], ord:true, res:R`$(5, 1)$.`},
  {ex:R`**Bestem afstanden fra** $P(4, 1)$ **til linjen med ligningen** $3x + 4y + 9 = 0$.`,
   steps:[["Distance formula from the booklet.", R`\frac{|3 \cdot 4 + 4 \cdot 1 + 9|}{\sqrt{3^2 + 4^2}} = \frac{25}{5} = 5`]],
   ans:[5], res:"The distance is 5."},
  {ex:R`En plan indeholder punkterne $A(1, 0, 0)$, $B(0, 1, 0)$ og $C(1, 1, 2)$. **Bestem en ligning for planen.**`,
   steps:[
     ["Two vectors in the plane.", R`\overrightarrow{AB} = (-1, 1, 0) \qquad \overrightarrow{AC} = (0, 1, 2)`],
     ["Cross product.", R`(1 \cdot 2 - 0 \cdot 1,\ 0 \cdot 0 - (-1) \cdot 2,\ (-1) \cdot 1 - 1 \cdot 0) = (2, 2, -1)`],
     ["Plane through A.", R`2(x - 1) + 2y - z = 0 \iff 2x + 2y - z - 2 = 0`]
   ],
   opts:["$2x + 2y - z - 2 = 0$", "$2x - 2y - z - 2 = 0$", "$2x + 2y - z = 0$", "$2x + 2y + z - 2 = 0$"],
   res:"$2x + 2y - z - 2 = 0$. Check: B gives 0 + 2 − 0 − 2 = 0, C gives 2 + 2 − 2 − 2 = 0."},
  {ex:R`En linje går gennem $A(3, 1, 4)$ og $B(5, 2, 2)$. **Bestem det punkt, hvor linjen skærer** $xy$**-planen.**`,
   steps:[
     ["Parametric form.", R`(x, y, z) = (3, 1, 4) + t(2, 1, -2)`],
     [R`In the $xy$-plane $z = 0$.`, R`4 - 2t = 0 \iff t = 2`],
     ["Point.", R`(3 + 4,\ 1 + 2,\ 0) = (7, 3, 0)`]
   ],
   ans:[7, 3, 0], ord:true, res:R`$(7, 3, 0)$.`},
  {ex:R`**Bestem tallet** $t$**, så vektorerne** $\vec a = (t, 2, -1)$ **og** $\vec b = (3, t, 10)$ **er ortogonale.**`,
   steps:[["Dot product 0.", R`3t + 2t - 10 = 0 \iff t = 2`]],
   ans:[2], res:R`$t = 2$.`},
  {ex:R`I trekant $ABC$ er vinkel $C$ ret, $\cos A = 0{,}8$ og $|AC| = 12$. **Bestem længden af hypotenusen og af** $BC$.`,
   steps:[
     ["Cosine in a right triangle.", R`0{,}8 = \frac{12}{|AB|} \iff |AB| = 15`],
     ["Pythagoras.", R`|BC| = \sqrt{15^2 - 12^2} = \sqrt{81} = 9`]
   ],
   ans:[15, 9], ord:true, res:R`$|AB| = 15$ and $|BC| = 9$.`},
  {ex:R`I trekant $ABC$ er $|AB| = 7$, $|AC| = 10$ og arealet er 21. **Bestem** $\sin A$.`,
   steps:[["Area formula.", R`21 = \frac{1}{2} \cdot 7 \cdot 10 \cdot \sin A = 35\sin A \iff \sin A = 0{,}6`]],
   ans:[0.6], res:R`$\sin A = 0{,}6$. There are two such angles, one acute and one obtuse.`},
  {warn:R`Give a point as coordinates, „koordinatsættet“, and an equation as a full equation. "$t = 2$" is a step on the way, not the answer.`}
],

"Probability":[
  R`Only a few short tasks: counting, the table of a random variable, the binomial formulas and reading a normal curve. Exact fractions are fine.`,
  {def:"Formulas you use here", tex:R`P(A) = \frac{\text{favourable}}{\text{possible}} \qquad \mu = \sum x_i\,p_i \qquad \mu = \vd{n}\vb{p} \qquad \sigma = \sqrt{\vd{n}\vb{p}(1 - \vb{p})}`},
  {ex:R`En café har 4 slags brød, 6 slags fyld og 3 slags dressing. **Bestem antallet af sandwicher med ét brød, ét fyld og én dressing.**`,
   steps:[["Multiplication principle (multiplikationsprincippet).", R`4 \cdot 6 \cdot 3 = 72`]],
   ans:[72], res:"72 different sandwiches."},
  {ex:R`En stokastisk variabel $X$ har værdierne $-2$, $0$, $3$ og $5$ med sandsynlighederne 0,2; 0,3; $p$ og 0,1. **Bestem** $p$ **og middelværdien af** $X$.`,
   steps:[
     ["The probabilities add up to 1.", R`p = 1 - 0{,}2 - 0{,}3 - 0{,}1 = 0{,}4`],
     ["Mean.", R`\mu = -2 \cdot 0{,}2 + 0 \cdot 0{,}3 + 3 \cdot 0{,}4 + 5 \cdot 0{,}1 = 1{,}3`]
   ],
   ans:[0.4, 1.3], ord:true, res:R`$p = 0{,}4$ and $\mu = 1{,}3$.`},
  {ex:R`Fra en gruppe på 6 kvinder og 4 mænd udtrækkes tilfældigt 2 personer. **Bestem sandsynligheden for, at begge er kvinder.**`,
   steps:[
     ["Favourable and possible.", R`K(6, 2) = 15 \qquad K(10, 2) = 45`],
     ["Divide.", R`\frac{15}{45} = \frac{1}{3}`]
   ],
   ans:[0.33333333333], res:R`$\frac{1}{3}$.`},
  {ex:R`Figuren viser tæthedsfunktionen for en normalfordelt stokastisk variabel. Det farvede område har arealet ca. 0,95 og ligger symmetrisk om middelværdien. **Bestem middelværdien og spredningen.**`,
   fig:{tool:"rozdelenie", cfg:{typ:"normal", en:true, mu:L(20), sigma:L(3), a:L(14), b:L(26), hide:["mu", "sigma", "a", "b"], out:NO}},
   steps:[
     ["The top of the curve is halfway between the two limits.", R`\mu = \frac{14 + 26}{2} = 20`],
     [R`95 % lies within $2\sigma$ of the mean.`, R`2\sigma = 26 - 20 = 6 \iff \sigma = 3`]
   ],
   ans:[20, 3], ord:true, res:R`$\mu = 20$ and $\sigma = 3$.`},
  {warn:R`Drawing without putting back is counted with $K(n, r)$ (or by multiplying $\frac{6}{10} \cdot \frac{5}{9}$), not with the binomial formula: the draws are not independent.`}
]

  }
};
})();
