# Conception de la simulation de billard

## 1. Objectif et niveau de réalisme

Le projet s'adresse à des élèves de terminale générale qui suivent les spécialités mathématiques et physique-chimie. Les élèves prévoient un coup sur papier, confrontent leur prévision à une simulation et expliquent le résultat à l'aide des vecteurs, de la deuxième loi de Newton et des lois de conservation. Le modèle reproduit les trajectoires rectilignes, l'arrêt progressif, les rebonds et les transferts de mouvement entre billes.

L'effet donné à une bille est écarté, car il impose d'introduire la vitesse angulaire et le moment des forces et peut modifier la direction après un contact. Un seul coefficient de frottement effectif représente le roulement et le glissement, ce qui permet d'utiliser une même loi du mouvement entre les événements. Les bandes sont supposées rigides, ce qui évite de modéliser leur compression et la durée du contact. La résistance de l'air est négligée, car son effet est faible par rapport au frottement entre la bille et la table aux vitesses considérées.

## 2. Table, billes et frottement

On considère une table horizontale rectangulaire de dimensions $L\times W$ et un repère orthonormé dont l'origine est à un coin et les axes sont parallèles aux bords. Une bille est représentée par un disque rigide de rayon $R$ et de masse $m$, dont le centre a pour vecteur position $\mathbf r=(x,y)$ et pour vecteur vitesse $\mathbf v=(v_x,v_y)$. Les grandeurs sont exprimées en unités SI.

La réaction normale de la table compense le poids. Lorsque la bille se déplace, la force horizontale et la deuxième loi de Newton s'écrivent

$$
\mathbf F=-\mu m g\frac{\mathbf v}{\|\mathbf v\|},\qquad
m\frac{d\mathbf v}{dt}=\mathbf F.
$$

Pour un trajet qui débute en $\mathbf r_0$ avec une vitesse non nulle $\mathbf v_0$, on pose $v_0=\|\mathbf v_0\|$, $\mathbf u=\mathbf v_0/v_0$ et $a=\mu g$. L'accélération reste constante jusqu'au prochain événement ou jusqu'à l'arrêt.

$$
\mathbf v(t)=(v_0-at)\mathbf u,\qquad
\mathbf r(t)=\mathbf r_0+\left(v_0t-\tfrac12at^2\right)\mathbf u.
$$

Pour $a>0$, la durée avant l'arrêt vaut $t_s=v_0/a$ et la distance d'arrêt $d_s=v_0^2/(2a)$. Après une distance parcourue $d$, la norme de la vitesse vérifie $v^2=v_0^2-2ad$. Une bille arrêtée reste immobile jusqu'à un choc. Pour $\mu=0$, la vitesse reste constante entre les contacts et il n'y a pas d'arrêt par frottement.

## 3. Rebonds sur les bandes et jeu par bande

Hors des poches, les droites sur lesquelles se trouve le centre au contact d'une bande sont $x=R$, $x=L-R$, $y=R$ et $y=W-R$. Sur une bande verticale, on applique $v_x^+=-e v_x^-$ et $v_y^+=v_y^-$. Sur une bande horizontale, on applique $v_y^+=-e v_y^-$ et $v_x^+=v_x^-$. Par défaut, $e=1$ donne un rebond avec des angles d'incidence et de réflexion égaux. Le coefficient de restitution normal facultatif $0\le e<1$ réduit la norme de la composante normale de la vitesse.

Pour un coup à une bande avec $e=1$, on construit le symétrique du point visé pour le centre de la bille par symétrie axiale par rapport à la droite de contact choisie. On trace le segment du centre initial vers ce point image. Son intersection avec la droite de contact donne le point de rebond. On vérifie que ce point appartient à une partie jouable de la bande, que les deux segments sont dégagés et que la distance d'arrêt couvre le trajet entier. Pour $e<1$, les angles diffèrent en général et la construction par symétrie ne donne plus le trajet après le rebond.

## 4. Chocs entre billes

Le seuil de contact est $\|\mathbf r_2-\mathbf r_1\|\le 2R$. On applique la loi du choc au premier contact uniquement si les billes se rapprochent suivant la droite des centres. Pour des vitesses constantes, on pose $\mathbf q=\mathbf r_2-\mathbf r_1$ et $\mathbf w=\mathbf v_2-\mathbf v_1$ au début du trajet. En développant $\|\mathbf q+t\mathbf w\|^2=4R^2$, on obtient

$$
(\mathbf w\cdot\mathbf w)t^2+2(\mathbf q\cdot\mathbf w)t+\mathbf q\cdot\mathbf q-4R^2=0.
$$

