import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TABLE } from './physics.js';
import { getTableGeometry, railDepth } from './table-geometry.js';
import { ballColors } from './view2d.js';
import { pocketDropPosition, pocketRestingSlots } from './pocket-replay.js';

export function createPerspectiveView(container, table = TABLE) {
  const { L, W, R, pockets, noseHeight } = table;
  const { clothOutline, cushionSpans } = getTableGeometry(table);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.append(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#111e18');
  const camera = new THREE.PerspectiveCamera(38, 1, .015, 30);
  const controls = new OrbitControls(camera, renderer.domElement);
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
  const leather = new THREE.MeshStandardMaterial({ color: '#201a17', roughness: .92 });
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
  box(L + 2 * railDepth, .075, W + 2 * railDepth, wood, L / 2, wellFloor - .0395, W / 2, false);
  surface(clothOutline, wood, wellFloor, -.012 - wellFloor);
  surface(clothOutline, cloth, -.012, .012);
  for (const { axis, edge, outward, lo, hi } of cushionSpans) {
    const middle = (lo + hi) / 2;
    const length = hi - lo;
    const nose = noseHeight;
    const rubberDepth = .033;
    const woodDepth = railDepth - rubberDepth;
    const rubberCentre = edge + outward * rubberDepth / 2;
    const woodCentre = edge + outward * (rubberDepth + woodDepth / 2);
    if (axis === 'x') {
      box(woodDepth, .095, length, wood, woodCentre, .0025, middle);
      box(rubberDepth, nose + .045, length, rubber, rubberCentre, (nose - .045) / 2, middle);
    } else {
      box(length, .095, woodDepth, wood, middle, .0025, woodCentre);
      box(length, nose + .045, rubberDepth, rubber, middle, (nose - .045) / 2, rubberCentre);
    }
  }
  const wells = new Map();
  for (const { name, mouth } of pockets) {
    const { a, b, midpoint, outward } = mouth;
    const slots = pocketRestingSlots(mouth, R);
    const back = slots[0];
    const radius = mouth.width / 2;
    const tangent = { x: (a.x - b.x) / mouth.width, y: (a.y - b.y) / mouth.width };
    const arc = (thickness = 0) => {
      const width = radius + thickness;
      const cap = Array.from({ length: 25 }, (_, i) => {
        const angle = i * Math.PI / 24;
        const across = width * Math.cos(angle);
        const along = width * Math.sin(angle);
        return {
          x: back.x + tangent.x * across + outward.x * along,
          y: back.y + tangent.y * across + outward.y * along,
        };
      });
      return [
        { x: midpoint.x + tangent.x * width, y: midpoint.y + tangent.y * width },
        ...cap,
        { x: midpoint.x - tangent.x * width, y: midpoint.y - tangent.y * width },
      ];
    };
    const lining = arc();
    surface(lining, leather, wellFloor);
    surface([...arc(.008), ...lining.slice().reverse()], leather, wellFloor, noseHeight - wellFloor);
    // Round the top of the liner and cap the two cushion ends with facings.
    const rim = new THREE.CurvePath();
    for (let i = 1; i < lining.length; i++) {
      const start = lining[i - 1];
      const end = lining[i];
      rim.add(new THREE.LineCurve3(new THREE.Vector3(start.x, -start.y, 0),
        new THREE.Vector3(end.x, -end.y, 0)));
    }
    const piping = mesh(new THREE.TubeGeometry(rim, 48, .005, 8, false), leather, 0, noseHeight, 0);
    piping.rotation.x = Math.PI / 2;
    for (const [tip, other] of [[a, b], [b, a]]) {
      const facing = .01;
      const x = tip.x + facing * (tip.x - other.x) / mouth.width;
      const y = tip.y + facing * (tip.y - other.y) / mouth.width;
      const height = noseHeight + .045;
      mesh(new THREE.CapsuleGeometry(facing, height - 2 * facing, 5, 12),
        rubber, x, (noseHeight - .045) / 2, y);
    }
    wells.set(name, slots);
  }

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
      else camera.position.set(2.36 * fit, 2.05 * fit, 2.48 * fit);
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
    const resources = new Set([wood, rubber, cloth, leather]);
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
