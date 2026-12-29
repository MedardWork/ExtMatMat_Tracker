/* Estimating p, binomial hypothesis test (Danish Matematik A) */
(() => {
const L = v => ({v, lock:true});
const Rz = st => st.h && st.h.roz;

THEORY.c30 = {
  mins:25,
  brief:[
    R`Estimate of $p$ from a sample: $\hat p = \frac{x}{n}$, the share of successes among the $n$ asked.`,
    R`Null hypothesis $H_0$: a claimed value of $p$ (the coin is fair: $p = 0{,}5$). The test asks whether the data contradict it.`,
    R`Significance level $\alpha$ (often 5 %): the risk we accept of rejecting a true $H_0$.`,
    R`$p$-value: the probability, if $H_0$ is true, of a result at least as extreme as the observed one.`,
    R`$p$-value $\leq \alpha$: reject $H_0$. Otherwise we cannot reject it (which does not prove it true).`
  ],
  subs:{

"Estimating p":[
  R`Often $p$ is simply unknown: the share of all voters who support a party, how often a machine makes a faulty part. We ask $n$ randomly chosen ones; if $x$ of them have the property, the natural **estimate** of the basic probability $p$ is the share in the sample. A test (below) then asks whether a claimed $p$ fits the data.`,
  {def:"Estimate of the basic probability", tex:R`\hat p = \frac{\va{x}}{\vd{n}} \qquad X \sim b(\vd{n}, p):\ E(X) = np \qquad \sigma(X) = \sqrt{np(1 - p)}`,
   note:"p̂ is a result of one sample: another sample gives a slightly different p̂. The larger n, the closer p̂ usually lies to p."},
  {tool:"rozdelenie", ask:R`$X \sim b(n;\ 0{,}3)$, the number of successes in a sample of $n$. The coloured bars are the counts with a share between 0,2 and 0,4 (for $n = 10$: 2 to 4). Set $n = 20$ with 4 to 8, then $n = 40$ with 8 to 16.`,
   take:R`the chance that the estimate lands within 0,1 of the true $p = 0{,}3$ grows with the sample: about 70 % for $n = 10$, 78 % for $n = 20$ and 88 % for $n = 40$.`,
   cfg:{typ:"binom", en:true, n:{v:10, min:10, max:40, step:10}, p:L(.3), a:{v:2}, b:{v:4}}},
  {ex:R`In a poll, 132 of 400 asked will vote for party A. Estimate the share $p$ of A-voters, and how many A-voters you expect among 50 people.`,
   steps:[
     ["Estimate.", R`\hat p = \frac{132}{400} = 0{,}33`],
     ["Expected number among 50.", R`E(X) = 50 \cdot 0{,}33 = 16{,}5`]
   ],
   ans:[0.33, 16.5], ord:true,
   res:"p̂ = 0,33; about 16,5 A-voters among 50."},
  {ex:R`A quality check finds 6 faulty parts in a sample of 200. Estimate $p$ and use the estimate to find the probability that a box of 20 parts holds at least one faulty part.`,
   steps:[
     ["Estimate.", R`\hat p = \frac{6}{200} = 0{,}03`],
     ["None faulty in 20.", R`P(X = 0) = 0{,}97^{20} \approx 0{,}544`],
     ["At least one.", R`P(X \geq 1) = 1 - 0{,}97^{20} \approx 0{,}456`]
   ],
   ans:[0.03, 0.456205657], ord:true,
   res:"p̂ = 0,03; P(at least one faulty) ≈ 0,456."},
  {ex:R`A drawing pin is dropped 20 times and lands point up 13 times. Estimate $p$. Do the data show, at the 5 % level, that $p \neq 0{,}5$?`,
   steps:[
     ["Estimate.", R`\hat p = \frac{13}{20} = 0{,}65`],
     ["Right tail under p = 0,5.", R`P(X \geq 13) \approx 0{,}132`],
     ["Two-sided p-value.", R`p\text{-value} = 2 \cdot P(X \geq 13) \approx 0{,}263 > 0{,}05`]
   ],
   opts:[
     R`$\hat p = 0{,}65$, but the data do not show that $p \neq 0{,}5$`,
     R`$\hat p = 0{,}65$, so $p \neq 0{,}5$ is shown at the 5 % level`,
     R`$\hat p = 0{,}35$, and $p \neq 0{,}5$ is shown at the 5 % level`
   ],
   res:"p̂ = 0,65, but the p-value 0,263 is above 5 %: 20 drops are too few to show that p ≠ 0,5."},
  {tool:"rozdelenie", kind:"uloha", ask:R`$n = 40$, $p = 0{,}3$. Set the range so that the coloured bars are exactly the counts whose share $\frac{X}{40}$ lies between 0,2 and 0,4.`,
   hint:"0,2 · 40 and 0,4 · 40.",
   goal:P => P.a === 8 && P.b === 16,
   cfg:{typ:"binom", en:true, n:L(40), p:L(.3), a:{v:5}, b:{v:10}}},
  {warn:R`$\hat p$ is an estimate, not the true $p$: write "we estimate $p \approx 0{,}33$", not "$p = 0{,}33$". And the share is out of those **asked** ($n$), not out of the whole population.`}
],

"Null hypothesis and significance level":[
  R`A coin gives 15 heads in 20 tosses. Is it unfair, or was it chance? A **hypothesis test** starts from the **null hypothesis** $H_0$ (the coin is fair, $p = 0{,}5$) and asks how surprising the data would be if $H_0$ were true. The **alternative hypothesis** says in which direction we look: $p \neq 0{,}5$ (two-sided), $p > 0{,}5$ or $p < 0{,}5$ (one-sided).`,
  {def:"Test of p", tex:R`H_0:\ p = p_0 \qquad X \sim b(n, p_0) \text{ if } H_0 \text{ is true} \qquad \text{critical region: the most extreme values, total probability} \leq \alpha`,
   note:"Two-sided: α/2 in each tail. One-sided: all of α in the tail of the alternative."},
  {steps:[
    {t:"Hypotheses", d:"State H₀: p = p₀ and the alternative (≠, > or <)."},
    {t:"Model", d:"If H₀ holds, X ~ b(n, p₀). Choose α."},
    {t:"Critical region", d:"The values of X so extreme that, together, they have probability at most α under H₀."},
    {t:"Decide", d:"If the observed x is in the critical region, reject H₀."}
  ]},
  {tool:"rozdelenie", ask:R`$n = 20$, $H_0: p = 0{,}5$, two-sided, $\alpha = 5\,\%$. The red bars are the critical region. Change $\alpha$ and $n$.`,
   take:R`with $\alpha = 5\,\%$ the critical region is $X \leq 5$ or $X \geq 15$. A smaller $\alpha$ makes the region smaller: stronger evidence is needed.`,
   cfg:{typ:"test", en:true}},
  {ex:R`A firm claims that 30 % of its customers buy again. A competitor thinks it is more. Out of 40 customers, 18 buy again. Set up the test at the 5 % level and find the critical region.`,
   steps:[
     ["Hypotheses (one-sided, right).", R`H_0:\ p = 0{,}3 \qquad H_1:\ p > 0{,}3`],
     ["Model under H₀.", R`X \sim b(40;\ 0{,}3)`],
     ["Right tail (CAS).", R`P(X \geq 17) \approx 0{,}063 > 0{,}05,\quad P(X \geq 18) \approx 0{,}032 \leq 0{,}05`],
     ["Critical region and decision.", R`X \geq 18;\quad x = 18 \text{ lies in it}`]
   ],
   opts:[
     "Reject $H_0$: the data support more than 30 %",
     "Do not reject $H_0$: the data do not show more than 30 %"
   ],
   res:R`Reject $H_0$ at the 5 % level: the data support more than 30 %.`},
  {tool:"rozdelenie", kind:"uloha", ask:R`The customer test: $n = 40$, $p_0 = 0{,}3$, right-sided, $\alpha = 5\,\%$. Set the observed count $x$ to the smallest value that leads to rejection.`,
   hint:"The smallest value of the critical region: P(X ≥ x) ≤ 0,05.",
   goal:P => P.x === 18,
   cfg:{typ:"test", en:true, n:L(40), p:L(.3), alfa:L(.05), x:{v:12}, strana:"prava"}},
  {tip:"Estimating $p$ and the binomial test are not in the written Matematik A exam; they belong to the oral one. The curriculum asks for the **two-sided** test. Binomial probabilities themselves ([[c27]]) are in the written exam.", label:"What the exam asks"},
  {warn:R`The hypotheses are about the population ($p$), not about the sample. "$H_0$: 18 out of 40 buy again" is not a hypothesis; "$H_0$: $p = 0{,}3$" is.`}
],

"p-value and conclusion":[
  R`Instead of the critical region, one can compute the **$p$-value**: the probability under $H_0$ of getting the observed result or something even more extreme (in the direction of the alternative; in both directions for a two-sided test). A small $p$-value means the data are unlikely under $H_0$.`,
  {def:"Decision with the p-value", tex:R`p\text{-value} \leq \alpha:\ \text{reject } H_0 \qquad p\text{-value} > \alpha:\ \text{do not reject } H_0`},
  {ex:R`20 tosses give 15 heads. Test $H_0: p = 0{,}5$ against $p \neq 0{,}5$ at the 5 % level.`,
   steps:[
     ["Right tail under H₀.", R`P(X \geq 15) \approx 0{,}0207`],
     ["Two-sided: double it.", R`p\text{-value} \approx 0{,}041`],
     ["Compare.", R`0{,}041 \leq 0{,}05`]
   ],
   opts:[
     "Reject $H_0$ at the 5 % level",
     "Do not reject $H_0$ at the 5 % level"
   ],
   res:"Reject H₀ at the 5 % level: the coin is probably not fair. (At the 1 % level we would not reject it.)"},
  {tool:"rozdelenie", ask:R`The coin: $n = 20$, $x = 15$, two-sided. Change $x$ and watch the $p$-value and the decision.`,
   take:R`$x = 15$ gives $p \approx 0{,}041$ (reject); $x = 14$ gives about $0{,}115$ (do not reject). The border is the edge of the critical region.`,
   cfg:{typ:"test", en:true, n:L(20), p:L(.5)}},
  {ex:R`In the customer test ($n = 40$, $p_0 = 0{,}3$, right-sided) we observed 18. Find the $p$-value and conclude at the 5 % and at the 1 % level.`,
   steps:[
     ["p-value.", R`P(X \geq 18) \approx 0{,}032`],
     ["5 % level.", R`0{,}032 \leq 0{,}05:\ \text{reject}`],
     ["1 % level.", R`0{,}032 > 0{,}01:\ \text{do not reject}`]
   ],
   opts:[
     "Significant at 5 %, not at 1 %",
     "Significant at 5 % and at 1 %",
     "Not significant at 5 %",
     "Significant at 1 %, not at 5 %"
   ],
   res:"Significant at 5 %, not at 1 %. Always say at which level."},
  {warn:R`"Not rejected" does not mean "proved true": maybe the sample was too small to show a difference. Write the conclusion in words about the situation, e.g. "the data do not show that the coin is unfair".`}
]

  }
};
})();