On retient la première racine positive ou nulle dans l'intervalle étudié pour laquelle les billes se rapprochent. Avec frottement et une bille cible immobile, on résout la même équation géométrique du second degré en fonction de la distance $s$, en remplaçant $t\mathbf w$ par $-s\mathbf u$. On résout ensuite $s=v_0t-\tfrac12at^2$ pour trouver le premier instant dans $[0,t_s]$. Si les deux billes bougent et que leur accélération relative est non nulle, le carré de la norme de leur position relative donne en général une équation du quatrième degré en $t$. L'équation du second degré obtenue à vitesses constantes reste exacte si l'accélération relative est nulle.

Au contact, on pose $\mathbf n=(\mathbf r_2-\mathbf r_1)/(2R)$ et on choisit un vecteur unitaire $\boldsymbol\tau$ perpendiculaire à $\mathbf n$. On décompose chaque vitesse par projection sur $\mathbf n$ et $\boldsymbol\tau$. L'impulsion du choc est dirigée selon $\mathbf n$, donc chaque composante tangentielle est conservée. Pour un choc élastique, la conservation de la quantité de mouvement totale $m(\mathbf v_1+\mathbf v_2)$ et de l'énergie cinétique totale $\tfrac12m(\|\mathbf v_1\|^2+\|\mathbf v_2\|^2)$ donne deux possibilités pour les composantes normales. Elles peuvent garder leur valeur ou s'échanger. Les billes qui se rapprochent les échangent, ce qui leur permet de s'écarter. En posant $b=(\mathbf v_1^- -\mathbf v_2^-)\cdot\mathbf n$, on obtient

$$
\mathbf v_1^+=\mathbf v_1^- - b\mathbf n,\qquad
\mathbf v_2^+=\mathbf v_2^- + b\mathbf n.
$$

Si la bille 2 était immobile, elle repart suivant la normale et la bille 1 suivant la tangente. Lorsque les deux vitesses après le choc sont non nulles, elles forment un angle de $90^\circ$. Lors d'un choc frontal, la bille 1 s'arrête. Un contact exactement rasant ne transmet aucune vitesse.

## 5. Scénario A - Trois billes sur la table

**Énoncé.** Sur une table de $2{,}00\times1{,}00\ \mathrm m$, on prend $R=0{,}030\ \mathrm m$, $m=0{,}17\ \mathrm{kg}$, $g=10\ \mathrm{m/s^2}$ et $\mu=0{,}020$, d'où $a=0{,}20\ \mathrm{m/s^2}$. Les centres de la bille blanche, de la bille 1 et de la bille 2 sont initialement en $(0{,}30\,;\,0{,}50)$, $(0{,}90\,;\,0{,}50)$ et $(1{,}50\,;\,0{,}50)$, en mètres. Seule la blanche se déplace initialement, à $0{,}70\ \mathrm{m/s}$ dans le sens des $x$ croissants. Déterminer l'ordre, les dates et les positions des chocs, puis la position d'arrêt de la dernière bille.

**Corrigé.**

1. La blanche touche la bille 1 quand son centre atteint $x=0{,}90-2R=0{,}84\ \mathrm m$. Elle parcourt $0{,}54\ \mathrm m$ et arrive à $\sqrt{0{,}70^2-2a(0{,}54)}=0{,}52345\ \mathrm{m/s}$. La durée est $(0{,}70-0{,}52345)/a\approx0{,}883\ \mathrm s$. La blanche s'arrête au contact et la bille 1 prend sa vitesse.
2. La bille 1 touche la bille 2 quand son centre atteint $x=1{,}50-2R=1{,}44\ \mathrm m$, après avoir parcouru $0{,}54\ \mathrm m$. Le carré de sa vitesse passe de $0{,}274$ à $0{,}058\ \mathrm{m^2/s^2}$. Elle arrive donc à $0{,}24083\ \mathrm{m/s}$. Ce deuxième trajet dure environ $1{,}413\ \mathrm s$ et le choc a lieu environ $2{,}296\ \mathrm s$ après le lancement. La bille 1 s'arrête et la bille 2 prend sa vitesse.
3. La bille 2 parcourt $0{,}058/(2a)=0{,}145\ \mathrm m$ avant de s'arrêter en $(1{,}645\,;\,0{,}50)$, sans atteindre de bande.

Pour les variantes, réduire la vitesse de lancement à $0{,}60\ \mathrm{m/s}$ et déterminer où la bille 1 s'arrête avant d'atteindre la bille 2. Déplacer la bille 1 en $(0{,}90\,;\,0{,}53)$ et prévoir sa direction après le choc. Replacer ensuite la bille 2 dans cette direction pour retrouver la succession des deux chocs.

## 6. Scénario B - Empocher une bille annoncée

