import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TABLE } from './tables.js';
import { pocketColor, pocketLinerColor, railDepth } from './table-geometry.js';
import { getTableGeometry3D } from './table-geometry3d.js';
import { ballColors } from './view2d.js';
import { visiblePocketDrop } from './pocket-replay.js';
import { dampFollowPose, followCameraPose } from './follow-camera.js';

export function createPerspectiveView(container, table = TABLE, { canvas, context, interactive = true, onFollowChange } = {}) {
  const { L, W, R } = table;
  const { solids, wells } = getTableGeometry3D(table);
  const renderer = new THREE.WebGLRenderer({ canvas, context, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.append(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#111e18');
  const camera = new THREE.PerspectiveCamera(38, 1, .015, 30);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enabled = interactive;
  if (!interactive) renderer.domElement.style.touchAction = '';
  controls.touches.ONE = THREE.TOUCH.ROTATE;
  controls.touches.TWO = THREE.TOUCH.DOLLY_PAN;
  controls.minDistance = .055;
  controls.maxDistance = 8;
  controls.maxPolarAngle = Math.PI * .49;
  controls.addEventListener('change', () => {
    // A manual orbit takes over the camera on the first movement.
    setFollow(false);
    render();
  });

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
  const pocket = new THREE.MeshStandardMaterial({ color: pocketColor, roughness: 1 });
  const liner = new THREE.MeshStandardMaterial({ color: pocketLinerColor, roughness: .8 });
  const materials = { wood, rubber, cloth, pocket, liner };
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

  function traceOutline(path, [first, ...rest]) {
    path.moveTo(first.x, first.y);
    for (const { x, y } of rest) path.lineTo(x, y);
    path.closePath();
    return path;
  }

  for (const { outline, hole, bottom, top, material } of solids) {
    const shape = traceOutline(new THREE.Shape(), outline);
    if (hole) shape.holes.push(traceOutline(new THREE.Path(), hole));
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: top - bottom, bevelEnabled: false });
    const object = mesh(geometry, materials[material], 0, bottom, 0, material !== 'pocket');
    object.rotation.x = -Math.PI / 2;
  }

  const sphere = new THREE.SphereGeometry(R, 32, 20);
  const balls = Object.fromEntries(Object.entries(ballColors).map(([id, color]) => [
    id, mesh(sphere, new THREE.MeshStandardMaterial({ color, roughness: .26 }), 0, R, 0)
  ]));
  let frame;
  let following = false;
  let followGoal;
  let followPose;
  let followAnimation;
  let followTime;
  let followedCue;

  function setFollow(enabled) {
    if (enabled === following) return;
    following = enabled;
    controls.enableZoom = !enabled;
    onFollowChange?.(enabled);
    if (enabled) {
      updateFollow();
    } else {
      cancelAnimationFrame(followAnimation);
      followAnimation = followTime = followPose = followGoal = followedCue = undefined;
    }
  }

  function updateFollow() {
    const cue = frame?.balls.find(ball => ball.id === 'cue');
    if (!cue) return;
    if (!cue.potted || !followedCue?.potted) {
      const well = cue.potted && wells.get(cue.pocket);
      if (well) {
        const intoPocket = { vx: well.x - cue.x, vy: well.y - cue.y };
        const entry = followCameraPose(cue, intoPocket, frame.angle, table);
        // Keep the live camera at pocket entry. A seek from elsewhere uses the entry pose.
        const holdPosition = followPose && followedCue && (frame.playing ||
          Math.hypot(cue.x - followedCue.x, cue.y - followedCue.y) <= .15 * L / TABLE.L);
        const position = holdPosition ? followPose.position : entry.position;
        followGoal = { position, target: [worldX(well.x), well.floor, worldZ(well.y)] };
        if (!holdPosition) followPose = followGoal;
      } else {
        followGoal = followCameraPose(cue, cue, frame.angle, table);
      }
    }
    followedCue = cue;
    if (followAnimation === undefined) followAnimation = requestAnimationFrame(animateFollow);
  }

  function animateFollow(now) {
    followAnimation = undefined;
    const elapsed = Math.min((now - (followTime ?? now)) / 1000, .05);
    followPose = followPose ? dampFollowPose(followPose, followGoal, elapsed, table) : followGoal;
    followTime = now;
    camera.position.fromArray(followPose.position);
    controls.target.fromArray(followPose.target);
    camera.lookAt(controls.target);
    render();
    if (followPose !== followGoal) {
      followAnimation = requestAnimationFrame(animateFollow);
    }
  }

  function render() {
    renderer.render(scene, camera);
  }

  function draw(next) {
    frame = next;
    for (const ball of frame.balls) {
      const object = balls[ball.id];
      const drop = frame.drops?.get(ball.id);
      const well = drop && wells.get(drop.pocket);
      object.visible = !ball.out && !ball.potted;
      if (well) {
        const position = visiblePocketDrop(drop, well, frame.playbackTime, R);
        object.visible = Boolean(position);
        if (position) object.position.set(worldX(position.x), position.height, worldZ(position.y));
      } else {
        object.position.set(worldX(ball.x), R, worldZ(ball.y));
      }
    }
    if (following) updateFollow();
    render();
  }

  function preset(name) {
    if (name === 'cue') {
      setFollow(!following);
      return;
    }
    setFollow(false);
    controls.target.set(0, 0, 0);
    const fit = Math.max(1, 1.45 / camera.aspect) * (L + 2 * railDepth) / (TABLE.L + 2 * railDepth);
    if (name === 'top') camera.position.set(0, 3.1 * fit, .001);
    else if (name === 'side') camera.position.set(0, .98 * fit, 3.2 * fit);
    else camera.position.set(1.25 * fit, 3.05 * fit, 1.95 * fit);
    controls.update();
    render();
  }

  function resize({ width, height }) {
    if (!width || !height) return;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    if (renderer.getPixelRatio() !== pixelRatio) renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    render();
  }

  const observer = new ResizeObserver(([entry]) => resize(entry.contentRect));
  observer.observe(container);
  resize(container.getBoundingClientRect());
  preset('perspective');
  function dispose() {
    setFollow(false);
    observer.disconnect();
    controls.dispose();
    const resources = new Set(Object.values(materials));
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
