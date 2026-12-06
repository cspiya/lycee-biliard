# Billiards simulation design

## 1. Goal and level of realism

The project is for students in Terminale générale taking the mathematics and physics-chemistry specialities. Students predict a shot on paper, compare it with a simulation and explain the result using vectors, Newton's second law and conservation laws. The model reproduces straight paths, gradual stopping, rebounds, and transfers of motion between balls.

Spin is omitted because it requires angular velocity and torque and can change the direction after contact. Rolling and sliding are represented by a single effective friction coefficient so students can use one law for the motion between events. Cushions are treated as rigid, which avoids modelling compression and contact duration. Air resistance is neglected because its effect is small compared with ball-table friction at the speeds considered here.

## 2. Table, balls and friction

Use a horizontal rectangular table of dimensions $L\times W$ and an orthonormal frame with its origin at a corner and axes along the sides. A ball is a rigid disc of radius $R$ and mass $m$, with centre position vector $\mathbf r=(x,y)$ and velocity vector $\mathbf v=(v_x,v_y)$. Use SI units.

The table's normal reaction balances the weight. While the ball moves, the horizontal force and Newton's second law give

$$
\mathbf F=-\mu m g\frac{\mathbf v}{\|\mathbf v\|},\qquad
m\frac{d\mathbf v}{dt}=\mathbf F.
$$

For a segment starting at $\mathbf r_0$ with nonzero velocity $\mathbf v_0$, let $v_0=\|\mathbf v_0\|$, $\mathbf u=\mathbf v_0/v_0$ and $a=\mu g$. The acceleration is constant until an event interrupts the segment or the ball stops.

$$
\mathbf v(t)=(v_0-at)\mathbf u,\qquad
\mathbf r(t)=\mathbf r_0+\left(v_0t-\tfrac12at^2\right)\mathbf u.
$$

For $a>0$, the stopping time is $t_s=v_0/a$, the stopping distance is $d_s=v_0^2/(2a)$, and after travelling a distance $d$ the speed satisfies $v^2=v_0^2-2ad$. A stopped ball stays still until struck. For $\mu=0$, velocity is constant between contacts and there is no frictional stop.

## 3. Cushion rebounds and bank shots

Away from pockets, the lines of contact for ball centres are $x=R$, $x=L-R$, $y=R$ and $y=W-R$. At a vertical cushion, apply $v_x^+=-e v_x^-$ and $v_y^+=v_y^-$. At a horizontal cushion, apply $v_y^+=-e v_y^-$ and $v_x^+=v_x^-$. The default $e=1$ gives a specular rebound. The optional normal restitution coefficient $0\le e<1$ reduces the normal speed.

For a single bank shot with $e=1$, reflect the desired centre target across the chosen centre-contact line using axial symmetry. Draw the segment from the starting centre to the reflected target. Where it crosses the cushion line is the bounce point. Check that the point lies on a playable section of that cushion, both legs are clear, and the stopping distance covers the total path. For $e<1$ the angles generally differ and the mirror construction no longer gives the outgoing path.

## 4. Ball-ball collisions

The contact threshold is $\|\mathbf r_2-\mathbf r_1\|\le 2R$. Apply an impact at first contact only if the balls are approaching along the line of centres. With constant velocities, write $\mathbf q=\mathbf r_2-\mathbf r_1$ and $\mathbf w=\mathbf v_2-\mathbf v_1$ at the start of the segment. Expanding $\|\mathbf q+t\mathbf w\|^2=4R^2$ gives

$$
(\mathbf w\cdot\mathbf w)t^2+2(\mathbf q\cdot\mathbf w)t+\mathbf q\cdot\mathbf q-4R^2=0.
$$

Keep the earliest nonnegative approaching root within the current segment. With friction and a stationary target, solve the same geometric quadratic in distance $s$ by replacing $t\mathbf w$ with $-s\mathbf u$, then solve $s=v_0t-\tfrac12at^2$ for the first time in $[0,t_s]$. With two moving balls whose relative acceleration is nonzero, squaring their quadratic relative position generally gives a quartic in time. The constant-velocity quadratic is exact when relative acceleration vanishes.

At contact let $\mathbf n=(\mathbf r_2-\mathbf r_1)/(2R)$ and let $\boldsymbol\tau$ be a perpendicular unit vector. Decompose each velocity by projecting onto $\mathbf n$ and $\boldsymbol\tau$. The impulse acts along $\mathbf n$, so each tangential component is unchanged. Conservation of total momentum $m(\mathbf v_1+\mathbf v_2)$ and total kinetic energy $\tfrac12m(\|\mathbf v_1\|^2+\|\mathbf v_2\|^2)$ gives two possibilities for the normal components: unchanged or exchanged. Approaching balls exchange them so they can separate. Thus, with $b=(\mathbf v_1^- -\mathbf v_2^-)\cdot\mathbf n$,

