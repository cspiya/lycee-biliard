const fr = {
  course: 'Mathématiques et physique · Terminale',
  title: 'Deux billes, un coup.',
  goal: "Touchez d'abord une bille objet, puis empochez la jaune et la rouge sans empocher la blanche.",
  top: 'Vue de dessus', three: 'Vue en perspective', dimensions: '2,54 × 1,27 m',
  drag: 'Faites glisser les billes pour modifier leur position.',
  canvas2d: 'Table de billard vue de dessus', canvas3d: 'Table de billard en trois dimensions',
  camera: 'Caméra', cameraTop: 'Dessus', cameraSide: 'Côté', cameraCue: 'Bille blanche',
  settings: 'Réglages du tir', layout: 'Placement', solvable: 'Coup réalisable',
  impossible: 'Coup impossible', custom: 'Personnalisé',
  angle: 'Angle de tir', speed: 'Vitesse initiale', rate: 'Lecture',
  shoot: 'Tirer', solve: 'Résoudre', reset: 'Réinitialiser',
  results: 'Résultats', time: 'Temps', event: 'Événement', details: 'Détails',
  cue: 'Blanche', b1: 'Jaune', b2: 'Rouge',
  ball: 'Choc entre billes', cushion: 'Rebond sur une bande', pocket: 'Empochage', stop: 'Arrêt',
  cut: 'Angle de coupe', before: 'Avant', after: 'Après',
  ready: 'Tirez pour observer les chocs, ou lancez le solveur.',
  running: 'Tir en cours…', searching: 'Recherche en cours…',
  won: 'Coup réussi. Les deux billes objet sont empochées et la blanche reste en jeu.',
  scratched: 'Faute. La bille blanche est empochée.',
  firstContact: "Faute. La blanche doit toucher une bille objet avant tout rebond ou empochage.",
  missed: 'Coup manqué. Les deux billes objet doivent être empochées.',
  found: 'Solution trouvée. Les réglages ont été appliqués.',
  views: 'Vues de la table',
  pocketBlocked: "Toute trajectoire directe vers une bille objet traverse la poche du milieu. La blanche est empochée avant le premier choc.",
  blocked: 'Une bille ou une bande bloque une trajectoire nécessaire dans les coups examinés.',
  ninety_degree_rule: "À ce choc, la bille frappée repart suivant la droite des centres et la blanche suivant la tangente. L'angle droit empêche les trajectoires directes visées.",
  speed_limit: 'La vitesse nécessaire aux coups examinés dépasse la limite de 6 m/s.',
  cushion_frozen: 'Une bille collée à une bande ne peut pas partir dans la direction nécessaire au coup examiné.',
  not_found: "Aucun coup valide trouvé dans les trajectoires examinées. D'autres trajectoires peuvent exister.",
  noSolution: 'Aucune solution trouvée.',
  evaluated: 'Tirs évalués', error: 'Le calcul a échoué.',
  no3d: 'La vue 3D est indisponible. La vue de dessus reste utilisable.',
  'bottom-left': 'Bas gauche', 'bottom-middle': 'Bas milieu', 'bottom-right': 'Bas droite',
  'top-left': 'Haut gauche', 'top-middle': 'Haut milieu', 'top-right': 'Haut droite'
};

const en = {
  course: 'Mathematics and physics · Terminale',
  title: 'Two balls, one shot.',
  goal: 'Hit an object ball first, then pot the yellow and red balls without potting the cue ball.',
  top: 'Top view', three: 'Perspective view', dimensions: '2.54 × 1.27 m',
  drag: 'Drag the balls to change their positions.',
  canvas2d: 'Top view of the billiard table', canvas3d: 'Three-dimensional billiard table',
  camera: 'Camera', cameraTop: 'Top', cameraSide: 'Side', cameraCue: 'Cue ball',
  settings: 'Shot settings', layout: 'Layout', solvable: 'Solvable shot',
  impossible: 'Impossible shot', custom: 'Custom',
  angle: 'Shot angle', speed: 'Initial speed', rate: 'Playback',
  shoot: 'Shoot', solve: 'Solve', reset: 'Reset',
  results: 'Results', time: 'Time', event: 'Event', details: 'Details',
  cue: 'Cue ball', b1: 'Yellow', b2: 'Red',
  ball: 'Ball collision', cushion: 'Cushion rebound', pocket: 'Pot', stop: 'Stop',
  cut: 'Cut angle', before: 'Before', after: 'After',
  ready: 'Shoot to observe the collisions, or run the solver.',
  running: 'Shot in progress…', searching: 'Searching…',
  won: 'Successful shot. Both object balls were potted and the cue ball stayed in play.',
  scratched: 'Foul. The cue ball was potted.',
  firstContact: 'Foul. The cue ball must hit an object ball before any rebound or pot.',
  missed: 'Missed shot. Both object balls must be potted.',
  found: 'Solution found. The shot settings have been applied.',
  views: 'Table views',
  pocketBlocked: 'Every direct path to an object ball crosses the middle pocket. The cue ball is potted before it can hit either ball.',
  blocked: 'A ball or cushion blocks a necessary path in the shots examined.',
  ninety_degree_rule: 'At this collision, the object ball leaves along the line of centres and the cue ball along the tangent. The right angle prevents the intended direct paths.',
  speed_limit: 'The speed required for the shots examined exceeds the 6 m/s limit.',
  cushion_frozen: 'A ball touching a cushion cannot leave in the direction required for the shot examined.',
  not_found: 'No valid shot was found among the paths searched. Other paths may exist.',
  noSolution: 'No solution found.',
  evaluated: 'Shots evaluated', error: 'The calculation failed.',
  no3d: 'The 3D view is unavailable. You can still use the top view.',
  'bottom-left': 'Bottom left', 'bottom-middle': 'Bottom middle', 'bottom-right': 'Bottom right',
  'top-left': 'Top left', 'top-middle': 'Top middle', 'top-right': 'Top right'
};

const dictionaries = { fr, en };
let language = 'fr';
const formatters = {};

export function setLanguage(next) {
  language = next;
  document.documentElement.lang = next;
  for (const element of document.querySelectorAll('[data-i18n]')) {
    element.textContent = t(element.dataset.i18n);
  }
  for (const element of document.querySelectorAll('[data-i18n-aria]')) {
    element.setAttribute('aria-label', t(element.dataset.i18nAria));
  }
  for (const button of document.querySelectorAll('[data-language]')) {
    button.setAttribute('aria-pressed', String(button.dataset.language === next));
  }
}

export function t(key) {
  return dictionaries[language][key] ?? key;
}

export function number(value, digits = 2) {
  const key = language + digits;
  formatters[key] ??= new Intl.NumberFormat(language, { maximumFractionDigits: digits });
  return formatters[key].format(value);
}
