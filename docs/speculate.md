# Speculate: credences over the complexity landscape

A design note for the future "Speculate" page. Nothing here is implemented yet.

Labels used below: **[verified]** means I checked it against a source or ran it on the data (on 11 Dec 2026); **[proposal]** means a design choice for you to accept or reject; **[unverified]** means I couldn't confirm it.

## 1. The problem

The page should let people say things like "I'm 97% sure P ≠ NP". Classical probability can't express that. It requires every logical truth to have probability 1. Whether P = NP is a mathematical fact, so it must get probability 0 or 1. We just don't know which. A reasoner who did know would be *logically omniscient*. The README lists this as a TODO ("fix problem of logical omniscience").

## 2. The fix: probability over worlds consistent with what's been proved

**[proposal]** Instead of "all logically possible states", use "all states not ruled out by the theorems in our data".

- A **world** says, for each pair of classes (A, B) whose relation isn't already settled, either A ⊆ B or A ⊄ B.
- A world must be **consistent with the data**. That means it must contain every known inclusion and equality, be closed under transitivity, contain none of the known separations (the `strictness` notes, e.g. EXP ⊄ P), and be closed under every conditional in `relations.conditionals` (e.g. if a world has NP ⊆ P, it must also have PH ⊆ P).
- A credence is a probability distribution over these worlds. The probability of a statement is the total weight of the worlds where it holds.

So the only statements forced to probability 1 are the ones *derivable from the data*. P ≠ NP isn't derivable, so it can take any value. Adding a theorem to the JSON removes worlds. If someone proves P ≠ NP and we add it as a separation, every world with NP ⊆ P disappears and the credence becomes 1 automatically.

This is the idea of Ian Hacking, "Slightly more realistic personal probability", *Philosophy of Science* 34(4), 311–325, 1967, doi:10.1086/288169 **[verified]**. He suggested requiring coherence only with respect to what the agent has actually proved, not with respect to all logical truths. Here, "what has been proved" is literally the JSON file. Garrabrant, Benson-Tilsen, Critch, Soares and Taylor, "Logical Induction", arXiv:1609.03543, 2016 **[verified]**, is a much more sophisticated approach. It gives a market-based algorithm whose beliefs about all mathematical sentences become coherent over time. That's far more than we need.

**Implementation note [verified on the code, proposal for use].** All our theorems have the form "these inclusions imply that inclusion" or "this inclusion is false", so the theory is a Horn theory. That makes consistency easy to check. A partial assignment (some pairs ⊆, some ⊄) can be extended to a full world iff the closure of its ⊆ pairs, under transitivity and the conditionals, contains none of its ⊄ pairs and no known separation. `deriveInclusions` plus `contradictions` in `src/relations.js` already compute exactly this. So the existing code is the consistency oracle.

## 3. Additivity needs exclusivity, not independence

The worry was that adding probabilities assumes independence. It doesn't. The additivity axiom says Pr(X or Y) = Pr(X) + Pr(Y) **when X and Y are mutually exclusive**, and only then. Independence (Pr(X and Y) = Pr(X)·Pr(Y)) is a different property, and coherence never requires it.

In our setting, exclusivity is itself derived from the data: X and Y are exclusive iff no consistent world makes both true.

- **P = NP and NP ≠ coNP are exclusive.** The data contains the conditional NP ⊆ P ⇒ coNP ⊆ P (Arora–Barak ch. 2). With the known inclusions P ⊆ NP and P ⊆ coNP, transitivity gives coNP ⊆ P ⊆ NP and NP ⊆ P ⊆ coNP, i.e. NP = coNP. **[verified]**: this follows from the data as it stands, so nothing needs adding. (Since P ⊆ NP is known, "P = NP" is the same as NP ⊆ P, and "P ≠ NP" is NP ⊄ P.)
- **So coherence forces Pr(NP = coNP) ≥ Pr(P = NP).** Every world with P = NP also has NP = coNP. The NP = coNP worlds therefore include the P = NP worlds, and their total weight can't be smaller.

Independence never enters. It would only matter if we wanted to fill in a full joint distribution from a few marginals. That's a modelling choice (see max entropy, §5), not a rule of probability.

