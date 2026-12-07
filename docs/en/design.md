# Lycee Billiard - physics and shot planning

## Game and simplified rules

This six-pocket billiards simulation is designed for French Terminale mathematics and physics-chemistry students. There are exactly three balls, the white cue ball (`cue`) and two object balls (`b1` and `b2`). Choose a direction and a launch speed of at most $6\ \mathrm{m/s}$. The cue ball must hit an object ball first among the balls it contacts, both object balls must be potted in the same shot, and the cue ball must stay on the table. The cue ball may rebound off cushions before its first ball contact.

## Simulator controls

The sticky toolbar groups shooting, playback, reset, random placement, the solver and a shortcut to the Monte Carlo experiment. Use the adjacent angle and speed sliders to set up a shot. The Table, Physics, Positions and Display tabs hold the remaining settings.

In the 3D view, toggle **Cue ball** to follow it during playback or while scrubbing. The camera looks along the shot aim when the ball is at rest and holds its position facing the pocket when the ball is potted. Drag the 3D view or select another preset to switch follow off.

### Exact starting positions

Enter each ball centre as x and y in metres, to the nearest millimetre. In the 2D view, the origin is the bottom-left corner of the playing surface. The x-axis runs to the right along the long side and y points up. Dragging, random placement, presets and table changes refresh the fields. The centre must stay at least one radius from each edge, clear the full pocket cutouts and avoid overlapping another ball. The last valid position stays in use if an entry fails. Presets with exact contacts show the extra decimal places needed to preserve those contacts.

### Reading the replay

Use the toolbar to play, pause, step or scrub the shot. Results highlights the latest event at or before the chosen time and scrolls it into view. Select an event to jump to it. The kinematics table updates at the same instant. The table shows position in m, velocity components and speed in m/s, and friction acceleration and its magnitude in m/s². While a ball rolls, the acceleration points opposite its velocity. At rest its acceleration is zero. In 2D, switch on the arrows or follow the trails. A cross marks a ball collision, a square a cushion and a circle a pocket. The cursor on the speed plot shows the selected time. Each rolling segment has slope −μg, horizontal zero segments mark rest, and jumps show instantaneous velocity changes.

### Adjusting the physics

