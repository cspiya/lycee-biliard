# Verdict: APPROVED

## Required fixes

None.

## Verification

- **R22 follow-up.** R22 listed no required fixes. A DOM harness confirmed that entering −45° sets the angle slider to 315°. Replaying the updated guide layout at 1.15 m/s with either entry pots both objects and leaves the cue at rest. The harness also verified that random placement switches to a custom layout and restores the 6 m/s cap.
- **Geometry and physics.** `node --test` passed. Running the two files directly reported 27 passing tests. The 2.54 × 1.27 m nose rectangle, 57.15 mm balls, 0.1159 m corner mouths, 0.1286 m side mouths and 63.5% nose height match the chosen WPA dimensions at the stated precision. Both views use the engine's rail gaps and mouth endpoints, with wells drawn behind the mouths. The engine tests the swept centre path against the mouth, the radius-offset rail faces and the radius-`R` jaw tips. A jaw impact before the mouth crossing reflects the normal component with restitution 0.9. I checked the equal-mass normal exchange and conservation of momentum and kinetic energy, tangential velocity retention at cushions, analytic friction stopping distance and finite-radius contact detection for two moving balls at large `dt`. [WPA Equipment Specifications](https://www.wpapool.com/wp-content/uploads/2024/01/RECOMMENDED-EQUIPMENT-SPECIFICATIONS.pdf)
- **Solver and replay.** The default layout's best candidate, 44.98° at 0.975 m/s, replayed through the UI angle conversion and potted both objects at 0.880 s and 4.427 s, with the cue at rest on the table. Eight seeded random layouts also produced successful replays. The 0.750 m/s preset returns the certified `speed_limit` diagnosis.
- **Guides and slides.** The EN and FR guides cover equivalent material, and the French is clear. I found no wrong worked numbers at the displayed precision. From the exact geometry and friction equations, the guide launch threshold is 1.105469 m/s and the pots at 1.15 m/s occur at 0.961247 s and 3.392617 s. The two reduced-cap bounds are 0.652867 and 0.800436 m/s. The slide shot is 1.011281 m/s at −24.443955°. It pots at 1.893378 s and 3.687472 s. The cue rebounds off the bottom and right cushions and stops at (2.465340, 0.262499) m at 4.614439 s. The R16 totals are explicitly dated.
- **Pages and presentation.** Local imports match exports, referenced DOM IDs exist, the locale dictionaries share all 72 keys and all 105 checked local references resolve under `/lycee-biliard/`. The pinned Three.js build and OrbitControls module paths match r170. All 20 slides passed DOM navigation checks for buttons, keyboard, click and hash links. [Three.js build on jsDelivr](https://cdn.jsdelivr.net/npm/three@0.170.0/build/) · [OrbitControls r170 source](https://github.com/mrdoob/three.js/blob/r170/examples/jsm/controls/OrbitControls.js)
- **Browser verification limit.** The sandbox denied the local HTTP socket and Chromium startup. Automatic approval review rejected both retries. The deployed Pages URL was inaccessible to the web lookup. Live rendering, browser console output, WebGL and OrbitControls interaction remain unverified.

## Optional suggestions

- Add the French slide example as a preset so students can replay the two cushion rebounds from the exact coordinates.
- Name the point-tip jaw and immediate mouth capture as simplifications of physical pocket facings and shelves.