## 4. Valid credences and ranges

**[proposal]** The user types credences for a few statements, e.g. Pr(P ≠ NP) = 0.97.

- **Coherence check.** The inputs are coherent iff some distribution over consistent worlds reproduces them. There is one unknown p_w ≥ 0 per world, with Σ p_w = 1, and one linear equation per input: Σ{p_w : w ⊨ statement} = credence. That's a linear-programming feasibility problem. Ranges as inputs ("between 0.9 and 0.99") are just inequalities.
- **Ranges for everything else.** For any other statement S, the coherent values of Pr(S) form an interval [min, max]. Two LPs find the ends: minimise and maximise Σ{p_w : w ⊨ S} subject to the same constraints.
- **UI.** Show each unentered statement with its allowed range, e.g. as a shaded bar. A user who tries to enter a value outside it gets told which theorem forbids it.

### Worked example

Take three statements: **a** = P = NP, **b** = NP = coNP, **c** = P = PSPACE. The data forces c ⇒ a (NP ⊆ PSPACE, so PSPACE ⊆ P gives NP ⊆ P) and a ⇒ b (§3). Only four combinations survive:

| world | P = NP | NP = coNP | P = PSPACE |
|---|---|---|---|
| w1 | ✗ | ✗ | ✗ |
| w2 | ✗ | ✓ | ✗ |
| w3 | ✓ | ✓ | ✗ |
| w4 | ✓ | ✓ | ✓ |

The user enters Pr(a) = 0.03 and Pr(b) = 0.10. Then w3 + w4 = 0.03 and w2 + w3 + w4 = 0.10, so w2 = 0.07 and w1 = 0.90. The split between w3 and w4 is free, so:

- Pr(P = PSPACE) ∈ [0, 0.03]
- Pr(P ≠ PSPACE) ∈ [0.97, 1]

If only Pr(a) = 0.03 is entered, Pr(NP = coNP) ∈ [0.03, 1]. Entering Pr(a) = 0.10 and Pr(b) = 0.05 is infeasible, and the page should say "P = NP implies NP = coNP".

### Scaling

**[verified]** I counted the consistent worlds by brute force over the current data (all theorems, restricted to the pairs among the chosen classes):

| classes | ordered pairs | pairs left open | consistent worlds |
|---|---|---|---|
| P, NP, PSPACE | 6 | 3 | 4 |
| + coNP | 12 | 7 | 5 |
| P, NP, coNP, BPP, BQP, PH, PSPACE | 42 | 27 | 172 |
| + EXP, L, NL | 90 | 47 | 1,200 (now 1,199: NL ⊊ PSPACE is in the data) |

**[verified]** How the page's enumeration (`worldsOver` in `src/credences.js`, in node on the dev machine) grows from the 7 default classes, by which classes are added:

| classes | + EXP, L, NL | + PP, MA, AM | + EXP, PP, ZPP |
|---|---|---|---|
| 7 (default) | 172 worlds, 0.4 s | 172, 0.4 s | 172, 0.4 s |
| 8 | 343, 0.7 s | 524, 1.3 s | 343, 0.7 s |
| 9 | 514, 1.7 s | 2,071, 7.4 s | |
| 10 | 1,199, 3.5 s | 9,623, 37 s | |
| 11 | | 19,246, 62 s | |

The cost depends on how loosely the added classes are tied to the others, not just on how many there are: classes with few known relations to the rest (PP, MA, AM) multiply the worlds. So the page lets a world have at most 9 classes (`maxClasses` in `knowledge/credences.json`), a few seconds at worst. The worlds over the default classes ship with the page (`knowledge/credence_worlds.json`, written by `npm run credence-worlds`; `npm run check-credence-worlds` fails if it no longer matches the data). Any other set of classes is worked out in a Web Worker, so the page doesn't freeze, and kept for the visit. The LPs that follow have one variable per atom, at most a few hundred, and take milliseconds.

Growth is fast but far below 2^(open pairs), because the theorems prune heavily. **[proposal]** Two ways to keep it small:

