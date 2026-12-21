# tehygh-hue.github.io

Root GitHub Pages site: an independent collection of free, no-sign-up web tools. The `main`
branch serves only this hub — the root pages, the AdSense `ads.txt` and the site's own
verification files. **It no longer carries copies of the tool sites**, so nothing under this
domain duplicates content published on the `*.dynv6.net` domains.

## Root pages (served from `main`)

- `index.html` — home: the tool directory, the method summary, a worked example and FAQ
- `about.html` — who runs the site, sources per calculator, update policy, corrections
- `contact.html` — how to reach the operator (email), corrections and privacy requests
- `privacy.html` — no accounts, client-side processing, Google AdSense cookies and opt-out
- `terms.html` — estimates, licence to use, no professional advice, liability
- `guides/` — explainers: US paycheck withholding, TDEE and macro targets
- `404.html` — not-found page with a link back to the hub
- `sitemap.xml`, `robots.txt`, `ads.txt`, `favicon.svg`

## Where the tool site sources live

The source of every tool site was moved to the **`source` branch** of this repository
(2026-12-21). It is not published by GitHub Pages.

```
git fetch origin source
git show source:kpop-fortune/index.html
git worktree add ../sites-source source
```

| Folder on `source` | Published at |
| --- | --- |
| `paycheck-lab/` | paycheck-lab.dynv6.net |
| `us-tax-calc/` | us-tax-calc.dynv6.net |
| `us-policy-ledger/` | us-policy-ledger.dynv6.net |
| `kr-fiscal-check/` | kr-fiscal-check.dynv6.net |
| `fitmacro-calc/` | fitmacro-calc.dynv6.net |
| `tiny-web-tools/` | tiny-web-tools.dynv6.net |
| `sprout-printables/` | sprout-printables.dynv6.net |
| `kpop-fortune/` | kstar-saju.dynv6.net |

`smartspark-tools`, `pawcalorie`, `coreia-achados` and `wondersprout-quiz` have their own
repositories and are not sourced from here.

`/fitmacro-calc/`, `/kr-fiscal-check/` and the other site names on this domain are redirected by
GitHub Pages to the matching dynv6 domain (those repositories carry a custom domain). The old
`/kpop-fortune/` mirror that used to be served here was removed on 2026-12-21 — its source is on
the `source` branch only.

## Sync scripts

- `dyn12-domain/sync.py` — builds the `tehygh-hue` hub copy (from `main`) and the 7 site copies
  (from `source`) into their dynv6 repositories.
- `kstar-domain/sync.sh` — copies `source:kpop-fortune` into `tehygh-hue/kstar-saju`
  (kstar-saju.dynv6.net).
