# Verdict: APPROVED

## Required fixes

None.

## Verification

- **R20 fix.** The numeric angle field accepts signed input. Entering −45° synchronizes the slider to 315° and preserves the intended aim. At the guide coordinates and 1.15 m/s, both entries produce identical replays and pot both objects.
- **Engine and solver.** `node --test` passed. Running both test files directly reported 25 passing tests. I checked the equal-mass normal-component exchange, which preserves vector momentum and kinetic energy while leaving both tangential components unchanged. Constant friction reaches the analytic stopping distance, and cushions reverse and scale only the normal component. The event search checks swept finite-radius ball contact and pocket entry, including two moving balls with a large `dt` and capture through a pocket mouth. The default solver result, 45° at 1.025 m/s, potted both objects at 0.734 s and 3.636 s on replay through the UI's angle conversion. The cue stayed on the table and stopped. Eight seeded random layouts also yielded successful replays, and the 0.750 m/s preset returned the certified `speed_limit` diagnosis.
- **Guides and slides.** The English and French guides cover equivalent material, and the French is clear. I found no incorrect worked values at the displayed precision. The guide construction gives a 1.108755 m/s launch threshold and pots at 0.874721 s and 3.427827 s for the 1.15 m/s shot. The two reduced-cap bounds are 0.639993 and 0.792701 m/s. The slide construction gives 1.011281 m/s at −24.443955°, pots both objects, and sends the cue through the stated bottom and right rebounds to rest at (2.466999, 0.262057) m. The reported friction and air-drag estimates are consistent with the stated model and a sphere drag estimate. The historical totals are labelled as of R16.
- **Landing page and random placement.** A DOM harness verified the FR/EN buttons, page language, all four link labels and destinations, the URL override and the shared simulator preference. The presentation remains French and the records remain English. The seeded tests checked cushion, pocket and ball clearances over 1,000 layouts. Randomizing during playback cancelled the animation, cleared the results, selected the custom layout and restored the 6 m/s cap. All three balls remained draggable in the harness.
- **Pages and presentation.** Local imports match exports, referenced DOM IDs exist, and the two locale dictionaries have the same 72 keys. All 101 checked local references resolve beneath `/lycee-biliard/`. The 20 slides passed DOM checks for button, keyboard, click and hash navigation, and their link targets exist. The Three.js URL is listed in the pinned jsDelivr release and the import map matches the documented add-on pattern. [jsDelivr r170 build listing](https://cdn.jsdelivr.net/npm/three@0.170.0/build/) · [Three.js module setup](https://threejs.org/manual/pages/fundamentals.html)
- **Browser verification limit.** The sandbox denied the local HTTP socket and Chromium startup. Automatic approval review rejected both retries. The deployed Pages URL was also inaccessible to the web lookup. Live page rendering, browser console output, WebGL and OrbitControls interaction remain unverified.

## Optional suggestions

- Label the presentation and project records with their content languages on the landing page.
- Offer the French slide example as a preset so students can reproduce both cushion rebounds from its exact coordinates.