1. **Only use the statements in play.** Because the theory is Horn (§2), the LP only needs worlds over the atoms the user has entered plus the one being queried. That's at most 2^(k+1) rows for k inputs, each checked with the existing closure code. The ranges come out the same as with full worlds.
2. **Restrict to ticked classes**, and enumerate worlds lazily by backtracking with the closure as the pruning step. This is how the table above was produced.

## 5. Max entropy as an optional suggestion

Ranges are honest but can be wide. To show one number per statement, the standard choice is the **maximum-entropy** distribution: among all distributions matching the user's inputs, pick the one with the largest entropy.

- **Justification.** Jaynes proposed it as the least committal distribution consistent with the constraints: it adds no information beyond what was entered (E. T. Jaynes, "Information theory and statistical mechanics", *Phys. Rev.* 106, 620–630, 1957 **[verified]**). Shore and Johnson derived it from consistency axioms for updating: if you want your inference rule to satisfy them, it must be max entropy (or minimum cross-entropy relative to a prior) (J. E. Shore and R. W. Johnson, "Axiomatic derivation of the principle of maximum entropy and the principle of minimum cross-entropy", *IEEE Trans. Inf. Theory* 26(1), 26–37, 1980, doi:10.1109/TIT.1980.1056144 **[verified]**; a correction appeared in vol. 29, 1983).
- **Main weakness: it depends on how you carve up the possibilities.** Max entropy with no inputs is uniform over worlds, and what counts as a world depends on which classes are included. With no inputs at all, the uniform Pr(P = NP) on the current data is **[verified]**:

  | world set | Pr(P = NP) |
  |---|---|
  | P, NP, PSPACE (4 worlds) | 2/4 = 50% |
  | + coNP (5 worlds) | 2/5 = 40% |
  | 7 classes (172 worlds) | 4/172 ≈ 2.3% |
  | 10 classes (1,200 worlds) | 24/1,200 = 2% |

  Ticking BQP in the sidebar shouldn't change anyone's view of P vs NP, but here it would. Adding classes mostly multiplies the P ≠ NP worlds, because separations leave more room for distinct classes.

**[proposal]** Keep max entropy as a clearly labelled *suggestion* ("one coherent completion, not a belief"). Compute it over a fixed, documented class set, ideally all classes in the data, or a fixed core list if that's too large. It should never depend on what's ticked. Show it next to the range, never instead of it. The simpler alternative is to show **only ranges**, which avoid this arbitrariness entirely. I lean towards ranges first, with max entropy behind a toggle.

## 6. Default views

Two preset credence sets a visitor can load, compare with and edit.

### (a) "What most complexity theorists believe"

The main source is Gasarch's polls in Hemaspaandra's SIGACT News Complexity Theory Column **[verified, all numbers from the PDFs]**:

- 2002: *SIGACT News* 33(2), 34–47 (Column 36). 100 respondents: 61% P ≠ NP, 9% P = NP, 22% don't know.
- 2012: *SIGACT News* 43(2), 53–77 (Column 74), doi:10.1145/2261417.2261434. 152 respondents: 126 (83%) P ≠ NP, 12 (9%) P = NP.
- 2019: *SIGACT News* 50(1), 38–59 (Column 100), doi:10.1145/3319627.3319636. 124 respondents: 109 (88%) P ≠ NP, 15 (12%) P = NP. Among respondents Gasarch counts as experts: 99% P ≠ NP.

The 2019 poll also asked about other questions. How each could be stated in our data:

| belief | evidence | how solid as "the consensus" | in our data? |
|---|---|---|---|
| P ≠ NP | 88% (2019), 99% of experts | strong | NP ⊄ P |
| PH infinite | "Does PH collapse?" No: 88/103 (85%) | fairly strong | no: no statement between two classes says "no collapse at any level", so the page doesn't use it (it once bounded NP = coNP with it; the Theorists column now has only questions the poll asked in so many words) |
| P = BPP | 2019: 61/94 (65%) yes; experts 98%; 2012: all 13 who commented said yes. Theory: Impagliazzo–Wigderson, STOC 1997 (P = BPP if E needs exponential circuits) | strong among experts, weaker overall | BPP ⊆ P |
| NP ⊄ BQP | not polled directly. 2019 asked "does SAT ∈ BQP imply PH collapses?" (40/40 split), a different question. A few 2012 comments | widely held folklore, but **[unverified]** as a measured consensus | NP ⊄ BQP |
| P ≠ NP ∩ coNP | 2019: 71/98 (72%) no | moderate | no class NP ∩ coNP yet |

