/* Mathematics in history, matematikhistoriske perspektiver (Danish Matematik A, supplementary material) */
(() => {
const L = v => ({v, lock:true});
const PLANETS = [[0.387, 0.241], [0.723, 0.615], [1, 1], [1.524, 1.881], [5.203, 11.862], [9.537, 29.457]];

THEORY.c44 = {
  mins:20,
  brief:[
    R`The curriculum asks for historical perspectives as part of the supplementary material (at least 10 % of the teaching).`,
    R`Calculus: Archimedes' areas, Fermat's tangents, Newton and Leibniz (1660s–1680s), Cauchy and Weierstrass made limits exact (1800s).`,
    R`Probability and statistics: Pascal and Fermat (1654), Bernoulli (1713), de Moivre and Gauss (the normal curve), Fisher (tests, 1925).`,
    R`At the oral exam, one short and accurate perspective linked to your topic is worth more than a long story.`
  ],
  subs:{

"How calculus came about":[
  R`The ideas of calculus are much older than the word. Greek mathematicians found areas by filling a figure with ever smaller pieces; in the 1600s tangents and maxima were studied for physics and optics; Newton and Leibniz then saw that finding tangents and finding areas are inverse problems. Exact definitions of limits came only 150 years later.`,
  {steps:[
    {t:"c. 250 BC: Archimedes", d:"The area of a parabolic segment is 4/3 of the inscribed triangle, by filling it with ever smaller triangles."},
    {t:"1636: Fermat", d:"A method for maxima and tangents: compare f(x) and f(x + e) and let e vanish, the idea behind the difference quotient."},
    {t:"1665–1666: Newton", d:"“Fluxions”: rates of change of moving quantities, used for motion and gravity (published much later)."},
    {t:"1684–1686: Leibniz", d:"Publishes the differential and integral calculus with the notation dy/dx and ∫ (a long S for summa), still used today."},
    {t:"1700s: Euler", d:"Writes calculus with functions: the notation f(x) and e, and in 1768 the step method for differential equations now called Euler's method."},
    {t:"1821 and later: Cauchy, Weierstrass", d:"Exact definitions of limit and continuity: the foundation that c1 starts from."}
  ]},
  {ex:R`Archimedes' result for the parabola $y = 1 - x^2$ above the $x$-axis. Find the area of the triangle with vertices $[-1;\ 0]$, $[1;\ 0]$, $[0;\ 1]$, and the area of the parabolic segment by integration. Is the ratio $\frac{4}{3}$?`,
   steps:[
     ["Triangle: base 2, height 1.", R`T = \frac{1}{2} \cdot 2 \cdot 1 = 1`],
     ["Segment.", R`\int_{-1}^{1} (1 - x^2)\,dx = \left[x - \frac{x^3}{3}\right]_{-1}^{1} = \frac{2}{3} + \frac{2}{3} = \frac{4}{3}`],
     ["Archimedes' way: each new layer of triangles has 1/4 of the area of the previous one.", R`1 + \frac{1}{4} + \frac{1}{16} + \cdots = \frac{1}{1 - \frac{1}{4}} = \frac{4}{3}`]
   ],
   ans:[1, 1.33333333], ord:true,
   res:"Triangle 1, segment 4/3: the ratio is 4/3, as Archimedes found without integrals."},
  {tool:"integral", ask:R`The idea of Archimedes and Leibniz: fill the area under $y = x^2$ on $[0, 1]$ with rectangles. Add rectangles.`,
   take:R`the sum of the rectangles approaches $\frac{1}{3}$. Leibniz's sign $\int$ is a stretched S: the integral is the limit of such sums.`,
   cfg:{typ:"sucty", en:true, f:"x^2", a:L(0), b:L(1), n:{v:4, min:2, max:40, step:2}, view:[-.2, 1.2, 1.2, -.2]}},
  {warn:R`The priority dispute between Newton and Leibniz is a famous story, but both found calculus independently. Do not say that one "copied" the other; say that Newton came first and Leibniz published first.`}
],

"Probability and statistics through history":[
  R`Probability began with games of chance. In 1654 Pascal and Fermat solved, in letters, how to split the stake of a game that is stopped early. Later came the law of large numbers, the normal curve as an approximation of the binomial distribution, least squares for fitting models, and in the 1900s the hypothesis test with a 5 % level.`,
  {steps:[
    {t:"1654: Pascal and Fermat", d:"The problem of points: split the stake by each player's probability of winning."},
    {t:"1713: Jacob Bernoulli", d:"Ars Conjectandi: the law of large numbers, the share of successes approaches p."},
    {t:"1733: de Moivre", d:"The bell-shaped curve as an approximation of the binomial distribution for large n."},
    {t:"1805–1809: Legendre and Gauss", d:"Least squares, the method behind regression, and the normal distribution of measurement errors."},
    {t:"1925: Fisher", d:"Statistical Methods for Research Workers: significance tests, and 5 % as a convenient level."}
  ]},
  {ex:R`Pascal's example (1654): two players stake 32 pistoles each, the first to win 3 fair rounds takes all 64. The game stops when A has won 2 rounds and B 1. How should the 64 pistoles be split?`,
   steps:[
     ["B must win the next two rounds.", R`P(B) = \frac{1}{2} \cdot \frac{1}{2} = \frac{1}{4}`],
     ["Otherwise A wins.", R`P(A) = 1 - \frac{1}{4} = \frac{3}{4}`],
     ["Split by these probabilities.", R`A:\ \frac{3}{4} \cdot 64 = 48 \qquad B:\ \frac{1}{4} \cdot 64 = 16`]
   ],
   ans:[48, 16], ord:true,
   res:"A gets 48 pistoles, B gets 16."},
  {ex:R`Fisher's "lady tasting tea" (1935): of 8 cups, 4 had the milk poured first. She must pick those 4. In how many ways can 4 of 8 cups be chosen, and what is the probability of picking all 4 right by pure guessing?`,
   steps:[
     ["Number of choices.", R`K(8, 4) = \frac{8!}{4! \cdot 4!} = 70`],
     ["Only one choice is right.", R`P = \frac{1}{70} \approx 0{,}014`]
   ],
   ans:[70, 0.0142857], ord:true,
   res:"70 choices; P ≈ 0,014, below 5 %: all four right would be significant."},
  {tool:"rozdelenie", ask:R`de Moivre's discovery: the binomial distribution $b(n;\ 0{,}5)$ with the normal curve laid over. Increase $n$.`,
   take:R`for large $n$ the bars follow the bell curve with $\mu = np$ and $\sigma = \sqrt{np(1 - p)}$: the normal distribution was first found this way.`,
   cfg:{typ:"binom", en:true, n:{v:10, min:5, max:40, step:5}, p:L(.5), a:L(0), b:L(0), hide:["a", "b"], on:{normal:true}}},
  {warn:R`5 % is a convention (Fisher called it convenient), not a law of nature. Always state which level you use.`}
],

"Danish mathematicians":[
  R`Several people from Denmark gave mathematics ideas that appear in Matematik A. A short Danish example is a good opening for a historical perspective at the oral exam.`,
  {cards:[
    {t:"Tycho Brahe (1546–1601)", d:"Measured the planets at Uraniborg on Hven with record precision. Kepler used these data to find his laws of planetary motion."},
    {t:"Ole Rømer (1644–1710)", d:"In 1676 showed from the eclipses of Jupiter's moon Io that light has a finite speed: a model checked against data."},
    {t:"Caspar Wessel (1745–1818)", d:"A surveyor; his 1797 paper to the Royal Danish Academy described directed segments, added and multiplied: an early idea of vectors."},
    {t:"Julius Petersen (1839–1910)", d:"A founder of graph theory (networks of points and lines); the Petersen graph carries his name."},
    {t:"A. K. Erlang (1878–1929)", d:"Worked for the Copenhagen Telephone Company and used probability to model telephone calls (1909); the unit of traffic is the erlang."}
  ]},
  {ex:R`From Tycho Brahe's data Kepler found that the orbital period $T$ (in years) and the distance $a$ from the Sun (in astronomical units) satisfy $T = a^{1{,}5}$, a power model ([[c32]]). Uranus, found in 1781, has $a = 19{,}19$. Find its period.`,
   steps:[
     ["Insert a = 19,19.", R`T = 19{,}19^{1{,}5} \approx 84{,}1\ \text{years}`]
   ],
   ans:[84.0644667],
   res:"About 84 years, which matches the observed period of Uranus."},
  {tool:"regresia", ask:R`The six planets known to Kepler: distance $a$ (AU) and period $T$ (years), with a power regression.`,
   take:R`the fit is $T \approx 1{,}00 \cdot a^{1{,}50}$ with $r^2 \approx 1$: Kepler's third law, $T^2 = a^3$, found in measured data.`,
   cfg:{model:"pot", en:true, data:PLANETS, drag:false}}
],

"History at the oral exam":[
  R`At the oral exam you can add a historical perspective to your topic: who needed the idea, which problem it solved, and how it was written then. Keep it short, accurate and linked to the mathematics you present.`,
  {steps:[
    {t:"Pick", d:"One person or event that belongs to your topic (Archimedes for integrals, Pascal for probability, Verhulst for logistic growth)."},
    {t:"Problem", d:"Say which problem they wanted to solve, in one or two sentences."},
    {t:"Link", d:"Show where the idea is in today's mathematics: a formula, a notation, a method."},
    {t:"Check", d:"Use only dates and facts you are sure of: from your textbook or the teacher's material."}
  ]},
  {ex:R`You present logistic growth $y' = a \cdot y \cdot (M - y)$ ([[c14]]). Which historical perspective fits best?`,
   steps:[
     ["Find the topic's history.", R`\text{Malthus (1798): exponential growth} \to \text{Verhulst (1838): growth with a limit } M`]
   ],
   opts:[
     "Verhulst (1838) added a limit M to Malthus's exponential population growth",
     "Pascal and Fermat (1654) split the stake of an interrupted game",
     "Archimedes found the area of a parabolic segment",
     "Wessel (1797) described directed segments"
   ],
   res:"Verhulst's logistic model (1838), as an answer to Malthus's exponential growth (1798)."},
  {warn:R`History supports the mathematics, it does not replace it: at most a minute of your presentation. A wrong date or a made-up story costs more than no history at all.`}
]

  }
};
})();
