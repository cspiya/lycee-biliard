# Lycee Billiard - physique et préparation d'un coup

## Jeu et règles simplifiées

Ce simulateur de billard à six poches s'adresse aux élèves de terminale qui suivent les spécialités mathématiques et physique-chimie. On joue avec exactement trois billes, la blanche (`cue`) et deux billes objets (`b1` et `b2`). On choisit une direction et une vitesse de lancer limitée à $6\ \mathrm{m/s}$. La première bille touchée par la blanche doit être une bille objet. Il faut empocher les deux billes objets en un seul coup et garder la blanche sur la table. La blanche peut rebondir sur une bande avant de toucher sa première bille.

## Commandes du simulateur

La barre d’outils fixe regroupe le tir, la lecture, la réinitialisation, le placement aléatoire, le solveur et un raccourci vers l’expérience de Monte-Carlo. Réglez l’angle et la vitesse juste à côté. Les onglets Table, Physique, Positions et Affichage regroupent les autres réglages.

Dans la vue 3D, activez **Blanche** pour suivre la bille pendant la lecture ou en déplaçant le curseur. La caméra suit la visée lorsque la bille est immobile. Si la blanche est empochée, la caméra reste en place et regarde dans la poche. Faites glisser la vue 3D ou choisissez un autre préréglage pour désactiver le suivi.

### Positions initiales au millimètre

Saisissez les coordonnées x et y du centre de chaque bille en mètres, au millimètre près. En 2D, l’origine est au coin inférieur gauche de la surface de jeu. L’axe x suit la grande bande vers la droite et l’axe y monte. Les champs se mettent à jour après un glisser-déposer, un placement aléatoire, le choix d’un préréglage ou un changement de table. Le centre doit rester à au moins un rayon de chaque bord. La bille doit dégager les poches et les autres billes. La dernière position valide est conservée si la saisie est refusée. Les placements avec des contacts exacts affichent les décimales nécessaires pour les conserver.

### Lire le replay

Utilisez la barre d’outils pour lire, mettre en pause, avancer image par image ou déplacer le curseur. Les résultats mettent en évidence le dernier événement à l’instant choisi ou avant et le font défiler dans la liste. Sélectionnez un événement pour y aller. Le tableau cinématique se met à jour au même instant. Le tableau donne la position en m, les composantes et la norme de la vitesse en m/s, ainsi que les composantes et la norme de l’accélération de frottement en m/s². Quand une bille roule, son accélération est opposée à sa vitesse. Au repos, elle est nulle. En 2D, activez les flèches ou suivez les trajectoires. Une croix marque un choc entre billes, un carré une bande et un cercle une poche. Sur le graphe de vitesse, le curseur indique l’instant choisi. Chaque portion de roulement a pour pente −μg. Les portions horizontales à zéro correspondent au repos et les sauts montrent les changements instantanés de vitesse.

### Régler les paramètres physiques