A caution worth showing on the page: the 2012 column's introduction lists beliefs most theoreticians once held that were later overturned (NL ≠ coNL, IP not containing PSPACE). It also lists "Most theoreticians think P ≠ BPP", a view the field has since reversed **[verified]**.

**[proposal]** Show each default credence with its source and poll size, and mark NP ⊄ BQP as "folklore, no poll". The page should turn poll shares into credences only with an explicit rule, e.g. "share of respondents with an opinion". A poll share is not a probability.

### (b) "The crowd"

**What exists [verified via each site's API, snapshot 11 Dec 2026]:**

- **Kalshi** (real money): *How will P vs NP be resolved before 2028?* (event `KXPNPDIR-28`): P = NP 13¢, P ≠ NP 25¢, unresolved 65¢. Also *When will P vs NP be resolved?* (`KXPNP-32`): before 2027 3¢, 2028 35¢, 2029 44¢, 2030 66¢, 2035 68¢, 2040 75¢. API: `https://api.elections.kalshi.com/trade-api/v2/events/KXPNPDIR-28`. The web page `https://kalshi.com/markets/kxpnpdir/p-vs-np-resolution-direction/kxpnpdir-28` is quoted by a Manifold mirror; it rate-limited my fetch.
- **Polymarket** (real money): [P vs NP proven equal or unequal by end of 2027?](https://polymarket.com/event/p-vs-np-proven-equal-or-unequal-by-end-of-2027): equal 7.1%, unequal 28.5%, unsolved 65.5%. Also [P vs NP solved by…?](https://polymarket.com/event/p-vs-np-solved-byptptpt), plus several "AI lab announces…" markets.
- **Manifold** (play money): a matched pair by the same author, [P = NP proven by April 2027](https://manifold.markets/LarsDoucet/p-np) 4.8% and [P ≠ NP proven by April 2027](https://manifold.markets/LarsDoucet/p-np-537cbc88aa90) 28.6%. Also [Does P = NP?](https://manifold.markets/IsaacKing/does-p-np) 14%, which resolves only on proof (282 traders), and [Which computational universe do we live in?](https://manifold.markets/JavierPrieto/which-computational-universe-do-we) (Impagliazzo's five worlds).
- **Metaculus**: [Does P = NP?](https://www.metaculus.com/questions/1408/) (281 forecasters; resolves on a Clay award by 2100, otherwise ambiguous), [When will P = NP be settled?](https://www.metaculus.com/questions/9448/) and [Does P equal BPP?](https://www.metaculus.com/questions/7962/) (18 forecasters). The questions exist, but the API didn't return community predictions without logging in, so **[unverified]** values.

Nothing found on BQP, PH or other class relations beyond these.

The near-term prices (about 35% that P vs NP is settled by end of 2027) are far above anything in the Gasarch polls. Many related markets are framed around AI labs announcing solutions, so they may reflect expectations about AI-driven mathematics. That's my guess **[unverified]**.

**Turning time-bounded markets into a credence.** Markets ask "proved by T", but we want Pr(P = NP). Write

- q = Pr(P = NP),
- a = Pr(a proof appears by T | P = NP), b = Pr(a proof appears by T | P ≠ NP).

Then market(= by T) = q·a and market(≠ by T) = (1 − q)·b.

*The ratio trick fails.* The ratio of the two markets is q/(1 − q) · a/b, and a/b can't be observed. There's a reason to think a/b > 1: P = NP could be shown by exhibiting one algorithm, while P ≠ NP needs a lower bound. Lower bounds face the natural-proofs barrier (Razborov and Rudich, *JCSS* 55(1), 24–35, 1997 **[verified]**), which applies only to lower-bound proofs. In fairness, the other two barriers are symmetric. Baker, Gill and Solovay (*SIAM J. Comput.* 4(4), 431–442, 1975 **[verified]**) give oracles making P = NP and P ≠ NP, so relativising techniques can't prove either direction. Aaronson and Wigderson (*ACM TOCT* 1(1), 2009 **[verified]**) show resolving P vs NP *either way* needs non-algebrizing techniques. So the asymmetry argument rests mainly on natural proofs and on how simple a constructive proof would be. Whatever a/b is, the ratio confounds belief with ease of proof, and probably overstates q.

*What markets do give: bounds.* Since a, b ≤ 1:

- q ≥ market(P = NP proved by T)
- q ≤ 1 − market(P ≠ NP proved by T)

With today's prices:

| source | lower bound on Pr(P = NP) | upper bound |
|---|---|---|
| Kalshi, by 2028 | 0.13 | 0.75 |
| Polymarket, by 2028 | 0.07 | 0.715 |
| Manifold pair, by Apr 2027 | 0.05 | 0.71 |

This is an interval, so it fits straight into the range machinery of §4: the crowd becomes a pair of inequality constraints. Longer horizons tighten it as both legs rise. Anything sharper needs a model of a/b, and that has to come from expert judgement, not from the market. The bounds also assume a market resolves "proved" only when the proof is right. That's true by definition for the statement, not for the market: Kalshi resolves on peer-reviewed publication, recognition by bodies like the Clay Institute, or reports in two named news sources, and all of these can be wrong. Kalshi and Polymarket disagree on the P = NP leg (13% vs 7%), which shows how noisy these prices are.

*Direction-only markets* ("Does P = NP?", resolving on proof) don't escape the problem. Their price estimates Pr(P = NP | it gets proved one way or the other), which equals q only if both directions are equally likely to be proved eventually. They also lock money up for decades, which distorts prices.

*Aside: extrapolating the hazard to T → ∞* (heavily caveated). One could fit a resolution rate to the Kalshi ladder and extrapolate. The ladder is thin, has odd steps (66% by 2030, but only 68% by 2035) and stops at 2040. Even at T = ∞ the a/b problem remains unless both directions are certain to be proved eventually. I'd drop this.

*Biases to state on the page:* long-horizon markets are thin and illiquid; real-money markets tie up capital, which pushes long shots towards 50%; play-money markets have weak incentives; and resolution is a social event, not the truth.

### (c) Presentation: AI 2040 / AI Futures Project

[AI 2040](https://ai-2040.com/) and [AI 2027](https://ai-2027.com/) are both by the AI Futures Project **[verified]**. Ideas worth borrowing:

- **Confidence × type grid.** The "Plan A Assumptions" supplement sorts claims into a 2×2 grid: confident or unconfident, prediction or recommendation. Our analogue is proved / strong consensus / contested / guess.
- **Named forecasters side by side.** The AI 2027 timelines forecast puts Eli's, Nikola's and an aggregate of FutureSearch forecasters (n = 3) in adjacent columns, each as a median plus 80% CI. Our analogue: columns for "Gasarch 2019", "Kalshi bounds", "you", each as a point or interval.
- **Decomposition into conditionals with reasoning.** "Comparing Possible Plans" uses expandable table rows and chains of estimates like p(B) · p(deal | B) · p(A | deal), each with a sentence of reasoning. Our conditionals (P = NP ⇒ NP = coNP) are the analogue, and each derived range could expand to show the theorem behind it.
- **Dated, visible updates.** Both sites leave notes like "2025 May 7 update" and "Edited Dec 2025: there was a mistake…" in place. That suits a page whose world set shrinks as theorems are added.

## 7. Open questions for Edwin

1. Ranges by default and max entropy behind a toggle, or the reverse?
2. If max entropy stays, which fixed class set should define the worlds?
3. Should defaults be stored as numbers in the JSON (with sources), or computed from poll tables at build time?
4. Should we add NP ∩ coNP or P/poly as classes, so more poll questions can be expressed?
5. Should "the crowd" be shown as bounds only, or also with a labelled a/b = 1 point estimate for comparison?
