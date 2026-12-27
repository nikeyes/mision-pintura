import {
  AdditiveBlending, BackSide, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DirectionalLight, Float32BufferAttribute, Group, HemisphereLight,
  Mesh, MeshStandardMaterial, PerspectiveCamera, Points, PointsMaterial, RepeatWrapping, SRGBColorSpace, Scene, ShaderMaterial, SphereGeometry, WebGLRenderer,
} from 'three';
import { seededRandom } from '../seededRandom.js';

const RADIUS = 100;
const WIDTH = 11;
const [MAP_WIDTH, MAP_HEIGHT] = [4096, 72];

/** The sky of the menus: a world in the shape of a ring, with seas and clouds inside, and a planet behind. Drawn once for each size. */
export function drawBackdrop(canvas) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const scene = new Scene();
  const [planet, ring] = [createPlanet(), createRing()];
  const sun = new DirectionalLight(0xfff1dc, 5.5);
  sun.position.set(-60, 90, 70);
  scene.add(sun, new HemisphereLight(0x86bfff, 0x1a3a66, 1.1), createStars(), planet, ring);
  const camera = new PerspectiveCamera(50, 1, 0.1, 2000);

  function draw() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const isUpright = width < height;
    camera.fov = isUpright ? 62 : 42;
    camera.position.z = isUpright ? 385 : 230;
    // Over the title when the phone is upright, and beside it when it is not.
    ring.position.set(isUpright ? 0 : 95, isUpright ? 148 : 12, 0);
    planet.position.set(-150, isUpright ? -340 : -210, -260);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  draw();
  window.addEventListener('resize', draw);
}

function createRing() {
  const ring = new Group();
  const land = new CanvasTexture(paintLand());
  const plates = new CanvasTexture(paintPlates());
  for (const texture of [land, plates]) {
    texture.colorSpace = SRGBColorSpace;
    texture.wrapS = RepeatWrapping;
    texture.anisotropy = 8;
  }
  plates.repeat.set(5, 1);
  const inside = new Mesh(new CylinderGeometry(RADIUS, RADIUS, WIDTH, 256, 1, true), new MeshStandardMaterial({ map: land, emissiveMap: land, emissive: 0x9fc4e8, emissiveIntensity: 0.55, side: BackSide, roughness: 0.8 }));
  const outside = new Mesh(new CylinderGeometry(RADIUS + 1.6, RADIUS + 1.6, WIDTH + 1.6, 256, 1, true), new MeshStandardMaterial({ map: plates, metalness: 0.5, roughness: 0.5 }));
  const wall = new MeshStandardMaterial({ color: 0x8fb4d6, metalness: 0.4, roughness: 0.4, emissive: 0x4aa8e8, side: BackSide });
  ring.add(inside, outside);
  for (const side of [-1, 1]) {
    const edge = new Mesh(new CylinderGeometry(RADIUS - 0.9, RADIUS - 0.9, 1.3, 256, 1, true), wall);
    edge.position.y = side * (WIDTH / 2);
    ring.add(edge);
  }
  ring.rotation.set(0.72, 0, 0.42);
  return ring;
}

function createPlanet() {
  const planet = new Mesh(new SphereGeometry(150, 64, 48), new ShaderMaterial({
    vertexShader: 'varying vec3 n; varying vec3 p; void main() { n = normalize(normalMatrix * normal); p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 n; varying vec3 p;
      void main() {
        float lit = max(0.0, dot(n, normalize(vec3(-0.55, 0.75, 0.35))));
        float bands = 0.5 + 0.5 * sin(p.y * 0.11 + sin(p.x * 0.03) * 0.9 + sin(p.y * 0.37) * 0.5);
        vec3 color = mix(vec3(0.05, 0.13, 0.27), vec3(0.24, 0.42, 0.62), bands) * lit;
        color += vec3(0.25, 0.6, 1.0) * pow(1.0 - max(0.0, n.z), 3.0) * lit * 1.3;
        gl_FragColor = vec4(color, 1.0);
      }`,
  }));
  return planet;
}

function createStars() {
  const random = seededRandom(7);
  const [positions, colors] = [[], []];
  for (let index = 0; index < 900; index += 1) {
    positions.push((random() - 0.5) * 1400, (random() - 0.5) * 1400, -500);
    const color = new Color(random() < 0.2 ? 0xffe2bd : 0xcfe6ff).multiplyScalar(0.25 + random() ** 3);
    colors.push(color.r, color.g, color.b);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  return new Points(geometry, new PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, blending: AdditiveBlending, transparent: true, depthWrite: false }));
}

/** Seas, coasts, mountains and clouds that join at both ends. */
function paintLand() {
  const [ground, sky] = [createNoise(3), createNoise(11)];
  return paint((x, y) => {
    const height = ground(x, y, 70);
    const cloud = sky(x, y, 110);
    const shore = [[0.47, [10, 44, 92]], [0.515, [24, 104, 150]], [0.53, [196, 180, 132]], [0.6, [62, 110, 62]], [0.68, [92, 98, 62]], [1, [186, 190, 196]]];
    const [, color] = shore.find(([limit]) => height <= limit) ?? shore.at(-1);
    const white = Math.min(1, Math.max(0, (cloud - 0.55) * 6));
    return color.map((value) => value * (0.75 + height * 0.5) * (1 - white) + 245 * white);
  });
}

function paintPlates() {
  const random = seededRandom(5);
  const shades = Array.from({ length: 64 * 8 }, () => 110 + random() * 60);
  return paint((x, y) => {
    const isGap = x % 32 < 2 || y % 20 < 2;
    const shade = isGap ? 50 : shades[Math.floor(x / 32) + 64 * Math.floor(y / 20)];
    return [shade * 0.82, shade * 0.95, shade * 1.12];
  });
}

function paint(colorAt) {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [MAP_WIDTH, MAP_HEIGHT];
  const context = canvas.getContext('2d');
  const image = context.createImageData(MAP_WIDTH, MAP_HEIGHT);
  for (let y = 0; y < MAP_HEIGHT; y += 1) {
    for (let x = 0; x < MAP_WIDTH; x += 1) image.data.set([...colorAt(x, y), 255], 4 * (y * MAP_WIDTH + x));
  }
  context.putImageData(image, 0, 0);
  return canvas;
}

/** From 0 to 1, with `cells` big shapes along the map and smaller ones over them. */
function createNoise(seed) {
  const random = seededRandom(seed);
  const values = Array.from({ length: 1024 * 64 }, random);
  const smooth = (value) => value * value * (3 - 2 * value);
  function layer(x, y, cells) {
    const [column, row] = [(x / MAP_WIDTH) * cells, (y / MAP_WIDTH) * cells];
    const [left, top] = [Math.floor(column), Math.floor(row)];
    const at = (dx, dy) => values[((left + dx) % cells) + 1024 * ((top + dy) % 64)];
    const [h, v] = [smooth(column - left), smooth(row - top)];
    return (at(0, 0) * (1 - h) + at(1, 0) * h) * (1 - v) + (at(0, 1) * (1 - h) + at(1, 1) * h) * v;
  }
  return (x, y, cells) => layer(x, y, cells) * 0.5 + layer(x, y, cells * 2) * 0.25 + layer(x, y, cells * 4) * 0.15 + layer(x, y, cells * 8) * 0.1;
}
