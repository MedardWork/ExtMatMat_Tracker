/* Practice for part 2 of the written exam: own tasks worded in Danish, solutions in English (Danish Matematik A) */
(() => {
const FOLLOW = [[0, 320], [1, 352], [2, 391], [3, 428], [4, 473], [5, 521]];

THEORY.c46 = {
  mins:80,
  brief:[
    R`Part 2 lasts 2 hours and all aids are allowed: CAS, notes, books, this theory saved offline. Internet rules are set by the school and the exam regulations.`,
    R`The tasks are longer and set in a context: a model, a solid, a path. Setting up is your job, computing is the program's.`,
    R`Write the equation or integral in mathematical notation, then the CAS result, then a sentence with units. A screenshot alone is not an answer.`,
    R`You need not explain why one regression model fits better than another, draw slope fields or solve differential equations numerically.`
  ],
  subs:{

"How part 2 works":[
  R`In part 2 the marks are for modelling and communication. The examiner must be able to repeat what you did, so write what you asked the program, not which buttons you pressed.`,
  {steps:[
    {t:"Set up", d:"Define the function or write the equation in ordinary notation: f(t) = 1000."},
    {t:"Compute", d:"Solve in CAS and copy the result with enough decimals."},
    {t:"Check", d:"Is the solution inside the domain? Is the size reasonable? CAS often returns extra solutions."},
    {t:"Conclude", d:"One sentence in words, with units and sensible rounding."}
  ]},
  {cards:[
    {t:"„Beregn“, „bestem ved beregning“", d:"A calculation, normally with a CAS command. Reading off a graph does not count."},
    {t:"„Benyt regression“", d:"The method is fixed: another way to the same formula loses points."},
    {t:"„Forklar betydningen“", d:"A sentence about the situation, with units and time."},
    {t:"„Gør rede for, at“", d:"The result is given; what counts is the argument leading to it."}
  ]},
  {ex:R`A model gives $f(t) = 600 \iff t = 7{,}84$, where $t$ is the number of years after 2015. Which conclusion is complete?`,
   steps:[["Say what happens, when, and with which unit; count from the right year.", R`2015 + 7{,}84 = 2022{,}84`]],
   opts:[
     "According to the model the population reaches 600 animals about 7,8 years after 2015, that is during 2022",
     "$t = 7{,}84$",
     "The population is 7,84 in 2015",
     "The population will be exactly 600 after 7,84"
   ],
   res:"“According to the model the population reaches 600 animals about 7,8 years after 2015, that is during 2022.”"},
  {warn:R`Check that CAS counts angles in **radians** before you touch a sine model, and that your list of data starts at the right year (0 for the first one, if the task says "years after …").`}
],

"Models and regression":[
  R`A table or an Excel file is given, the type of model is named, and you find the constants by regression. After that come two or three questions about the model.`,
  {ex:R`Tabellen viser antallet af medlemmer i en klub, hvor $x$ er antal år efter 2015: $(0;\ 320)$, $(1;\ 352)$, $(2;\ 391)$, $(3;\ 428)$, $(4;\ 473)$, $(5;\ 521)$. Udviklingen kan beskrives ved $f(x) = b \cdot a^x$. **Benyt regression til at bestemme** $a$ **og** $b$.`,
   steps:[
     ["Exponential regression on all six points.", R`f(x) = 320{,}1 \cdot 1{,}1025^x`]
   ],
   ans:[1.1024572, 320.0842], ord:true,
   res:R`$a \approx 1{,}1025$ and $b \approx 320{,}1$: the club had about 320 members in 2015 and grows by about 10,2 % per year.`},
  {tool:"regresia", ask:R`The data of the task with the fitted exponential model. Compare the constants with yours.`,
   take:R`the points lie close to the curve, and the tool finds the same $a$ and $b$. In the exam write the model and say that it was found by exponential regression.`,
   cfg:{model:"exp", en:true, data:FOLLOW}},
  {ex:R`**Benyt modellen** $f(x) = 320{,}1 \cdot 1{,}1025^x$ **til at bestemme, hvornår klubben får 1000 medlemmer. I 2023 havde klubben 655 medlemmer: bestem modellens relative afvigelse fra dette tal i procent.** (Answer with the number of years and the deviation of the real number from the model.)`,
   steps:[
     ["Solve with CAS.", R`320{,}1 \cdot 1{,}1025^x = 1000 \Rightarrow x \approx 11{,}7`],
     ["Model value for 2023.", R`f(8) = 320{,}1 \cdot 1{,}1025^8 \approx 698{,}7`],
     ["Relative deviation.", R`\frac{655 - 698{,}7}{698{,}7} \approx -0{,}063`]
   ],
   ans:[11.67, -6.26], ord:true,
   res:"After about 11,7 years, that is during 2026. In 2023 the real number was about 6,3 % below the model, so the growth has slowed and the forecast is probably too high."},
  {ex:R`Bremselængden for en bil kan beskrives ved en potensfunktion $B(v) = 0{,}0065 \cdot v^2$, hvor $v$ er farten i km/t og $B$ er længden i meter. **Hvor mange procent vokser bremselængden, når farten øges med 20 %?**`,
   steps:[
     ["Percent–percent growth.", R`1{,}20^2 = 1{,}44`],
     ["As a percentage.", R`1{,}44 - 1 = 44\,\%`]
   ],
   ans:[44], res:"By 44 %, whatever the speed is."},
  {ex:R`Temperaturen på et døgn kan beskrives ved $T(t) = 6{,}5\sin(0{,}26t - 1{,}9) + 12$, hvor $T$ måles i °C og $t$ er antal timer efter midnat, $0 \leq t \leq 24$. **Bestem temperaturen kl. 14, og bestem** $T'(9)$.`,
   steps:[
     ["Value, in radians.", R`T(14) = 6{,}5\sin(1{,}74) + 12 \approx 18{,}4`],
     ["Derivative.", R`T'(t) = 1{,}69\cos(0{,}26t - 1{,}9) \qquad T'(9) \approx 1{,}53`]
   ],
   ans:[18.407174662, 1.5290303], ord:true,
   res:"At 2 p.m. it is about 18,4 °C. At 9 a.m. the temperature is rising by about 1,5 °C per hour."},
  {ex:R`Samme model: **i hvor mange timer af døgnet er temperaturen over 15 °C?**`,
   steps:[
     ["Solve with CAS in [0; 24].", R`T(t) = 15 \Rightarrow t \approx 9{,}15 \vee t \approx 17{,}55`],
     ["Between them the graph lies above 15.", R`17{,}55 - 9{,}15 = 8{,}4`]
   ],
   ans:[8.392828], res:"In about 8,4 hours."},
  {warn:R`Use the unrounded constants from the regression when you calculate further, and round only the final result.`}
],

"Functions and optimisation":[
  R`Two typical parts: first show that a formula is right (without CAS, from a drawing), then find the best value with the derivative. The first part can be skipped if you are stuck; its result is given.`,
  {ex:R`En åben kasse med kvadratisk bund skal rumme 500 dm³. Bundens side kaldes $x$ (dm). **Gør rede for, at overfladearealet er** $S(x) = x^2 + \frac{2000}{x}$**, og bestem det** $x$**, der giver det mindste overfladeareal.**`,
   steps:[
     ["Height from the volume.", R`x^2 h = 500 \iff h = \frac{500}{x^2}`],
     ["Bottom and four sides.", R`S(x) = x^2 + 4x \cdot \frac{500}{x^2} = x^2 + \frac{2000}{x}`],
     ["Stationary point.", R`S'(x) = 2x - \frac{2000}{x^2} = 0 \iff x^3 = 1000 \iff x = 10`],
     ["Sign of the derivative on both sides: minimum.", R`S'(5) = -70 < 0 \qquad S'(20) = 35 > 0`]
   ],
   ans:[10], res:R`$x = 10$ dm. The box is then 5 dm high and needs $300\ \text{dm}^2$.`},
  {tool:"graf", kind:"uloha", ask:R`The graph of $S(x) = x^2 + \frac{2000}{x}$. Move $m$ to the $x$ that gives the least surface.`,
   hint:R`Solve $2x = \frac{2000}{x^2}$.`,
   take:R`at $x = 10$ the graph has its lowest point, $S(10) = 300$; a flatter or a taller box needs more material.`,
   goal:P => Math.abs(P.m - 10) < 1e-6,
   cfg:{view:[-2, 900, 26, -80], tick:[5, 100], free:true, aspect:"1.6", fns:[{f:"x^2 + 2000/x", dom:[2, 26], lhs:"y"}],
     params:{m:{v:4, min:3, max:20, step:.5, color:"b", note:"x"}}, show:[{drop:["m", "m^2 + 2000/m"], color:"b"}, {pt:["m", "m^2 + 2000/m"], color:"b"}]}},
  {ex:R`En funktion er givet ved $f(x) = x^2 - 8\ln x$, $x > 0$. **Bestem monotoniforholdene for** $f$ **og den mindste funktionsværdi.** (Answer with the $x$ of the minimum and the least value.)`,
   steps:[
     ["Derivative.", R`f'(x) = 2x - \frac{8}{x} = 0 \iff x^2 = 4 \iff x = 2`],
     [R`Only $x > 0$ counts. Signs.`, R`f'(1) = -6 < 0 \qquad f'(4) = 6 > 0`],
     ["Least value.", R`f(2) = 4 - 8\ln 2 \approx -1{,}55`]
   ],
   ans:[2, -1.5451774], ord:true,
   res:R`$f$ is decreasing in $]0;\ 2]$ and increasing in $[2;\ \infty[$; the least value is $4 - 8\ln 2 \approx -1{,}55$, for $x = 2$.`},
  {ex:R`**Bestem afstanden fra punktet** $P(4, 0)$ **til grafen for** $f(x) = \sqrt{x}$.`,
   steps:[
     [R`Distance from $P$ to a point $(x, \sqrt{x})$.`, R`D(x) = \sqrt{(x - 4)^2 + x}`],
     ["The distance is least where its square is least.", R`2(x - 4) + 1 = 0 \iff x = 3{,}5`],
     ["Distance.", R`D(3{,}5) = \sqrt{0{,}25 + 3{,}5} = \sqrt{3{,}75} \approx 1{,}94`]
   ],
   ans:[1.9364917], res:R`The distance is $\sqrt{3{,}75} \approx 1{,}94$.`},
  {ex:R`**Benyt Newtons metode med startværdien** $x_0 = 1{,}5$ **til at bestemme** $x_1$ **og** $x_2$ **for** $f(x) = x^3 + x - 5$.`,
   steps:[
     ["Derivative.", R`f'(x) = 3x^2 + 1`],
     ["First step.", R`x_1 = 1{,}5 - \frac{-0{,}125}{7{,}75} \approx 1{,}5161`],
     ["Second step.", R`x_2 \approx 1{,}5160`]
   ],
   ans:[1.51612903, 1.51598024], ord:true,
   res:R`$x_1 \approx 1{,}5161$ and $x_2 \approx 1{,}5160$; the zero is about 1,516.`},
  {warn:R`A stationary point is not yet a minimum. In part 2, too, you must argue: signs of the derivative, or a graph of the function over its whole domain with a sentence.`}
],

"Integrals and volumes":[
  R`Set up the integral by hand, let CAS evaluate it. Most marks are for the right limits and the right function under the integral sign.`,
  {ex:R`Graferne for $f(x) = 5 - x^2$ og $g(x) = e^{0{,}5x}$ afgrænser et område $M$. **Bestem arealet af** $M$.`,
   steps:[
     ["Intersections with CAS.", R`f(x) = g(x) \Rightarrow x \approx -2{,}159 \vee x \approx 1{,}649`],
     [R`$f$ is on top, e.g. at 0: $5 > 1$.`, R`\int_{-2{,}159}^{1{,}649} \left(5 - x^2 - e^{0{,}5x}\right)dx \approx 10{,}31`]
   ],
   ans:[10.3088279], res:"The area is about 10,31."},
  {ex:R`En funktion er givet ved $f(x) = 2\ln x$. Grafen, førsteaksen og linjen $x = k$, $k > 1$, afgrænser et område med arealet 10. **Bestem** $k$.`,
   steps:[
     ["The graph meets the axis at 1.", R`\ln x = 0 \iff x = 1`],
     ["Equation for k.", R`\int_1^k 2\ln x\,dx = 10`],
     ["CAS.", R`k \approx 5{,}57`]
   ],
   ans:[5.5723926], res:R`$k \approx 5{,}57$.`},
  {ex:R`En skål fremkommer ved at dreje området mellem graferne for $f(x) = 3\sqrt{x}$, $0 \leq x \leq 9$, og $g(x) = 3\sqrt{x - 1}$, $1 \leq x \leq 9$, omkring førsteaksen. Enheden er cm. **Bestem, hvor meget skålen kan rumme, og hvor meget materiale den består af.**`,
   steps:[
     ["Inside: the solid under g.", R`\pi\int_1^9 9(x - 1)\,dx = 288\pi \approx 904{,}8`],
     ["Outside: the solid under f.", R`\pi\int_0^9 9x\,dx = 364{,}5\pi`],
     ["Material: the difference.", R`364{,}5\pi - 288\pi = 76{,}5\pi \approx 240{,}3`]
   ],
   ans:[904.778684, 240.331838], ord:true,
   res:R`It holds about $905\ \text{cm}^3$ (0,9 litre) and consists of about $240\ \text{cm}^3$ of material.`},
  {tool:"integral", ask:R`The outside of the bowl as a solid of revolution. Move $b$ to see how the volume grows with the height.`,
   take:R`the full outer solid has the volume $364{,}5\pi \approx 1145$; what the bowl can hold is less, because the inner graph starts at $x = 1$.`,
   cfg:{typ:"rotacia", en:true, f:"3*sqrt(x)", a:{v:0, lock:true}, b:{v:9, min:1, max:9, step:.5}, view:[-1, 10, 11, -10]}},
  {ex:R`Under en epidemi kan antallet af nye smittede pr. dag beskrives ved $s(t) = 120t \cdot e^{-0{,}2t}$, hvor $t$ er antal dage efter udbruddet. **Bestem** $\int_0^{10} s(t)\,dt$ **og forklar, hvad tallet betyder.**`,
   steps:[
     ["CAS.", R`\int_0^{10} 120t \cdot e^{-0{,}2t}\,dt \approx 1782`],
     ["A rate per day, added up over days, gives a number of people.", ""]
   ],
   opts:[
     "About 1782: the number of people infected during the first 10 days",
     "About 1782: the number of new cases on day 10",
     "About 1782: how fast the epidemic grows on day 10",
     "About 162: the average number of new cases per day"
   ],
   res:"About 1782: according to the model that many people were infected during the first 10 days."},
  {warn:R`For the volume between two graphs subtract the **squares**: $\pi\int (f^2 - g^2)$. And check that both functions live on the same interval; here they do not, so two integrals are needed.`}
],

"Space and plane":[
  R`A solid or a path is placed in a coordinate system. Write down the points first, then the vectors, then the formula.`,
  {ex:R`En pyramide har grundfladen $A(0, 0, 0)$, $B(6, 0, 0)$, $C(6, 6, 0)$, $D(0, 6, 0)$ og toppunktet $T(3, 3, 4)$. **Bestem en ligning for den plan, der indeholder sidefladen** $ABT$**, og bestem vinklen mellem sidefladen og grundfladen.** (Answer with the angle.)`,
   steps:[
     ["Normal vector.", R`\overrightarrow{AB} \times \overrightarrow{AT} = (6, 0, 0) \times (3, 3, 4) = (0, -24, 18)`],
     [R`Shorter: $(0, -4, 3)$. Plane through $A$.`, R`-4y + 3z = 0`],
     [R`Angle with the base, normal vector $(0, 0, 1)$.`, R`\cos v = \frac{3}{\sqrt{16 + 9}} = 0{,}6 \Rightarrow v \approx 53{,}1^\circ`]
   ],
   ans:[53.13010235], res:R`The plane is $-4y + 3z = 0$, and the angle is about $53{,}1^\circ$. The figure shows that the angle inside the pyramid is the acute one.`},
  {ex:R`Samme pyramide. **Bestem afstanden fra** $D$ **til sidefladen** $ABT$ **og arealet af trekant** $ABT$.`,
   steps:[
     [R`Point–plane distance, $D(0, 6, 0)$.`, R`\frac{|-4 \cdot 6 + 3 \cdot 0|}{\sqrt{16 + 9}} = \frac{24}{5} = 4{,}8`],
     ["Half the length of the cross product.", R`\frac{1}{2}\sqrt{24^2 + 18^2} = \frac{1}{2} \cdot 30 = 15`]
   ],
   ans:[4.8, 15], ord:true, res:"The distance is 4,8 and the area is 15."},
  {ex:R`En drone starter i $(0, 0, 2)$ og flyver langs linjen $(x, y, z) = (0, 0, 2) + t(3, 4, 1)$ (enhed: meter, $t$ i sekunder). En lodret mur ligger i planen $x + y = 14$. **Bestem det punkt, hvor dronen rammer muren, og dronens fart.** (Answer with the time and the speed.)`,
   steps:[
     ["Line into the plane.", R`3t + 4t = 14 \iff t = 2`],
     ["Point.", R`(6, 8, 4)`],
     ["Speed: length of the direction vector.", R`\sqrt{3^2 + 4^2 + 1^2} = \sqrt{26} \approx 5{,}10`]
   ],
   ans:[2, 5.0990195], ord:true, res:R`It hits the wall after 2 seconds, in $(6, 8, 4)$; its speed is about 5,1 m/s.`},
  {tool:"vektory3d", ask:R`A line and a plane in space. Turn the view and follow the point with $t$ to the intersection.`,
   take:R`the intersection is the one value of $t$ that satisfies the equation of the plane; everything else about the point follows from that $t$.`,
   cfg:{typ:"priamka", en:true, on:{rovina:true}, toggles:[], free:["t", "otoc", "sklon"], hide:["P1", "P2", "P3", "r1", "r2", "r3", "n1", "n2", "n3", "S1", "S2", "S3"]}},
  {ex:R`**Bestem de punkter på førsteaksen, der har afstanden 5 til linjen** $3x + 4y - 10 = 0$. (Answer with the two $x$-coordinates.)`,
   steps:[
     [R`A point on the axis is $(x, 0)$.`, R`\frac{|3x - 10|}{5} = 5 \iff |3x - 10| = 25`],
     ["Two cases.", R`x = \frac{35}{3} \vee x = -5`]
   ],
   ans:[11.6666666667, -5], res:R`$\left(\frac{35}{3}, 0\right)$ and $(-5, 0)$.`},
  {warn:R`An angle of a solid can be the acute or the obtuse one. The formula with the absolute value always gives the acute angle: look at the figure and write which one you mean.`}
],

"Differential equations and probability":[
  R`CAS solves the equation; you say which solution you need, what its constants mean and what the model predicts. In probability tasks the first line is always the distribution with its parameters.`,
  {ex:R`Antallet af fugle $N$ (målt i tusinder) i et område opfylder $N' = (0{,}08 - 0{,}004t) \cdot N$, hvor $t$ er antal år efter 2010. I 2010 var der 5 tusinde fugle. **Bestem en forskrift for** $N$**, og bestem det år, hvor der er flest fugle.** (Answer with $t$ and the largest number in thousands.)`,
   steps:[
     ["Solve in CAS with the condition N(0) = 5.", R`N(t) = 5e^{0{,}08t - 0{,}002t^2}`],
     [R`$N' = 0$ when the bracket is 0, since $N > 0$; before that $N' > 0$, after it $N' < 0$.`, R`0{,}08 - 0{,}004t = 0 \iff t = 20`],
     ["Largest number.", R`N(20) = 5e^{0{,}8} \approx 11{,}1`]
   ],
   ans:[20, 11.1277046], ord:true,
   res:R`$N(t) = 5e^{0{,}08t - 0{,}002t^2}$; most birds in 2030, about 11,1 thousand.`},
  {ex:R`En bestand af hjorte opfylder $y' = 0{,}0005\,y\,(900 - y)$ med $y(0) = 50$, $t$ i år. **Bestem væksthastigheden, når der er 600 hjorte, og bestem, hvornår der er 600 hjorte.**`,
   steps:[
     ["Rate directly from the equation.", R`0{,}0005 \cdot 600 \cdot 300 = 90`],
     ["Solution.", R`y(t) = \frac{900}{1 + 17e^{-0{,}45t}}`],
     ["CAS.", R`y(t) = 600 \Rightarrow t \approx 7{,}84`]
   ],
   ans:[90, 7.8363567], ord:true,
   res:"The population grows by 90 deer per year at that moment, after about 7,8 years."},
  {tool:"smerpole", ask:R`The logistic field $y' = 0{,}3\,y\,(4 - y)$ has the same shape as the deer model. Drag $A$ and compare a start near 0 with a start above the limit.`,
   take:R`all solutions with a positive start approach the upper limit; those that start above it fall towards it.`,
   cfg:{f:"a*y*(M - y)", en:true, params:{a:{v:.3, min:0, max:1, step:.1, lock:true}, M:{v:4, min:0, max:6, step:1, lock:true}}, start:[0, .5], view:[-1, 6, 9, -1]}},
  {ex:R`I en by har 12 % af indbyggerne en elcykel. Der udtages en tilfældig stikprøve på 300 personer, og $X$ er antallet med elcykel. **Bestem** $P(X \geq 45)$ **og det mest sandsynlige antal.**`,
   steps:[
     ["Distribution.", R`X \sim b(300;\ 0{,}12)`],
     ["Complement.", R`P(X \geq 45) = 1 - P(X \leq 44) \approx 0{,}069`],
     ["The mean is a whole number, so it is also the most likely value.", R`300 \cdot 0{,}12 = 36`]
   ],
   ans:[0.0687661763, 36], ord:true,
   res:"About 6,9 %; the most likely number is 36."},
  {ex:R`3 % af en fabriks skruer er defekte. **Hvor mange skruer skal man mindst udtage, for at sandsynligheden for mindst én defekt er over 99 %?**`,
   steps:[
     ["At least one = not none.", R`1 - 0{,}97^n > 0{,}99 \iff 0{,}97^n < 0{,}01`],
     ["Solve.", R`n > \frac{\ln 0{,}01}{\ln 0{,}97} \approx 151{,}2`]
   ],
   ans:[152], exact:true, res:"At least 152 screws."},
  {ex:R`Vægten af en pakke mel er normalfordelt med middelværdi 502 g og spredning 4 g. **Bestem sandsynligheden for, at en pakke vejer under 495 g, og bestem den vægt, som 95 % af pakkerne vejer mere end.**`,
   steps:[
     ["CAS, normal distribution.", R`P(X < 495) \approx 0{,}040`],
     ["The value with 5 % below it.", R`P(X \leq x) = 0{,}05 \Rightarrow x \approx 495{,}4`]
   ],
   ans:[0.0400591569, 495.420584], ord:true,
   res:"About 4,0 % of the packs weigh less than 495 g; 95 % weigh more than about 495,4 g."},
  {warn:R`"More than 44", "at least 45" and "over 45" are different events. Write the event with $X$ and an inequality sign before you open the program.`}
]

  }
};
})();
