import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TABLE } from './tables.js';
import { cushionDepth, getTableGeometry, pocketColor, pocketSegments, railDepth } from './table-geometry.js';
import { ballColors } from './view2d.js';
import { pocketDropPosition, pocketRestingSlots } from './pocket-replay.js';

export function createPerspectiveView(container, table = TABLE, { canvas, context, interactive = true } = {}) {
  const { L, W, R, pockets, noseHeight } = table;
  const { clothOutline, cushionSpans, pocketCircles } = getTableGeometry(table);
  const renderer = new THREE.WebGLRenderer({ canvas, context, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.append(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#111e18');
  const camera = new THREE.PerspectiveCamera(38, 1, .015, 30);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enabled = interactive;
  controls.minDistance = .055;
  controls.maxDistance = 8;
  controls.maxPolarAngle = Math.PI * .49;
  controls.addEventListener('change', render);

  scene.add(new THREE.HemisphereLight('#fff5e3', '#537667', 2.2));
  const lamp = new THREE.DirectionalLight('#fff5dd', 2.4);
  lamp.position.set(-2, 4, 1);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(1024, 1024);
  lamp.shadow.normalBias = .006;
  for (const side of ['left', 'bottom']) lamp.shadow.camera[side] = -2;
  for (const side of ['right', 'top']) lamp.shadow.camera[side] = 2;
  scene.add(lamp);

  const wood = new THREE.MeshStandardMaterial({ color: '#63462f', roughness: .62 });
  const rubber = new THREE.MeshStandardMaterial({ color: '#164f3b', roughness: .9 });
  const cloth = new THREE.MeshStandardMaterial({ color: '#21855f', roughness: 1 });
  const pocketDark = new THREE.MeshBasicMaterial({ color: pocketColor });
  const worldX = x => x - L / 2;
  const worldZ = y => W / 2 - y;

  function mesh(geometry, material, x, height, y, cast = true) {
    const object = new THREE.Mesh(geometry, material);
    object.position.set(worldX(x), height, worldZ(y));
    object.castShadow = cast;
    object.receiveShadow = true;
    scene.add(object);
    return object;
  }

  function box(length, height, width, material, x, z, y, cast) {
    return mesh(new THREE.BoxGeometry(length, height, width), material, x, z, y, cast);
  }

  function surface([first, ...rest], material, height, depth = 0) {
    const shape = new THREE.Shape();
    shape.moveTo(first.x, first.y);
    for (const { x, y } of rest) shape.lineTo(x, y);
    shape.closePath();
    const geometry = depth
      ? new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
      : new THREE.ShapeGeometry(shape);
    const object = mesh(geometry, material, 0, height, 0, false);
    object.rotation.x = -Math.PI / 2;
  }

  const wellFloor = -.09;
  const railTop = .05;
  box(L + 2 * railDepth, .075, W + 2 * railDepth, wood, L / 2, wellFloor - .0395, W / 2, false);
  surface(clothOutline, wood, wellFloor, -.012 - wellFloor);
  surface(clothOutline, cloth, -.012, .012);
  for (const { axis, edge, outward, lo, hi } of cushionSpans) {
    const middle = (lo + hi) / 2;
    const length = hi - lo;
    const nose = noseHeight;
    const woodDepth = railDepth - cushionDepth;
    const rubberCentre = edge + outward * cushionDepth / 2;
    const woodCentre = edge + outward * (cushionDepth + woodDepth / 2);
    if (axis === 'x') {
      box(woodDepth, .095, length, wood, woodCentre, railTop - .095 / 2, middle);
      box(cushionDepth, nose + .045, length, rubber, rubberCentre, (nose - .045) / 2, middle);
    } else {
      box(length, .095, woodDepth, wood, middle, railTop - .095 / 2, woodCentre);
      box(length, nose + .045, cushionDepth, rubber, middle, (nose - .045) / 2, rubberCentre);
    }
  }
  // The dark opening sits on the pocket surround at rail height. Drawing
  // the whole circle here keeps the cloth and jaw ends from covering it.
  const cornerInset = clothOutline[0].x;
  for (const { x, y, radius } of pocketCircles) {
    const edge = y < W / 2 ? 0 : W;
    const inwardY = edge === 0 ? 1 : -1;
    if (x === 0 || x === L) {
      const inwardX = x === 0 ? 1 : -1;
      const corner = [
        [-railDepth, -railDepth], [cornerInset, -railDepth], [cornerInset, 0],
        [0, cornerInset], [-railDepth, cornerInset],
      ].map(([u, v]) => ({ x: x + u * inwardX, y: edge + v * inwardY }));
      surface(corner, wood, wellFloor, railTop - wellFloor - .001);
    } else {
      const backingDepth = railDepth - cushionDepth;
      const backingHeight = railTop - wellFloor - .001;
      box(2 * radius, backingHeight, backingDepth, wood, x, wellFloor + backingHeight / 2,
        edge - inwardY * (cushionDepth + backingDepth / 2));
    }
    const height = railTop - wellFloor;
    const surround = new THREE.CylinderGeometry(radius + .003, radius + .003, height, pocketSegments);
    mesh(surround, wood, x, wellFloor + height / 2, y);
    const opening = mesh(new THREE.CircleGeometry(radius, pocketSegments),
      pocketDark, x, railTop + .0005, y, false);
    opening.rotation.x = -Math.PI / 2;
  }

  const wells = new Map(pockets.map(({ name, mouth }) => [name, pocketRestingSlots(mouth, R)]));

  const sphere = new THREE.SphereGeometry(R, 32, 20);
  const balls = Object.fromEntries(Object.entries(ballColors).map(([id, color]) => [
    id, mesh(sphere, new THREE.MeshStandardMaterial({ color, roughness: .26 }), 0, R, 0)
  ]));
  let frame;

  function render() {
    renderer.render(scene, camera);
  }

  function draw(next) {
    frame = next;
    for (const ball of frame.balls) {
      const object = balls[ball.id];
      const drop = frame.drops?.get(ball.id);
      const slots = drop && wells.get(drop.pocket);
      object.visible = !ball.out && (!ball.potted || Boolean(slots));
      if (slots) {
        const progress = drop.duration ? Math.min(1, (frame.playbackTime - drop.t) / drop.duration) : 1;
        const { x, y, height } = pocketDropPosition(drop, slots, drop.arrival, progress, R, wellFloor);
        object.position.set(worldX(x), height, worldZ(y));
      } else {
        object.position.set(worldX(ball.x), R, worldZ(ball.y));
      }
    }
    render();
  }

  function preset(name) {
    const cue = frame?.balls.find(ball => ball.id === 'cue' && !ball.potted && !ball.out);
    if (name === 'cue' && cue) {
      const angle = frame.angle;
      const dx = Math.cos(angle);
      const dz = -Math.sin(angle);
      const x = worldX(cue.x);
      const z = worldZ(cue.y);
      controls.target.set(x + .42 * dx, R, z + .42 * dz);
      camera.position.set(x - .29 * dx, .17, z - .29 * dz);
    } else {
      controls.target.set(0, 0, 0);
      const fit = Math.max(1, 1.45 / camera.aspect) * (L + 2 * railDepth) / (TABLE.L + 2 * railDepth);
      if (name === 'top') camera.position.set(0, 3.1 * fit, .001);
      else if (name === 'side') camera.position.set(0, .98 * fit, 3.2 * fit);
      else camera.position.set(1.25 * fit, 3.05 * fit, 1.95 * fit);
    }
    controls.update();
    render();
  }

  function resize() {
    const { width, height } = container.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = width + 'px';
    renderer.domElement.style.height = height + 'px';
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    render();
  }

  const observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();
  preset('perspective');
  function dispose() {
    observer.disconnect();
    controls.dispose();
    const resources = new Set([wood, rubber, cloth, pocketDark]);
    scene.traverse(object => {
      if (object.geometry) resources.add(object.geometry);
      if (object.material) resources.add(object.material);
    });
    for (const resource of resources) resource.dispose();
    lamp.shadow.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
  }

  return { draw, preset, dispose };
}
