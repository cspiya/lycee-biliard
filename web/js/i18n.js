const fr = {
  language: 'Langue', resources: 'Ressources',
  landingIntro: 'Explorez le billard américain et les lois du mouvement avec une simulation à trois billes.',
  openSimulation: 'Ouvrir la simulation', openPresentation: 'Voir la présentation',
  openDocs: 'Lire la documentation', openRecords: 'Consulter le suivi du projet',
  course: 'Mathématiques et physique · Terminale',
  title: 'Deux billes, un coup.',
  goal: "La blanche doit toucher une bille objet au premier choc entre billes. Les rebonds sur les bandes sont permis. Empochez la jaune et la rouge en gardant la blanche sur la table.",
  top: 'Vue de dessus', three: 'Vue en perspective', dimensions: '2,54 × 1,27 m',
  drag: 'Faites glisser les billes avant le tir ou après la lecture pour modifier leurs positions de départ.',
  canvas2d: 'Table de billard vue de dessus', canvas3d: 'Table de billard en trois dimensions',
  camera: 'Caméra', cameraTop: 'Dessus', cameraSide: 'Côté', cameraCue: 'Bille blanche',
  settings: 'Réglages du tir', layout: 'Placement', solvable: 'Coup réalisable',
  impossible: 'Coup impossible à 0,75 m/s max.', custom: 'Personnalisé',
  random: 'Placement aléatoire',
  angle: 'Angle de tir', speed: 'Vitesse initiale', rate: 'Lecture',
  shoot: 'Tirer', solve: 'Résoudre', reset: 'Réinitialiser',
  acceptance: 'Angles de visée', objectBall: 'Bille objet', noObjectBall: 'Aucune', targetPocket: 'Poche cible',
  minimumApproach: 'Angle minimal avec la bande', selectBallForRange: 'Sélectionnez une bille pour voir ses angles de visée.',
  possibleDirections: 'Directions possibles', noDirections: 'Aucune direction possible',
  directShot: 'Coup direct depuis la blanche ?', yes: 'Oui', no: 'Non',
  rejections: 'Trajectoires rejetées', acceptance_jaw: 'mâchoire ou bande',
  acceptance_blocked: 'bille sur le trajet', acceptance_flat: 'angle trop rasant',
  acceptance_simultaneous: 'contacts simultanés',
  ghostLegend: 'Arc de la bille fantôme en vert si accessible, en rouge sinon.',
  results: 'Résultats', time: 'Temps', event: 'Événement', details: 'Détails',
  cue: 'Blanche', b1: 'Jaune', b2: 'Rouge',
  ball: 'Choc entre billes', cushion: 'Rebond sur une bande', pocket: 'Empochage', out: 'Sortie de table', stop: 'Arrêt',
  cut: 'Angle de coupe', before: 'Avant', after: 'Après',
  ready: 'Tirez pour observer les chocs, ou lancez le solveur.',
  running: 'Tir en cours…', searching: 'Recherche en cours…',
  won: 'Coup réussi. Les deux billes objet sont empochées et la blanche reste en jeu.',
  scratched: 'Faute. La bille blanche est empochée.',
  cueOffTable: 'Faute. La bille blanche a quitté la table.',
  inconclusive: 'Résultat indéterminé. La simulation a atteint sa limite de temps alors que des billes bougeaient encore.',
  simultaneous: 'Chocs simultanés',
  unsupportedSimultaneous: 'Simulation interrompue. Le modèle ne traite pas les contacts simultanés impliquant une même bille (choc, rebond, empochage ou sortie).',
  skippedSimultaneous: 'Tirs écartés pour chocs simultanés',
  firstContact: "Faute. Le premier choc entre billes doit opposer la blanche à une bille objet.",
  missed: 'Coup manqué. Les deux billes objet doivent être empochées.',
  found: 'Solution trouvée. Les réglages ont été appliqués.',
  views: 'Vues de la table',
  speed_limit: 'La vitesse maximale est inférieure au minimum imposé par les pertes dues au frottement.',
  not_found: "Aucun coup trouvé par la recherche.",
  evaluated: 'Tirs évalués', error: 'Le calcul a échoué.',
  no3d: 'La vue 3D est indisponible. La vue de dessus reste utilisable.',
  'bottom-left': 'Bas gauche', 'bottom-middle': 'Bas milieu', 'bottom-right': 'Bas droite',
  'top-left': 'Haut gauche', 'top-middle': 'Haut milieu', 'top-right': 'Haut droite'
};

