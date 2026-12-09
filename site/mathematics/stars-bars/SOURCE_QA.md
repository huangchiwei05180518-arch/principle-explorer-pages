# Stars and bars candidate

## Sources actually read
Local Math/MIT_6.042J_Fall2005/download_20261116_A/course/static_resources/5f8110ee5b0df0da6173de66ff35c7b0_ln9.pdf, Week9 Counting I section 1.1, PDF pp2-3: identical doughnuts by flavor to binary words via separators. PyMuPDF extraction read.
Local 0d1038c54d262f3cbab53c13d9935f8e_ln10.pdf, Week10 Counting II sections 1.1-1.2 pp1-2: subset positions and fixed-weight words, already read for preceding permutations lesson. This lesson combines these in an explicit two-sided bijection, with original proofs for positive solutions, lower-bound shifts, slack variables and bounded counterexamples.

## Scope
Finite counting unit, third article. Seven sections, ten fully solved exercises. Distinguishes identical objects, named boxes, unordered repeated selection, and labeled objects. No inclusion-exclusion formula assumed. No complete-source coverage claimed.

## Model and QA
Pure BigInt counting, token encode/decode, bounded exhaustive enumeration n<=5,k<=8, positive and lower-bound count. Full n=0/k=0 handling. Interactive tokens use two clicks and native keyboard buttons; text tuple input can encode in the reverse direction; changed conditions, tuple drafts, swaps and answers clear old success feedback.
Run node test.mjs and node --check app.mjs. Browser/narrow viewport/keyboard testing pending parent; physical touch not tested. No shared checkout, GitHub or publication changes.

## Integration
New /mathematics/stars-bars/; previous /mathematics/permutations/; return /courses/#discrete-math. Parent owns registry and previous-next links. UTF-8 HTML and ASCII QA to avoid PowerShell encoding ambiguities.
Browser QA found duplicate positive section/input IDs. Fixed input to positive-mode and all app selectors. Retest PASS: (2,0,2) encoding, swap yields (0,2,2); total15; positive mode rejects empty groups and total3; (2,1,1) valid; changes clear stale feedback. 390x844 viewport width390/scroll375. Physical touch not tested. Independent math review: 54 conditions,2002 tuples,2001 strings,280 lower-bound configurations PASS.
Independent reviewer verified unique IDs and all three positive-mode reads/listeners after fix; final PASS. API count arguments beyond combined choose limit are outside current UI and retained as future robustness item.
