# Verdict: CHANGES REQUESTED

## Required fixes

1. **Entering the worked example angle aims the cue in the wrong direction.** `web/js/ui.js:214` clamps negative numeric input to 0°, and `web/index.html:60` declares 0° as the numeric minimum. Both guides give −45° and the deck gives approximately −24.4°. At the guide coordinates and 1.15 m/s, the UI's clamped 0° shot hits a cushion and stops without touching either object. The equivalent 315° shot pots both. Accept signed angles in the numeric field and normalize them modulo 360° before synchronizing the slider and launching. Check that −45° and 315° replay identically.

## Verification

- R18 listed no outstanding fixes. Its air-drag correction remains in both guides and the slides. Recalculation at 6 m/s gives 0.02216 N for the stated sphere estimate and 0.02502 N for modelled table friction.
- `node --test` passed. Running the two test files directly reported 24 passing cases. The engine exchanges the normal components and preserves the tangential components, so isolated ball impacts conserve vector momentum and kinetic energy. The event search handles constant deceleration to rest, normal-only cushion restitution, swept pocket entry and swept finite-radius contact, including the large-step tunnelling regression. The default solver shot is 45° at 1.025 m/s and replay pots both objects at 0.734 s and 3.636 s with the cue at rest in play at 4.094 s. Six seeded random layouts also returned shots that potted both on replay. The 0.750 m/s preset correctly returned `speed_limit`.
- The EN and FR guides are substantively equivalent and the French is clear. Recalculating the guide example gives a minimum launch speed of 1.108755 m/s and both pots at 0.874721 s and 3.427827 s with the specified 1.15 m/s launch. The reduced-cap bounds round to 0.640 and 0.793 m/s. The slide construction gives 1.011281 m/s at −24.443955°, both pots, cue rebounds at (2.293353, 0.028575) and (2.511425, 0.218961) m, and cue rest at (2.466999, 0.262057) m. Published worked values match at displayed precision. The R16 totals match the run log.
- A DOM harness verified the FR/EN landing switch, localized link labels and destinations, URL override, and shared preference with the simulator. The presentation and archives are fixed-language destinations. Seed tests cover clearances across 1,000 layouts. A random placement during playback cancelled animation, cleared the event table, selected the custom layout and restored the normal speed cap. Pointer events then moved each of the three balls.
- Local imports match exports, referenced DOM IDs exist, both locale dictionaries contain the same 72 keys, and 99 relative references resolve under `/lycee-biliard/`. All 20 slides passed mocked button, keyboard, click and hash navigation. The import map follows the Three.js CDN pattern and matches a public example pinned to 0.170.0. [Three.js module setup](https://threejs.org/manual/pages/fundamentals.html) · [Pinned camera controls example](https://codehs.com/tut/three-js-camera-controls)
- The sandbox denied the local HTTP socket and Chromium startup. Automatic approval review rejected both retries. The deployed URLs and direct CDN fetches were inaccessible through the web tool. Live rendering, WebGL, OrbitControls and browser console output remain unverified.

## Optional suggestions

- Label the French presentation and English project archives with their content language on the bilingual landing page.
- Add the slide example as a simulator preset so students can reproduce the two cushion rebounds with the exact coordinates.