Sur une table de dimensions $L\times W$, on place les centres des six poches en $(0,0)$, $(L,0)$, $(0,W)$, $(L,W)$, $(L/2,0)$ et $(L/2,W)$. Une bille est empochée dès que son centre atteint ou pénètre dans un disque de capture de rayon $0{,}060\ \mathrm m$ centré sur une poche. Ailleurs, on applique le modèle de bandes rectilignes de la section 3. Si la capture et le rebond sur une bande surviennent au même instant, la capture est prioritaire. Cette approximation représente l'ouverture des poches sans modéliser leurs becs ni la chute de la bille.

Dans les règles simplifiées du jeu de la 8 retenues pour l'exercice, on annonce une bille objet et une poche avant de jouer. Le coup est réussi si la bille annoncée entre dans la poche annoncée sans faute. Empocher la blanche ou toucher d'abord une autre bille constitue une faute.

On note $C$ le centre de la blanche, $O$ celui de la bille objet et $P$ celui de la poche annoncée. La direction visée pour la bille objet est $\mathbf n=(P-O)/\|P-O\|$. Au contact, le centre de la bille fantôme est $G=O-2R\mathbf n$. La blanche doit suivre la direction $\mathbf u=(G-C)/\|G-C\|$. L'angle de coupe vaut $\theta=\arccos(\mathbf u\cdot\mathbf n)$. Un coup direct exige $\cos\theta>0$, un trajet dégagé jusqu'à $G$ et un trajet dégagé pour la bille objet jusqu'au disque de capture. Si la blanche parcourt $d_c$ jusqu'à $G$ et la bille objet $d_o$ jusqu'à la capture, la bille objet reçoit une vitesse égale à la vitesse de la blanche au contact multipliée par $\cos\theta$. En remontant le calcul depuis une vitesse nulle au seuil de capture, on obtient la vitesse minimale théorique de lancement

$$
v_{0,\min}=\sqrt{2ad_c+\frac{2ad_o}{\cos^2\theta}}.
$$

Pour arriver avec une vitesse strictement positive, on choisit une vitesse supérieure à ce seuil et on vérifie que la trajectoire qui en résulte pour la blanche ne mène pas à une poche.

**Exemple corrigé.** On reprend les paramètres du scénario A sur une table de largeur $W=1{,}60\ \mathrm m$ et de longueur $L=2{,}00\ \mathrm m$. On annonce la poche du milieu de la bande inférieure $P=(1{,}00\,;\,0)$, avec $O=(1{,}00\,;\,0{,}86)$ et $C=(0{,}55\,;\,1{,}52)$, en mètres. On obtient $\mathbf n=(0\,;\,-1)$, $G=(1{,}00\,;\,0{,}92)$ et $G-C=(0{,}45\,;\,-0{,}60)$. La blanche doit parcourir $d_c=0{,}75\ \mathrm m$ suivant $\mathbf u=(0{,}60\,;\,-0{,}80)$, ce qui donne $\theta=\arccos(0{,}80)\approx36{,}87^\circ$.

La bille objet atteint le disque de capture en $(1{,}00\,;\,0{,}060)$ après $d_o=0{,}80\ \mathrm m$. Sa vitesse minimale juste après le choc est $\sqrt{2a(0{,}80)}\approx0{,}566\ \mathrm{m/s}$. La blanche doit donc arriver à environ $0{,}707\ \mathrm{m/s}$. La vitesse minimale de lancement vaut $\sqrt{0{,}30+0{,}50}\approx0{,}894\ \mathrm{m/s}$. À ce seuil, la blanche repart horizontalement vers la droite à environ $0{,}424\ \mathrm{m/s}$ et s'arrête après $0{,}45\ \mathrm m$, à l'écart des poches.

Pour une troisième bille immobile, on mesure la distance de son centre à chacun des deux segments parcourus. On projette le centre sur la droite qui porte le segment et, si le projeté tombe en dehors du segment, on prend l'extrémité la plus proche. On compare ensuite la distance à $2R$. Une distance inférieure à $2R$ bloque le trajet prévu. L'égalité correspond à un contact rasant, donc on garde une marge pour réussir le coup. Si le troisième centre est en $(0{,}70\,;\,1{,}18)$, ses distances au segment de la blanche et à celui de la bille objet valent respectivement $0{,}084\ \mathrm m$ et environ $0{,}439\ \mathrm m$, toutes deux supérieures à $0{,}060\ \mathrm m$. Il se trouve aussi en arrière du trajet de la blanche après le choc. En le déplaçant en $(0{,}775\,;\,1{,}22)$, on le place au milieu du trajet initial de la blanche, qui touche alors cette bille en premier. En le plaçant plutôt en $(1{,}00\,;\,0{,}40)$, on bloque le trajet de la bille objet vers la poche.

## 7. Méthode numérique et validation

