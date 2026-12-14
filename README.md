# tehygh-hue.github.io

Root GitHub Pages site: an independent collection of free, no-sign-up web tools. This repository
serves the root pages, the AdSense `ads.txt`, and the source copies of the tool sites (which are
published on their own domains).

## Root pages

- `index.html` — home: the tool directory, the method summary, a worked example and FAQ
- `about.html` — who runs the site, sources per calculator, update policy, corrections
- `privacy.html` — no accounts, client-side processing, Google AdSense cookies and opt-out
- `terms.html` — estimates, licence to use, no professional advice, liability
- `guides/` — explainers: US paycheck withholding, TDEE and macro targets
- `sitemap.xml`, `robots.txt`, `ads.txt`, `favicon.svg`

## Tool sites (published on their own domains, synced from this repo)

- `paycheck-lab/` — US take-home pay, debt payoff, mortgage calculators → paycheck-lab.dynv6.net
- `us-tax-calc/` — single-page federal tax and 401(k) calculator → us-tax-calc.dynv6.net
- `smartspark-tools/` — personal-finance calculators → smartspark-tools.dynv6.net
- `us-policy-ledger/` — 2026 US federal budget and debt tracker → us-policy-ledger.dynv6.net
- `kr-fiscal-check/` — 2026 Korean budget and debt dashboard → kr-fiscal-check.dynv6.net
- `fitmacro-calc/` — TDEE, macros, fasting, body composition, 1RM → fitmacro-calc.dynv6.net
- `tiny-web-tools/` — browser-only image, text and developer tools → tiny-web-tools.dynv6.net
- `pawcalorie/` — dog and cat calculators → pawcalorie.dynv6.net
- `sprout-printables/` — kids' quizzes, worksheet maker, printables → sprout-printables.dynv6.net
- `wondersprout-quiz/` — picture quiz for young children → wondersprout-quiz.dynv6.net
- `coreia-achados/` — Korean products for Brazil, import-tax calculator → coreia-achados.dynv6.net
- `kpop-fortune/` — K-STAR 사주, 궁합, 타로 → kstar-saju.dynv6.net

`/` and the root pages are served here directly; requests for the sub-directories are redirected by
GitHub Pages to the matching dynv6 domain, and `dyn12-domain/sync.sh` and `kstar-domain/sync.sh`
keep those domains in step with this repository.