$$
\mathbf v_1^+=\mathbf v_1^- - b\mathbf n,\qquad
\mathbf v_2^+=\mathbf v_2^- + b\mathbf n.
$$

If ball 2 was at rest, it leaves along the normal while ball 1 leaves along the tangent. When both outgoing velocities are nonzero they form a $90^\circ$ angle. In a head-on hit, ball 1 stops. An exact grazing contact transfers no speed.

## 5. Scenario A - Three balls on the table

**Exercise.** On a $2.00\times1.00\ \mathrm m$ table, take $R=0.030\ \mathrm m$, $m=0.17\ \mathrm{kg}$, $g=10\ \mathrm{m/s^2}$ and $\mu=0.020$, so $a=0.20\ \mathrm{m/s^2}$. The cue ball, ball 1 and ball 2 start at $(0.30,0.50)$, $(0.90,0.50)$ and $(1.50,0.50)$ in metres. Only the cue ball moves initially, at $0.70\ \mathrm{m/s}$ along $+x$. Find the order, times and positions of the impacts, then locate the final stop.

**Solution.**

1. The cue ball first contacts ball 1 at $x=0.90-2R=0.84\ \mathrm m$. It travels $0.54\ \mathrm m$ and arrives at $\sqrt{0.70^2-2a(0.54)}=0.52345\ \mathrm{m/s}$. It takes $(0.70-0.52345)/a\approx0.883\ \mathrm s$. The cue ball stops at contact and ball 1 takes its speed.
2. Ball 1 contacts ball 2 at $x=1.50-2R=1.44\ \mathrm m$ after another $0.54\ \mathrm m$. Its squared speed falls from $0.274$ to $0.058\ \mathrm{m^2/s^2}$, so it arrives at $0.24083\ \mathrm{m/s}$. The second leg takes about $1.413\ \mathrm s$, placing the impact about $2.296\ \mathrm s$ after launch. Ball 1 stops and ball 2 takes its speed.
3. Ball 2 travels $0.058/(2a)=0.145\ \mathrm m$ before stopping at $(1.645,0.50)$, without reaching a cushion.

For variants, lower the launch speed to $0.60\ \mathrm{m/s}$ and find where ball 1 stops before reaching ball 2. Move ball 1 to $(0.90,0.53)$ and predict its outgoing direction. Then reposition ball 2 along that direction to restore the two-impact sequence.

## 6. Scenario B - Potting a called ball

On a table of dimensions $L\times W$, place six pocket centres at $(0,0)$, $(L,0)$, $(0,W)$, $(L,W)$, $(L/2,0)$ and $(L/2,W)$. Each pocket captures a ball when its centre first enters or reaches a capture circle of radius $0.060\ \mathrm m$ about the pocket centre. Use the straight cushions from section 3 elsewhere. A pocket takes priority at a tied capture and cushion event. This approximates the pocket opening without modelling jaws or drop dynamics.

Under the simplified classroom 8-ball rules, call an object ball and a pocket before shooting. The shot succeeds when the called ball goes into the called pocket without a foul. Potting the cue ball or hitting a different ball first is a foul.

For cue centre $C$, object centre $O$ and called pocket centre $P$, aim the object ball along $\mathbf n=(P-O)/\|P-O\|$. The ghost-ball centre at impact is $G=O-2R\mathbf n$. The required cue direction is $\mathbf u=(G-C)/\|G-C\|$ and the cut angle is $\theta=\arccos(\mathbf u\cdot\mathbf n)$. A direct hit requires $\cos\theta>0$ and clear paths to $G$ and to the capture circle. If the cue travels $d_c$ to $G$ and the object ball travels $d_o$ to capture, the object ball receives the fraction $\cos\theta$ of the cue's impact speed. Working backwards from zero speed at the capture boundary gives the theoretical minimum launch speed

$$
v_{0,\min}=\sqrt{2ad_c+\frac{2ad_o}{\cos^2\theta}}.
$$

For arrival with positive speed choose a speed above this threshold and check the resulting cue path for a scratch.

**Worked example.** Use the parameters of scenario A. Call the lower middle pocket $P=(1.00,0)$, with $O=(1.00,0.86)$ and $C=(0.55,1.52)$ in metres on a table of width $W=1.60\ \mathrm m$ and length $L=2.00\ \mathrm m$. Then $\mathbf n=(0,-1)$, $G=(1.00,0.92)$ and $G-C=(0.45,-0.60)$. The cue must travel $d_c=0.75\ \mathrm m$ along $\mathbf u=(0.60,-0.80)$, giving $\theta=\arccos(0.80)\approx36.87^\circ$.

