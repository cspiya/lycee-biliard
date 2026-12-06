import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { TABLE } from '../web/js/tables.js';
import { getTableGeometry, railDepth } from '../web/js/table-geometry.js';

export function renderHero(visual, canvas, context) {
  const mount = visual.querySelector('.hero-render');
  const { L, W, R, pockets } = TABLE;
  const { clothOutline, cushionSpans } = getTableGeometry(TABLE);
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 30);
  scene.add(new THREE.HemisphereLight('#ffedcf', '#365e51', 2.2));
  const lamp = new THREE.DirectionalLight('#fff1db', 2.9);
  lamp.position.set(-3, 5, 2);
  scene.add(lamp);

  const material = (color, roughness = .85) => new THREE.MeshStandardMaterial({ color, roughness });
  const wood = material('#765035', .49);
  const trim = material('#3c261b', .48);
  const felt = material('#17644b');
  const rubber = material('#123f30');
  const leather = material('#151813');
  const sights = material('#caaa77', .42);

  function mesh(geometry, finish, x, y, height) {
    const object = new THREE.Mesh(geometry, finish);
    object.position.set(x - L / 2, height, W / 2 - y);
    scene.add(object);
    return object;
  }
  function box(length, width, depth, finish, x, y, height) {
    return mesh(new THREE.BoxGeometry(length, depth, width), finish, x, y, height);
  }
  function surface(points, finish, height) {
    const shape = new THREE.Shape(points.map(({ x, y }) => new THREE.Vector2(x, y)));
    const object = mesh(new THREE.ShapeGeometry(shape), finish, 0, 0, height);
    object.rotation.x = -Math.PI / 2;
  }

  box(L + 2 * railDepth, W + 2 * railDepth, .12, trim, L / 2, W / 2, -.117);
  box(L + 2 * railDepth, W + 2 * railDepth, .012, wood, L / 2, W / 2, -.078);
  surface(clothOutline, felt, 0);
  for (const { x, y, rc } of pockets) {
    const opening = mesh(new THREE.CircleGeometry(rc, 48), leather, x, y, .001);
    opening.rotation.x = -Math.PI / 2;
  }
  for (const { axis, edge, outward, lo, hi } of cushionSpans) {
    const placeRail = (start, end, depth, offset, height, finish) => {
      const middle = (start + end) / 2;
      const across = edge + outward * offset;
      const top = height / 2 - .052;
      if (axis === 'x') box(depth, end - start, height, finish, across, middle, top);
      else box(end - start, depth, height, finish, middle, across, top);
    };
    placeRail(lo, hi, .071, .0695, .106, wood);
    placeRail(lo, hi, .034, .017, .086, rubber);
    for (const fraction of [.25, .5, .75]) {
      const center = lo + (hi - lo) * fraction;
      placeRail(center - .007, center + .007, .013, .071, .107, sights);
    }
  }

  const shade = document.createElement('canvas');
  shade.width = shade.height = 32;
  const pen = shade.getContext('2d');
  const fade = pen.createRadialGradient(16, 16, 1, 16, 16, 16);
  fade.addColorStop(0, '#00150dc0');
  fade.addColorStop(1, '#00150d00');
  pen.fillStyle = fade;
  pen.fillRect(0, 0, 32, 32);
  const texture = new THREE.CanvasTexture(shade);
  const ballShadow = new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false });
  const shadowPlane = new THREE.PlaneGeometry(R * 3.4, R * 3.4);
  const sphere = new THREE.SphereGeometry(R, 24, 16);
  for (const [x, y, color] of [[.63, .48, '#f4efde'], [1.36, .57, '#f6bf35'], [1.78, .91, '#df4635']]) {
    const shadow = mesh(shadowPlane, ballShadow, x + .012, y + .008, .001);
    shadow.rotation.x = -Math.PI / 2;
    mesh(sphere, material(color, .19), x, y, R);
  }

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const duration = 4200;
  const start = performance.now();
  let previous = 0;
  let frame;
  function resizeView() {
    const { width, height } = mount.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    const halfWidth = 1.7;
    camera.left = -halfWidth;
    camera.right = halfWidth;
    camera.top = halfWidth * height / width;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    render(performance.now());
  }

  function render(now) {
    const phase = reducedMotion.matches ? 0 : Math.min((now - start) / duration, 1);
    const angle = .42 - .18 * (1 - Math.cos(Math.PI * phase)) / 2;
    camera.position.set(Math.sin(angle) * 4.4, 3.2, Math.cos(angle) * 4.4);
    camera.lookAt(0, -.045, 0);
    renderer.render(scene, camera);
  }

  mount.append(canvas);
  resizeView();
  visual.dataset.live = '';
  const resize = new ResizeObserver(resizeView);
  resize.observe(mount);
  function animate(now) {
    if (now - previous >= 32 || now - start >= duration) {
      render(now);
      previous = now;
    }
    if (now - start < duration && !reducedMotion.matches) frame = requestAnimationFrame(animate);
  }
  if (!reducedMotion.matches) frame = requestAnimationFrame(animate);
  canvas.addEventListener('webglcontextlost', () => {
    cancelAnimationFrame(frame);
    resize.disconnect();
    canvas.remove();
    delete visual.dataset.live;
  }, { once: true });
}