const en = {
  language: 'Language', resources: 'Resources',
  landingIntro: 'Explore American pool and the laws of motion with a three-ball simulation.',
  openSimulation: 'Open the simulation', openPresentation: 'View the presentation',
  openDocs: 'Read the documentation', openRecords: 'Browse the project records',
  course: 'Mathematics and physics · Terminale',
  title: 'Two balls, one shot.',
  goal: 'The first ball collision must be between the cue ball and an object ball. Cushion rebounds are allowed. Pot the yellow and red balls and keep the cue ball on the table.',
  top: 'Top view', three: 'Perspective view', dimensions: '2.54 × 1.27 m',
  drag: 'Drag the balls before the shot or after playback to change their starting positions.',
  canvas2d: 'Top view of the billiard table', canvas3d: 'Three-dimensional billiard table',
  camera: 'Camera', cameraTop: 'Top', cameraSide: 'Side', cameraCue: 'Cue ball',
  settings: 'Shot settings', layout: 'Layout', solvable: 'Solvable shot',
  impossible: 'Impossible shot at 0.75 m/s max', custom: 'Custom',
  random: 'Random placement',
  angle: 'Shot angle', speed: 'Initial speed', rate: 'Playback',
  shoot: 'Shoot', solve: 'Solve', reset: 'Reset',
  acceptance: 'Acceptance angles', objectBall: 'Object ball', noObjectBall: 'None', targetPocket: 'Target pocket',
  minimumApproach: 'Minimum angle to the cushion', selectBallForRange: 'Select a ball to see its acceptance angles.',
  possibleDirections: 'Possible directions', noDirections: 'No possible directions',
  directShot: 'Direct shot from the cue ball?', yes: 'Yes', no: 'No',
  rejections: 'Rejected paths', acceptance_jaw: 'jaw or cushion',
  acceptance_blocked: 'ball in the way', acceptance_flat: 'angle too shallow',
  acceptance_simultaneous: 'simultaneous contacts',
  ghostLegend: 'The ghost-ball arc is green where reachable and red elsewhere.',
  results: 'Results', time: 'Time', event: 'Event', details: 'Details',
  cue: 'Cue ball', b1: 'Yellow', b2: 'Red',
  ball: 'Ball collision', cushion: 'Cushion rebound', pocket: 'Pot', out: 'Off the table', stop: 'Stop',
  cut: 'Cut angle', before: 'Before', after: 'After',
  ready: 'Shoot to observe the collisions, or run the solver.',
  running: 'Shot in progress…', searching: 'Searching…',
  won: 'Successful shot. Both object balls were potted and the cue ball stayed in play.',
  scratched: 'Foul. The cue ball was potted.',
  cueOffTable: 'Foul. The cue ball left the table.',
  inconclusive: 'Inconclusive shot. The simulation reached its time limit while balls were still moving.',
  simultaneous: 'Simultaneous impacts',
  unsupportedSimultaneous: 'Playback stopped. The model does not support simultaneous contacts involving the same ball (collision, rebound, pocket entry, or table exit).',
  skippedSimultaneous: 'Shots skipped due to simultaneous impacts',
  firstContact: 'Foul. The first ball collision must be between the cue ball and an object ball.',
  missed: 'Missed shot. Both object balls must be potted.',
  found: 'Solution found. The shot settings have been applied.',
  views: 'Table views',
  speed_limit: 'The speed cap is below the minimum required to overcome friction.',
  not_found: 'The search found no valid shot.',
  evaluated: 'Shots evaluated', error: 'The calculation failed.',
  no3d: 'The 3D view is unavailable. You can still use the top view.',
  'bottom-left': 'Bottom left', 'bottom-middle': 'Bottom middle', 'bottom-right': 'Bottom right',
  'top-left': 'Top left', 'top-middle': 'Top middle', 'top-right': 'Top right'
};

const dictionaries = { fr, en };
const storageKey = 'lycee-billard-language';
let language = 'fr';
const formatters = {};

export function initialLanguage() {
  const requested = new URLSearchParams(location.search).get('lang');
  if (requested === 'en' || requested === 'fr') return requested;
  try {
    return localStorage.getItem(storageKey) === 'en' ? 'en' : 'fr';
  } catch {
    return 'fr';
  }
}

export function setLanguage(next) {
  language = next;
  try {
    localStorage.setItem(storageKey, next);
  } catch {
    // The switch still works when storage is unavailable.
  }
  const url = new URL(location.href);
  if (url.searchParams.has('lang') && url.searchParams.get('lang') !== next) {
    url.searchParams.set('lang', next);
    history.replaceState(history.state, '', url);
  }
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
