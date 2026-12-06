# Verdict: APPROVED

## Required fixes

1. None.

## Verification

- **R16 fix resolved.** `docs/en/design.md`, `docs/fr/conception.md` and `presentation/index.html` identify neglecting air drag as a modelling assumption and qualify the speed comparison. Recalculation gives approximately 0.022 N of drag at 6 m/s for the smooth-sphere estimate used in R16 and 0.025 N of modelled table friction.
- **Physics and solver.** `node --test` passed, and all 22 cases also passed when run directly. The collision exchanges the normal components and preserves the tangential components, conserving vector momentum and kinetic energy. The event search handles friction-limited travel, normal-only cushion restitution, swept pocket entry and swept finite-radius ball contact, including the large-`dt` regression. The solver evaluated 2,786 shots on the default layout and returned 45° at 1.025 m/s. Full replay potted b1 in the top middle at 0.734 s and b2 in the top right at 3.636 s. The cue stopped in play at 4.094 s. The 0.750 m/s preset correctly returned `speed_limit` against a 0.792701 m/s lower bound.
- **Numbers and language.** The EN and FR guides are substantively equivalent and the French is clear. The guide example requires 1.108755 m/s and at 1.15 m/s pots the two balls at 0.874721 s and 3.427827 s. The two reduced-cap lower bounds are 0.639993 and 0.792701 m/s. The deck construction gives 1.011281 m/s at −24.443955°, both pots, cushion contacts at (2.293353, 0.028575) and (2.511425, 0.218961) m, and cue rest at (2.466999, 0.262057) m. The published worked values match at displayed precision. The R16 totals also match the run table.
- **Web and slides.** Static checks passed for local imports, referenced UI IDs, 64 keys in each locale and 98 local references resolved under `/lycee-biliard/`. The deck links resolve locally and all 20 slides passed mocked navigation by buttons, keyboard, slide clicks and hash changes. The Three.js/OrbitControls import map matches a published example using the same version and CDN paths. [Three.js camera controls example](https://codehs.com/tut/three-js-camera-controls)
- **Browser verification limit.** The sandbox denied localhost socket creation and Chromium startup. Automatic approval review rejected both escalation requests with `approval request failed`. Direct web fetches also could not reach the Pages URL or the CDN modules. Live rendering, WebGL/OrbitControls and browser console output remain unverified.

## Optional suggestions

- Add the deck's worked layout as a simulator preset so students can reproduce its numbers and cushion rebounds directly.