On retient une simulation par événements, avec un mouvement calculé exactement entre deux événements. Après chaque événement, on recalcule les instants possibles d'arrêt, de rebond, de contact entre billes et de capture. On ne retient que les racines dans l'intervalle de validité du mouvement, borné si nécessaire par le premier arrêt. Pour une équation du quatrième degré, on calcule numériquement les racines réelles, on vérifie la distance et la condition de rapprochement, puis on retient la première racine admissible. On traite ensemble les événements simultanés indépendants. Les chocs simultanés qui impliquent une même bille sont signalés comme hors du modèle de chocs à deux billes. On utilise une tolérance numérique pour les comparaisons de temps et de contact, et on écarte les contacts entre billes qui s'éloignent pour éviter de répéter un événement au même instant. S'il ne reste aucun événement et qu'une bille se déplace encore, on avance jusqu'à la fin de la durée d'observation demandée.

Pour comparer, on peut appliquer la méthode d'Euler explicite avec un pas fixe $\Delta t=1\ \mathrm{ms}$, en posant $\mathbf r_{k+1}=\mathbf r_k+\mathbf v_k\Delta t$ et $\mathbf v_{k+1}=\mathbf v_k+\mathbf a_k\Delta t$. On raccourcit le dernier pas de mouvement si un arrêt survient pendant ce pas. Un test de recouvrement en fin de pas peut décaler ou manquer un choc. On divise le pas par deux pour étudier la convergence. La simulation par événements n'a pas de pas d'intégration. On échantillonne ses trajectoires tous les $1/50\ \mathrm s$ pour les tracés et les animations.

Avec $\mu=0$, $e=1$ et sans capture, on vérifie que l'énergie cinétique totale est constante à la tolérance numérique près. On vérifie la conservation du vecteur quantité de mouvement et de l'énergie cinétique lors de chaque choc entre billes. Avec frottement, pour chaque bille, la perte d'énergie cinétique sur un segment libre de longueur $d$ vaut $\mu mgd$. Un rebond avec $e<1$ dissipe $\tfrac12m(1-e^2)(v_n^-)^2$, où $v_n^-$ est la composante normale de la vitesse avant le rebond. On comptabilise séparément l'énergie cinétique qu'une bille empochée emporte en quittant la table.

## 8. Choix techniques et reproduction des résultats

On utilisera Python 3, NumPy pour les vecteurs et le calcul des racines, et Matplotlib pour les tracés et les animations. L'organisation prévue comprend `src/` pour le modèle et le lanceur de scénarios, `tests/` pour les tests pytest, `results/` pour les tracés PNG et les animations GIF générés, et `docs/` pour les deux documents de conception.

Une fois le programme réalisé, installer les versions des dépendances indiquées dans le projet, dont Pillow pour l'export GIF, puis exécuter `python -m src.run_scenarios --output results` à la racine du dépôt. Le lanceur utilisera les conditions initiales et les paramètres définis ici, et enregistrera les paramètres utilisés et les dates des chocs avec les figures. Lancer les tests unitaires avec `python -m pytest`. Ils couvriront l'arrêt sans inversion de la vitesse, les rebonds avec et sans perte d'énergie, le premier contact et les contacts manqués ou rasants, les conservations lors d'un choc entre masses égales, la succession des chocs entre trois billes, les captures, les obstacles et les fautes.

## 9. Pistes pour une fiche d'exercices

1. **Initiation** - Tracer le repère orthonormé, calculer une distance entre centres et projeter une vitesse sur les axes. Mobiliser le produit scalaire et la trigonométrie étudiés au lycée.
2. **Intermédiaire** - Appliquer la deuxième loi de Newton au modèle du mouvement de translation, établir $v(t)$ et la distance d'arrêt, puis résoudre le scénario A. Relier les dérivées de la position et de la vitesse à l'étude du mouvement en terminale.
3. **Intermédiaire** - Construire un coup à une bande par symétrie axiale et déterminer la vitesse après le rebond. Comparer les directions d'arrivée et de départ à l'aide du produit scalaire.
4. **Approfondissement** - Établir l'équation du second degré pour le contact, justifier le choix de la racine et démontrer la règle des $90^\circ$ pour une bille cible initialement immobile. Réinvestir le second degré et prolonger l'étude de la mécanique par la conservation de la quantité de mouvement et de l'énergie cinétique lors d'un choc.
5. **Défi** - Résoudre le scénario B, déplacer l'obstacle de part et d'autre de la limite du contact rasant et comparer les résultats d'Euler et de la simulation par événements. Expliquer les écarts à l'aide d'une étude de convergence et d'un bilan énergétique.

Références aux programmes de spécialité. [Mathématiques](https://www.education.gouv.fr/sites/default/files/document/SP8_MENJ_1159506.pdf-232677.pdf#page=455) et [physique-chimie](https://www.education.gouv.fr/bo/19/Special8/MENE1921249A.htm).