Le coefficient de résistance au roulement μ fixe la décélération μg. Sa valeur par défaut est 0,015, la plage de réglage va de 0,005 à 0,050 et les valeurs usuelles sur tapis vont de 0,005 à 0,015. Le coefficient de restitution des bandes e donne le rapport des vitesses normales après et avant le rebond. La composante normale conserve une fraction e² de son énergie cinétique. La valeur par défaut est 0,90, la plage va de 0,50 à 1,00 et les valeurs usuelles au pool vont de 0,60 à 0,90. La restitution entre billes règle la part de vitesse relative conservée le long de la ligne des centres après un choc. La valeur par défaut de 1 correspond à un choc élastique. Le solveur et l’aide à la visée utilisent les réglages choisis. La borne inférieure certifiée dépend de μ et suppose des rebonds sans perte. Elle reste valable pour tout e. [Valeurs physiques du matériel de pool](https://drdavepoolinfo.com/faq/physics/physical-properties/)

### Estimer la probabilité de réussir un tir

Ouvrez **Probabilité (Monte-Carlo)** sous les vues de la table, ou utilisez l’icône de la barre d’outils pour vous y rendre. Choisissez de 100 à 100 000 tirs et une plage de vitesses (0,5 à 6 m/s par défaut), puis cliquez sur **Lancer** dans ce bloc. Chaque tir utilise une direction uniforme dans $[0°,360°[$ et une vitesse uniforme dans la plage choisie. La graine reproduit les tirages avec les mêmes réglages. La barre de progression indique le nombre de tirs effectués, le temps écoulé et le temps restant estimé. Cliquez sur **Annuler** pour arrêter la série. Modifier un paramètre efface le résultat et annule toute série en cours. Un tir réussi empoche les deux billes objets, garde la blanche sur la table et touche une bille objet au premier choc entre billes.

Si $k$ tirs sur $N$ réussissent, la fréquence observée $k/N$ estime la probabilité $p$ du modèle pour ces règles de tirage. D’après la loi des grands nombres, cette fréquence se rapproche de $p$ quand l’échantillon grandit. Le graphique suit la fréquence cumulée et affiche une bande ombrée pour l’intervalle de Wilson à 95 % aux étapes affichées. Le diagramme polaire compte les réussites par secteurs de 10°, dont la longueur indique l’effectif.

L’intervalle de confiance de Wilson à 95 % estime l’incertitude liée à l’échantillonnage, même si aucun tir ne réussit. Sur des expériences répétées, cette méthode couvre $p$ dans environ 95 % des cas. La couverture est approximative et peut varier si les réussites sont rares. L’incertitude d’échantillonnage diminue avec le nombre de tirs. Lorsque la probabilité est suffisamment éloignée de zéro et de un, la largeur de l’intervalle varie approximativement comme $1/\sqrt{N}$.

## Hypothèses et conditions aux limites

La table est horizontale. Sur le pool de 9 pieds, choisi par défaut et utilisé dans les exemples, la surface de jeu mesure $L=2{,}54\ \mathrm m$ sur $W=1{,}27\ \mathrm m$. L'origine est au coin inférieur gauche, l'axe $x$ est orienté vers la droite et l'axe $y$ vers le haut. On suit les centres des billes dans ce plan. Chaque bille a un rayon $R=0{,}028575\ \mathrm m$ et une masse $m=0{,}17\ \mathrm{kg}$. On place les billes au repos sur la surface de jeu, sans chevauchement et hors des ouvertures des poches. Au lancer, seule la blanche reçoit une vitesse, $v_0(\cos\alpha,\sin\alpha)$, où $\alpha$ est mesuré à partir de l'axe $+x$.

Quand une bille se déplace, son accélération horizontale est $-a\mathbf v/\|\mathbf v\|$, avec $a=\mu g$ et $g=9{,}81\ \mathrm{m/s^2}$. Avec la valeur par défaut $\mu=0{,}015$, on obtient $a=0{,}14715\ \mathrm{m/s^2}$. La norme de la vitesse décroît linéairement jusqu'à zéro. Une bille arrêtée reste au repos jusqu'à ce qu'une autre bille la percute.

Deux billes se touchent au milieu du segment qui relie leurs centres quand ceux-ci sont distants de $2R$. Une bille touche une bande lorsque son centre est à la distance $R$ de la droite de la bande. La composante normale de sa vitesse passe de $v_n^-$ à $v_n^+=-ev_n^-$, avec une valeur par défaut de $e=0{,}9$. La composante tangentielle reste inchangée.

Le **Type de table** détermine les dimensions utilisées par les deux vues, le placement des billes, les angles de visée et le solveur. Lors d'un changement de table, le placement prédéfini de la surface choisie est rechargé et les réglages physiques sont conservés. La surface se mesure entre les nez de bande.

| Table | Surface de jeu | Diamètre des billes | Masse des billes | Ouverture en coin | Ouverture centrale | Hauteur du nez |
| --- | --- | --- | --- | --- | --- | --- |
| Pool 7 pieds (bar box) | 78 × 39 po | 2,25 po | 170 g | 4,5625 po | 5,0625 po | 36,29 mm |
| Pool 8 pieds | 88 × 44 po | 2,25 po | 170 g | 4,5625 po | 5,0625 po | 36,29 mm |
| Pool 9 pieds (par défaut) | 100 × 50 po | 2,25 po | 170 g | 4,5625 po | 5,0625 po | 36,29 mm |
| Snooker 12 pieds | 3569 × 1778 mm | 52,5 mm | env. 142 g | env. 86 mm | env. 105 mm | env. 37 mm |

Les modèles de pool utilisent le milieu des plages d'ouverture de la WPA et une hauteur de nez égale à 63,5 % du diamètre de la bille. Le format bar box de 7 pieds reprend les mêmes caractéristiques de billes et de bandes. [Spécifications de la WPA](https://wpapool.com/wp-content/uploads/2024/01/RECOMMENDED-EQUIPMENT-SPECIFICATIONS.pdf)

La WPBSA fixe la surface de jeu et le diamètre des billes et renvoie à des gabarits pour les poches. Le simulateur utilise des largeurs d'ouverture approximatives et une hauteur de nez nominale. La masse est représentative des billes de tournoi. Les tables de carambole sont dépourvues de poches, ce qui les exclut de l'exercice d'empochage. [Règlement WPBSA](https://www.wpbsa.com/rules/) · [Masse d'une bille de snooker de tournoi](https://thesnookershop.com.au/products/aramith-cue-ball-2-1-16-tournament-champion)

Chaque ouverture relie deux pointes de bande. Dans un coin, la distance du sommet à chacune des pointes, le long de la bande, vaut la largeur de l'ouverture divisée par $\sqrt2$. Les ouvertures centrales sont centrées en $x=L/2$. Le segment d’ouverture est le diamètre de la découpe dans le tapis. Les mâchoires des bandes s’incurvent vers le puits. La découpe est à fleur du tapis côté jeu. Le rebord surélevé suit uniquement le demi-cercle extérieur pour retenir les billes rapides. Le moteur capture le centre au franchissement du segment, quelle que soit la vitesse, puis la vue 3D montre la chute.

La bille est empochée quand son centre traverse le segment vers l'extérieur. Si elle touche d'abord une pointe, elle rebondit suivant la même loi que sur une bande droite, avec la normale allant de la pointe au centre de la bille. Si le centre franchit un bord sans traverser une ouverture, le moteur enregistre un événement `out`. Une bille objet sortie ne compte pas comme empochée. Une sortie de la blanche est une faute. La simulation s'arrête quand toutes les billes encore en jeu sont au repos ou à la durée maximale, par défaut $20\ \mathrm s$.

Le modèle laisse de côté les effets suivants.

- L'effet (rotation de la bille) demanderait de suivre la vitesse angulaire et les moments des forces.
- Le passage du glissement au roulement demanderait plusieurs régimes de frottement. On utilise ici une seule décélération effective.
- Négliger la résistance de l'air est une hypothèse de modélisation. Près de la vitesse maximale de lancement de 6 m/s, la traînée estimée est comparable au frottement du tapis (environ 0,022 N contre 0,025 N). Elle reste faible devant ce frottement pour les tirs des exemples, à environ 1 m/s.
- L'accélération de Coriolis est négligeable à l'échelle de la table et de la durée d'un coup.
- La déformation des billes et des bandes demanderait de modéliser leur compression et la durée du choc. Les contacts sont supposés instantanés.
- Le frottement entre billes, qui peut dévier la bille frappée, demanderait une impulsion tangentielle au contact.
- La pente et les défauts de la table demanderaient de mesurer la surface et d'introduire des forces qui varient avec la position.
- Les coups sautés demanderaient de décrire le mouvement vertical et les chocs avec la table.
- Les pertes sous forme de son et de chaleur demanderaient un modèle de dissipation propre. Les coefficients $k$, $e$ et $\mu$ rendent compte des pertes mécaniques globales lors des chocs entre billes, aux bandes et le long des trajectoires.

## Chocs obliques élastiques et bille fantôme

On suppose les chocs entre billes élastiques, avec un coefficient de restitution $k=1$. La bille 1 arrive sur la bille 2. Au contact, le vecteur unitaire $\mathbf n=(\mathbf r_2-\mathbf r_1)/(2R)$ pointe du centre 1 vers le centre 2. On choisit un vecteur $\boldsymbol\tau$ unitaire perpendiculaire à $\mathbf n$. On décompose chaque vitesse suivant ces deux directions. L'impulsion est dirigée suivant $\mathbf n$, donc chaque bille garde sa composante tangentielle. On note $p,q$ les composantes normales avant le choc et $p',q'$ celles après le choc. Les masses sont égales et la conservation de la quantité de mouvement donne $p'+q'=p+q$. La conservation de l'énergie cinétique donne $p'^2+q'^2=p^2+q^2$, car les termes tangentiels se simplifient. En soustrayant la somme des carrés au carré de la somme, on obtient $p'q'=pq$. Chaque couple contient les deux racines du même polynôme $X^2-(p+q)X+pq$, comptées avec leur multiplicité. Les deux couples sont donc formés des mêmes racines, éventuellement dans l’ordre inverse. Les billes se rapprochent si $p>q$ et doivent s'écarter après le choc. On en déduit $p'=q$ et $q'=p$.

Si la bille 2 est au repos avant le choc, elle repart suivant $\mathbf n$ et la bille 1 repart suivant la tangente. Quand elles sont toutes deux non nulles, les vitesses de sortie font un angle de $90^\circ$. Si la direction d'arrivée est $\mathbf u$, l'angle de coupe vaut $\theta=\arccos(\mathbf u\cdot\mathbf n)$. Les normes des vitesses de sortie sont $v_{\rm obj}=v\cos\theta$ et $v_{\rm cue}=v\sin\theta$, où $v$ est la vitesse de la blanche juste avant le choc. Les mêmes relations valent lorsqu'une autre bille frappe une cible au repos. Lors d'un choc frontal, la bille incidente s'arrête. Lors d'un contact exactement rasant, la cible reste immobile.

Pour qu'une bille immobile de centre $O$ reparte selon $\mathbf n$, il faut que le centre de la bille incidente au moment du choc soit $G=O-2R\mathbf n$. On vise ce **centre de la bille fantôme**, distinct du point de contact physique $O-R\mathbf n$. Si $d$ désigne la distance perpendiculaire de $O$ à la droite d'arrivée passant par $G$, le triangle rectangle d'hypoténuse $OG$ donne $\sin\theta=d/(2R)$ pour un choc où les billes se rapprochent.

## Méthode sur papier pour des chocs élastiques entre billes

Remontez des poches au tir avec une restitution entre billes $k=1$. Commencez par des trajets directs avec des cibles au repos au moment des chocs prévus. Choisissez la poche de chaque bille, l'ordre des empochages et la bille qui provoque chaque choc. La blanche peut frapper les deux billes objets. La première bille objet peut aussi frapper la seconde puis continuer suivant sa tangente jusqu'à sa propre poche. En fin de calcul, vérifiez dans le sens du mouvement l'ordre des chocs et des empochages.

1. **Partez de la dernière poche.** Si $P$ est le milieu de son ouverture et $O$ le centre de la dernière bille objet, visez suivant $\mathbf n=(P-O)/\|P-O\|$. La distance jusqu'à l'ouverture vaut $\|P-O\|$. Prenez une vitesse minimale nulle à cette limite et remontez jusqu'à la vitesse de départ requise pour la bille objet. En pratique, prévoyez une vitesse d'entrée positive.
2. **Placez la dernière bille fantôme.** Posez $G=O-2R\mathbf n$. Si la bille qui doit frapper la cible part du point $S$, elle doit suivre la direction $(G-S)/\|G-S\|$. Calculez l'angle de coupe et divisez la vitesse requise pour la cible par $\cos\theta$ pour obtenir la vitesse minimale d'arrivée en $G$.
3. **Remontez le trajet de la bille incidente.** Appliquez la relation de frottement sur la distance $\|G-S\|$ pour obtenir la vitesse minimale de départ en $S$.
4. **Remontez à travers le choc précédent.** Tracez les deux demi-droites de sortie. Si la blanche frappe la cible à l'étape 2, la direction de la première bille objet vers sa poche doit être perpendiculaire à la direction de la blanche vers $G$. Choisissez le sens de la tangente qui mène à $G$. Remontez aussi depuis la première poche pour trouver la vitesse nécessaire à la première bille objet. Divisez chacune des deux vitesses de sortie requises par sa part, $\cos\theta$ pour la bille objet et $\sin\theta$ pour la blanche. Retenez la plus grande des deux vitesses d'arrivée. Si la première bille objet frappe la seconde, appliquez cette même répartition au deuxième choc, puis remontez avec la vitesse d'arrivée requise jusqu'au premier choc.
5. **Retrouvez le tir.** Visez depuis le centre initial de la blanche vers le premier centre fantôme. Calculez $\alpha$ avec $\operatorname{atan2}(u_y,u_x)$ et appliquez une dernière fois la relation de frottement pour obtenir la vitesse minimale de lancer. Essayez une vitesse supérieure à ce seuil, puis suivez toutes les billes dans le sens du mouvement pour vérifier l'ordre des événements, les deux empochages et la trajectoire complète de la blanche jusqu'à son arrêt.

Formules à vérifier, avec $\ell$ la longueur du trajet du centre et $d$ le décalage perpendiculaire lors de la coupe.

- Trajet remonté, $v_{\rm départ}^2=v_{\rm arrivée}^2+2\mu g\ell$.
- Trajet dans le sens du mouvement, $v_{\rm arrivée}^2=v_{\rm départ}^2-2\mu g\ell$, $\ell_{\rm arrêt}=v_{\rm départ}^2/(2\mu g)$ et $t=(v_{\rm départ}-v_{\rm arrivée})/(\mu g)$.
- Contact, $G=O-2R\mathbf n$, $\cos\theta=\mathbf u\cdot\mathbf n$ et $\sin\theta=d/(2R)$.
- Répartition des vitesses, $v_{\rm obj}=v\cos\theta$ et $v_{\rm cue}=v\sin\theta$, avec des directions de sortie perpendiculaires.

À chaque étape, comparez la distance du centre d'une éventuelle bille immobile au segment de trajet avec $2R$, en excluant le choc prévu. Si le projeté orthogonal est hors du segment, prenez l'extrémité la plus proche. Pour deux billes en mouvement, comparez leurs centres au même instant. Vérifiez qu'aucune bande ni poche n'est rencontrée trop tôt et écartez les changements de direction incompatibles avec les chocs. Près de $90^\circ$, diviser par un petit $\cos\theta$ exige une grande vitesse incidente. À $90^\circ$, la bille objet reste au repos. Si la vitesse de lancer dépasse $6\ \mathrm{m/s}$, écartez ce trajet. Pour inclure un rebond, trouvez un point sur la droite des centres au contact de la bande à l'aide de la loi de restitution, puis remontez les deux segments et le rebond. Avec $e=0{,}9$, la construction par symétrie axiale donne une direction de sortie erronée pour un rebond oblique.

### Exemple résolu - deux empochages après déviation de la blanche

Pour les positions, utilisez les constructions exactes ci-dessous. Les résultats sont affichés avec trois chiffres significatifs. Les longueurs sont en mètres, les vitesses en $\mathrm{m/s}$ et les temps en secondes. Dans les couples de coordonnées, le point-virgule sépare les deux composantes.

Dans **Exemples**, depuis la barre d’outils ou l’onglet **Table**, sélectionnez [**Exemple résolu de la documentation**](../../web/index.html?example=guide&lang=fr). Les coordonnées exactes, l’angle et la vitesse du calcul à la main sont chargés. Cliquez sur **Tirer** pour vérifier ce calcul. Pour la saisie manuelle au millimètre, partir de **Placement avec un coup réussi** sur la table de pool de 9 pieds avec les paramètres physiques par défaut (μ = 0,015, restitution des bandes e = 0,90 et restitution entre billes k = 1). Saisir blanche (0,987 ; 0,783), b1 (1,270 ; 0,443) et b2 (2,042 ; 0,461). Régler l’angle à 315,020° et la vitesse initiale à 1,150 m/s. Les deux billes sont empochées et la blanche s’immobilise sur la table.

1. **Choix de la disposition et de l'ordre.** On pose $G_1=(1{,}27;0{,}500)$ et $G_2=(2{,}00;0{,}500)$, avec les milieux des ouvertures $P_1=(L/2;0)$ et $P_2=(L-c;c)$, où $c=0{,}1159/(2\sqrt2)$. On place $b1$ en $O_1=G_1+(0;-2R)\approx(1{,}27;0{,}443)$. Pour $b2$, $P_2-G_2\approx(0{,}499;-0{,}459)$ a une norme de $0{,}678$. On pose $\mathbf n_2=(P_2-G_2)/\|P_2-G_2\|\approx(0{,}736;-0{,}677)$ et $O_2=G_2+2R\mathbf n_2\approx(2{,}04;0{,}461)$. La blanche part de $C=G_1-0{,}400(1;-1)/\sqrt2\approx(0{,}987;0{,}783)$. Elle frappe $b1$, puis $b2$. On prévoit que $b1$ tombe la première.
2. **Remontée depuis la poche de coin.** La direction nécessaire pour $b2$ est $\mathbf n_2$. Le centre fantôme $O_2-2R\mathbf n_2$ est $G_2$. Le point d'entrée est $P_2\approx(2{,}50;0{,}0410)$ et la distance à parcourir vaut $\|P_2-G_2\|-2R\approx0{,}621$. La vitesse minimale au départ de $b2$ est $\sqrt{2a(0{,}621)}\approx0{,}427$.
3. **Remontée jusqu'au premier choc.** De $G_1$ à $G_2$, la blanche parcourt $0{,}730$ suivant $(1;0)$. En $G_2$, l'angle de coupe vaut $42{,}6^\circ$, le décalage $0{,}0387$, le cosinus $0{,}736$ et le sinus $0{,}677$. La blanche doit arriver à au moins $0{,}581$ et quitter $G_1$ à au moins $\sqrt{0{,}581^2+2a(0{,}730)}\approx0{,}743$.
4. **Remontée à travers le premier choc.** La bille $b1$ descend suivant $(0;-1)$, perpendiculairement à la direction de sortie de la blanche. Elle parcourt $0{,}443$ jusqu'à $(1{,}27;0)$ et doit partir à au moins $0{,}361$. La blanche arrive suivant $(1;-1)/\sqrt2\approx(0{,}707;-0{,}707)$. L'angle de coupe vaut $45{,}0^\circ$, le décalage $0{,}0404$ et les deux parts valent $0{,}707$. Pour mettre $b1$ en mouvement comme prévu, la blanche doit arriver à au moins $0{,}511$. Pour poursuivre le trajet vers $b2$, elle doit arriver à au moins $1{,}05$. On retient la plus grande vitesse avant arrondi.
5. **Calcul et vérification du tir.** La blanche parcourt $0{,}400$ jusqu'à $G_1$ sous l'angle $\alpha=-45{,}0^\circ$. La vitesse minimale de lancer vaut $1{,}11$. On lance à $1{,}15$ pour garder une marge aux deux entrées. La blanche atteint $G_1$ à la vitesse $1{,}10$ et les deux billes en repartent à $0{,}776$. La bille $b1$ entre dans sa poche à $t=0{,}961$, à la vitesse $0{,}687$. La blanche atteint $G_2$ à $t=1{,}40$, à la vitesse $0{,}623$. La bille $b2$ en repart à $0{,}458$ et entre dans la poche de coin à $t=3{,}39$, à la vitesse $0{,}165$. La blanche repart du deuxième choc à $0{,}421$ suivant $(0{,}677;0{,}736)$ et s'arrête après $0{,}604$ en $(2{,}41;0{,}944)$ à $t=4{,}26$. Le premier choc a eu lieu à $t=0{,}356$.

Avant le premier choc, $b2$ reste à au moins $0{,}773$ du trajet de la blanche. Après ce choc, la blanche et $b1$ s'écartent sur des demi-droites perpendiculaires. Avant le deuxième choc, la blanche approche $b2$ par la gauche et atteint la distance $2R$ pour la première fois en $G_2$. Les trajets des billes objets sont séparés horizontalement d'au moins $0{,}772$ et $b1$ est déjà empochée au deuxième choc. Après celui-ci, la blanche et $b2$ s'écartent sur des demi-droites perpendiculaires. Les deux billes objets traversent leurs ouvertures sans heurter de pointe de bande. La blanche reste entre les droites de contact pendant tout le coup.

## Angles de visée des poches

Activez **Angles de visée**, puis choisissez une poche et une bille objet. Tracez les rayons du centre de la bille vers les deux extrémités de l'ouverture. Pour chaque rayon dans cet éventail, marquez le point de traversée de l'ouverture. Le segment parcouru par le centre doit passer à au moins un rayon $R$ de chaque mâchoire et éviter les bandes. Pour une bille immobile, la distance minimale est de $2R$.

Pour une poche centrale de largeur $w$, notez $\alpha$ l'angle aigu entre la direction du mouvement et la bande. Si le point de traversée est à une distance $s$ de la mâchoire du côté de l'approche, la distance minimale à cette mâchoire est $s\sin\alpha$. L'autre mâchoire est à $w-s$ au point de traversée. Les conditions $s\sin\alpha\ge R$ et $w-s\ge R$ donnent $\alpha_{\min}=\arcsin(R/(w-R))$. Au pool, avec $w\approx128{,}6$ mm et $R=28{,}575$ mm, on obtient environ 16,6°. Sur la table de snooker de 12 pieds, le minimum est de 19,47°. Choisissez **Aucune** comme bille objet pour visualiser cette limite sous forme de cône.

La vue échantillonne les directions vers l'ouverture et vérifie que le premier événement du moteur est un empochage dans la poche choisie. Les directions acceptées sont en vert et les rayons rejetés en rouge. Pour chaque direction acceptée $\mathbf u$, le centre de la bille fantôme se trouve à $2R$ derrière la bille objet dans la direction $-\mathbf u$. Son arc est vert là où la blanche peut atteindre ce centre en ligne droite sans obstacle et avec un angle de coupe inférieur à 90°. Les intervalles affichés sont approximatifs et la vérification du coup direct porte sur la géométrie.

## Configurations impossibles et diagnostics du solveur

Un calcul sur papier peut démontrer qu'un trajet donné est impossible. Pour exclure tout coup à partir d'une disposition, il faut aussi considérer les autres poches, les autres ordres de chocs et les rebonds. Ces trois dispositions illustrent l'échec de trois constructions directes.

1. **Trajet bloqué.** Conservez $C$ et $b1$ de l'exemple et placez $b2$ au milieu de $CG_1$, soit environ $(1{,}13;0{,}641)$. La distance de $b2$ à ce segment est nulle. La blanche touche $b2$ après $0{,}200-2R=0{,}143\ \mathrm m$, avant le premier choc prévu à $0{,}400\ \mathrm m$. Augmenter la vitesse ne permet pas de respecter l'ordre choisi. Le trajet est bloqué (`blocked`).
2. **Directions de sortie incompatibles.** Placez $b1$ en $(1{,}27;0{,}500-2R)$ et $b2$ en $(1{,}27;0{,}800+2R)$. Attribuez à $b1$ la poche du milieu en bas et à $b2$ celle du milieu en haut. Pour empocher $b1$ en premier puis frapper directement $b2$, la blanche devrait aller de $G_1=(1{,}27;0{,}500)$ à $G_2=(1{,}27;0{,}800)$, soit un trajet vertical de $0{,}300\ \mathrm m$. Le premier choc envoie $b1$ à la verticale vers le bas. La blanche s'arrête ou repart donc à l'horizontale. Les deux directions demandées font un angle de $180^\circ$, alors que les deux vitesses de sortie non nulles doivent faire un angle de $90^\circ$. Le trajet échoue à cause de la règle des $90^\circ$ (`ninety_degree_rule`).
3. **Vitesse limite.** Conservez $b1$ de l'exemple résolu et placez la blanche en $(0{,}870;0{,}504)$. Sur le trajet direct vers la poche du milieu en bas en passant par $G_1$, on a $G_1-C=(0{,}400;-0{,}00400)\ \mathrm m$. L'angle vaut $89{,}4^\circ$ et $\cos\theta=0{,}0100$. Pour communiquer à $b1$ la vitesse requise de $0{,}361\ \mathrm{m/s}$, la blanche doit arriver à $36{,}1\ \mathrm{m/s}$ au choc. Il lui faut donc plus de $6\ \mathrm{m/s}$ au lancer. Ce trajet dépasse la limite (`speed_limit`).

Lorsqu'une bille objet est collée à une bande, un centre fantôme situé au-delà de la droite de contact avec la bande peut rendre le trajet direct impossible (`cushion_frozen`). Les ouvertures des poches font exception à la limite imposée par la bande. Ces diagnostics géométriques concernent des trajets précis et exigent une contrainte vérifiée. La borne énergétique ci-dessous peut certifier `speed_limit` pour toute la disposition. Si la recherche échoue sans cause certifiée, le solveur indique « Aucun tir trouvé par la recherche » (`not_found`).

### Dispositions difficiles à 6 m/s

Choisissez la disposition difficile parmi les exemples du simulateur. Les coordonnées sont données au millimètre. La surface de chaque bille est initialement à au moins 5 mm des autres billes, des bandes et des pointes. Nous avons testé des dispositions avec des billes objets éloignées ou masquées, des placements près des bandes et des placements aléatoires.

Avec la physique par défaut, le solveur a échantillonné les premiers contacts directs et après une bande par pas angulaires d’au plus 0,05° et par pas de vitesse de 0,05 m/s, jusqu’à la limite de 6 m/s incluse. Le simulateur a suivi tous les événements ultérieurs de ces trajets. Pour l’expérience de Monte-Carlo, la graine 37 a généré 20 000 tirs par table, avec des directions uniformes et des vitesses uniformes de 0,5 à 6 m/s. La fréquence observée et l’intervalle de Wilson à 95 % portent sur les tirs terminés. Un tir rejeté s’interrompt lors de contacts simultanés en cours de jeu. Les écarts initiaux excluent ces contacts au départ.

Chaque préréglage ci-dessous porte le nom **Disposition très difficile**. La recherche fine a trouvé un tir gagnant sur les quatre tables, y compris au snooker, où l’échantillon aléatoire ne comptait aucune réussite. Nous avons retenu les fréquences observées les plus basses parmi les dispositions admissibles testées.

| Table | Tirs du solveur | Rejets du solveur | Tirs Monte-Carlo terminés | Rejets Monte-Carlo | Réussites | Fréquence | Intervalle de Wilson à 95 % |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Pool 7 ft | 300 236 | 33 | 19 999 | 1 | 52 | 0,260 % | 0,198 % à 0,341 % |
| Pool 8 ft | 174 148 | 135 | 19 997 | 3 | 26 | 0,130 % | 0,089 % à 0,190 % |
| Pool 9 ft | 121 599 | 9 | 19 999 | 1 | 11 | 0,055 % | 0,031 % à 0,098 % |
| Snooker 12 ft | 45 280 | 2 | 20 000 | 0 | 0 | 0,000 % | 0,000 % à 0,019 % |

Aucun tir du solveur ou de Monte-Carlo n’a été rejeté au départ. Les contacts simultanés en cours de jeu ont touché moins de 0,1 % des tirs de chaque méthode sur chaque table. Toutes les autres trajectoires sont allées à leur terme. Les intervalles décrivent chaque échantillon. Ces mêmes échantillons ont servi à choisir les dispositions, donc ils ne valident pas le classement de manière indépendante.

Jusqu’à 6 m/s, les rebonds sur les bandes multiplient les trajets possibles et les dispositions sans aucune solution se sont révélées difficiles à trouver. Le résultat du solveur porte sur les tirs échantillonnés. Une preuve d’impossibilité devrait aussi exclure les angles, les vitesses et les trajets non testés. Même un échantillon sans réussite reste compatible avec une faible probabilité de réussite.

### Exemple théorique avec une limite de vitesse plus basse

On peut aussi prouver l'impossibilité d'une disposition entière pour un coup joué à vitesse réduite. Avant le premier choc, la blanche doit parcourir au moins la distance au centre de la bille objet la plus proche diminuée de $2R$. Chaque bille objet doit parcourir au moins la distance au segment d'ouverture le plus proche. Si $D$ est la somme de ces trois distances minimales, le frottement dissipe au moins $\mu mgD$. Toute vitesse initiale inférieure à $\sqrt{2\mu gD}$ est donc insuffisante, quels que soient les poches et les rebonds choisis.

- Pour la disposition de l'exemple résolu avec une limite réglée à $0{,}600\ \mathrm{m/s}$, les trois distances minimales valent $0{,}385$, $0{,}443$ et $0{,}620\ \mathrm{m}$. On obtient $D=1{,}45\ \mathrm{m}$ et une borne de $0{,}653\ \mathrm{m/s}$. Aucun coup sous cette limite ne convient.
- Placez la blanche en $(0{,}300;0{,}635)$ et les billes objets en $(1{,}27;0{,}635)$ et $(2{,}24;0{,}635)$. Les trois distances minimales valent $0{,}913$, $0{,}635$ et $0{,}629\ \mathrm{m}$. On obtient $D=2{,}18\ \mathrm{m}$ et une borne de $0{,}800\ \mathrm{m/s}$. Une limite réglée à $0{,}750\ \mathrm{m/s}$ rend tout coup impossible.

## Méthode numérique et vérification de l'énergie

Le simulateur avance d'un événement physique au suivant et échantillonne la trajectoire toutes les $0{,}01\ \mathrm s$ par défaut. Chaque image contient la position et la vitesse. Le replay enregistre aussi l’état juste avant et après les événements pour montrer les sauts de vitesse. Le paramètre de temps `dt`, qui vaut $0{,}001\ \mathrm s$ par défaut, sert à régler la tolérance de recherche des racines. Au début d'un intervalle, on pose $\mathbf q=\mathbf r_2-\mathbf r_1$ et $\mathbf w=\mathbf v_2-\mathbf v_1$. Si le mouvement est rectiligne uniforme pendant cet intervalle, on développe $\|\mathbf q+t\mathbf w\|^2=(2R)^2$. L'instant du contact est donné par la première racine comprise dans l'intervalle pour laquelle les billes se rapprochent.

$$(\mathbf w\cdot\mathbf w)t^2+2(\mathbf q\cdot\mathbf w)t+\mathbf q\cdot\mathbf q-4R^2=0.$$

Cette équation du second degré est exacte si la vitesse relative est constante. Avec frottement et une cible immobile, on peut aussi résoudre exactement l'équation géométrique en fonction de la distance parcourue, puis en déduire le temps avec $\ell=v_0t-at^2/2$. Avec deux billes mobiles et des accélérations différentes, la position relative est du second degré en temps jusqu'au prochain événement. Élever la distance au carré donne une équation du quatrième degré. Le moteur recherche numériquement le premier contact où les billes se rapprochent, sur l'intervalle précédant le prochain événement.

Vérifiez la quantité de mouvement totale et $E_c=\tfrac12m\sum_i\|\mathbf v_i\|^2$ immédiatement avant et après chaque choc entre billes. Le frottement dissipe $\mu mg\ell$ sur un trajet de longueur $\ell$ et une bande dissipe $\tfrac12m(1-e^2)(v_n^-)^2$. Un choc entre billes dissipe $m(1-k^2)(p-q)^2/4$, où $k$ est le coefficient de restitution entre billes et $p$ et $q$ sont les composantes normales des vitesses avant le choc. Pour chaque bille empochée ou sortie de table, ajoutez l'énergie cinétique $\tfrac12mv^2$ qu'elle emporte, calculée à partir de la vitesse enregistrée dans les données de l'événement correspondant. L'énergie cinétique initiale est égale à la somme de l'énergie cinétique finale des billes encore en jeu, des pertes par frottement, lors des rebonds et lors des chocs entre billes, et de l'énergie emportée.

Le solveur initialise les angles candidats à partir de trajets directs ou avec un rebond sur une bande. Il explore des angles et des vitesses jusqu’à $6\ \mathrm{m/s}$. Le simulateur suit chaque tir à travers les événements suivants, y compris les rebonds supplémentaires avant ou après le premier choc entre billes. Un candidat est réussi si les deux billes objets sont empochées, si le premier choc entre billes implique la blanche et une bille objet et si la blanche reste en jeu jusqu'à l'arrêt de toutes les billes. La lecture indique un résultat indéterminé si la simulation atteint sa limite de temps alors que des billes bougent encore et que la blanche est toujours en jeu. Le solveur indique le meilleur candidat réussi s'il en trouve un, la suite de ses événements et le nombre de candidats évalués.

### Limites connues

Le modèle détecte et rejette les contacts simultanés qui impliquent une même bille. Cela inclut une bille qui heurte deux autres billes, qui heurte une autre bille et une bande, qui touche deux bandes ou qui entre dans une poche ou sort de la table au moment d'un autre contact impliquant cette bille. Le moteur regroupe les contacts à 1 ns ($10^{-9}$ s) ou moins du premier et s'arrête à cet instant avant d'appliquer les impulsions ou de retirer des billes. L'interface signale l'arrêt sur un événement `simultaneous` qui contient les identifiants des billes concernées dans l'ordre alphabétique, et le solveur écarte le tir. Les contacts qui concernent des billes distinctes peuvent être traités indépendamment. Le moteur rejette aussi toute impulsion qui pousserait une bille contre une bande pleine ou une autre bille qu'elle touche déjà. Une impulsion qui sépare des corps en contact peut être appliquée normalement.

## Une seule solution ?

Un placement admet généralement zéro solution ou une infinité. Lorsqu’un tir réussit avec une marge, des plages continues d’angles et de vitesses proches conviennent aussi. Plusieurs familles peuvent coexister. Une famille partage la première bille touchée, la poche de chaque bille objet, l’ordre des empochages et les nombres de contacts avec les bandes. On compte ces contacts jusqu’à l’empochage de chaque bille objet et, pour la blanche, jusqu’au deuxième empochage. La méthode papier fixe les poches et construit un trajet direct avec une trajectoire verticale pour la première bille objet et horizontale pour la blanche après le choc. Elle choisit ainsi une famille.

Sur la table de 9 pieds par défaut, la famille la mieux classée touche la jaune en premier, l’empoche en haut au milieu, puis empoche la rouge en haut à droite, sans toucher les bandes. La recherche a trouvé des angles d’environ **44,965° à 45,008°** et des vitesses de **0,984 à 6,000 m/s**. Le tir représentatif est à **44,986° et 1,991 m/s**. Ses marges échantillonnées sont de **±0,021°** et **±0,995 m/s**. Une autre famille empoche les mêmes billes dans le même ordre avec un contact de la blanche avec une bande. Son tir représentatif est à **282,122° et 4,581 m/s**, avec des marges échantillonnées de **±0,008°** et **±1,418 m/s**.

Le « meilleur » tir offre la plus grande marge angulaire symétrique mesurée autour d’un tir représentatif. La marge en vitesse départage les ex æquo. Chaque marge maintient l’autre réglage fixe et se limite à la suite contiguë d’échantillons réussis autour du tir représentatif. Un échec coupe cette suite. Des échecs plus ponctuels peuvent se trouver entre deux échantillons. Les intervalles d’angle et les bornes de vitesse affichés projettent la zone échantillonnée sur deux axes distincts. Certaines combinaisons à l’intérieur de ces bornes peuvent échouer. Une famille découverte pendant l’affinage des bornes peut avoir un angle échantillonné isolé et une marge mesurée nulle. Dans le simulateur, **Résoudre** affiche les familles trouvées, **Choisir ce tir** charge un tir représentatif et **Tirer** le lance. L’éventail cyan montre les angles de départ échantillonnés.

Le résultat de `solve()` fournit la liste classée `families`. Le champ `best` contient le tir `representative` de la première famille. Chaque famille fournit sa `signature`, ses `angleIntervals` en radians, son `speedInterval` en m/s et deux marges, `robustness.angleDegrees` en degrés et `robustness.speed` en m/s. Un intervalle qui traverse 0° se termine au-delà d’un tour complet.

## Navigateur et tests

Dans le simulateur, **Placement aléatoire** crée un placement de départ personnalisé en laissant un espace entre les billes, les bandes et les ouvertures des poches. Le bouton efface le tir précédent et ses résultats. Faites glisser une bille pour ajuster le placement ou sélectionnez une configuration prédéfinie dans **Exemples**.

## Comment l’application est construite

### Architecture de l’application

Le navigateur exécute directement le HTML, le CSS et les modules JavaScript ES. Tous les modules du simulateur ci-dessous se trouvent dans `web/js/`, sauf le module de langue commun dans `assets/`.

| Module | Rôle |
| --- | --- |
| `tables.js`, `physics.js`, `table-geometry.js` | Modèles de tables, simulation physique et géométrie commune aux rendus. Le moteur lit le modèle de table et fonctionne sans le DOM. |
| `layout.js` | Dispositions prédéfinies et placements aléatoires, avec vérification des distances aux poches par le moteur. |
| `solver.js` | Simule les tirs candidats et classe les réussites par familles. L’interface l’exécute dans un Worker. |
| `acceptance.js` | Vérifie les directions d’empochage avec le moteur et fournit la surcouche des angles de visée en vue de dessus. |
| `view2d.js`, `view3d.js`, `table-geometry3d.js` | Affichent les images du tir en Canvas 2D et Three.js. Le rendu 3D utilise le module de géométrie 3D pour la table et les poches. |
| `ui.js`, `i18n.js`, `assets/lang.js` | Pilotent le simulateur, traduisent ses libellés et partagent la langue choisie sur le site. |
| `tests/` | Lancez la suite de tests avec `node --test` à la racine du dépôt. |

```text
layout.js → état initial → simulate() → images et événements → lecture dans l’interface
                                                             ├─ vues Canvas 2D et Three.js
                                                             └─ tableau des événements et verdict
état initial → solve() dans le Worker → familles classées → choix du tir dans l’interface
physics.js → acceptance.js → directions d’empochage → surcouche dans la vue 2D
```

Une carte d’importation charge Three.js 0.170.0 et OrbitControls depuis un CDN. Le moteur physique fonctionne aussi sous Node.js à partir de la version 18. Aucune étape de compilation n’est nécessaire. GitHub Pages sert le site depuis la racine du dépôt avec Jekyll désactivé. Les guides chargent leur fichier Markdown et affichent les équations dans le navigateur. Les liens internes sont relatifs.

### Outils de développement

```text
Application Claude → conteneur cloud Anthropic → OpenAI Codex CLI
                                                 ↓ Modifications Git
GitHub Pages ← publication automatique de main ← GitHub (cspiya/lycee-biliard)
```

L’application de bureau Claude donnait accès au conteneur de développement Anthropic dans le cloud. OpenAI Codex CLI y était installé et connecté avec un abonnement ChatGPT. L’abonnement Claude avait peu de jetons utilisables. Un Claude coordinateur échangeait avec le propriétaire du projet. Un autre fil Claude rédigeait les prompts, lançait les exécutions Codex, fusionnait les changements et les poussait sur GitHub. Codex a rédigé tous les livrables en tant que Maker et les a vérifiés en tant que Reviewer.

GitHub Pages publie automatiquement la branche `main` de `cspiya/lycee-biliard`. [Site publié](https://cspiya.github.io/lycee-biliard/)

### Relecture et publication

```text
Demande du propriétaire → Claude coordinateur → Codex Maker(s) sur des worktrees Git
                                                    ↓
                           fusion → Codex Reviewer → verdict
                                                      ├─ accord → push sur main → GitHub Pages
                                                      └─ corrections numérotées → tour Maker suivant → nouvelle fusion
```

Les prompts Maker précisent le contrat d’interface commun, les fichiers attribués et les changements demandés. Plusieurs Makers peuvent travailler en parallèle sur des arbres de travail Git distincts. Le Reviewer consigne un verdict indépendant dans `process/reviews/`. Le prompt du tour Maker suivant renvoie aux corrections numérotées.

### Arborescence du dépôt

```text
lycee-biliard/
├── index.html + assets/     Accueil et module de langue commun
├── web/                     Simulateur (index.html, css/, js/)
├── tests/                   Suite de tests Node.js
├── docs/en/ + docs/fr/       Guides affichés par docs/*/index.html
├── presentation/            Diaporama bilingue
├── process/                 prompts/, logs/, reviews/, notes/, runs.md, index.html
├── README.md                Présentation du projet
├── .nojekyll                Désactive Jekyll sur Pages
└── package.json             Modules ES et commande de test
```

<a id="statistics-r34"></a>

### Chronologie et chiffres à la fin de R34

| Mesure | À la fin de R34 |
| --- | --- |
| Temps écoulé le 6 décembre 2026 | Début à 13 h 31 UTC, première version fonctionnelle à 13 h 59 UTC, fin de R34 à 15 h 54 min 45 s UTC, environ 2 h 24 min après le début. |
| Exécutions Codex | 38 exécutions terminées, dont 14 tours Reviewer, plus une exécution interrompue (R2). |
| Jetons et temps agent Codex | 2 752 264 jetons et 7 263 s de temps agent (environ 2 h 1 min). Les exécutions parallèles se chevauchent, ce qui réduit leur durée écoulée par rapport à des exécutions successives. |
| Jetons Claude | Aucune mesure précise. |

[Journal des exécutions jusqu’à R34](../../process/runs.md)

### Historique du projet

1. **R1.** Un agent Maker a conçu le projet.
2. **R2.** Le tour Maker a été interrompu après que Codex est resté en attente sur l’entrée standard (`stdin`).
3. **R3.** Quatre agents Maker ont travaillé en parallèle sur le moteur, l’interface, la documentation et les diapositives, chacun dans un arbre de travail Git distinct. Leurs modifications ont été fusionnées.
4. **R4.** L’agent Reviewer a demandé six corrections.
5. **R5a et R5b.** Deux agents Maker ont traité les corrections du tour R4 en parallèle.
6. **R6.** Le Reviewer a demandé deux corrections, sur la capture à l'entrée d'une poche et la formulation de la démonstration du choc.
7. **R7.** Un Maker a apporté les deux corrections du tour R6.
8. **R8.** Le Reviewer a demandé deux corrections, sur les tirs encore en cours à la limite de temps et l'énergie emportée par les billes sorties de table.
9. **R9.** Un Maker a apporté les deux corrections du tour R8.
10. **R10.** Le Reviewer a demandé trois corrections. La demande de changer le chemin de publication est devenue caduque après la migration du dépôt vers `lycee-biliard` pour préserver la confidentialité. Toutes les branches et l’historique des commits ont été conservés.
11. **R11.** Un Maker a traité les deux points restants du tour R10 en détectant et signalant les chocs simultanés et en actualisant l'historique du projet et l'index des archives.
12. **R12.** Le Reviewer a montré qu'un choc entre billes et un choc contre une bande impliquant la blanche étaient traités séparément au même instant.
13. **R13.** Un Maker a étendu la détection aux contacts simultanés impliquant une même bille, ajouté un test de non-régression pour le tir du Reviewer et actualisé les messages du simulateur, les guides et les diapositives.
14. **R14.** Le Reviewer a demandé trois corrections sur les impulsions vers des contacts existants, les angles de coupe lors de chocs entre billes en mouvement et la modification de la disposition après la lecture.
15. **R15.** Un Maker a ajouté le contrôle des impulsions et les tests de non-régression, limité l'affichage de l'angle de coupe aux chocs sur une bille immobile et rétabli la disposition de départ modifiable après la lecture.
16. **R16.** Le Reviewer a demandé une correction sur la justification de l'hypothèse qui néglige la résistance de l'air.
17. **R17.** Un Maker a précisé l'hypothèse sur la résistance de l'air dans les guides et la présentation.
18. **R18.** Le Reviewer a approuvé la correction.
19. **R19.** Un Maker a ajouté un accueil bilingue, une préférence de langue commune et des placements aléatoires modifiables, dont la géométrie est vérifiée par des tests reproductibles.
20. **R20.** La relecture a relevé que le simulateur ramenait les angles négatifs à zéro.
21. **R21.** Un Maker a permis la saisie d'angles signés, les a normalisés modulo 360 degrés et a vérifié que les tirs à -45° et à 315° se déroulent à l'identique.
22. **R22.** Le Reviewer a approuvé la correction des angles signés.
23. **R23.** À la demande du commanditaire, le Maker a aligné la physique, le solveur et les vues sur les ouvertures WPA, puis vérifié les exemples et les dispositions prédéfinies.
24. **R24.** La relecture indépendante a approuvé les modifications de la géométrie WPA.
25. **R25.** Le Maker a ajouté les angles de visée en 2D, l'arc accessible de la bille fantôme et les tests de cohérence avec le moteur.
26. **R26.** R26a a ajouté quatre types de table, des placements adaptés à leurs dimensions, des tests du solveur sur chaque table et des poches 3D avec animation de chute. R26b a corrigé les schémas du diaporama pour respecter la géométrie de la table de 9 pieds et garder les poches rondes à toutes les tailles d’affichage.
27. **R27.** Le Maker a refait l’accueil bilingue avec un aperçu 3D léger et un dessin SVG de secours. Il a harmonisé le choix de langue sur toutes les pages, traduit le diaporama et l’index des archives, justifié les paragraphes et élargi les guides.
28. **R28.** La relecture indépendante a reproduit le chevauchement de deux billes empochées dans la même poche en 3D.
29. **R29.** Chaque bille empochée en 3D a sa propre place. La vue 2D conserve les proportions de la table, bandes comprises, dessine des poches circulaires et tient compte de la densité de pixels. La page d’accueil utilise une géométrie circulaire pour les poches.
30. **R30.** L’accueil utilise le moteur de rendu 3D de la simulation. Les vues 2D et 3D ainsi que la présentation partagent la géométrie circulaire des poches. Le nom du projet apparaît seul dans l’en-tête de l’accueil.
31. **R31.** Le solveur regroupe les tirs réussis par résultat et classe les familles par marge. Le simulateur rejoue chaque famille et affiche ses angles. Les guides et le diaporama expliquent le résultat.
32. **R32.** La relecture a repéré des obstacles sur les trajectoires d’empochage en 3D et une marge du solveur qui incluait un empochage de la blanche. Elle a aussi relevé deux erreurs dans les descriptions du rebond sur une pointe et du choix initial des angles.
33. **R33.** Le Maker a ajouté des puits en retrait à rebord circulaire, vérifié le tir R28 contre la géométrie du rendu, affiné les coupes échantillonnées en les scindant aux échecs et corrigé les guides et le diaporama.
34. **R34.** La relecture a demandé des corrections sur la visibilité des poches en 3D, le libellé de la vitesse limite et deux détails de documentation.
35. **R35b.** Le Maker a précisé l’angle minimal des poches centrales et les unités des marges, puis décrit la construction de l’application.
36. **R36.** Le Maker a ajouté le placement au millimètre, les ouvertures de poche à l’échelle, la cinématique du replay et les réglages de frottement et de restitution.
37. **R37.** Ouverture des poches côté tapis, validation de la position initiale des billes et ajout de l’expérience de Monte-Carlo avec graine.
38. **R38.** La relecture a relevé des problèmes de durée des tirs, de lecture des exemples, de chute en poche, d’état de lecture, de validation des coordonnées et de liens vers les statistiques.
39. **R39.** Durée calculée commune, chargement des exemples exacts et essais au millimètre, correction des chutes et des messages de lecture et de saisie, et liens vers le bilan de R34.
41. **R41.** Ajout de la barre d’outils fixe, des onglets de réglages, de la navigation synchronisée par événement et des explications sur les résultats de Monte-Carlo.
42. **R42.** Regroupement des exemples et des préréglages dans l’onglet Table et la barre d’outils. Le cadre en bois du rendu 3D commun entoure les six poches.
43. **R43.** La relecture a demandé de corriger les résultats lors du changement de famille, le placement avec un coup réussi, la dérivation élastique et le bilan d’énergie.
44. **R44.** Réinitialisation des résultats de lecture au changement de famille, restauration des paramètres physiques par défaut pour le placement avec un coup réussi et correction des guides et du diaporama.
45. **R45.** Remplacement du placement à vitesse réduite par trois billes collées à la bande sur les quatre tables, avec une recherche fine et une simulation de Monte-Carlo avec graine à la limite habituelle.
46. **R46.** Déplacement de Monte-Carlo sous les vues de la table, avec un résultat en grand, une bande de confiance et un diagramme polaire. L’icône de la barre d’outils mène à l’expérience. La relecture a relevé le placement collé, les résultats de Monte-Carlo périmés après modification des paramètres et les anciennes valeurs de la diapositive.
47. **R47.** Remplacement des dispositions collées par des placements avec des écarts mesurés. Vérification par recherche fine et par Monte-Carlo avec graine. La modification des paramètres efface les résultats de Monte-Carlo, et la diapositive reprend le nombre de tirs et la plage de vitesses du simulateur.

Les archives regroupent les prompts exacts, les relectures et le journal qui indique la durée et le nombre de jetons de chaque exécution de Codex. [Archives du projet](../../process/index.html)

- Extrait Maker « You own: web/js/physics.js, web/js/solver.js, tests/*.test.mjs, package.json » [R3-engine-maker.md](../../process/prompts/R3-engine-maker.md)
- Extrait Reviewer « then a numbered list of required fixes, each with file, problem, and concrete fix » [R4-reviewer.md](../../process/prompts/R4-reviewer.md)

## Fiche d'exercices

1. **Découverte.** Dessinez la table, placez les six poches et indiquez les droites de contact avec les bandes. Trouvez le point de contact de deux billes dont les centres sont distants de $2R$.
2. **Découverte.** Une bille part à $0{,}600\ \mathrm{m/s}$. Calculez sa durée et sa distance d'arrêt. Atteint-elle l'entrée d'une poche située à $1{,}50\ \mathrm m$ ?
3. **Intermédiaire.** Démontrez l'échange des composantes normales à partir de leur somme et de leur produit. Tracez les deux vecteurs vitesses de sortie du premier choc de l'exemple résolu.
4. **Intermédiaire.** Recalculez la vitesse minimale de lancer de l'exemple résolu sans arrondir les résultats intermédiaires. Vérifiez qu'un lancer à $1{,}15\ \mathrm{m/s}$ laisse la blanche sur la table.
5. **Approfondissement.** Dans la disposition où le trajet est bloqué, déplacez $b2$ perpendiculairement à $CG_1$. Trouvez le décalage qui produit un contact exactement rasant, puis vérifiez le résultat dans le simulateur.
6. **Défi.** Concevez un coup avec un rebond sur une bande. Prévoyez le rebond avec $e=0{,}9$, indiquez l'ordre attendu des empochages et comparez les événements avec `dt` réglé à $0{,}001\ \mathrm s$ puis à $0{,}00005\ \mathrm s$. Interprétez les résultats à l'aide du bilan d'énergie.