The object ball reaches the pocket circle at $(1.00,0.060)$ after $d_o=0.80\ \mathrm m$. Its minimum outgoing speed is $\sqrt{2a(0.80)}\approx0.566\ \mathrm{m/s}$, so the cue must arrive at about $0.707\ \mathrm{m/s}$. The minimum launch speed is $\sqrt{0.30+0.50}\approx0.894\ \mathrm{m/s}$. At this threshold, the cue leaves the impact horizontally to the right at about $0.424\ \mathrm{m/s}$ and stops after $0.45\ \mathrm m$, clear of the pockets.

For a stationary third ball, measure the distance from its centre to each of the two finite path segments. Project the centre onto the segment line, use the nearest endpoint if the projection falls outside, and compare the distance with $2R$. A distance below $2R$ blocks the planned path. Equality is a grazing limit, so a robust shot needs clearance. With the third centre at $(0.70,1.18)$, the distances to the cue and object segments are $0.084\ \mathrm m$ and about $0.439\ \mathrm m$, both above $0.060\ \mathrm m$. It also lies behind the cue's outgoing path. Moving it to $(0.775,1.22)$ places it midway along the cue segment and makes it the first ball hit. Moving it instead to $(1.00,0.40)$ blocks the object ball on its way to the pocket.

## 7. Numerical method and validation

Use an event-driven simulation with exact motion between events. Recompute candidate stopping, cushion, ball contact and pocket times after each event. Use only roots in the current motion interval, ending the interval at the earliest stop if necessary. For a quartic, compute real roots numerically, check the original distance and approach condition, and select the earliest valid root. Treat independent simultaneous events together. Flag simultaneous impacts sharing a ball as outside the binary-impact model. Use a numerical tolerance for time and contact comparisons and exclude separating contacts to avoid repeated events at the same instant. With no remaining event, advance to the requested observation horizon if any ball is still moving.

A fixed-step forward Euler comparison can use $\Delta t=1\ \mathrm{ms}$, with $\mathbf r_{k+1}=\mathbf r_k+\mathbf v_k\Delta t$ and $\mathbf v_{k+1}=\mathbf v_k+\mathbf a_k\Delta t$, clipping the final moving substep at a stop. End-of-step overlap tests can mistime or miss impacts. Halve the step to study convergence. The event-driven solver has no integration step. Sample its trajectories for plots and animation every $1/50\ \mathrm s$.

With $\mu=0$, $e=1$ and no captures, check that total kinetic energy is constant within numerical tolerance. Check vector momentum and kinetic energy across each ball-ball collision. With friction, the kinetic energy loss along a free segment of length $d$ is $\mu mgd$ per ball. A cushion with $e<1$ removes $\tfrac12m(1-e^2)(v_n^-)^2$, where $v_n^-$ is the incoming normal component. Account separately for the kinetic energy carried out of the table by a captured ball.

## 8. Planned implementation and reproduction

Use Python 3, NumPy for vectors and root calculations, and Matplotlib for plots and animations. The planned layout is `src/` for the model and scenario runner, `tests/` for pytest, `results/` for generated PNG plots and GIF animations, and `docs/` for the two design documents.

Once implemented, install the project's recorded dependency versions, including Pillow for GIF export, and run `python -m src.run_scenarios --output results` from the repository root. The runner will use the initial conditions and parameters documented here, and record the run parameters and impact times alongside the figures. Run `python -m pytest` for unit tests. Cover stopping without velocity reversal, cushion reflections with both restitution settings, first contact and missed or grazing contacts, equal-mass momentum and energy conservation, the three-ball sequence, and pocket captures, obstructions and fouls.

## 9. Student exercise sheet

1. **Introductory** - Draw the orthonormal frame, calculate a distance between centres and project a velocity onto the axes. Use the scalar product and trigonometry from the lycée mathematics pathway.
2. **Intermediate** - Apply Newton's second law to the model for translational motion, derive $v(t)$ and the stopping distance, then solve scenario A. Relate the derivatives of position and velocity to the Terminale motion topics.
3. **Intermediate** - Construct a bank shot by axial symmetry and derive the reflected velocity. Compare departures and arrivals using the scalar product.
4. **Advanced** - Derive the contact quadratic, justify which root is physical and prove the $90^\circ$ rule for an initially stationary target. Use the lycée quadratic toolkit and extend the mechanics work to momentum and kinetic energy conservation during an impact.
5. **Challenge** - Solve scenario B, move the obstruction across the grazing limit and compare Euler with event-driven predictions. Use a numerical convergence study and an energy balance to explain discrepancies.

Curriculum references for mathematics and physics-chemistry. [Mathematics speciality](https://www.education.gouv.fr/sites/default/files/document/SP8_MENJ_1159506.pdf-232677.pdf#page=455) and [Physics-chemistry speciality](https://www.education.gouv.fr/bo/19/Special8/MENE1921249A.htm).
