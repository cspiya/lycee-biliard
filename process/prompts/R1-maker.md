You are working in a git repository for a school project: a billiard table simulation designed as a mathematics/physics task for graduating French lycee students (Terminale, specialite mathematiques + physique-chimie level).

Write the DESIGN documentation (no simulation code yet) in two languages:
- docs/en/design.md (English)
- docs/fr/conception.md (French, same content, natural French as used in French lycee: "vecteur", "quantite de mouvement", "choc elastique", "repere orthonorme", etc.)

Required content:
1. Goal and audience; what level of realism is expected from lycee maths/physics and what is deliberately left out (spin/effet, rolling vs sliding, cushion compression, air resistance) and why.
2. Model: 2D table in an orthonormal frame, ball = disc of radius R and mass m, position and velocity vectors, constant-magnitude friction deceleration (Newton's 2nd law, F = mu*m*g opposed to velocity), kinematic equations and stopping distance/time.
3. Wall (cushion) reflection: velocity component sign flip, optional restitution coefficient; the mirror-image (symetrie axiale) method for bank shots.
4. Ball-ball collisions: detection (distance between centres <= 2R, and time of contact by solving a quadratic in t), elastic collision of equal masses with conservation of momentum and kinetic energy; decomposition along the line of centres (normal) and tangent; the 90 degree rule for equal masses.
5. Scenario A, "three balls on the table": cue ball hits ball 1 which then hits ball 2 (and variants). Worked example with numbers, step by step, as a student exercise with solution.
6. Scenario B, "classic potting task": table with 6 pockets; given positions of the cue ball and an object ball, compute the "ghost ball" aim point, the cut angle, the required cue ball direction and minimum initial speed so the object ball reaches the pocket despite friction; check obstruction by a third ball; include the rules context (simplified 8-ball rules: call ball and pocket, foul if cue ball is potted or first hit is wrong). Worked numeric example.
7. Numerical method: event-driven vs fixed time step (Euler), choice and justification, time step value, energy check as validation.
8. Technical choices: Python 3 with numpy + matplotlib (plots and animation saved as files into results/), project layout (src/, tests/, results/, docs/), how results are reproduced, unit tests with pytest.
9. Exercise sheet ideas for students (questions graded by difficulty) linked to the lycee curriculum.
Use LaTeX-style math ($...$) in Markdown. Also update README.md (bilingual EN/FR short overview with links to the docs).
Do not use em-dashes or en-dashes; use plain hyphens. Do not commit; just write the files.