The rolling resistance coefficient μ sets the deceleration μg. Its default is 0.015, its slider runs from 0.005 to 0.050, and typical cloth values are 0.005 to 0.015. Cushion restitution e sets the ratio of outgoing to incoming normal speed. The normal component retains a fraction e² of its kinetic energy. The default is 0.90, the slider runs from 0.50 to 1.00, and typical pool values are 0.60 to 0.90. Ball restitution sets how much relative speed the balls retain along the line of centres after a collision. The default of 1 keeps collisions elastic. The solver and aim overlay use the selected settings. The certified lower speed bound uses μ and assumes no cushion loss, so it remains valid for every e. [Pool equipment physics values](https://drdavepoolinfo.com/faq/physics/physical-properties/)

### Estimating the probability of a successful shot

Open **Probability (Monte Carlo)** below the table views, or jump there with the toolbar icon. Choose 100 to 100,000 shots and a speed range (0.5 to 6 m/s by default), then select **Run** in that section. Each shot draws a direction uniformly from $[0°,360°)$ and a speed uniformly from the selected range. The seed reproduces the draws with the same settings. The progress bar shows completed shots, elapsed time and the estimated time remaining. Select **Cancel** to stop the run. Editing an input clears the result and cancels any run in progress. A success pots both object balls, keeps the cue ball on the table and hits an object ball at the first ball contact.

If $k$ of $N$ shots succeed, the observed frequency $k/N$ estimates the model probability $p$ under these sampling rules. The law of large numbers says that this frequency approaches $p$ as the sample grows. The running frequency plot shows how the estimate changes, with a shaded 95% Wilson interval at each plotted sample size. The polar plot counts successes in 10° sectors, with the count represented by the length of each sector.

The 95% Wilson confidence interval estimates the uncertainty from sampling and remains informative when no shots succeed. Across repeated experiments, this method covers $p$ about 95% of the time. Coverage is approximate and can vary for rare successes. As sampling uncertainty decreases, the interval width is roughly proportional to $1/\sqrt{N}$ away from probabilities close to zero or one.

## Model assumptions and boundary conditions

The table is horizontal. On the default Pool 9 ft table, which the worked examples use, the playing area is $L=2.54\ \mathrm m$ by $W=1.27\ \mathrm m$, with the origin at the bottom-left corner, $x$ to the right and $y$ up. Track the centres in this plane. Each ball has radius $R=0.028575\ \mathrm m$ and mass $m=0.17\ \mathrm{kg}$. Place the balls at rest at distinct, non-overlapping positions on the playing surface clear of the pocket mouths. The shot sets only the cue velocity, to $v_0(\cos\alpha,\sin\alpha)$, with $\alpha$ measured from $+x$.

While a ball rolls in the model, its horizontal acceleration is $-a\mathbf v/\|\mathbf v\|$, where $a=\mu g$ and $g=9.81\ \mathrm{m/s^2}$. With the default $\mu=0.015$, $a=0.14715\ \mathrm{m/s^2}$. The speed decreases linearly until zero. A stopped ball stays still until struck.

Two balls touch at the point midway between their centres when their separation is $2R$. Cushion contact occurs when the centre is $R$ from the cushion line. For an incoming normal component $v_n^-$, the outgoing component is $v_n^+=-ev_n^-$, with a default of $e=0.9$. The tangential component is unchanged.

**Table type** sets the dimensions used by both views, ball placement, the aim overlay and the solver. Changing table reloads the preset for the selected surface and keeps the physics settings. Dimensions are measured between cushion noses.

| Table | Playing surface | Ball diameter | Ball mass | Corner mouth | Side mouth | Nose height |
| --- | --- | --- | --- | --- | --- | --- |
| Pool 7 ft (bar box) | 78 × 39 in | 2.25 in | 170 g | 4.5625 in | 5.0625 in | 36.29 mm |
| Pool 8 ft | 88 × 44 in | 2.25 in | 170 g | 4.5625 in | 5.0625 in | 36.29 mm |
| Pool 9 ft (default) | 100 × 50 in | 2.25 in | 170 g | 4.5625 in | 5.0625 in | 36.29 mm |
| Snooker 12 ft | 3569 × 1778 mm | 52.5 mm | approx. 142 g | approx. 86 mm | approx. 105 mm | approx. 37 mm |

The pool models use the WPA mouth-range midpoints and a nose height of 63.5% of the ball diameter. The 7 ft bar-box size uses the same ball and cushion specifications. [WPA Recommended Equipment Specifications](https://wpapool.com/wp-content/uploads/2024/01/RECOMMENDED-EQUIPMENT-SPECIFICATIONS.pdf)

The WPBSA specifies the snooker playing area and ball diameter and refers to templates for the pockets. The simulator uses approximate mouth widths and a nominal cushion nose height. The ball mass is representative of tournament equipment. Carom tables have no pockets, so the two-pot exercise excludes them. [WPBSA rulebook](https://www.wpbsa.com/rules/) · [Tournament snooker ball mass](https://thesnookershop.com.au/products/aramith-cue-ball-2-1-16-tournament-champion)

Each mouth joins two cushion tips. At a corner the tips are one mouth width divided by $\sqrt2$ from the corner along the adjacent rails. Side mouths are centred at $x=L/2$. The mouth segment is the diameter of the opening in the cloth. The cushion jaws curve into the well. The cutout is flush on the playing-surface side, and the raised liner follows the outer semicircle to catch a fast ball. The engine captures the centre at the mouth segment at any entry speed, ending planar motion there. The 3D replay then shows the ball drop.

The centre must cross the mouth segment outward to score a pot. A ball that reaches a jaw tip first rebounds using the normal from the tip to the ball centre, with the same restitution as a straight cushion. If a centre exits through a table edge without a mouth crossing, the engine records an `out` event. An object ball that goes out scores no pot, and a cue ball that goes out makes the shot a foul. The run ends when every ball still in play is at rest or at the time limit, by default $20\ \mathrm s$.

The model leaves out the following effects.

- Spin (effet) would require angular velocity and torques.
- The transition from sliding to rolling would require separate friction regimes. One effective deceleration covers both here.
- Neglecting air drag is a modelling assumption. Near the 6 m/s launch limit, estimated drag is comparable to table friction (about 0.022 N versus 0.025 N). Drag is small relative to table friction for the worked shots at about 1 m/s.
- Coriolis acceleration is negligible over the size of the table and the duration of a shot.
- Ball and cushion deformation would require modelling compression and impact duration. The model uses instantaneous contacts.
- Ball-ball friction (throw) would require a tangential impulse at impact.
- Table slope and imperfections would require a measured surface and position-dependent forces.
- Jump shots would require vertical motion and impacts with the table.
- Separate sound and heat losses would require an energy-dissipation model. The coefficients $k$, $e$ and $\mu$ account for the net mechanical losses at ball impacts, at cushions and along paths.

## Elastic oblique collisions and the ghost ball

Assume elastic ball impacts, with ball restitution $k=1$. Let ball 1 approach ball 2. At contact let $\mathbf n=(\mathbf r_2-\mathbf r_1)/(2R)$ point from centre 1 to centre 2 and let $\boldsymbol\tau$ be perpendicular to it. Decompose each velocity into normal and tangential components. The impulse is along $\mathbf n$, so each ball keeps its tangential component. Write the incoming normal components as $p,q$ and the outgoing ones as $p',q'$. Equal masses and conservation of momentum give $p'+q'=p+q$. Conservation of kinetic energy gives $p'^2+q'^2=p^2+q^2$, because the tangential terms cancel. Squaring the sum and subtracting the sum of squares gives $p'q'=pq$. Each pair therefore consists of the two roots of the same polynomial $X^2-(p+q)X+pq$, counted with multiplicity. An approaching pair has $p>q$ and must separate after contact, so $p'=q$ and $q'=p$.

If ball 2 starts at rest, it leaves along $\mathbf n$ and ball 1 leaves along the tangent. Their nonzero outgoing velocities are at $90^\circ$. If the incoming direction is $\mathbf u$ and the cut angle is $\theta=\arccos(\mathbf u\cdot\mathbf n)$, the outgoing speeds are $v_{\rm obj}=v\cos\theta$ and $v_{\rm cue}=v\sin\theta$, where $v$ is the cue speed just before impact. The same relations apply to another striker hitting a stationary ball. A head-on hit stops the striker. An exact grazing hit transfers zero speed.

For a stationary target centred at $O$ that must leave along $\mathbf n$, put the centre of the imaginary cue ball at $G=O-2R\mathbf n$. Aim at this **ghost ball centre**, which differs from the physical contact point $O-R\mathbf n$. The perpendicular offset $d$ from $O$ to the incoming centre line through $G$ satisfies $\sin\theta=d/(2R)$ for an approaching hit, by the right triangle with hypotenuse $OG$.

## Paper method for elastic ball impacts

Work backward from the pockets with ball restitution $k=1$. Start with direct legs and stationary targets at the intended impacts. Choose which ball goes to each pocket, the order of pots and which ball delivers each hit. The cue can hit both objects, or the first object can transfer motion to the second and then continue along its tangent toward its own pocket. Confirm the assumed ordering of impacts and pots in the forward check.

1. **Start at the last pocket.** For its mouth midpoint $P$ and the last object at $O$, aim along $\mathbf n=(P-O)/\|P-O\|$. The distance to capture along this path is $\|P-O\|$. Set the minimum speed at the capture boundary to zero and work backward to the object's required departure speed. For a practical shot, leave a positive speed at entry.
2. **Locate the last ghost ball.** Put $G=O-2R\mathbf n$. From the previous departure point $S$ of its striker, the required direction is $(G-S)/\|G-S\|$. Compute the cut angle and divide the required object speed by $\cos\theta$ to get the striker's minimum arrival speed at $G$.
3. **Work back along the striker's leg.** Apply the friction formula over $\|G-S\|$ to recover the minimum departure speed at $S$.
4. **Work through the previous collision.** Draw the two outgoing rays. If the striker for step 2 is the cue, the earlier object's pocket ray must be perpendicular to the cue ray toward $G$. Choose the tangent sign that points toward $G$. Work back from that earlier pocket to compute the earlier object's required speed. Divide the two required outgoing speeds by their respective shares, $\cos\theta$ for the object and $\sin\theta$ for the cue. Take the larger incoming speed. In an object-to-object chain, apply the same split with the first object as striker at the second hit and carry its required arrival speed back to the first hit.
5. **Recover the shot.** Aim the cue from its initial centre toward the first ghost centre. Compute $\alpha$ with $\operatorname{atan2}(u_y,u_x)$ and apply friction once more to obtain the minimum launch speed. Try a speed above the threshold and propagate every ball forward, checking the event order, both pots and the full cue path to rest.

Formula checklist, with $\ell$ the centre-path length of a leg and $d$ the perpendicular offset of a cut.

- Leg run backward, $v_{\rm needed}^2=v_{\rm arrive}^2+2\mu g\ell$.
- Leg run forward, $v_{\rm arrive}^2=v_{\rm start}^2-2\mu g\ell$, $\ell_{\rm stop}=v_{\rm start}^2/(2\mu g)$ and $t=(v_{\rm start}-v_{\rm arrive})/(\mu g)$.
- Contact, $G=O-2R\mathbf n$, $\cos\theta=\mathbf u\cdot\mathbf n$ and $\sin\theta=d/(2R)$.
- Speed split, $v_{\rm obj}=v\cos\theta$ and $v_{\rm cue}=v\sin\theta$, with perpendicular outgoing directions.

At each step compare the distance from any stationary obstacle centre to the finite segment with $2R$, excluding the intended contact. Use the nearest endpoint if the perpendicular projection falls outside the segment. For moving balls compare their centres at the same time. Check for early cushion or pocket contact and reject geometrically incompatible turns. Near $90^\circ$, dividing by a small $\cos\theta$ demands a high incoming speed. At $90^\circ$ the object receives zero speed. If the calculated cue launch speed exceeds $6\ \mathrm{m/s}$, reject that route. To include a cushion, solve for a contact point on its centre-contact line with the restitution law, then work backward through both legs and the rebound. With $e=0.9$, simple mirror aiming gives the wrong outgoing direction for an oblique rebound.

### Worked example - two pots via cue-ball deflection

Use the exact constructions below for the coordinates. Results in the example are shown to three significant figures. Lengths are in metres, speeds in $\mathrm{m/s}$ and times in seconds.

In **Examples** on the toolbar or in the **Table** tab, choose [**Worked example from the documentation**](../../web/index.html?example=guide&lang=en). This sets the exact ball coordinates, angle and speed from the hand calculation. Press **Shoot** to check it. For manual entry on the millimetre grid, start from **Layout with a successful shot** on Pool 9 ft with default physics (μ = 0.015, cushion restitution e = 0.90 and ball restitution k = 1). Enter cue (0.987, 0.783), b1 (1.270, 0.443), and b2 (2.042, 0.461). Set the angle to 315.020° and the initial speed to 1.150 m/s. This grid recipe also pots both balls and leaves the cue on the table at rest.

1. **Choose the layout and order.** Let $G_1=(1.27,0.500)$ and $G_2=(2.00,0.500)$, with mouth midpoints $P_1=(L/2,0)$ and $P_2=(L-c,c)$, where $c=0.1159/(2\sqrt2)$. Put $b1$ at $O_1=G_1+(0,-2R)\approx(1.27,0.443)$. For $b2$, $P_2-G_2\approx(0.499,-0.459)$ has length $0.678$. Set $\mathbf n_2=(P_2-G_2)/\|P_2-G_2\|\approx(0.736,-0.677)$ and $O_2=G_2+2R\mathbf n_2\approx(2.04,0.461)$. Put the cue at $C=G_1-0.400(1,-1)/\sqrt2\approx(0.987,0.783)$. The cue hits $b1$, then $b2$. Aim to pot $b1$ first.
2. **Work back from the corner.** The required $b2$ direction is $\mathbf n_2$. Its ghost centre $O_2-2R\mathbf n_2$ is $G_2$. The entry point is $P_2\approx(2.50,0.0410)$ and the distance to entry is $\|P_2-G_2\|-2R\approx0.621$. The minimum $b2$ departure speed is $\sqrt{2a(0.621)}\approx0.427$.
3. **Work back to the first collision.** From $G_1$ to $G_2$ the cue goes $0.730$ along $(1,0)$. At $G_2$ the cut angle is $42.6^\circ$, with offset $0.0387$, cosine $0.736$ and sine $0.677$. The cue must arrive at a minimum of $0.581$ and must leave $G_1$ at a minimum of $\sqrt{0.581^2+2a(0.730)}\approx0.743$.
4. **Work through the first hit.** Ball $b1$ goes down along $(0,-1)$, perpendicular to the outgoing cue direction. It travels $0.443$ to $(1.27,0)$ and needs at least $0.361$. The incoming cue direction is $(1,-1)/\sqrt2\approx(0.707,-0.707)$. The cut is $45.0^\circ$ with offset $0.0404$ and both shares equal to $0.707$. The $b1$ branch needs a cue arrival speed of $0.511$ and the cue branch needs $1.05$. Use the larger value at full precision.
5. **Recover and verify the shot.** The cue travels $0.400$ to $G_1$ at $\alpha=-45.0^\circ$. The minimum launch speed is $1.11$. Launch at $1.15$ to give both entries a margin. The cue arrives at $G_1$ at speed $1.10$ and both balls leave that impact at $0.776$. Ball $b1$ pots at $t=0.961$, entering at speed $0.687$. The cue reaches $G_2$ at $t=1.40$ at speed $0.623$. Ball $b2$ leaves at $0.458$ and enters the corner at speed $0.165$ at $t=3.39$. The cue leaves the second impact at $0.421$ along $(0.677,0.736)$ and stops after $0.604$ at $(2.41,0.944)$ at $t=4.26$. The first hit was at $t=0.356$.

Before the first hit, $b2$ is at least $0.773$ from the cue's path. After that hit the cue and $b1$ separate on perpendicular rays. Before the second hit, the cue approaches $b2$ from the left and reaches $2R$ for the first time at $G_2$. The objects' paths are separated horizontally by at least $0.772$, and $b1$ is already potted at the second impact. After the second impact the cue and $b2$ separate on perpendicular rays. Both objects cross their mouth segments without hitting a jaw, and the cue stays within the cushion lines throughout.

## Pocket acceptance angles

Turn on **Acceptance angles** and choose a pocket and an object ball. Draw rays from the ball centre to the two ends of the mouth. For each ray inside that fan, mark where it crosses the mouth. The centre's segment to that crossing must stay at least one ball radius $R$ from each jaw and clear the cushions. A stationary ball needs clearance of $2R$.

For a side pocket of width $w$, let $\alpha$ be the acute angle between the travel direction and the cushion line. If the crossing lies $s$ along the mouth from the jaw on the approach side, the closest pass to that jaw is $s\sin\alpha$. The other jaw is $w-s$ away at the crossing. The conditions $s\sin\alpha\ge R$ and $w-s\ge R$ give $\alpha_{\min}=\arcsin(R/(w-R))$. On a pool table, with $w\approx128.6$ mm and $R=28.575$ mm, this is about 16.6°. On the 12 ft snooker table the minimum is 19.47°. Choose **None** for the object ball to see this limit as a cone.

The overlay samples the mouth fan and checks that the engine's first event is a pot in the selected pocket. Green shows accepted directions and red shows rejected rays. For each accepted direction $\mathbf u$, the ghost centre is $2R$ behind the object ball along $-\mathbf u$. Its arc is green where the cue ball has a clear straight path to that centre and the cut angle is under 90°. The displayed ranges are approximate and the direct-shot check concerns geometry.

## Impossible configurations and solver reasons

A paper check can prove that a specified route is impossible. To exclude all routes from a layout, the argument must also cover alternative pockets, hit orders and rebounds. These three layouts demonstrate why particular direct constructions fail.

1. **Blocked approach.** Keep $C$ and $b1$ from the worked example and place $b2$ at the midpoint of $CG_1$, approximately $(1.13,0.641)$. The clearance to $b2$ on that segment is zero. The cue contacts $b2$ after $0.200-2R=0.143\ \mathrm m$, before the planned first hit at $0.400\ \mathrm m$. Increasing speed cannot restore the prescribed order. This route is `blocked`.
2. **Incompatible exit directions.** Put $b1$ at $(1.27,0.500-2R)$ and $b2$ at $(1.27,0.800+2R)$. Assign $b1$ to the bottom side pocket and $b2$ to the top side pocket. For the cue to pot $b1$ first and then hit $b2$ directly, its path would have to go from $G_1=(1.27,0.500)$ to $G_2=(1.27,0.800)$, a vertical leg of $0.300\ \mathrm m$. The first hit sends $b1$ vertically downward, so the cue either stops or goes horizontally. The required rays form $180^\circ$, whereas the two nonzero outgoing rays must form $90^\circ$. This route fails the `ninety_degree_rule`.
3. **Speed limit.** Keep $b1$ from the worked example and put the cue at $(0.870,0.504)$. On the direct route to the bottom side pocket via $G_1$, $G_1-C=(0.400,-0.00400)\ \mathrm m$. Here $\theta=89.4^\circ$ and $\cos\theta=0.0100$. To give $b1$ the required $0.361\ \mathrm{m/s}$, the cue needs $36.1\ \mathrm{m/s}$ at impact and thus more than $6\ \mathrm{m/s}$ at launch. This route fails the `speed_limit`.

A required ghost centre beyond a solid cushion contact line can rule out a direct approach to a rail-frozen object (`cushion_frozen`). The pocket mouths are exceptions to the solid boundary. These geometric diagnoses describe specific routes and require a verified constraint. The solver can certify `speed_limit` for the whole layout with the energy bound below. If it finds no successful shot and has no certified cause, it reports “no shot found by the search” (`not_found`).

### Difficult layouts at 6 m/s

Choose the difficult layout in the simulator’s examples. The coordinates are on the millimetre grid. Every ball starts at least 5 mm from other ball surfaces, cushions and jaws. We screened layouts with distant or shielded object balls, placements near the cushions and random placements.

With default physics, the dense solver sampled direct and one-bank first contacts at angular steps of at most 0.05° and speed steps of 0.05 m/s, including the 6 m/s cap. The simulator followed all later events on those paths. In the Monte Carlo experiment, seed 37 generated 20,000 trials per table with uniform directions and uniform speeds from 0.5 to 6 m/s. The observed frequency and 95% Wilson interval use completed trials. A rejected trial stops at a simultaneous contact during play. The initial gaps exclude that condition at launch.

Every preset below is labelled **Very hard layout**. The dense solver found a winning shot on all four tables, including snooker, where the random sample recorded zero successes. We retained the lowest observed frequencies among the eligible layouts we tested.

| Table | Solver trials | Solver rejections | Monte Carlo completed | Monte Carlo rejections | Successes | Frequency | 95% Wilson interval |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Pool 7 ft | 300,236 | 33 | 19,999 | 1 | 52 | 0.260% | 0.198% to 0.341% |
| Pool 8 ft | 174,148 | 135 | 19,997 | 3 | 26 | 0.130% | 0.089% to 0.190% |
| Pool 9 ft | 121,599 | 9 | 19,999 | 1 | 11 | 0.055% | 0.031% to 0.098% |
| Snooker 12 ft | 45,280 | 2 | 20,000 | 0 | 0 | 0.000% | 0.000% to 0.019% |

No solver or Monte Carlo trial was rejected at launch. Simultaneous contacts later in play affected fewer than 0.1% of trials in either method on each table. All other trajectories completed. The intervals describe the individual samples. The same samples helped select the layouts, so they do not validate the ranking independently.

At speeds up to 6 m/s, cushion rebounds create many possible routes, and layouts with exactly zero solutions proved hard to find. A dense search result covers the sampled shots. A proof of impossibility would also have to rule out untested angles, speeds and routes. Even a sample with zero successes is compatible with a small positive success probability.

### Theory example with a lower speed cap

A lower launch cap also gives examples where every shot is impossible. Before the first impact, the cue must travel at least the distance to the nearest object centre minus $2R$. Each object must travel at least its distance to the nearest mouth segment. Let $D$ be the sum of these three minimum distances. Friction dissipates at least $\mu mgD$, so any launch speed below $\sqrt{2\mu gD}$ is insufficient, regardless of pocket choice or rebounds.

- For the worked layout with a cap of $0.600\ \mathrm{m/s}$, the three minimum distances are $0.385$, $0.443$ and $0.620\ \mathrm{m}$. Their sum is $D=1.45\ \mathrm{m}$ and the speed bound is $0.653\ \mathrm{m/s}$. Every shot under this cap fails.
- Put the cue at $(0.300,0.635)$ and the objects at $(1.27,0.635)$ and $(2.24,0.635)$. The three minimum distances are $0.913$, $0.635$ and $0.629\ \mathrm{m}$. Their sum is $D=2.18\ \mathrm{m}$ and the speed bound is $0.800\ \mathrm{m/s}$. A cap of $0.750\ \mathrm{m/s}$ makes every shot impossible.

## Numerical method and energy checks

The simulator advances from one physical event to the next and records frames every $0.01\ \mathrm s$ by default. Each frame includes position and velocity. The replay also records states immediately before and after events, so the speed graph can show vertical jumps. Its time parameter `dt` defaults to $0.001\ \mathrm s$ and controls the tolerance of its root search. At the start of an interval, write $\mathbf q=\mathbf r_2-\mathbf r_1$ and $\mathbf w=\mathbf v_2-\mathbf v_1$. For linear motion over the interval, expand $\|\mathbf q+t\mathbf w\|^2=(2R)^2$. The contact time is the earliest approaching root in the interval of

$$(\mathbf w\cdot\mathbf w)t^2+2(\mathbf q\cdot\mathbf w)t+\mathbf q\cdot\mathbf q-4R^2=0.$$

The quadratic is exact for constant relative velocity. With friction and a stationary target, the geometric quadratic can also be solved exactly in travel distance and converted to time using $\ell=v_0t-at^2/2$. With two moving balls and different accelerations, the relative position is quadratic in time until the next event. Squaring the distance produces a fourth-degree equation. The engine searches numerically for the earliest approaching contact within the interval before the next event.

Check total momentum and $E_k=\tfrac12m\sum_i\|\mathbf v_i\|^2$ immediately before and after each ball-ball impact. Friction removes $\mu mg\ell$ on a leg of length $\ell$ and a cushion removes $\tfrac12m(1-e^2)(v_n^-)^2$. A ball impact dissipates $m(1-k^2)(p-q)^2/4$, where $k$ is ball restitution and $p$ and $q$ are the incoming normal velocity components. For each ball potted or sent off the table, add the kinetic energy $\tfrac12mv^2$ carried away, using the speed recorded in the corresponding event's data. The initial kinetic energy equals the final kinetic energy of active balls plus friction losses, cushion losses, ball-impact losses and the energy carried away.

The solver seeds candidate angles using direct routes and routes with one cushion rebound. It explores angles and speeds up to $6\ \mathrm{m/s}$. The simulator follows each candidate through subsequent events, including any additional rebounds before or after the first ball contact. A successful candidate pots both objects, makes an object the first ball hit and keeps the cue ball on the table until all balls are at rest. Playback reports an inconclusive result if the simulation reaches its time limit with balls still moving and the cue has stayed in play. The solver reports its best successful candidate if any, an event trace for that shot and how many candidates it evaluated.

### Known limitations

The model detects and rejects simultaneous contacts that share a ball. This includes a ball hitting two other balls, hitting another ball and a cushion, touching two cushions, or reaching a pocket or table exit while another contact involves that ball. The engine groups contacts within 1 ns ($10^{-9}$ s) of the earliest contact and stops there before applying impulses or removing balls. Playback reports a terminal `simultaneous` event with the affected ball IDs in sorted order, and the solver skips the shot. Contacts on separate balls can resolve independently. The engine also rejects an impulse that would drive a ball into a solid cushion or another ball it is already touching. An impulse that separates touching bodies can resolve normally.

## Only one solution?

A layout usually has either zero solutions or infinitely many. If a shot succeeds with room to spare, a continuous range of nearby angles and speeds also succeeds. Several families can coexist. A family shares the first object hit, the pocket for each object ball, the potting order and cushion counts. Contacts count until each object is potted, and until the second pot for the cue ball. The paper method fixes the target pockets and builds a direct route with a vertical first object path and a horizontal cue path after impact, so it picks one family.

On the default 9 ft layout, the highest-ranked family hits yellow first, pots yellow in the top middle and then red in the top right, with zero cushion contacts. The search found angles from about **44.965° to 45.008°** and speeds from **0.984 to 6.000 m/s**. Its representative is **44.986° at 1.991 m/s**. The sampled margins there are **±0.021°** and **±0.995 m/s**. Another family pots the same balls in the same order with one cue cushion contact. Its representative is **282.122° at 4.581 m/s**, with sampled margins of **±0.008°** and **±1.418 m/s**.

“Best” means the largest sampled symmetric angular tolerance around a representative shot, with speed tolerance breaking ties. Each tolerance holds the other setting fixed and ends within the contiguous run of successful samples around the representative. A failed sample splits the slice. Finer gaps can still fall between samples. The displayed angle intervals and speed bounds project the sampled feasible region onto separate axes. Some combinations inside those bounds can fail. A family discovered only during boundary refinement may have an isolated sampled angle and a zero measured margin. In the simulator, **Solve** lists the families found, **Select shot** loads a representative for **Shoot**, and the cyan fan shows its sampled launch angles.

The `solve()` result includes `families` in ranked order, and `best` is the top family's `representative`. Each family reports its `signature`, `angleIntervals` in radians, `speedInterval` in m/s and two margins, `robustness.angleDegrees` in degrees and `robustness.speed` in m/s. An angle interval crossing 0° ends above one full turn.

## Browser and tests

In the simulator, **Random placement** creates a custom starting layout with clearance between the balls, cushions and pocket mouths. It clears the previous shot and results. Drag any ball to adjust the layout or choose a preset from **Examples**.

## How it is built

### Application architecture

The browser runs HTML, CSS and JavaScript ES modules directly. All simulator modules below live in `web/js/`, except for the shared language module in `assets/`.

| Module | Responsibility |
| --- | --- |
| `tables.js`, `physics.js`, `table-geometry.js` | Table models, physics simulation and shared rendering geometry. The engine reads the table model and runs without the DOM. |
| `layout.js` | Presets and random placement, using the engine’s pocket clearance checks. |
| `solver.js` | Simulates candidates and groups successful shots into ranked families. The UI runs it in a worker. |
| `acceptance.js` | Uses the engine to check potting directions and supplies the acceptance overlay in the top view. |
| `view2d.js`, `view3d.js`, `table-geometry3d.js` | Render replay frames with Canvas 2D and Three.js respectively. The 3D renderer uses the 3D geometry module for the table and pockets. |
| `ui.js`, `i18n.js`, `assets/lang.js` | Drive the simulator, translate its labels and share the language preference across the site. |
| `tests/` | Run the suite with `node --test` from the repository root. |

```text
layout.js → initial state → simulate() → frames and events → UI replay
                                                          ├─ Canvas 2D and Three.js views
                                                          └─ event table and verdict
initial state → solve() in the worker → ranked families → family controls in the UI
physics.js → acceptance.js → potting directions → overlay in the 2D view
```

An import map loads Three.js 0.170.0 and OrbitControls from a CDN. The physics engine also runs under Node.js 18 and later. There is no build step. GitHub Pages serves the repository root with Jekyll disabled. The guides load their Markdown and render equations in the browser. Internal links use relative paths.

### Development tools

```text
Claude desktop app → Anthropic cloud container → OpenAI Codex CLI
                                                 ↓ Git changes
GitHub Pages ← automatic publishing from main ← GitHub (cspiya/lycee-biliard)
```

The Claude desktop app provided the Anthropic cloud development container. OpenAI Codex CLI was installed there and signed in with a ChatGPT subscription. The Claude subscription had few usable tokens left, so one Claude acted as project coordinator and spoke with the owner. A separate Claude thread wrote prompts, started Codex runs, merged changes and pushed them. Codex wrote all deliverables as Maker and checked them as Reviewer.

GitHub Pages automatically publishes `main` from `cspiya/lycee-biliard`. [Live site](https://cspiya.github.io/lycee-biliard/)

### Review and publication workflow

```text
Owner request → Claude coordinator → Codex Maker(s) on Git worktrees
                                               ↓
                         merge → Codex Reviewer → verdict
                                                   ├─ approved → push to main → GitHub Pages
                                                   └─ numbered fixes → next Maker round → merge again
```

Maker prompts give the shared interface contract, file ownership and requested changes. Makers can work in parallel on separate Git worktrees. The Reviewer records an independent verdict in `process/reviews/`. The next Maker prompt links to the numbered fixes.

### Repository structure

```text
lycee-biliard/
├── index.html + assets/     Landing page and shared language module
├── web/                     Simulator (index.html, css/, js/)
├── tests/                   Node.js test suite
├── docs/en/ + docs/fr/       Guides rendered by docs/*/index.html
├── presentation/            Bilingual slide deck
├── process/                 prompts/, logs/, reviews/, notes/, runs.md, index.html
├── README.md                Project overview
├── .nojekyll                Disables Jekyll on Pages
└── package.json             ES modules and test command
```

<a id="statistics-r34"></a>

### Timeline and figures through R34

| Measure | Through R34 |
| --- | --- |
| Elapsed time on 6 December 2026 | Work started at 13:31 UTC. The first working version was ready at 13:59 UTC. R34 finished at 15:54:45 UTC, about 2 h 24 min after the start. |
| Codex runs | 38 completed runs, including 14 Reviewer rounds, plus one aborted run (R2). |
| Codex tokens and agent time | 2,752,264 tokens and 7,263 s of agent time (about 2 h 1 min). Parallel runs overlap, reducing the elapsed time they take compared with running them one after another. |
| Claude tokens | No precise measurement. |

[Run log through R34](../../process/runs.md)

### Project history

1. **R1.** A Maker designed the project.
2. **R2.** The Maker run was aborted after Codex waited on standard input (`stdin`).
3. **R3.** Four Makers worked in parallel on the engine, UI, documentation and slides, each in a separate Git worktree. Their changes were merged.
4. **R4.** The Reviewer requested six changes.
5. **R5a and R5b.** Two Makers addressed the R4 fixes in parallel.
6. **R6.** The Reviewer requested two fixes, covering pocket-mouth capture and the wording of the collision derivation.
7. **R7.** A Maker fixed both R6 items.
8. **R8.** The Reviewer requested two fixes, covering shots still in motion at the time limit and energy carried off the table.
9. **R9.** A Maker fixed both R8 items.
10. **R10.** The Reviewer requested three changes. The request to change the Pages base became obsolete after the repository was migrated to `lycee-biliard` for privacy, with all branches and commit history preserved.
11. **R11.** A Maker addressed the two remaining R10 items by detecting and reporting simultaneous impacts and updating the project history and records index.
12. **R12.** The Reviewer showed that a ball collision and cushion impact on the cue were resolved as separate impacts at the same time.
13. **R13.** A Maker extended the guard to simultaneous contacts sharing a ball, added a regression for the reviewer's shot, and updated the simulator messages, guides, and slides.
14. **R14.** The Reviewer requested three fixes covering impulses into existing contacts, cut angles for collisions between moving balls, and editing the layout after playback.
15. **R15.** A Maker added the impulse guard and regression tests, restricted cut angles to hits on stationary balls, and restored the editable starting layout after playback.
16. **R16.** The Reviewer requested one correction to the justification for neglecting air drag.
17. **R17.** A Maker clarified the air drag assumption in the guides and presentation.
18. **R18.** The Reviewer approved the correction.
19. **R19.** A Maker added a bilingual home page, a shared language preference and editable random layouts with seeded geometry tests.
20. **R20.** The Reviewer found that the simulator clamped negative angles to zero.
21. **R21.** A Maker accepted signed angles in the numeric field, normalized them modulo 360 degrees, and verified that -45° and 315° produce identical replays.
22. **R22.** The Reviewer approved the signed-angle fix.
23. **R23.** After owner feedback, the Maker aligned the physics, solver and views with the WPA mouths, reran the examples and verified the presets.
24. **R24.** The independent Reviewer approved the WPA geometry changes.
25. **R25.** The Maker added the 2D pocket acceptance overlay, ghost-ball reachability and engine consistency tests.
26. **R26.** R26a added four selectable table geometries, scaled presets, cross-table solver tests and animated 3D drop pockets. R26b corrected the presentation diagrams to match the 9 ft geometry and keep pockets round at any display size.
27. **R27.** The Maker redesigned the bilingual landing page with a lightweight 3D preview and an SVG fallback, shared language selection across all pages, translated the presentation and project records index, and updated prose alignment and guide width.
28. **R28.** The independent review reproduced two balls overlapping after entering the same pocket in the 3D replay.
29. **R29.** The 3D replay gives each ball a separate resting slot. The 2D view preserves the table proportions including the rails, draws circular pockets and accounts for device pixel ratio. The landing page uses circular pocket geometry.
30. **R30.** The landing hero uses the simulation's 3D renderer. The 2D view, 3D view and presentation share the circular pocket geometry. The landing wordmark is text only.
31. **R31.** The solver groups successful shots by outcome and ranks them by tolerance. The simulator plays each family and highlights its angles, and the guides and presentation explain the result.
32. **R32.** The Reviewer found that the 3D pocket geometry blocked the replay paths and that a sampled solver tolerance crossed a cue scratch. The review also corrected the descriptions of jaw rebounds and angle seeding.
33. **R33.** The Maker added recessed collection wells with circular rims, verified the R28 replay against the rendered geometry, refined and split sampled solver slices at failures, and corrected the guides and deck.
34. **R34.** The Reviewer requested fixes for 3D pocket visibility, the preset speed cap label and two documentation details.
35. **R35b.** The Maker clarified the side-pocket angle and robustness units, and documented how the application was built.
36. **R36.** The Maker added millimetre placement, true-scale pocket openings, replay kinematics and adjustable friction and restitution.
37. **R37.** Opened the cloth-side pocket entrances, checked full starting-position clearance, and added the seeded Monte Carlo experiment.
38. **R38.** The review found discrepancies in shot time limits, worked-example playback, pocket floor support, replay status, coordinate feedback and README statistics links.
39. **R39.** Shared the physics-based shot time limit, added exact example loaders and tested millimetre recipes, corrected the pocket drops and replay and coordinate feedback, and linked to the R34 statistics snapshot.
41. **R41.** Added the sticky simulation toolbar, settings tabs, synchronized event navigation and guides to the Monte Carlo results.
42. **R42.** Grouped the worked examples and presets in the Table tab and toolbar, and wrapped the shared 3D wooden frame around all six pockets.
43. **R43.** The review requested fixes to family selection results, the successful-shot preset and the elastic derivation and energy balance.
44. **R44.** Cleared replay results on family selection, restored default physics for the successful-shot preset and corrected the guides and slides.
45. **R45.** Replaced the reduced-speed preset with a frozen layout on all four table types and checked it with a dense solver search and seeded Monte Carlo sampling at the normal cap.
46. **R46.** Moved Monte Carlo below the table views and added a large result, confidence band and polar plot. The toolbar icon now takes students to the experiment. Review flagged the frozen preset, stale Monte Carlo results after input edits and old settings on the slide.
47. **R47.** Replaced the frozen layouts with measured clearances and recorded dense solver and seeded Monte Carlo results. Input edits now clear the Monte Carlo results, and the slide uses the simulator’s shot count and speed range.

The project records include the exact prompts, reviews and the run log with elapsed time and Codex token counts. [Project records](../../process/index.html)

- Maker excerpt: “You own: web/js/physics.js, web/js/solver.js, tests/*.test.mjs, package.json” [R3-engine-maker.md](../../process/prompts/R3-engine-maker.md)
- Reviewer excerpt: “then a numbered list of required fixes, each with file, problem, and concrete fix” [R4-reviewer.md](../../process/prompts/R4-reviewer.md)

## Student exercise sheet

1. **Introductory.** Draw the table, place all six pockets, and indicate the cushion contact lines. Find the contact point between balls whose centres are $2R$ apart.
2. **Introductory.** A ball starts at $0.600\ \mathrm{m/s}$. Calculate its stopping time and distance. Will it reach a pocket entry $1.50\ \mathrm m$ away?
3. **Intermediate.** Prove the normal exchange using the sum and product of the two normal components. Draw the two outgoing vectors at the first collision in the worked example.
4. **Intermediate.** Recalculate the minimum launch speed for the worked example without rounding intermediate results. Check why a launch at $1.15\ \mathrm{m/s}$ keeps the cue on the table.
5. **Advanced.** For the blocked layout, slide $b2$ perpendicular to $CG_1$. Find the offset that makes the approach exactly grazing, then check the result in the simulator.
6. **Challenge.** Design a shot involving a cushion. Predict the rebound with $e=0.9$, trace the expected potting order, and compare the events with `dt` set to $0.001\ \mathrm s$ and $0.00005\ \mathrm s$. Use the energy balance to interpret the results.
